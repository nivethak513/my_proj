/**
 * HMS - Enterprise Hospital Management System
 * Main JavaScript
 */

// CSRF Token handling for AJAX requests
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

function getCSRFToken() {
    const cookieToken = getCookie('csrftoken');
    if (cookieToken) {
        return cookieToken;
    }

    const metaToken = document.querySelector('meta[name="csrf-token"]');
    if (metaToken && metaToken.getAttribute('content')) {
        return metaToken.getAttribute('content');
    }

    const inputToken = document.querySelector('input[name="csrfmiddlewaretoken"]');
    if (inputToken && inputToken.value) {
        return inputToken.value;
    }

    return null;
}

const csrftoken = getCSRFToken();

// Default fetch options with CSRF
function fetchWithCSRF(url, options = {}) {
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'same-origin',
    };

    const token = getCSRFToken() || csrftoken;
    if (token) {
        defaultOptions.headers['X-CSRFToken'] = token;
    }

    return fetch(url, { ...defaultOptions, ...options });
}

// =============================================================================
// USER PREFERENCES MANAGEMENT
// Dual persistence: localStorage for performance, database for cross-device sync
// =============================================================================

const UserPreferences = {
    STORAGE_KEY: 'hms_user_preferences',
    API_URL: '/api/user/preferences/',

    // Default preferences
    defaults: {
        table_page_size: 10,
        ui_settings: {},
        table_settings: {} // Stores per-table settings (columns, sort, filters)
    },

    // Get preferences from localStorage (fast)
    getLocal() {
        try {
            const stored = localStorage.getItem(this.STORAGE_KEY);
            if (stored) {
                return { ...this.defaults, ...JSON.parse(stored) };
            }
        } catch (e) {
            console.warn('Error reading preferences from localStorage:', e);
        }
        return { ...this.defaults };
    },

    // Save preferences to localStorage
    saveLocal(prefs) {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(prefs));
        } catch (e) {
            console.warn('Error saving preferences to localStorage:', e);
        }
    },

    // Sync preferences from database (on page load)
    async syncFromDatabase() {
        try {
            const response = await fetch(this.API_URL, {
                credentials: 'same-origin'
            });
            if (response.ok) {
                const dbPrefs = await response.json();
                // Merge and save to localStorage
                const merged = { ...this.getLocal(), ...dbPrefs };
                this.saveLocal(merged);
                
                // Also restore table settings to Tabulator's localStorage keys
                if (merged.table_settings) {
                    Object.keys(merged.table_settings).forEach(tableId => {
                        const settings = merged.table_settings[tableId];
                        if (settings.columns) {
                            localStorage.setItem(`tabulator-${tableId}-columns`, JSON.stringify(settings.columns));
                        }
                        if (settings.sort) {
                            localStorage.setItem(`tabulator-${tableId}-sort`, JSON.stringify(settings.sort));
                        }
                    });
                }
                return merged;
            }
        } catch (e) {
            console.warn('Error syncing preferences from database:', e);
        }
        return this.getLocal();
    },

    // Save preferences to database (for cross-device persistence)
    async saveToDatabase(prefs) {
        try {
            await fetchWithCSRF(this.API_URL, {
                method: 'PATCH',
                body: JSON.stringify(prefs)
            });
        } catch (e) {
            console.warn('Error saving preferences to database:', e);
        }
    },

    // Get current table page size
    getTablePageSize() {
        return this.getLocal().table_page_size || 10;
    },

    // Set table page size (saves to both localStorage and database)
    setTablePageSize(size) {
        const prefs = this.getLocal();
        prefs.table_page_size = size;
        this.saveLocal(prefs);
        // Async save to database (non-blocking)
        this.saveToDatabase({ table_page_size: size });
    },

    // Get table-specific settings
    getTableSettings(tableId) {
        const prefs = this.getLocal();
        return prefs.table_settings?.[tableId] || {};
    },

    // Save table-specific settings (columns, sort order)
    saveTableSettings(tableId, settings) {
        const prefs = this.getLocal();
        if (!prefs.table_settings) {
            prefs.table_settings = {};
        }
        prefs.table_settings[tableId] = {
            ...prefs.table_settings[tableId],
            ...settings,
            lastUpdated: Date.now()
        };
        this.saveLocal(prefs);
        
        // Debounced save to database
        this._debouncedSaveTableSettings(tableId, prefs.table_settings[tableId]);
    },

    // Debounce mechanism for database saves
    _saveTimers: {},
    _debouncedSaveTableSettings(tableId, settings) {
        // Clear existing timer for this table
        if (this._saveTimers[tableId]) {
            clearTimeout(this._saveTimers[tableId]);
        }
        
        // Set new timer (500ms debounce)
        this._saveTimers[tableId] = setTimeout(() => {
            const prefs = this.getLocal();
            this.saveToDatabase({ table_settings: prefs.table_settings });
        }, 500);
    }
};

