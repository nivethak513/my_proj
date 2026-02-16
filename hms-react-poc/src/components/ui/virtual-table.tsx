import React, { useRef, useState, useMemo } from "react";
import {
    flexRender,
    type Table as TanStackTable,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ArrowUp, ArrowDown, ArrowUpDown, MoreVertical, Search } from "lucide-react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const ROW_HEIGHT = 32;

function isInteractiveElement(target: HTMLElement | null) {
    if (!target) return false;
    return Boolean(
        target.closest(
            "button, a, input, select, textarea, [role='button'], [role='menuitem'], [role='checkbox'], [data-row-click-ignore='true']"
        )
    );
}

/* ───── Selection Checkbox ─────
   Master checkbox for select-all in header + per-row checkbox. */
export const SelectionHeader = ({ table }: { table: any }) => {
    const checked = table.getIsAllPageRowsSelected();
    const indeterminate = table.getIsSomePageRowsSelected();

    return (
        <div className="flex items-center justify-center">
            <input
                type="checkbox"
                checked={checked}
                ref={(el) => {
                    if (el) el.indeterminate = indeterminate && !checked;
                }}
                onChange={table.getToggleAllPageRowsSelectedHandler()}
                className="h-3.5 w-3.5 rounded border-gray-300 accent-primary cursor-pointer"
            />
        </div>
    );
};

export const SelectionCell = ({ row }: { row: any }) => {
    return (
        <div className="flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
            <input
                type="checkbox"
                checked={row.getIsSelected()}
                disabled={!row.getCanSelect()}
                onChange={row.getToggleSelectedHandler()}
                className="h-3.5 w-3.5 rounded border-gray-300 accent-primary cursor-pointer"
            />
        </div>
    );
};

/* ───── Sortable Header ─────
   Renders a clickable header that cycles through asc → desc → none.
   Works with any TanStack column that has sorting enabled. */
export const SortableHeader = ({
    label,
    column,
}: {
    label: string;
    column: any;
}) => {
    const sorted = column.getIsSorted();
    return (
        <button
            className="flex items-center gap-1 hover:text-foreground"
            onClick={() => column.toggleSorting()}
        >
            {label}
            {sorted === "asc" ? (
                <ArrowUp className="h-3 w-3" />
            ) : sorted === "desc" ? (
                <ArrowDown className="h-3 w-3" />
            ) : (
                <ArrowUpDown className="h-3 w-3 opacity-40" />
            )}
        </button>
    );
};

/* ───── Column Filter ─────
   Dropdown with text search + checkbox list of unique values for multi-select filtering. */
