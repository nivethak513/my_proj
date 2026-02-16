import { createColumnHelper } from "@tanstack/react-table";
import { Eye, MoreHorizontal, CheckCircle, AlertTriangle, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SortableHeader } from "@/components/ui/virtual-table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { LabOrder } from "@/hooks/useLaboratory";

export const statusStyles: Record<string, string> = { ordered: "status-badge-info", collected: "status-badge-warning", in_progress: "status-badge-warning", completed: "status-badge-success", verified: "status-badge-success", cancelled: "status-badge-critical" };

const columnHelper = createColumnHelper<LabOrder>();

export const getLabColumns = (
    onVerify: (id: string) => void,
    formatDateTime: (d: any) => string,
    onViewRecord?: (order: LabOrder) => void,
    onOrderClick?: (order: LabOrder) => void,
    resolve?: (id: string | null | undefined) => string,
) => [
        columnHelper.accessor("order_number", { header: ({ column }) => <SortableHeader label="Order #" column={column} />, cell: (info) => <button onClick={() => onOrderClick?.(info.row.original)} className="font-mono text-[11px] font-medium text-primary hover:underline underline-offset-2 text-left cursor-pointer">{info.getValue()}</button> }),
        columnHelper.accessor("mrn", {
            header: ({ column }) => <SortableHeader label="MRN" column={column} />,
            cell: (info) => (
                <button onClick={() => onViewRecord?.(info.row.original)} className="font-mono text-[11px] text-primary hover:underline underline-offset-2 text-left cursor-pointer">{info.getValue()}</button>
            ),
        }),
        columnHelper.accessor("patient_name", { header: ({ column }) => <SortableHeader label="Patient" column={column} />, cell: (info) => <span className="font-bold text-[11px]">{info.getValue()}</span> }),
        columnHelper.accessor("test_name", { header: ({ column }) => <SortableHeader label="Test" column={column} />, cell: (info) => <span className="font-bold text-[11px]">{info.getValue()}</span> }),
        columnHelper.accessor("sample_id", { header: ({ column }) => <SortableHeader label="Sample" column={column} />, cell: (info) => <Badge variant="secondary" className="text-[10px]">{info.getValue() || "-"}</Badge> }),
        columnHelper.accessor("priority", { header: ({ column }) => <SortableHeader label="Priority" column={column} />, cell: (info) => <Badge variant="outline" className={`text-[10px] uppercase ${info.getValue() === "stat" ? "status-badge-critical" : info.getValue() === "urgent" ? "status-badge-warning" : "status-badge-info"}`}>{info.getValue()}</Badge> }),
        columnHelper.accessor("status", { header: ({ column }) => <SortableHeader label="Status" column={column} />, cell: (info) => <Badge variant="outline" className={`text-[10px] capitalize ${statusStyles[info.getValue()]}`}>{info.getValue().replace("_", " ")}</Badge> }),
        columnHelper.accessor("ordered_at", { header: ({ column }) => <SortableHeader label="Ordered" column={column} />, cell: (info) => <span className="text-[11px] font-mono">{formatDateTime(info.getValue())}</span> }),
        columnHelper.accessor("created_at", {
            header: ({ column }) => <SortableHeader label="Created At" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{formatDateTime(info.getValue())}</span>,
        }),
        columnHelper.accessor("created_by", {
            header: ({ column }) => <SortableHeader label="Created By" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{resolve ? resolve(info.getValue()) : (info.getValue() || "-")}</span>,
        }),
        columnHelper.accessor("updated_at", {
            header: ({ column }) => <SortableHeader label="Updated At" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{formatDateTime(info.getValue())}</span>,
        }),
        columnHelper.accessor("modified_by", {
            header: ({ column }) => <SortableHeader label="Modified By" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{resolve ? resolve(info.getValue()) : (info.getValue() || "-")}</span>,
        }),
        columnHelper.display({ id: "critical", header: "Alert", cell: (info) => info.row.original.is_critical ? <AlertTriangle className="h-4 w-4 text-[hsl(var(--status-critical))] animate-pulse-soft" /> : null }),
        columnHelper.display({ id: "actions", cell: (info) => (<DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem className="gap-2 text-[11px]"><Eye className="h-3.5 w-3.5" /> View Results</DropdownMenuItem><DropdownMenuItem className="gap-2 text-[11px]" onClick={() => onVerify(info.row.original.id)}><CheckCircle className="h-3.5 w-3.5" /> Verify</DropdownMenuItem></DropdownMenuContent></DropdownMenu>) }),
    ];