// =============================================================================
// GLOBAL APPLICATION SETTINGS
// Fetched once on page load and cached
// =============================================================================

const AppSettings = {
    STORAGE_KEY: 'hms_global_settings',
    API_URL: '/api/settings/global/',

    // Default settings
    defaults: {
        enable_keyboard_shortcuts: true,
        auto_logout_minutes: 30,
        date_format: 'DD/MM/YYYY',
        time_format: 'HH:mm',
        datetime_format: 'DD/MM/YYYY HH:mm'
    },

    // Get settings from localStorage (fast)
    get() {
        try {
            const stored = localStorage.getItem(this.STORAGE_KEY);
            if (stored) {
                return { ...this.defaults, ...JSON.parse(stored) };
            }
        } catch (e) {
            console.warn('Error reading settings from localStorage:', e);
        }
        return this.defaults;
    },

    // Save settings to localStorage
    save(settings) {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(settings));
        } catch (e) {
            console.warn('Error saving settings to localStorage:', e);
        }
    },

    // Sync settings from database
    async sync() {
        try {
            const response = await fetch(this.API_URL, {
                credentials: 'same-origin'
            });
            if (response.ok) {
                const dbSettings = await response.json();
                this.save(dbSettings);
                return dbSettings;
            }
        } catch (e) {
            console.warn('Error syncing global settings:', e);
        }
        return this.get();
    },

    // Format date based on settings
    formatDate(date) {
        if (!date) return '-';
        if (!(date instanceof Date)) date = new Date(date);
        if (isNaN(date.getTime())) return '-';

        const settings = this.get();
        return this._applyFormat(date, settings.date_format);
    },

    // Format time based on settings
    formatTime(date) {
        if (!date) return '-';
        if (!(date instanceof Date)) date = new Date(date);
        if (isNaN(date.getTime())) return '-';

        const settings = this.get();
        return this._applyFormat(date, settings.time_format);
    },

    // Format datetime based on settings
    formatDateTime(date) {
        if (!date) return '-';
        if (!(date instanceof Date)) date = new Date(date);
        if (isNaN(date.getTime())) return '-';

        const settings = this.get();
        return this._applyFormat(date, `${settings.date_format} ${settings.time_format}`);
    },

    // Simple date formatter logic
    _applyFormat(date, format) {
        const d = date.getDate();
        const m = date.getMonth();
        const y = date.getFullYear();
        const h = date.getHours();
        const min = date.getMinutes();
        const s = date.getSeconds();

        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        let result = format;

        // Year
        result = result.replace('YYYY', y);

        // Month
        result = result.replace('MMM', months[m]);
        result = result.replace('MM', String(m + 1).padStart(2, '0'));

        // Day
        result = result.replace('DD', String(d).padStart(2, '0'));

        // 12/24 hour logic
        if (result.includes('hh')) {
            const h12 = h % 12 || 12;
            result = result.replace('hh', String(h12).padStart(2, '0'));
            result = result.replace('A', h < 12 ? 'AM' : 'PM');
        } else {
            result = result.replace('HH', String(h).padStart(2, '0'));
        }

        // Minutes & Seconds
        result = result.replace('mm', String(min).padStart(2, '0'));
        result = result.replace('ss', String(s).padStart(2, '0'));

        return result;
    },

    // Auto logout logic
    setupAutoLogout() {
        const settings = this.get();
        if (!settings.auto_logout_minutes || settings.auto_logout_minutes <= 0) return;

        let idleTimer;
        const resetTimer = () => {
            clearTimeout(idleTimer);
            idleTimer = setTimeout(() => {
                window.location.href = '/logout/';
            }, settings.auto_logout_minutes * 60 * 1000);
        };

        ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart'].forEach(evt => {
            document.addEventListener(evt, resetTimer, true);
        });

        resetTimer();
    },

    // Keyboard shortcuts
    setupShortcuts() {
        const settings = this.get();
        if (!settings.enable_keyboard_shortcuts) return;

        document.addEventListener('keydown', (e) => {
            // Example shortcuts: Alt + S for search, Alt + N for New
            if (e.altKey) {
                switch (e.key.toLowerCase()) {
                    case 's':
                        const searchInput = document.querySelector('input[type="search"]');
                        if (searchInput) searchInput.focus();
                        break;
                    case 'n':
                        const registerBtn = document.querySelector('a[href*="register"]');
                        if (registerBtn) registerBtn.click();
                        break;
                }
            }
        });
    }
};

// =============================================================================
// LOOKUP DATA SERVICE
// Fetches all dropdown/reference data from database for a fully database-driven UI
// =============================================================================

