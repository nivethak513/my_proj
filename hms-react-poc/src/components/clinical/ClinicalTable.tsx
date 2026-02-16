import { createColumnHelper } from "@tanstack/react-table";
import { Eye, Edit, MoreHorizontal } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SortableHeader } from "@/components/ui/virtual-table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { ClinicalNote } from "@/hooks/useClinical";

export const noteTypeStyles: Record<string, string> = { soap: "status-badge-info", progress: "status-badge-success", admission: "status-badge-warning", discharge: "bg-muted text-muted-foreground border-border", consultation: "status-badge-info", procedure: "status-badge-warning", nursing: "status-badge-success" };
export const statusStyles: Record<string, string> = { draft: "status-badge-warning", signed: "status-badge-success", cosigned: "status-badge-info", amended: "status-badge-critical" };
export const severityStyles: Record<string, string> = { mild: "status-badge-info", moderate: "status-badge-warning", severe: "status-badge-critical", life_threatening: "bg-[hsl(var(--status-critical))] text-[hsl(var(--status-critical-foreground))] border-transparent" };

const columnHelper = createColumnHelper<ClinicalNote>();

export const getClinicalColumns = (
    onSign: (id: string) => void,
    formatDateTime: (d: any) => string,
    onViewRecord?: (note: ClinicalNote) => void,
    resolve?: (id: string | null | undefined) => string,
) => [
        columnHelper.accessor("note_date", { header: ({ column }) => <SortableHeader label="Date/Time" column={column} />, cell: (info) => <span className="text-[11px] font-mono">{formatDateTime(info.getValue())}</span> }),
        columnHelper.accessor("mrn", {
            header: ({ column }) => <SortableHeader label="MRN" column={column} />,
            cell: (info) => (
                <button onClick={() => onViewRecord?.(info.row.original)} className="font-mono text-[11px] text-primary hover:underline underline-offset-2 text-left cursor-pointer">{info.getValue()}</button>
            ),
        }),
        columnHelper.accessor("patient_name", {
            header: ({ column }) => <SortableHeader label="Patient" column={column} />,
            cell: (info) => <span className="font-bold text-[11px]">{info.getValue()}</span>,
        }),
        columnHelper.accessor("note_type", { header: ({ column }) => <SortableHeader label="Type" column={column} />, cell: (info) => <Badge variant="outline" size="xs" className={`uppercase ${noteTypeStyles[info.getValue()]}`}>{info.getValue()}</Badge> }),
        columnHelper.accessor("title", { header: ({ column }) => <SortableHeader label="Title" column={column} />, cell: (info) => <span className="font-bold text-[11px]">{info.getValue()}</span> }),
        columnHelper.accessor("author", { header: ({ column }) => <SortableHeader label="Author" column={column} />, cell: (info) => (<div className="leading-tight"><div className="text-[11px] font-medium">{info.getValue()}</div><div className="text-[11px] text-muted-foreground">{info.row.original.author_role}</div></div>) }),
        columnHelper.accessor("department", { header: ({ column }) => <SortableHeader label="Dept" column={column} /> }),
        columnHelper.accessor("status", { header: ({ column }) => <SortableHeader label="Status" column={column} />, cell: (info) => <Badge variant="outline" size="xs" className={`capitalize ${statusStyles[info.getValue()]}`}>{info.getValue()}</Badge> }),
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
                        <DropdownMenuItem className="gap-2 text-[11px]"><Eye className="h-3.5 w-3.5" /> View Note</DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 text-[11px]" onClick={() => onSign(info.row.original.id)}><Edit className="h-3.5 w-3.5" /> Sign</DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ),
        }),
    ];
