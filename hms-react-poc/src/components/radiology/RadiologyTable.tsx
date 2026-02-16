import { createColumnHelper } from "@tanstack/react-table";
import { Eye, MoreHorizontal, AlertTriangle, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SortableHeader } from "@/components/ui/virtual-table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { RadOrder } from "@/hooks/useRadiology";

export const statusStyles: Record<string, string> = { ordered: "status-badge-info", scheduled: "status-badge-warning", in_progress: "status-badge-warning", completed: "status-badge-info", reported: "status-badge-success", verified: "status-badge-success", final: "status-badge-success", cancelled: "status-badge-critical" };
export const priorityStyles: Record<string, string> = { routine: "status-badge-info", urgent: "status-badge-warning", stat: "status-badge-critical" };

const columnHelper = createColumnHelper<RadOrder>();

export const getRadColumns = (
    onMarkReported: (id: string) => void,
    formatDateTime: (d: any) => string,
    onViewRecord?: (order: RadOrder) => void,
    resolve?: (id: string | null | undefined) => string,
) => [
        columnHelper.accessor("order_number", { header: ({ column }) => <SortableHeader label="Order #" column={column} />, cell: (info) => <span className="font-mono text-[11px] font-medium text-primary">{info.getValue()}</span> }),
        columnHelper.accessor("mrn", {
            header: ({ column }) => <SortableHeader label="MRN" column={column} />,
            cell: (info) => (
                <button onClick={() => onViewRecord?.(info.row.original)} className="font-mono text-[11px] text-primary hover:underline underline-offset-2 text-left cursor-pointer">{info.getValue()}</button>
            ),
        }),
        columnHelper.accessor("patient_name", { header: ({ column }) => <SortableHeader label="Patient" column={column} />, cell: (info) => <span className="font-bold text-[11px]">{info.getValue()}</span> }),
        columnHelper.accessor("procedure_name", { header: ({ column }) => <SortableHeader label="Procedure" column={column} />, cell: (info) => <span className="font-bold text-[11px]">{info.getValue()}</span> }),
        columnHelper.accessor("modality", { header: ({ column }) => <SortableHeader label="Modality" column={column} />, cell: (info) => <Badge variant="secondary" className="text-[10px]">{info.getValue()}</Badge> }),
        columnHelper.accessor("body_part", { header: ({ column }) => <SortableHeader label="Body Part" column={column} /> }),
        columnHelper.accessor("priority", { header: ({ column }) => <SortableHeader label="Priority" column={column} />, cell: (info) => <Badge variant="outline" className={`text-[10px] uppercase ${priorityStyles[info.getValue()]}`}>{info.getValue()}</Badge> }),
        columnHelper.accessor("status", { header: ({ column }) => <SortableHeader label="Status" column={column} />, cell: (info) => <Badge variant="outline" className={`text-[10px] capitalize ${statusStyles[info.getValue()]}`}>{info.getValue().replace("_", " ")}</Badge> }),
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
        columnHelper.accessor("scheduled_date", { header: ({ column }) => <SortableHeader label="Scheduled" column={column} />, cell: (info) => <span className="text-[11px] font-mono">{formatDateTime(info.getValue())}</span> }),
        columnHelper.display({ id: "critical", header: "Alert", cell: (info) => info.row.original.has_critical_finding ? <AlertTriangle className="h-4 w-4 text-[hsl(var(--status-critical))] animate-pulse-soft" /> : null }),
        columnHelper.display({ id: "actions", cell: (info) => (<DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem className="gap-2 text-[11px]"><Eye className="h-3.5 w-3.5" /> View</DropdownMenuItem><DropdownMenuItem className="gap-2 text-[11px]" onClick={() => onMarkReported(info.row.original.id)}><FileText className="h-3.5 w-3.5" /> Mark Reported</DropdownMenuItem></DropdownMenuContent></DropdownMenu>) }),
    ];