const LookupData = {
    STORAGE_KEY: 'hms_lookup_data',
    API_URL: '/api/lookup/',
    CACHE_TTL: 5 * 60 * 1000, // 5 minutes cache

    // Cache storage
    _cache: null,
    _cacheTime: null,

    // Get cached data (fast)
    getCached() {
        // Check memory cache first
        if (this._cache && this._cacheTime && (Date.now() - this._cacheTime < this.CACHE_TTL)) {
            return this._cache;
        }

        // Try localStorage
        try {
            const stored = localStorage.getItem(this.STORAGE_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                if (parsed.timestamp && (Date.now() - parsed.timestamp < this.CACHE_TTL)) {
                    this._cache = parsed.data;
                    this._cacheTime = parsed.timestamp;
                    return parsed.data;
                }
            }
        } catch (e) {
            console.warn('Error reading lookup data from localStorage:', e);
        }
        return null;
    },

    // Save to cache
    saveToCache(data) {
        this._cache = data;
        this._cacheTime = Date.now();
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify({
                data: data,
                timestamp: this._cacheTime
            }));
        } catch (e) {
            console.warn('Error saving lookup data to localStorage:', e);
        }
    },

    // Clear cache
    clearCache() {
        this._cache = null;
        this._cacheTime = null;
        try {
            localStorage.removeItem(this.STORAGE_KEY);
        } catch (e) {
            console.warn('Error clearing lookup data cache:', e);
        }
    },

    // Fetch all lookup data
    async fetchAll() {
        try {
            const response = await fetch(this.API_URL, {
                credentials: 'same-origin'
            });
            if (response.ok) {
                const data = await response.json();
                this.saveToCache(data);
                return data;
            }
        } catch (e) {
            console.warn('Error fetching lookup data:', e);
        }
        return this.getCached() || {};
    },

    // Fetch specific categories only
    async fetch(categories) {
        const categoriesStr = Array.isArray(categories) ? categories.join(',') : categories;
        try {
            const response = await fetch(`${this.API_URL}?categories=${encodeURIComponent(categoriesStr)}`, {
                credentials: 'same-origin'
            });
            if (response.ok) {
                const data = await response.json();
                // Merge with existing cache
                const cached = this.getCached() || {};
                const merged = { ...cached, ...data };
                this.saveToCache(merged);
                return data;
            }
        } catch (e) {
            console.warn('Error fetching lookup data:', e);
        }
        return {};
    },

    // Get data synchronously (from cache) or async if not cached
    async get(category) {
        let data = this.getCached();
        if (!data || !data[category]) {
            data = await this.fetch(category);
        }
        return data[category] || [];
    },

    // Get data synchronously from cache only
    getSync(category) {
        const data = this.getCached();
        return data ? (data[category] || []) : [];
    },

    // Get status color configuration
    getStatusColor(status) {
        const data = this.getCached();
        if (data && data.status_colors && data.status_colors[status]) {
            return data.status_colors[status];
        }
        // Fallback defaults
        return { bg: '#e5e7eb', color: '#374151', label: status };
    },

    // Get priority color configuration
    getPriorityColor(priority) {
        const data = this.getCached();
        if (data && data.priority_colors && data.priority_colors[priority]) {
            return data.priority_colors[priority];
        }
        // Fallback defaults
        return { bg: '#d1fae5', color: '#065f46', label: priority };
    },

    // Populate a select element with options from lookup data
    async populateSelect(selectElement, category, options = {}) {
        const {
            includeBlank = true,
            blankLabel = 'Select...',
            valueField = 'value',
            labelField = 'label'
        } = options;

        const data = await this.get(category);

        // Clear existing options
        selectElement.innerHTML = '';

        // Add blank option if requested
        if (includeBlank) {
            const blankOption = document.createElement('option');
            blankOption.value = '';
            blankOption.textContent = blankLabel;
            selectElement.appendChild(blankOption);
        }

        // Add options from data
        data.forEach(item => {
            const option = document.createElement('option');
            option.value = item[valueField];
            option.textContent = item[labelField];
            selectElement.appendChild(option);
        });

        return selectElement;
    },

    // Convert lookup data to filter options format
    toFilterOptions(category) {
        const data = this.getSync(category);
        return data.map(item => ({
            value: item.value,
            label: item.label
        }));
    }
};

// Sync settings and setup handlers
document.addEventListener('DOMContentLoaded', async function () {
    // Add delay to prevent 429 errors
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Sync global settings first
    await AppSettings.sync();

    // Add delay before user preferences
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // Sync user preferences
    UserPreferences.syncFromDatabase();

    // Add delay before lookup data
    await new Promise(resolve => setTimeout(resolve, 200));
    
    // Pre-fetch commonly used lookup data for caching
    LookupData.fetchAll().catch(e => console.warn('Lookup data prefetch failed:', e));

    // Setup global behaviors
    AppSettings.setupAutoLogout();
    AppSettings.setupShortcuts();

    // Close alert buttons
    document.querySelectorAll('.alert-close').forEach(button => {
        button.addEventListener('click', function () {
            this.parentElement.remove();
        });
    });

    // Sidebar toggle
    const sidebarToggle = document.getElementById('sidebar-toggle');
    const sidebar = document.getElementById('sidebar');

    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', function () {
            sidebar.classList.toggle('collapsed');
            document.querySelector('.main-content').classList.toggle('sidebar-collapsed');
        });
    }
});

