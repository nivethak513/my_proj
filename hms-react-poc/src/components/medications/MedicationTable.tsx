import { createColumnHelper } from "@tanstack/react-table";
import { Eye, MoreHorizontal, CheckCircle, AlertTriangle, Pill } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SortableHeader } from "@/components/ui/virtual-table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { MedOrder } from "@/hooks/useMedications";

export const statusStyles: Record<string, string> = { draft: "bg-muted text-muted-foreground border-border", ordered: "status-badge-info", verified: "status-badge-success", dispensed: "status-badge-info", administered: "status-badge-success", completed: "bg-muted text-muted-foreground border-border", discontinued: "status-badge-critical", held: "status-badge-warning" };
export const priorityStyles: Record<string, string> = { routine: "status-badge-info", urgent: "status-badge-warning", stat: "status-badge-critical" };
export const marStatusStyles: Record<string, string> = { given: "status-badge-success", held: "status-badge-warning", scheduled: "status-badge-info", refused: "status-badge-critical", not_given: "status-badge-critical" };

const columnHelper = createColumnHelper<MedOrder>();

export const getMedColumns = (
    onVerify: (id: string) => void,
    onAdminister: (id: string) => void,
    formatDateTime: (d: any) => string,
    onViewRecord?: (order: MedOrder) => void,
    resolve?: (id: string | null | undefined) => string,
) => [
        columnHelper.accessor("order_number", { header: ({ column }) => <SortableHeader label="Order #" column={column} />, cell: (info) => <span className="font-mono text-[11px] font-bold text-primary">{info.getValue()}</span> }),
        columnHelper.accessor("mrn", {
            header: ({ column }) => <SortableHeader label="MRN" column={column} />,
            cell: (info) => (
                <button onClick={() => onViewRecord?.(info.row.original)} className="font-mono text-[11px] text-primary hover:underline underline-offset-2 text-left cursor-pointer">{info.getValue()}</button>
            ),
        }),
        columnHelper.accessor("patient_name", { header: ({ column }) => <SortableHeader label="Patient" column={column} />, cell: (info) => <span className="font-bold text-[11px]">{info.getValue()}</span> }),
        columnHelper.accessor("medication", { header: ({ column }) => <SortableHeader label="Medication" column={column} />, cell: (info) => <span className="font-bold">{info.getValue()}</span> }),
        columnHelper.accessor("dose", { header: ({ column }) => <SortableHeader label="Dose" column={column} /> }),
        columnHelper.accessor("route", { header: ({ column }) => <SortableHeader label="Route" column={column} /> }),
        columnHelper.accessor("frequency", { header: ({ column }) => <SortableHeader label="Frequency" column={column} /> }),
        columnHelper.accessor("priority", { header: ({ column }) => <SortableHeader label="Priority" column={column} />, cell: (info) => <Badge variant="outline" size="xs" className={`uppercase ${priorityStyles[info.getValue()]}`}>{info.getValue()}</Badge> }),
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
        columnHelper.display({ id: "checks", header: "Safety", cell: (info) => (<div className="flex items-center gap-1">{info.row.original.allergy_checked ? <CheckCircle className="h-3.5 w-3.5 text-[hsl(var(--status-success))]" /> : <AlertTriangle className="h-3.5 w-3.5 text-[hsl(var(--status-critical))]" />}{info.row.original.interaction_checked ? <CheckCircle className="h-3.5 w-3.5 text-[hsl(var(--status-success))]" /> : <AlertTriangle className="h-3.5 w-3.5 text-[hsl(var(--status-warning))]" />}</div>) }),
        columnHelper.display({ id: "actions", cell: (info) => (<DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem className="gap-2 text-[11px]"><Eye className="h-3.5 w-3.5" /> View</DropdownMenuItem><DropdownMenuItem className="gap-2 text-[11px]" onClick={() => onVerify(info.row.original.id)}><CheckCircle className="h-3.5 w-3.5" /> Verify</DropdownMenuItem><DropdownMenuItem className="gap-2 text-[11px]" onClick={() => onAdminister(info.row.original.id)}><Pill className="h-3.5 w-3.5" /> Administer</DropdownMenuItem></DropdownMenuContent></DropdownMenu>) }),
    ];
