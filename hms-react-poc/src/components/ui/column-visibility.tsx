import { useState, useRef, useEffect, useCallback } from "react";
import { type Table as TanStackTable } from "@tanstack/react-table";
import { Columns3, GripVertical, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

/* ───── Column Visibility & Order ─────
   A compact popover-style dropdown that lets users toggle column visibility
   and reorder columns via live-feedback drag-and-drop. 
   Uses native HTML checkboxes — no shadcn UI dependencies. */

interface ColumnVisibilityProps<T> {
    table: TanStackTable<T>;
}

export function ColumnVisibility<T>({ table }: ColumnVisibilityProps<T>) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const [dragIdx, setDragIdx] = useState<number | null>(null);

    // Close on outside click
    useEffect(() => {
        if (!open) return;
        const handler = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, [open]);

    const allColumns = table.getAllLeafColumns();
    const toggleableColumns = allColumns.filter((c) => c.getCanHide());

    const allVisible = toggleableColumns.every((c) => c.getIsVisible());
    const someVisible = toggleableColumns.some((c) => c.getIsVisible()) && !allVisible;

    const handleSelectAll = () => {
        toggleableColumns.forEach((c) => c.toggleVisibility(!allVisible));
    };

    const handleClear = () => {
        toggleableColumns.forEach((c) => c.toggleVisibility(false));
    };

    const handleReset = () => {
        table.resetColumnVisibility();
        table.resetColumnOrder();
    };

    // Live dragging reorder
    const handleDragStart = (idx: number) => {
        setDragIdx(idx);
    };

    const handleDragOver = (e: React.DragEvent, overIdx: number) => {
        e.preventDefault();
        if (dragIdx === null || dragIdx === overIdx) return;

        const currentOrder = table.getState().columnOrder.length
            ? [...table.getState().columnOrder]
            : allColumns.map((c) => c.id);

        // Swap columns in real-time
        const [moved] = currentOrder.splice(dragIdx, 1);
        currentOrder.splice(overIdx, 0, moved);

        table.setColumnOrder(currentOrder);
        setDragIdx(overIdx); // Keep track of current dragged item's new position
    };

    const handleDragEnd = () => {
        setDragIdx(null);
    };

    // Get columns in current order
    const orderedColumns = (() => {
        const order = table.getState().columnOrder;
        if (order.length) {
            return order
                .map((id) => allColumns.find((c) => c.id === id))
                .filter(Boolean) as typeof allColumns;
        }
        return allColumns;
    })();

    const visibleCols = orderedColumns.filter((c) => c.getIsVisible() && c.getCanHide());
    const hiddenCols = orderedColumns.filter((c) => !c.getIsVisible() && c.getCanHide());

    return (
        <div className="relative" ref={ref}>
            <button
                type="button"
                className={cn(
                    "inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md border text-[11px] font-semibold",
                    open
                        ? "border-primary text-primary bg-[#e3f4f3]"
                        : "border-input bg-background/50 text-foreground hover:bg-[#e3f4f3]"
                )}
                onClick={() => setOpen(!open)}
            >
                <Columns3 className="h-3.5 w-3.5" />
                Columns
            </button>

            {open && (
                <div className="absolute right-0 top-full mt-1.5 z-50 w-[240px] rounded-lg border bg-popover shadow-xl animate-in fade-in-0 zoom-in-95 slide-in-from-top-2 duration-200">
                    {/* Header */}
                    <div className="px-3 py-2 flex items-center justify-between border-b bg-muted/20 rounded-t-lg">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Visibility & Order</span>
                        <button
                            type="button"
                            className="text-[10px] font-medium text-primary hover:underline flex items-center gap-1"
                            onClick={handleReset}
                        >
                            <RotateCcw className="h-2.5 w-2.5" />
                            Reset
                        </button>
                    </div>

                    {/* Select All / Clear row */}
                    <div className="flex items-center justify-between px-3 py-1.5 border-b bg-background">
                        <label className="flex items-center gap-2 text-[11px] font-medium cursor-pointer hover:text-primary">
                            <input
                                type="checkbox"
                                checked={allVisible}
                                ref={(el) => { if (el) el.indeterminate = someVisible; }}
                                onChange={handleSelectAll}
                                className="accent-primary h-3.5 w-3.5 cursor-pointer"
                            />
                            Select All
                        </label>
                        <button
                            type="button"
                            className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
                            onClick={handleClear}
                        >
                            Clear
                        </button>
                    </div>

                    {/* Scrollable list */}
                    <div className="max-h-[300px] overflow-y-auto overflow-x-hidden">
                        {/* Shown section */}
                        {visibleCols.length > 0 && (
                            <>
                                <div className="px-3 py-1 bg-muted/40 border-y-[0.5px]">
                                    <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-widest">Shown</span>
                                </div>
                                {visibleCols.map((col) => {
                                    const globalIdx = orderedColumns.indexOf(col);
                                    return (
                                        <ColumnRow
                                            key={col.id}
                                            col={col}
                                            idx={globalIdx}
                                            isDragging={dragIdx === globalIdx}
                                            onDragStart={handleDragStart}
                                            onDragOver={handleDragOver}
                                            onDragEnd={handleDragEnd}
                                        />
                                    );
                                })}
                            </>
                        )}

                        {/* Hidden section */}
                        {hiddenCols.length > 0 && (
                            <>
                                <div className="px-3 py-1 bg-muted/40 border-y-[0.5px]">
                                    <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-widest">Hidden</span>
                                </div>
                                {hiddenCols.map((col) => {
                                    const globalIdx = orderedColumns.indexOf(col);
                                    return (
                                        <ColumnRow
                                            key={col.id}
                                            col={col}
                                            idx={globalIdx}
                                            isDragging={dragIdx === globalIdx}
                                            onDragStart={handleDragStart}
                                            onDragOver={handleDragOver}
                                            onDragEnd={handleDragEnd}
                                        />
                                    );
                                })}
                            </>
                        )}
                    </div>

                    {/* Footer help */}
                    <div className="border-t px-3 py-1.5 bg-muted/10 rounded-b-lg">
                        <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground italic">
                            <GripVertical className="h-3 w-3" />
                            <span>Drag handle to reorder columns</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

/* ───── Column Row ───── */
function ColumnRow({
    col,
    idx,
    isDragging,
    onDragStart,
    onDragOver,
    onDragEnd,
}: {
    col: any;
    idx: number;
    isDragging: boolean;
    onDragStart: (idx: number) => void;
    onDragOver: (e: React.DragEvent, idx: number) => void;
    onDragEnd: () => void;
}) {
    const isVisible = col.getIsVisible();
    const label = typeof col.columnDef.header === "string"
        ? col.columnDef.header
        : col.id.replace(/_/g, " ").replace(/\b\w/g, (l: string) => l.toUpperCase());

    return (
        <div
            draggable
            onDragStart={() => onDragStart(idx)}
            onDragOver={(e) => onDragOver(e, idx)}
            onDragEnd={onDragEnd}
            className={cn(
                "flex items-center gap-1.5 px-2 py-0 group border-y border-transparent bg-background",
                isDragging && "opacity-20 scale-[0.98] bg-primary/5",
                !isDragging && "hover:bg-[#e3f4f3]"
            )}
        >
            <GripVertical className="h-3.5 w-3.5 text-muted-foreground/30 cursor-grab active:cursor-grabbing group-hover:text-muted-foreground/60 shrink-0" />
            <label className="flex items-center gap-2 flex-1 min-w-0 cursor-pointer py-0.5">
                <input
                    type="checkbox"
                    checked={isVisible}
                    onChange={() => col.toggleVisibility(!isVisible)}
                    className="accent-primary h-3.5 w-3.5 cursor-pointer shrink-0"
                />
                <span className="text-[11px] font-medium truncate group-hover:text-primary">
                    {label}
                </span>
            </label>
        </div>
    );
}

export default ColumnVisibility;