// =============================================================================
// TABULATOR CONFIGURATION
// =============================================================================

// Get initial page size from preferences
const initialPageSize = UserPreferences.getTablePageSize();

// Tabulator configuration for HMS
const HMS_TABULATOR_CONFIG = {
    layout: "fitDataStretch",
    responsiveLayout: false,
    movableColumns: true,  // Enable column reordering by dragging
    resizableColumns: true, // Enable column resizing
    pagination: true,
    paginationMode: "remote",
    paginationSize: initialPageSize,
    paginationSizeSelector: [5, 10, 25, 50, 100],
    sortMode: "remote",
    filterMode: "remote",
    ajaxURL: "",
    ajaxParams: function () {
        return {};
    },
    ajaxResponse: function (url, params, response) {
        // Tabulator expects { last_page, data }
        return response;
    },
    ajaxConfig: {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrftoken,
        },
    },
    placeholder: "No data available",

    // Loading indicator - custom HTML with spinner
    ajaxLoaderLoading: "<div class='loading-spinner'></div>",
    ajaxLoaderError: "<div class='alert alert-error'>Error loading data</div>",
    dataLoaderErrorTimeout: 3000,
    columnDefaults: {
        formatter: "plaintext",
        resizable: true // Make all columns resizable by default
    }
};


// Create a Tabulator table with HMS defaults
function createHMSTable(selector, config) {
    // Generate persistence ID from selector (used by Tabulator's built-in persistence)
    let persistenceID;
    if (typeof selector === 'string' && selector.startsWith('#')) {
        persistenceID = selector.slice(1); // Remove # prefix
    } else if (typeof selector === 'string') {
        persistenceID = selector.replace(/[^a-zA-Z0-9_-]/g, '_');
    } else {
        persistenceID = 'hms-table';
    }


    const normalizeAuditColumns = (columns = []) => {
        const auditDefaults = {
            created_at: {
                title: "Created At",
                formatter: function (cell) { return HMS.formatDateTime(cell.getValue()); },
                width: 150
            },
            created_by_name: {
                title: "Created By",
                width: 140
            },
            updated_at: {
                title: "Updated At",
                formatter: function (cell) { return HMS.formatDateTime(cell.getValue()); },
                width: 150
            },
            modified_by_name: {
                title: "Modified By",
                width: 140
            }
        };

        columns.forEach(col => {
            if (!col || !col.field) return;
            const def = auditDefaults[col.field];
            if (!def) return;
            if (!col.title || col.title === "Created" || col.title === "Updated") {
                col.title = def.title;
            }
            if (!col.formatter && def.formatter) {
                col.formatter = def.formatter;
            }
            if (!col.width && def.width) {
                col.width = def.width;
            }
        });
        return columns;
    };

    const appendAuditColumns = (columns = []) => {
        const existingFields = new Set(columns.map(col => col.field).filter(Boolean));
        const auditColumns = [
            {
                title: "Created At",
                field: "created_at",
                formatter: function (cell) { return HMS.formatDateTime(cell.getValue()); },
                width: 150
            },
            {
                title: "Created By",
                field: "created_by_name",
                width: 140
            },
            {
                title: "Updated At",
                field: "updated_at",
                formatter: function (cell) { return HMS.formatDateTime(cell.getValue()); },
                width: 150
            },
            {
                title: "Modified By",
                field: "modified_by_name",
                width: 140
            },
        ];

        auditColumns.forEach(col => {
            if (!existingFields.has(col.field)) {
                columns.push(col);
            }
        });

        return columns;
    };

    // Build config with official Tabulator persistence API
    const mergedConfig = {
        ...HMS_TABULATOR_CONFIG,
        ...config,
        // Official Tabulator persistence - persists column order, width, visibility, sort, filter
        persistence: {
            columns: ["width", "visible"],  // Persist column width and visibility
            sort: true,                      // Persist sort state
            filter: false,                   // Don't persist filters (usually contextual)
            page: false                      // Don't persist page number
        },
        persistenceID: persistenceID,
        persistenceMode: "local",
        paginationSize: UserPreferences.getTablePageSize()
    };


    if (Array.isArray(mergedConfig.columns)) {
        mergedConfig.columns = normalizeAuditColumns(appendAuditColumns(mergedConfig.columns));
    }

    const table = new Tabulator(selector, mergedConfig);

    // Helper function to save current column state
    function saveColumnState() {
        try {
            const columns = table.getColumns();
            const columnState = columns.map(col => ({
                field: col.getField(),
                width: col.getWidth(),
                visible: col.isVisible()
            }));
            
            // Save to UserPreferences (which syncs to database)
            UserPreferences.saveTableSettings(persistenceID, {
                columns: columnState
            });
            
        } catch (e) {
            console.warn('Error saving column state:', e);
        }
    }

    // Helper function to save sort state
    function saveSortState() {
        try {
            const sorters = table.getSorters();
            if (sorters && sorters.length > 0) {
                const sortState = sorters.map(s => ({
                    column: s.field,
                    dir: s.dir
                }));
                
                // Save to UserPreferences (which syncs to database)
                UserPreferences.saveTableSettings(persistenceID, {
                    sort: sortState
                });
                
            }
        } catch (e) {
            console.warn('Error saving sort state:', e);
        }
    }


    // Column moved event - save column order
    table.on("columnMoved", function (column, columns) {
        setTimeout(() => {
            saveColumnState();
        }, 100);
    });

    // Column resized event - save column widths
    table.on("columnResized", function (column) {
        setTimeout(() => {
            saveColumnState();
        }, 100);
    });

    // Column visibility changed
    table.on("columnVisibilityChanged", function (column, visible) {
        setTimeout(() => {
            saveColumnState();
        }, 100);
    });

    // Data sorted event - save sort state
    table.on("dataSorted", function (sorters, rows) {
        if (table._sortInitialized) {
            setTimeout(() => {
                saveSortState();
            }, 100);
        } else {
            table._sortInitialized = true;
        }
    });

    // Listen for page size changes and persist them
    table.on("pageSizeChanged", function (size) {
        UserPreferences.setTablePageSize(size);
    });

    return table;
}

