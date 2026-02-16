import { useState, useCallback, useEffect, useRef } from "react";
import type {
  SortingState,
  VisibilityState,
  ColumnOrderState,
  ColumnFiltersState,
  ColumnSizingState,
} from "@tanstack/react-table";

const STORAGE_PREFIX = "table-state-";

/**
 * Custom filter function supporting both text (string) and multi-select (string[]) values.
 * Registered as "multi" in filterFns and set as the default column filterFn.
 */
function multiValueFilter(row: any, columnId: string, filterValue: any): boolean {
  if (!filterValue) return true;
  if (Array.isArray(filterValue)) {
    if (filterValue.length === 0) return true;
    const cellValue = String(row.getValue(columnId) ?? "");
    return filterValue.includes(cellValue);
  }
  const cellValue = String(row.getValue(columnId) ?? "").toLowerCase();
  return cellValue.includes(String(filterValue).toLowerCase());
}
(multiValueFilter as any).autoRemove = (val: any) =>
  !val || (Array.isArray(val) && val.length === 0);
const DEBOUNCE_MS = 300;

interface PersistedTableState {
  sorting?: SortingState;
  columnVisibility?: VisibilityState;
  columnOrder?: ColumnOrderState;
  columnSizing?: ColumnSizingState;
}

function loadState(key: string): PersistedTableState {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return {};
    return JSON.parse(raw) as PersistedTableState;
  } catch {
    return {};
  }
}

function saveState(key: string, state: PersistedTableState) {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(state));
  } catch {
    // storage full or unavailable — silently ignore
  }
}

/**
 * Manages all TanStack Table state (sorting, visibility, order, sizing, filters)
 * with automatic localStorage persistence for sorting, visibility, order, and sizing.
 *
 * @param tableId - unique string per table (e.g. "patients", "visits", "billing-invoices")
 */
export function useTableState(tableId: string) {
  const persisted = useRef(loadState(tableId)).current;

  const [sorting, setSorting] = useState<SortingState>(persisted.sorting ?? []);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(persisted.columnVisibility ?? {});
  const [columnOrder, setColumnOrder] = useState<ColumnOrderState>(persisted.columnOrder ?? []);
  const [columnSizing, setColumnSizing] = useState<ColumnSizingState>(persisted.columnSizing ?? {});
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});

  // Debounced persistence
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persist = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      saveState(tableId, { sorting, columnVisibility, columnOrder, columnSizing });
    }, DEBOUNCE_MS);
  }, [tableId, sorting, columnVisibility, columnOrder, columnSizing]);

  useEffect(() => {
    persist();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [persist]);

  return {
    // State values
    sorting,
    columnFilters,
    globalFilter,
    columnVisibility,
    columnOrder,
    columnSizing,
    rowSelection,
    // Setters
    setSorting,
    setColumnFilters,
    setGlobalFilter,
    setColumnVisibility,
    setColumnOrder,
    setColumnSizing,
    setRowSelection,
    // Pre-built state object for useReactTable
    tableState: {
      sorting,
      columnFilters,
      globalFilter,
      columnVisibility,
      columnOrder,
      columnSizing,
      rowSelection,
    },
    // Pre-built handlers for useReactTable
    tableHandlers: {
      onSortingChange: setSorting,
      onColumnFiltersChange: setColumnFilters,
      onGlobalFilterChange: setGlobalFilter,
      onColumnVisibilityChange: setColumnVisibility,
      onColumnOrderChange: setColumnOrder,
      onColumnSizingChange: setColumnSizing,
      onRowSelectionChange: setRowSelection,
      filterFns: { multi: multiValueFilter } as any,
      defaultColumn: { filterFn: "multi" as any },
    },
  };
}
