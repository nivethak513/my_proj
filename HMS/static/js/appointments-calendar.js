/**
 * Appointments calendar - runs on DOMContentLoaded.
 * Reads preselected patient from #appointment-page-data data-preselected-patient-id.
 */
document.addEventListener('DOMContentLoaded', function () {
    var API_BASE = '/api/appointments/';
    var dataEl = document.getElementById('appointment-page-data');
    var PRESELECTED_PATIENT_ID = (dataEl && dataEl.getAttribute('data-preselected-patient-id')) || '';

    var SLOT_MINUTES = 30;
    var DAY_START_HOUR = 8;
    var DAY_END_HOUR = 18;
    var SLOTS_PER_HOUR = 2;
    var TOTAL_SLOTS = 20;

    var DEFAULT_CONFIG = { slot_duration_minutes: 30, day_start_hour: 8, day_end_hour: 18 };

    function applyScheduleConfig(config) {
        if (config && typeof config === 'object') {
            SLOT_MINUTES = config.slot_duration_minutes || 30;
            DAY_START_HOUR = config.day_start_hour != null ? config.day_start_hour : 8;
            DAY_END_HOUR = config.day_end_hour != null ? config.day_end_hour : 18;
        }
        SLOTS_PER_HOUR = Math.max(1, 60 / SLOT_MINUTES);
        var span = DAY_END_HOUR - DAY_START_HOUR;
        if (span <= 0) span = 10;
        TOTAL_SLOTS = Math.max(1, Math.floor(span * SLOTS_PER_HOUR));
    }

    function fetchScheduleSettings() {
        var deptEl = document.getElementById('appointment-department');
        var opt = deptEl && deptEl.options && deptEl.options[deptEl.selectedIndex];
        var hospitalId = (opt && opt.dataset && opt.dataset.hospitalId) ? opt.dataset.hospitalId : '';
        var url = API_BASE + 'schedule-settings/' + (hospitalId ? '?hospital=' + encodeURIComponent(hospitalId) : '');
        return fetch(url, { credentials: 'same-origin' })
            .then(function (r) {
                if (r.ok) return r.json();
                return DEFAULT_CONFIG;
            })
            .catch(function () { return DEFAULT_CONFIG; });
    }

    function buildTimeColumn() {
        var container = document.getElementById('calendar-time-column');
        if (!container) return;
        container.innerHTML = '<div class="calendar-time-header"></div>';
        for (var i = 0; i < TOTAL_SLOTS; i++) {
            var hour = DAY_START_HOUR + Math.floor(i / SLOTS_PER_HOUR);
            var min = (i % SLOTS_PER_HOUR) * SLOT_MINUTES;
            var label = document.createElement('div');
            label.className = 'calendar-time-slot-label';
            label.textContent = String(hour).padStart(2, '0') + ':' + String(min).padStart(2, '0');
            container.appendChild(label);
        }
    }

    function todayStr() {
        var d = new Date();
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    function getSelectedDate() {
        var el = document.getElementById('appointment-date');
        return el ? el.value : todayStr();
    }

    function getSelectedDepartment() {
        var el = document.getElementById('appointment-department');
        return el ? el.value : '';
    }

    function slotToDateTime(dateStr, slotIndex) {
        var hour = DAY_START_HOUR + Math.floor(slotIndex / SLOTS_PER_HOUR);
        var min = (slotIndex % SLOTS_PER_HOUR) * SLOT_MINUTES;
        return dateStr + 'T' + String(hour).padStart(2, '0') + ':' + String(min).padStart(2, '0') + ':00';
    }

    function parseISO(s) {
        if (!s) return null;
        var d = new Date(s);
        return isNaN(d.getTime()) ? null : d;
    }

    function formatTime(dt) {
        if (!dt) return '';
        var d = parseISO(dt);
        if (!d) return dt;
        return d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0');
    }

    function fetchCalendar() {
        var dateStr = getSelectedDate();
        var dept = getSelectedDepartment();
        var start = dateStr + 'T00:00:00';
        var end = dateStr + 'T23:59:59';
        var url = API_BASE + 'calendar/?start=' + encodeURIComponent(start) + '&end=' + encodeURIComponent(end);
        if (dept) url += '&department=' + encodeURIComponent(dept);
        return fetch(url, { credentials: 'same-origin' })
            .then(function (r) { return r.ok ? r.json() : []; })
            .catch(function () { return []; });
    }

    function buildSlotMap(appointments) {
        var dateStr = getSelectedDate();
        var slotMap = [];
        for (var i = 0; i < TOTAL_SLOTS; i++) slotMap.push({ type: 'available', index: i, appointment: null });

        (appointments || []).forEach(function (apt) {
            var start = parseISO(apt.start_time);
            var end = parseISO(apt.end_time);
            if (!start || !end) return;
            var dayStart = new Date(dateStr + 'T00:00:00');
            var startMinutes = (start.getTime() - dayStart.getTime()) / 60000;
            var endMinutes = (end.getTime() - dayStart.getTime()) / 60000;
            var slotStart = Math.max(0, Math.floor((startMinutes - DAY_START_HOUR * 60) / SLOT_MINUTES));
            var slotEnd = Math.min(TOTAL_SLOTS, Math.ceil((endMinutes - DAY_START_HOUR * 60) / SLOT_MINUTES));

            for (var s = slotStart; s < slotEnd; s++) {
                if (s >= 0 && s < TOTAL_SLOTS) {
                    slotMap[s] = {
                        type: apt.status === 'blocked' ? 'blocked' : 'booked',
                        index: s,
                        appointment: apt
                    };
                }
            }
        });
        return slotMap;
    }

    function renderCalendar(slotMap) {
        var container = document.getElementById('calendar-slots-container');
        if (!container) return;
        container.innerHTML = '';

        slotMap.forEach(function (item, i) {
            var div = document.createElement('div');
            div.className = 'calendar-slot ' + item.type;
            div.dataset.slotIndex = i;
            if (item.type === 'available') {
                div.textContent = 'Available - click to book';
                div.addEventListener('click', function () { openCreateModalFromSlot(i); });
            } else if (item.type === 'booked') {
                div.textContent = (item.appointment.patient_name || 'Patient') + ' - ' + (item.appointment.reason || '');
                div.addEventListener('click', function (e) { e.stopPropagation(); openViewModal(item.appointment); });
            } else {
                div.textContent = 'Blocked';
            }
            container.appendChild(div);
        });
    }

    function openCreateModalFromSlot(slotIndex) {
        var dateStr = getSelectedDate();
        var startStr = slotToDateTime(dateStr, slotIndex);
        var endStr = slotToDateTime(dateStr, slotIndex + 1);
        document.getElementById('appointment-id').value = '';
        document.getElementById('appointment-start').value = startStr.slice(0, 16);
        document.getElementById('appointment-end').value = endStr.slice(0, 16);
        var deptSelect = document.getElementById('appointment-department');
        var modalDept = document.getElementById('appointment-department-select');
        if (deptSelect && deptSelect.value && modalDept) {
            modalDept.value = deptSelect.value;
            var opt = modalDept.querySelector('option:checked');
            if (opt) document.getElementById('appointment-hospital-id').value = opt.dataset.hospitalId || '';
        }
        document.getElementById('appointment-modal-title').textContent = 'New Appointment';
        document.getElementById('appointment-btn-cancel').style.display = 'none';
        document.getElementById('appointment-block-option').style.display = 'block';
        document.getElementById('appointment-patient-search').style.display = '';
        document.getElementById('appointment-patient-id').value = '';
        document.getElementById('appointment-patient-selected').style.display = 'none';
        document.getElementById('appointment-patient-selected').innerHTML = '';
        if (PRESELECTED_PATIENT_ID) {
            document.getElementById('appointment-patient-id').value = PRESELECTED_PATIENT_ID;
            fetch('/api/patients/' + PRESELECTED_PATIENT_ID + '/', { credentials: 'same-origin' })
                .then(function (r) { return r.json(); })
                .then(function (p) {
                    document.getElementById('appointment-patient-search').style.display = 'none';
                    document.getElementById('appointment-patient-selected').style.display = 'block';
                    document.getElementById('appointment-patient-selected').innerHTML = 'Patient: ' + (p.full_name || p.first_name + ' ' + p.last_name);
                })
                .catch(function () {});
        }
        document.getElementById('appointment-modal').style.display = 'flex';
    }

    function openViewModal(apt) {
        var content = document.getElementById('appointment-view-content');
        var notesEscaped = apt.notes ? String(apt.notes).replace(/</g, '&lt;').replace(/>/g, '&gt;') : '';
        content.innerHTML = '<p><strong>Patient:</strong> ' + (apt.patient_name || '-') + '</p>' +
            '<p><strong>Time:</strong> ' + formatTime(apt.start_time) + ' - ' + formatTime(apt.end_time) + '</p>' +
            '<p><strong>Reason:</strong> ' + (apt.reason || '-') + '</p>' +
            (apt.notes ? '<p><strong>Notes:</strong> ' + notesEscaped + '</p>' : '');
        content.dataset.appointmentId = apt.id;
        content.dataset.appointment = JSON.stringify(apt);
        document.getElementById('appointment-view-modal').style.display = 'flex';
    }

    function closeAppointmentModal() {
        document.getElementById('appointment-modal').style.display = 'none';
    }

    function closeViewModal() {
        document.getElementById('appointment-view-modal').style.display = 'none';
    }

    function saveAppointment() {
        var id = document.getElementById('appointment-id').value;
        var hospitalId = document.getElementById('appointment-hospital-id').value;
        var departmentId = document.getElementById('appointment-department-select').value;
        var patientId = document.getElementById('appointment-patient-id').value;
        var isBlock = document.getElementById('appointment-is-block').checked;
        var start = document.getElementById('appointment-start').value;
        var end = document.getElementById('appointment-end').value;
        var reason = document.getElementById('appointment-reason').value;
        var notes = document.getElementById('appointment-notes').value;

        if (!departmentId || !hospitalId) {
            if (window.HMS && window.HMS.showNotification) window.HMS.showNotification('Please select a department.', 'error');
            return;
        }
        if (!isBlock && !patientId) {
            if (window.HMS && window.HMS.showNotification) window.HMS.showNotification('Please select a patient or check Block time.', 'error');
            return;
        }
        if (!start || !end) {
            if (window.HMS && window.HMS.showNotification) window.HMS.showNotification('Start and end time are required.', 'error');
            return;
        }

        var payload = {
            hospital: hospitalId,
            department: departmentId,
            start_time: start + ':00',
            end_time: end + ':00',
            reason: reason,
            notes: notes
        };
        if (isBlock) {
            payload.status = 'blocked';
            payload.patient = null;
        } else {
            payload.patient = patientId;
            payload.status = 'scheduled';
        }

        var method = id ? 'PATCH' : 'POST';
        var url = id ? API_BASE + id + '/' : API_BASE;
        var body = id
            ? { start_time: payload.start_time, end_time: payload.end_time, reason: payload.reason, notes: payload.notes }
            : payload;

        var doFetch = window.HMS && window.HMS.fetchWithCSRF ? window.HMS.fetchWithCSRF : function (u, o) { return fetch(u, o); };
        doFetch(url, { method: method, body: JSON.stringify(body) })
            .then(function (r) { return r.json(); })
            .then(function () {
                if (window.HMS && window.HMS.showNotification) window.HMS.showNotification(id ? 'Appointment updated.' : 'Appointment created.', 'success');
                closeAppointmentModal();
                loadAndRender();
            })
            .catch(function (err) {
                if (window.HMS && window.HMS.showNotification) window.HMS.showNotification(err && err.message ? err.message : 'Failed to save appointment.', 'error');
            });
    }

    function cancelAppointment(aptId) {
        if (!confirm('Cancel this appointment?')) return;
        var doFetch = window.HMS && window.HMS.fetchWithCSRF ? window.HMS.fetchWithCSRF : function (u, o) { return fetch(u, o); };
        doFetch(API_BASE + aptId + '/', { method: 'PATCH', body: JSON.stringify({ status: 'cancelled' }) })
            .then(function () {
                if (window.HMS && window.HMS.showNotification) window.HMS.showNotification('Appointment cancelled.', 'success');
                closeViewModal();
                loadAndRender();
            })
            .catch(function () {
                if (window.HMS && window.HMS.showNotification) window.HMS.showNotification('Failed to cancel appointment.', 'error');
            });
    }

    function loadAndRender() {
        fetchScheduleSettings()
            .then(function (config) {
                applyScheduleConfig(config);
                buildTimeColumn();
                return fetchCalendar();
            })
            .then(function (appointments) {
                var slotMap = buildSlotMap(appointments);
                renderCalendar(slotMap);
            })
            .catch(function () {
                applyScheduleConfig({});
                buildTimeColumn();
                renderCalendar(buildSlotMap([]));
            });
    }

    var searchTimeout;
    var patientSearchEl = document.getElementById('appointment-patient-search');
    if (patientSearchEl) {
        patientSearchEl.addEventListener('input', function () {
            clearTimeout(searchTimeout);
            var q = this.value.trim();
            var resultEl = document.getElementById('appointment-patient-result');
            if (q.length < 2) { if (resultEl) resultEl.style.display = 'none'; return; }
            searchTimeout = setTimeout(function () {
                fetch('/api/patients/?search=' + encodeURIComponent(q) + '&size=15', { credentials: 'same-origin' })
                    .then(function (r) { return r.json(); })
                    .then(function (data) {
                        var list = data.data || data.results || data || [];
                        var html = list.map(function (p) {
                            var name = p.full_name || (p.first_name + ' ' + p.last_name);
                            return '<div class="patient-item" data-id="' + String(p.id) + '" data-name="' + String(name).replace(/"/g, '&quot;') + '">' + String(name) + ' (' + (p.mrn || '') + ')</div>';
                        }).join('') || '<div class="patient-item">No patients found</div>';
                        if (resultEl) { resultEl.innerHTML = html; resultEl.style.display = 'block'; }
                        resultEl.querySelectorAll('.patient-item').forEach(function (el) {
                            if (el.dataset.id) {
                                el.addEventListener('click', function () {
                                    document.getElementById('appointment-patient-id').value = el.dataset.id;
                                    var sel = document.getElementById('appointment-patient-selected');
                                    if (sel) { sel.textContent = 'Patient: ' + el.dataset.name; sel.style.display = 'block'; }
                                    if (patientSearchEl) { patientSearchEl.style.display = 'none'; patientSearchEl.value = ''; }
                                    if (resultEl) resultEl.style.display = 'none';
                                });
                            }
                        });
                    });
            }, 300);
        });
    }

    var deptSelectEl = document.getElementById('appointment-department-select');
    if (deptSelectEl) {
        deptSelectEl.addEventListener('change', function () {
            var opt = this.options[this.selectedIndex];
            var hid = document.getElementById('appointment-hospital-id');
            if (hid) hid.value = opt ? (opt.dataset.hospitalId || '') : '';
        });
    }

    var dateEl = document.getElementById('appointment-date');
    if (dateEl) {
        dateEl.value = todayStr();
        dateEl.addEventListener('change', loadAndRender);
    }
    var deptEl = document.getElementById('appointment-department');
    if (deptEl) deptEl.addEventListener('change', loadAndRender);
    var refreshBtn = document.getElementById('btn-refresh-calendar');
    if (refreshBtn) refreshBtn.addEventListener('click', loadAndRender);

    var modalClose = document.getElementById('appointment-modal-close');
    if (modalClose) modalClose.addEventListener('click', closeAppointmentModal);
    var modalCancel = document.getElementById('appointment-modal-cancel');
    if (modalCancel) modalCancel.addEventListener('click', closeAppointmentModal);
    var modalSave = document.getElementById('appointment-modal-save');
    if (modalSave) modalSave.addEventListener('click', saveAppointment);

    var viewClose = document.getElementById('appointment-view-modal-close');
    if (viewClose) viewClose.addEventListener('click', closeViewModal);
    var viewReschedule = document.getElementById('appointment-view-reschedule');
    if (viewReschedule) {
        viewReschedule.addEventListener('click', function () {
            var content = document.getElementById('appointment-view-content');
            var apt = {};
            try { apt = JSON.parse(content.dataset.appointment || '{}'); } catch (e) {}
            closeViewModal();
            document.getElementById('appointment-id').value = apt.id || '';
            document.getElementById('appointment-hospital-id').value = apt.hospital || '';
            if (deptSelectEl) deptSelectEl.value = apt.department || '';
            document.getElementById('appointment-start').value = (apt.start_time || '').slice(0, 16);
            document.getElementById('appointment-end').value = (apt.end_time || '').slice(0, 16);
            document.getElementById('appointment-reason').value = apt.reason || '';
            document.getElementById('appointment-notes').value = apt.notes || '';
            document.getElementById('appointment-patient-id').value = apt.patient || '';
            document.getElementById('appointment-modal-title').textContent = 'Reschedule';
            document.getElementById('appointment-block-option').style.display = 'none';
            document.getElementById('appointment-btn-cancel').style.display = 'none';
            if (patientSearchEl) patientSearchEl.style.display = 'none';
            var sel = document.getElementById('appointment-patient-selected');
            if (sel) { sel.style.display = 'block'; sel.innerHTML = 'Patient: ' + (apt.patient_name || '-'); }
            document.getElementById('appointment-modal').style.display = 'flex';
        });
    }
    var viewCancelBtn = document.getElementById('appointment-view-cancel-btn');
    if (viewCancelBtn) {
        viewCancelBtn.addEventListener('click', function () {
            var content = document.getElementById('appointment-view-content');
            var id = content.dataset.appointmentId;
            if (id) cancelAppointment(id);
        });
    }

    loadAndRender();
});