function escapeHtml(value) {
    if (value === null || value === undefined) {
        return '';
    }
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Format date helper
function formatDate(dateString) {
    return AppSettings.formatDate(dateString);
}

// Format datetime helper
function formatDateTime(dateString) {
    return AppSettings.formatDateTime(dateString);
}

// Status badge formatter for Tabulator
function statusFormatter(cell) {
    const value = cell.getValue();
    if (!value) return '-';

    const config = LookupData.getStatusColor(value);
    return `<span class="status-badge" style="background: ${config.bg}; color: ${config.color}">${config.label || value.replace('_', ' ')}</span>`;
}

// Priority badge formatter for Tabulator
function priorityFormatter(cell) {
    const value = cell.getValue();
    if (!value) return '-';

    const config = LookupData.getPriorityColor(value.toLowerCase());
    return `<span class="priority-badge" style="background: ${config.bg}; color: ${config.color}">${config.label || value}</span>`;
}

// Visit type formatter for Tabulator
function visitTypeFormatter(cell) {
    const val = cell.getValue();
    if (!val) return '-';
    const labels = {
        'opd': 'OPD',
        'emergency': 'Emergency',
        'day_care': 'Day Care',
        'ipd': 'IPD'
    };
    if (labels[val]) return labels[val];

    // Fallback: replace underscores and title case
    return val.split(/[_-]/).map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}

// Actions column formatter
function actionsFormatter(cell, formatterParams) {
    const data = cell.getData();
    const actions = formatterParams.actions || [];

    let html = '<div class="table-actions">';

    actions.forEach(action => {
        html += `<button class="btn btn-sm btn-secondary action-${action.type}" 
                         data-id="${data.id}" 
                         title="${action.label}">
                    ${action.icon || action.label}
                 </button>`;
    });

    html += '</div>';
    return html;
}

// Show loading overlay
function showLoading(message = 'Loading...') {
    const overlay = document.createElement('div');
    overlay.className = 'loading-overlay';
    overlay.id = 'loading-overlay';
    overlay.innerHTML = `
        <div class="loading-content">
            <div class="loading-spinner"></div>
            <p style="margin-top: 1rem;">${message}</p>
        </div>
    `;
    document.body.appendChild(overlay);
}

// Hide loading overlay
function hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
        overlay.remove();
    }
}

// Show notification
function showNotification(message, type = 'info') {
    const messagesContainer = document.querySelector('.messages') || createMessagesContainer();

    const alert = document.createElement('div');
    alert.className = `alert alert-${type}`;
    alert.innerHTML = `
        ${message}
        <button class="alert-close">&times;</button>
    `;

    messagesContainer.appendChild(alert);

    // Auto dismiss after 5 seconds
    setTimeout(() => {
        alert.remove();
    }, 5000);

    // Close button handler
    alert.querySelector('.alert-close').addEventListener('click', () => {
        alert.remove();
    });
}

function createMessagesContainer() {
    const container = document.createElement('div');
    container.className = 'messages';
    const host = document.querySelector('.main-content') || document.body;
    if (host && host.prepend) {
        host.prepend(container);
    } else if (host && host.appendChild) {
        host.appendChild(container);
    }
    return container;
}