/** Format raw DB values for display: "life_threatening" → "Life Threatening" */
function formatFilterLabel(value: string): string {
    return value
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

const ColumnFilter = ({ column, table }: { column: any; table: TanStackTable<any> }) => {
    const [search, setSearch] = useState("");

    const filterValue = column.getFilterValue();
    const selectedValues: string[] = Array.isArray(filterValue) ? filterValue : [];
    const hasFilter = selectedValues.length > 0;

    const uniqueValues = useMemo(() => {
        const values = new Set<string>();
        table.getCoreRowModel().flatRows.forEach((row) => {
            const val = row.getValue(column.id);
            if (val !== null && val !== undefined && String(val) !== "") {
                values.add(String(val));
            }
        });
        return [...values].sort((a, b) => a.localeCompare(b));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [table.options.data, column.id]);

    const filteredValues = useMemo(() => {
        if (!search.trim()) return uniqueValues;
        const needle = search.trim().toLowerCase();
        return uniqueValues.filter((v) => v.toLowerCase().includes(needle));
    }, [uniqueValues, search]);

    const handleToggle = (value: string) => {
        const next = selectedValues.includes(value)
            ? selectedValues.filter((v) => v !== value)
            : [...selectedValues, value];
        column.setFilterValue(next.length > 0 ? next : undefined);
    };

    const handleSelectAll = () => {
        column.setFilterValue(filteredValues);
    };

    const handleClear = () => {
        column.setFilterValue(undefined);
        setSearch("");
    };

    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <button
                    className={cn(
                        "p-1 rounded hover:bg-[#e3f4f3] ml-auto mr-1 text-muted-foreground hover:text-primary",
                        hasFilter && "bg-primary/15 text-primary"
                    )}
                    onClick={(e) => e.stopPropagation()}
                >
                    <MoreVertical className="h-3 w-3" />
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
                align="end"
                className="w-52 p-0"
                onCloseAutoFocus={(e) => e.preventDefault()}
            >
                <div className="p-2" onClick={(e) => e.stopPropagation()}>
                    {/* Search */}
                    <div className="relative mb-2">
                        <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                        <Input
                            placeholder="search values..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="h-7 pl-7 text-[10px] bg-muted/40 border-input focus:border-primary/30 focus:ring-0"
                            autoFocus
                        />
                    </div>

                    {/* Select All / Clear */}
                    <div className="flex items-center justify-between px-1 mb-1">
                        <button
                            className="text-[10px] text-primary hover:underline"
                            onClick={handleSelectAll}
                        >
                            Select All
                        </button>
                        <button
                            className="text-[10px] text-muted-foreground hover:underline"
                            onClick={handleClear}
                        >
                            Clear
                        </button>
                    </div>

                    {/* Checkbox List */}
                    <div className="max-h-[200px] overflow-y-auto border rounded">
                        {filteredValues.map((value) => (
                            <label
                                key={value}
                                className="flex items-center gap-2 px-2 py-1 hover:bg-[#e3f4f3] hover:text-primary cursor-pointer text-[11px] transition-colors"
                            >
                                <input
                                    type="checkbox"
                                    checked={selectedValues.includes(value)}
                                    onChange={() => handleToggle(value)}
                                    className="h-3.5 w-3.5 rounded border-gray-300 accent-primary cursor-pointer"
                                />
                                <span className="truncate">{formatFilterLabel(value)}</span>
                            </label>
                        ))}
                        {filteredValues.length === 0 && (
                            <div className="px-2 py-3 text-center text-[10px] text-muted-foreground">
                                No values found
                            </div>
                        )}
                    </div>

                    {/* Count */}
                    <div className="px-1 pt-1.5 text-[10px] text-primary">
                        {filteredValues.length} items found
                    </div>
                </div>
            </DropdownMenuContent>
        </DropdownMenu>
    );
};

/* ───── Performant Column Sizing via CSS Variables ─────
   Instead of calling column.getSize() on every header/cell render,
   we compute all sizes once at the table root as CSS variables.
   Cells reference them via calc(var(--col-<id>-size) * 1px).
   This is the official TanStack performant resizing pattern. */
function useColumnSizeVars<T>(table: TanStackTable<T>) {
    return useMemo(() => {
        const headers = table.getFlatHeaders();
        const vars: Record<string, number> = {};
        for (let i = 0; i < headers.length; i++) {
            const header = headers[i]!;
            vars[`--header-${header.id}-size`] = header.getSize();
            vars[`--col-${header.column.id}-size`] = header.column.getSize();
        }
        return vars;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [table.getState().columnSizingInfo, table.getState().columnSizing]);
}

/* ───── Virtual Table ─────
   Generic virtualised table for large datasets.
   • Sticky header row
   • Fixed-height rows for smooth scrolling
   • Single-line truncated cell content
   • Performant column resizing via CSS variables (TanStack official pattern)
   • Memoized table body during resize for zero re-renders
   • 10-row overscan for scroll perf              */

interface VirtualTableProps<T> {
    table: TanStackTable<T>;
    columnCount: number;
    emptyMessage?: string;
    maxHeight?: string;
    minHeight?: string;
    onRowClick?: (row: T) => void;
    rowClassName?: (row: T) => string | undefined;
}

export function VirtualTable<T>({
    table,
    columnCount,
    emptyMessage = "No records found.",
    maxHeight = "calc(100vh - 320px)",
    minHeight,
    onRowClick,
    rowClassName,
}: VirtualTableProps<T>) {
    const parentRef = useRef<HTMLDivElement>(null);
    const { rows } = table.getRowModel();
    const columnSizeVars = useColumnSizeVars(table);
    const isResizing = table.getState().columnSizingInfo.isResizingColumn;

    const virtualizer = useVirtualizer({
        count: rows.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => ROW_HEIGHT,
        overscan: 10,
    });

    return (
        <div
            ref={parentRef}
            className="overflow-auto max-w-full"
            style={{ maxHeight: maxHeight === "100%" ? "100%" : `max(100px, ${maxHeight})`, ...(minHeight ? { minHeight } : {}), ...(maxHeight === "100%" ? { height: "100%" } : {}) }}
        >
            <Table
                noWrapper
                className="min-w-full border-separate border-spacing-0"
                style={{ ...columnSizeVars, width: table.getTotalSize(), tableLayout: "fixed" }}
            >
                <TableHeader className="sticky top-0 z-10 bg-[#f8f9fa]">
                    {table.getHeaderGroups().map((hg) => (
                        <TableRow key={hg.id} className="hover:bg-transparent">
                            {hg.headers.map((h) => (
                                <TableHead
                                    key={h.id}
                                    style={{ width: `calc(var(--header-${h.id}-size) * 1px)`, maxWidth: `calc(var(--header-${h.id}-size) * 1px)` }}
                                    className="text-[11px] font-semibold tracking-wider text-muted-foreground h-8 whitespace-nowrap bg-[#f8f9fa] border-y shadow-none group relative hover:bg-[#e3f4f3] transition-colors overflow-hidden"
                                >
                                    {!h.column.getCanSort() && !h.column.getCanFilter() ? (
                                        h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())
                                    ) : (
                                        <div className="flex items-center w-full">
                                            <div className="flex-1">
                                                {h.isPlaceholder
                                                    ? null
                                                    : flexRender(h.column.columnDef.header, h.getContext())}
                                            </div>
                                            {!h.isPlaceholder && h.column.getCanFilter() && (
                                                <ColumnFilter column={h.column} table={table} />
                                            )}
                                        </div>
                                    )}
                                    {h.column.getCanResize() && (
                                        <div
                                            onDoubleClick={() => h.column.resetSize()}
                                            onMouseDown={h.getResizeHandler()}
                                            onTouchStart={h.getResizeHandler()}
                                            className={cn(
                                                "absolute top-0 right-0 w-[4px] h-full cursor-col-resize select-none touch-none bg-transparent hover:bg-primary/30",
                                                h.column.getIsResizing() && "bg-primary/50"
                                            )}
                                        />
                                    )}
                                </TableHead>
                            ))}
                        </TableRow>
                    ))}
                </TableHeader>
                {/* Use memoized body during column resize to prevent expensive re-renders */}
                {isResizing ? (
                    <MemoizedVirtualBody
                        table={table}
                        rows={rows}
                        virtualizer={virtualizer}
                        columnCount={columnCount}
                        emptyMessage={emptyMessage}
                        onRowClick={onRowClick}
                        rowClassName={rowClassName}
                    />
                ) : (
                    <VirtualBody
                        table={table}
                        rows={rows}
                        virtualizer={virtualizer}
                        columnCount={columnCount}
                        emptyMessage={emptyMessage}
                        onRowClick={onRowClick}
                        rowClassName={rowClassName}
                    />
                )}
            </Table>
        </div>
    );
}

/* ───── Virtual Body (un-memoized) ───── */
interface VirtualBodyProps<T> {
    table: TanStackTable<T>;
    rows: ReturnType<TanStackTable<T>["getRowModel"]>["rows"];
    virtualizer: ReturnType<typeof useVirtualizer>;
    columnCount: number;
    emptyMessage: string;
    onRowClick?: (row: T) => void;
    rowClassName?: (row: T) => string | undefined;
}

function VirtualBody<T>({
    table,
    rows,
    virtualizer,
    columnCount,
    emptyMessage,
    onRowClick,
    rowClassName,
}: VirtualBodyProps<T>) {
    return (
        <TableBody>
            {rows.length === 0 ? (
                <TableRow>
                    <TableCell
                        colSpan={columnCount}
                        className="h-24 text-center text-muted-foreground"
                    >
                        {emptyMessage}
                    </TableCell>
                </TableRow>
            ) : (
                <>
                    {virtualizer.getVirtualItems().length > 0 && (
                        <tr style={{ height: virtualizer.getVirtualItems()[0]?.start ?? 0 }}>
                            {table.getVisibleFlatColumns().map((c) => (
                                <td key={c.id} style={{ padding: 0, height: 0, border: 0 }} />
                            ))}
                        </tr>
                    )}
                    {virtualizer.getVirtualItems().map((virtualRow) => {
                        const row = rows[virtualRow.index];
                        const original = row.original as T;
                        return (
                            <TableRow
                                key={row.id}
                                className={cn("cursor-pointer hover:bg-[#e3f4f3]", row.getIsSelected() && "bg-primary/10", rowClassName?.(original))}
                                style={{ height: ROW_HEIGHT }}
                                onClick={(e) => {
                                    if (isInteractiveElement(e.target as HTMLElement)) return;
                                    onRowClick?.(original);
                                }}
                            >
                                {row.getVisibleCells().map((cell) => (
                                    <TableCell
                                        key={cell.id}
                                        style={{ width: `calc(var(--col-${cell.column.id}-size) * 1px)`, maxWidth: `calc(var(--col-${cell.column.id}-size) * 1px)` }}
                                        className="h-8 text-[11px] whitespace-nowrap border-b overflow-hidden text-ellipsis"
                                    >
                                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                    </TableCell>
                                ))}
                            </TableRow>
                        );
                    })}
                    {virtualizer.getVirtualItems().length > 0 && (
                        <tr
                            style={{
                                height: virtualizer.getTotalSize() - (virtualizer.getVirtualItems().at(-1)?.end ?? 0),
                            }}
                        >
                            {table.getVisibleFlatColumns().map((c) => (
                                <td key={c.id} style={{ padding: 0, height: 0, border: 0 }} />
                            ))}
                        </tr>
                    )}
                </>
            )}
        </TableBody>
    );
}

/* ───── Memoized Virtual Body ─────
   Used during column resizing to prevent re-rendering all cells.
   Only re-renders when the underlying data changes. */
const MemoizedVirtualBody = React.memo(VirtualBody, (prev, next) =>
    prev.table.options.data === next.table.options.data
) as typeof VirtualBody;

export default VirtualTable;
