import { createColumnHelper } from "@tanstack/react-table";
import { Eye, MoreHorizontal, ArrowRightLeft, LogOut } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SortableHeader } from "@/components/ui/virtual-table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { Visit } from "@/hooks/useVisits";

export const visitTypeStyles: Record<string, string> = {
    opd: "status-badge-info", ipd: "status-badge-success",
    emergency: "status-badge-critical", day_care: "status-badge-warning",
};

export const statusStyles: Record<string, string> = {
    open: "status-badge-info", in_progress: "status-badge-warning",
    completed: "status-badge-success", closed: "bg-muted text-muted-foreground border-border",
    cancelled: "status-badge-critical",
};

const columnHelper = createColumnHelper<Visit>();

export const getVisitColumns = (
    onView: (visit: Visit) => void,
    onTransfer: (visit: Visit) => void,
    onDischarge: (visit: Visit) => void,
    formatDate: (d: any) => string,
    formatDateTime: (d: any) => string,
    resolve?: (id: string | null | undefined) => string,
) => [
        columnHelper.accessor("visit_number", { header: ({ column }) => <SortableHeader label="Visit #" column={column} />, cell: (info) => <span className="font-mono text-[11px] font-medium text-primary">{info.getValue()}</span> }),
        columnHelper.accessor("mrn", {
            header: ({ column }) => <SortableHeader label="MRN" column={column} />,
            cell: (info) => (
                <button onClick={() => onView(info.row.original)} className="font-mono text-[11px] text-primary hover:underline underline-offset-2 text-left cursor-pointer">{info.getValue()}</button>
            ),
        }),
        columnHelper.accessor("patient_name", {
            header: ({ column }) => <SortableHeader label="Patient" column={column} />,
            cell: (info) => <span className="font-bold text-[11px]">{info.getValue()}</span>,
        }),
        columnHelper.accessor("visit_type", { header: ({ column }) => <SortableHeader label="Type" column={column} />, cell: (info) => <Badge variant="outline" size="xs" className={`uppercase ${visitTypeStyles[info.getValue()]}`}>{info.getValue().replace("_", " ")}</Badge> }),
        columnHelper.accessor("status", { header: ({ column }) => <SortableHeader label="Status" column={column} />, cell: (info) => <Badge variant="outline" size="xs" className={`capitalize ${statusStyles[info.getValue()]}`}>{info.getValue().replace("_", " ")}</Badge> }),
        columnHelper.accessor("department", { header: ({ column }) => <SortableHeader label="Department" column={column} /> }),
        columnHelper.accessor("doctor", { header: ({ column }) => <SortableHeader label="Attending Doctor" column={column} />, cell: (info) => <span className="text-[11px] font-medium">{info.getValue()}</span> }),
        columnHelper.accessor("ward", { header: ({ column }) => <SortableHeader label="Ward" column={column} />, cell: (info) => <span className="text-[11px]">{info.getValue() || "-"}</span> }),
        columnHelper.accessor("bed", { header: ({ column }) => <SortableHeader label="Bed" column={column} />, cell: (info) => <span className="font-mono text-[11px]">{info.getValue() || "-"}</span> }),
        columnHelper.accessor("visit_date", { header: ({ column }) => <SortableHeader label="Date" column={column} />, cell: (info) => <span className="text-[11px] ">{formatDate(info.getValue())}</span> }),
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
        columnHelper.display({
            id: "actions",
            cell: (info) => (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem className="gap-2 text-[11px]" onClick={() => onView(info.row.original)}><Eye className="h-3.5 w-3.5" /> View Visit</DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 text-[11px]" onClick={() => onTransfer(info.row.original)}><ArrowRightLeft className="h-3.5 w-3.5" /> Transfer</DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 text-[11px]" onClick={() => onDischarge(info.row.original)}><LogOut className="h-3.5 w-3.5" /> Discharge</DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ),
        }),
    ];