// Token Queue Functions
const TokenQueue = {
    refreshInterval: null,

    start: function (departmentId, interval = 5000) {
        this.refresh(departmentId);
        this.refreshInterval = setInterval(() => {
            this.refresh(departmentId);
        }, interval);
    },

    stop: function () {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    },

    refresh: function (departmentId) {
        let url = '/dashboard/tokens/data/';
        if (departmentId) {
            url += `?department=${departmentId}`;
        }

        fetch(url)
            .then(response => response.json())
            .then(data => this.updateDisplay(data))
            .catch(error => {
                console.error('Error fetching token data:', error);
            });
    },

    updateDisplay: function (data) {
        // Update current token
        const currentContainer = document.getElementById('current-token');
        if (currentContainer) {
            if (data.current) {
                currentContainer.innerHTML = `
                    <div class="current-token-label">Now Serving</div>
                    <div class="current-token-number">${data.current.token_number}</div>
                    <div class="current-token-counter">Counter ${data.current.counter || '-'}</div>
                `;
                currentContainer.style.display = 'block';
            } else {
                currentContainer.innerHTML = `
                    <div class="current-token-label">Waiting for Next Patient</div>
                    <div class="current-token-number">---</div>
                `;
            }
        }

        // Update called tokens
        const calledContainer = document.getElementById('called-tokens');
        if (calledContainer) {
            if (data.called && data.called.length > 0) {
                calledContainer.innerHTML = data.called.map(token => `
                    <div class="called-token-card">
                        <div class="called-token-number">${token.token_number}</div>
                        <div>Counter ${token.counter || '-'}</div>
                    </div>
                `).join('');
            } else {
                calledContainer.innerHTML = '<p style="color: var(--color-text-muted);">No called tokens</p>';
            }
        }

        // Update waiting list
        const waitingContainer = document.getElementById('waiting-list');
        if (waitingContainer) {
            if (data.waiting && data.waiting.length > 0) {
                waitingContainer.innerHTML = data.waiting.map(token => `
                    <span class="waiting-token priority-${token.priority}">${token.token_number}</span>
                `).join('');
            } else {
                waitingContainer.innerHTML = '<p style="color: var(--color-text-muted);">No waiting tokens</p>';
            }
        }

        // Update statistics
        if (data.statistics) {
            Object.keys(data.statistics).forEach(key => {
                const el = document.getElementById(`stat-${key}`);
                if (el) {
                    el.textContent = data.statistics[key];
                }
            });
        }
    }
};

// Debounce helper
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Create column toggle button for a table with drag-and-drop reordering
function createColumnToggle(tableSelector, table) {
    const tableContainer = document.querySelector(tableSelector);
    if (!tableContainer) return;

    // Find the parent card-header or section-header
    const parent = tableContainer.closest('.card, .table-container');
    if (!parent) return;

    const header = parent.querySelector('.card-header, .section-header');
    if (!header) return;

    // Check if toggle already exists
    if (header.querySelector('.column-toggle-container')) return;

    // Generate a unique ID for this table's column preferences
    const tableId = tableSelector.replace(/[^a-zA-Z0-9]/g, '_');
    const COLUMN_PREFS_KEY = `hms_column_order_${tableId}`;

    // Create toggle container
    const toggleContainer = document.createElement('div');
    toggleContainer.className = 'column-toggle-container';
    toggleContainer.innerHTML = `
        <button class="btn btn-sm btn-secondary column-toggle-btn" type="button">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect width="18" height="18" x="3" y="3" rx="2" ry="2"/>
                <line x1="9" x2="9" y1="3" y2="21"/>
                <line x1="15" x2="15" y1="3" y2="21"/>
            </svg>
            Columns
        </button>
        <div class="column-toggle-dropdown">
            <div class="column-toggle-header">
                <span>Manage Columns</span>
                <small>Drag to reorder, check to show/hide</small>
            </div>
            <div class="column-toggle-list"></div>
            <div class="column-toggle-actions">
                <button type="button" class="column-reset-btn">Reset</button>
                <button type="button" class="column-apply-btn">Apply</button>
            </div>
        </div>
    `;

    // Find or create an actions container to keep buttons together
    let actionsContainer = header.querySelector('.header-actions');
    if (!actionsContainer) {
        const lastChild = header.lastElementChild;
        if (lastChild && (lastChild.tagName === 'A' || lastChild.tagName === 'BUTTON')) {
            actionsContainer = document.createElement('div');
            actionsContainer.className = 'header-actions';
            actionsContainer.style.display = 'flex';
            actionsContainer.style.gap = '0.5rem';
            actionsContainer.style.alignItems = 'center';
            header.insertBefore(actionsContainer, lastChild);
            actionsContainer.appendChild(lastChild);
        } else {
            actionsContainer = header;
        }
    }

    actionsContainer.appendChild(toggleContainer);

    const btn = toggleContainer.querySelector('.column-toggle-btn');
    const dropdown = toggleContainer.querySelector('.column-toggle-dropdown');
    const columnList = toggleContainer.querySelector('.column-toggle-list');
    const resetBtn = toggleContainer.querySelector('.column-reset-btn');
    const applyBtn = toggleContainer.querySelector('.column-apply-btn');

    let draggedItem = null;

    // Populate dropdown with columns
    function populateColumns() {
        const columns = table.getColumns();
        const savedPrefs = localStorage.getItem(COLUMN_PREFS_KEY);
        const prefs = savedPrefs ? JSON.parse(savedPrefs) : {};

        // Sort columns by saved order if available
        const sortedColumns = [...columns].sort((a, b) => {
            const fieldA = a.getField();
            const fieldB = b.getField();
            const orderA = prefs[fieldA]?.order !== undefined ? prefs[fieldA].order : 9999;
            const orderB = prefs[fieldB]?.order !== undefined ? prefs[fieldB].order : 9999;
            return orderA - orderB;
        });

        columnList.innerHTML = '';

        sortedColumns.forEach((col, index) => {
            const field = col.getField();
            const title = col.getDefinition().title;
            if (!title) return;

            const isVisible = prefs[field]?.visible !== undefined ? prefs[field].visible : col.isVisible();
            const item = document.createElement('div');
            item.className = 'column-toggle-item';
            item.setAttribute('draggable', 'true');
            item.setAttribute('data-field', field);
            item.innerHTML = `
                <svg class="drag-handle" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="9" cy="5" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="9" cy="19" r="1"/>
                    <circle cx="15" cy="5" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="19" r="1"/>
                </svg>
                <input type="checkbox" class="column-checkbox" ${isVisible ? 'checked' : ''} data-field="${field}">
                <span class="column-name">${title}</span>
            `;

            // Drag events
            item.addEventListener('dragstart', handleDragStart);
            item.addEventListener('dragover', handleDragOver);
            item.addEventListener('drop', handleDrop);
            item.addEventListener('dragend', handleDragEnd);

            columnList.appendChild(item);
        });
    }

    function handleDragStart(e) {
        draggedItem = this;
        this.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
    }

    function handleDragOver(e) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        const afterElement = getDragAfterElement(columnList, e.clientY);
        if (afterElement == null) {
            columnList.appendChild(draggedItem);
        } else {
            columnList.insertBefore(draggedItem, afterElement);
        }
    }

    function handleDrop(e) {
        e.preventDefault();
    }

    function handleDragEnd() {
        this.classList.remove('dragging');
        draggedItem = null;
    }

    function getDragAfterElement(container, y) {
        const draggableElements = [...container.querySelectorAll('.column-toggle-item:not(.dragging)')];
        return draggableElements.reduce((closest, child) => {
            const box = child.getBoundingClientRect();
            const offset = y - box.top - box.height / 2;
            if (offset < 0 && offset > closest.offset) {
                return { offset: offset, element: child };
            } else {
                return closest;
            }
        }, { offset: Number.NEGATIVE_INFINITY }).element;
    }

    // Apply column order and visibility
    function applyColumnSettings() {
        const items = columnList.querySelectorAll('.column-toggle-item');
        const prefs = {};
        const newOrder = [];

        items.forEach((item, index) => {
            const field = item.getAttribute('data-field');
            const checkbox = item.querySelector('.column-checkbox');
            const isVisible = checkbox?.checked;

            prefs[field] = { order: index, visible: isVisible };
            newOrder.push(field);

            // Apply visibility
            if (isVisible) {
                table.showColumn(field);
            } else {
                table.hideColumn(field);
            }
        });

        // Reorder columns in table
        newOrder.forEach((field, index) => {
            try {
                table.moveColumn(field, false); // Move to end first
            } catch (e) {}
        });

        // Save to localStorage
        localStorage.setItem(COLUMN_PREFS_KEY, JSON.stringify(prefs));

        dropdown.classList.remove('show');
    }

    // Reset column order and visibility
    function resetColumnSettings() {
        localStorage.removeItem(COLUMN_PREFS_KEY);
        
        // Show all columns
        table.getColumns().forEach(col => {
            const field = col.getField();
            if (field) table.showColumn(field);
        });

        populateColumns();
    }

    // Toggle dropdown
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        populateColumns();
        dropdown.classList.toggle('show');
    });

    // Prevent dropdown close when clicking inside
    dropdown.addEventListener('click', (e) => {
        e.stopPropagation();
    });

    // Apply button
    applyBtn.addEventListener('click', applyColumnSettings);

    // Reset button
    resetBtn.addEventListener('click', resetColumnSettings);

    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (!toggleContainer.contains(e.target)) {
            dropdown.classList.remove('show');
        }
    });

    // Apply saved preferences on load
    const savedPrefs = localStorage.getItem(COLUMN_PREFS_KEY);
    if (savedPrefs) {
        try {
            const prefs = JSON.parse(savedPrefs);
            Object.entries(prefs).forEach(([field, pref]) => {
                if (pref.visible === false) {
                    table.hideColumn(field);
                }
            });
        } catch (e) {}
    }
}

/**
 * Create a Filter toggle button for a table
 */
function createFilterToggle(tableSelector, table, filters = []) {
    const tableContainer = document.querySelector(tableSelector);
    if (!tableContainer) return;

    const parent = tableContainer.closest('.card, .table-container');
    if (!parent) return;

    const header = parent.querySelector('.card-header, .section-header');
    if (!header) return;

    // Check if toggle already exists
    if (header.querySelector('.filter-toggle-container')) return;

    // Create toggle container
    const toggleContainer = document.createElement('div');
    toggleContainer.className = 'column-toggle-container filter-toggle-container';
    toggleContainer.innerHTML = `
        <button class="btn btn-sm btn-secondary filter-toggle-btn" type="button">
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
            </svg>
            Filters
        </button>
        <div class="column-toggle-dropdown filter-toggle-dropdown"></div>
    `;

    // Try to place filter button next to search input on the left side
    const searchInput = header.querySelector('.search-input, input[type="search"], input[placeholder*="Search"]');
    const searchContainer = searchInput?.parentElement;
    
    if (searchContainer && searchContainer.classList.contains('search-box')) {
        // Insert after search box
        searchContainer.parentNode.insertBefore(toggleContainer, searchContainer.nextSibling);
    } else if (searchInput) {
        // Insert after search input
        searchInput.parentNode.insertBefore(toggleContainer, searchInput.nextSibling);
    } else {
        // Fallback: insert at beginning of header (left side)
        const firstChild = header.firstElementChild;
        if (firstChild && firstChild.classList.contains('card-title')) {
            header.insertBefore(toggleContainer, firstChild.nextSibling);
        } else {
            header.insertBefore(toggleContainer, header.firstChild);
        }
    }

    const btn = toggleContainer.querySelector('.filter-toggle-btn');
    const dropdown = toggleContainer.querySelector('.filter-toggle-dropdown');

    // Populate dropdown with filters
    function populateFilters() {
        dropdown.innerHTML = '';

        filters.forEach(filter => {
            const group = document.createElement('div');
            group.style.padding = '8px 12px';
            group.style.borderBottom = '1px solid var(--color-border)';

            const label = document.createElement('div');
            label.style.fontSize = '10px';
            label.style.fontWeight = '600';
            label.style.color = 'var(--color-text-secondary)';
            label.style.marginBottom = '4px';
            label.style.textTransform = 'uppercase';
            label.textContent = filter.title;

            const select = document.createElement('select');
            select.className = 'form-select form-select-sm';
            select.style.width = '100%';
            select.innerHTML = `<option value="">All ${filter.title}</option>` +
                filter.options.map(opt => `<option value="${opt.value}">${opt.label}</option>`).join('');

            // Set current value
            const currentFilter = table.getFilters().find(f => f.field === filter.field);
            if (currentFilter) {
                select.value = currentFilter.value;
            }

            select.addEventListener('change', (e) => {
                const val = e.target.value;
                if (val) {
                    table.setFilter(filter.field, "=", val);
                } else {
                    table.removeFilter(filter.field, "=", val); // This is simplified
                    // Better: clear filter for this field
                    table.getFilters().forEach(f => {
                        if (f.field === filter.field) table.removeFilter(f.field, f.type, f.value);
                    });
                }
            });

            group.appendChild(label);
            group.appendChild(select);
            dropdown.appendChild(group);
        });

        if (filters.length === 0) {
            dropdown.innerHTML = '<div style="padding: 12px; font-size: 11px; text-align: center; color: var(--color-text-muted);">No filters available</div>';
        }
    }

    // Toggle dropdown
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        populateFilters();
        dropdown.classList.toggle('show');
        // Hide other dropdowns
        document.querySelectorAll('.column-toggle-dropdown.show').forEach(el => {
            if (el !== dropdown) el.classList.remove('show');
        });
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
        if (!toggleContainer.contains(e.target)) {
            dropdown.classList.remove('show');
        }
    });
}

// Clear search function global
window.clearSearch = function (inputId, table) {
    const input = document.getElementById(inputId);
    if (input) {
        input.value = '';
        // Trigger input event to hide the X button
        input.dispatchEvent(new Event('input'));

        let resolvedTable = table;
        if (!resolvedTable) {
            const root = input.closest('.card, .tab-content, .page-content, .page-container') || document;
            const tabulatorEl = root.querySelector('.tabulator');
            if (tabulatorEl && tabulatorEl.tabulator) {
                resolvedTable = tabulatorEl.tabulator;
            }
        }

        if (resolvedTable) {
            if (resolvedTable.options.paginationMode === "remote" || resolvedTable.options.filterMode === "remote") {
                resolvedTable.clearFilter(true);
                resolvedTable.setData(resolvedTable.options.ajaxURL);
            } else {
                resolvedTable.clearFilter();
            }
        }
    }
};

// Export for use in templates
window.HMS = {
    createTable: createHMSTable,
    formatDate,
    formatDateTime,
    escapeHtml,
    statusFormatter,
    priorityFormatter,
    visitTypeFormatter,
    actionsFormatter,
    showLoading,
    hideLoading,
    showNotification,
    fetchWithCSRF,
    TokenQueue,
    UserPreferences,
    AppSettings,
    LookupData,
    debounce,
    createColumnToggle,
    createFilterToggle,
    clearSearch
};
