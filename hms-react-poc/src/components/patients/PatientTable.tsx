import { createColumnHelper } from "@tanstack/react-table";
import { Eye, Edit, MoreHorizontal, Barcode } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SortableHeader } from "@/components/ui/virtual-table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { Patient } from "@/hooks/usePatients";

export const statusStyles: Record<string, string> = {
    active: "status-badge-success",
    inactive: "status-badge-warning",
    deceased: "status-badge-critical",
};

const columnHelper = createColumnHelper<Patient>();

export const getPatientColumns = (
    onView: (patient: Patient) => void,
    onEdit: (patient: Patient) => void,
    formatDate: (d: any) => string,
    formatDateTime: (d: any) => string,
    resolve?: (id: string | null | undefined) => string,
) => [
        columnHelper.accessor("mrn", {
            header: ({ column }) => <SortableHeader label="MRN" column={column} />,
            cell: (info) => (
                <button
                    onClick={() => onView(info.row.original)}
                    className="font-mono text-[11px] text-primary hover:underline underline-offset-2 text-left cursor-pointer"
                >
                    {info.getValue()}
                </button>
            ),
        }),
        columnHelper.accessor("barcode", {
            id: "barcode",
            header: ({ column }) => <SortableHeader label="Barcode" column={column} />,
            cell: (info) => (
                <div className="flex items-center gap-1">
                    <Barcode className="h-4 w-4 text-muted-foreground" />
                    <span className="font-mono text-[10px] text-muted-foreground">{info.getValue() || "-"}</span>
                </div>
            ),
        }),
        columnHelper.accessor("full_name", {
            header: ({ column }) => <SortableHeader label="Full Name" column={column} />,
            cell: (info) => <span className="text-[11px] text-foreground">{info.getValue()}</span>,
        }),
        columnHelper.accessor("date_of_birth", {
            header: ({ column }) => <SortableHeader label="DOB" column={column} />,
            cell: (info) => <span className="text-[11px] text-foreground">{formatDate(info.getValue())}</span>,
        }),
        columnHelper.accessor("age", {
            header: ({ column }) => <SortableHeader label="Age" column={column} />,
            cell: (info) => <span className="text-[11px] text-foreground">{info.getValue()}</span>,
        }),
        columnHelper.accessor("gender", {
            header: ({ column }) => <SortableHeader label="Gender" column={column} />,
            cell: (info) => <span className="text-[11px] text-foreground">{info.getValue()}</span>,
        }),
        columnHelper.accessor("blood_group", {
            header: ({ column }) => <SortableHeader label="Blood" column={column} />,
            cell: (info) => <span className="text-[11px] text-foreground">{info.getValue() || "-"}</span>,
        }),
        columnHelper.accessor("phone", {
            header: ({ column }) => <SortableHeader label="Phone" column={column} />,
            cell: (info) => <span className="font-mono text-[11px] text-foreground">{info.getValue()}</span>,
        }),
        columnHelper.accessor("email", {
            header: ({ column }) => <SortableHeader label="Email" column={column} />,
            cell: (info) => <span className="text-[11px] text-foreground">{info.getValue() || "-"}</span>,
        }),
        columnHelper.accessor("insurance_id", {
            header: ({ column }) => <SortableHeader label="Insurance ID" column={column} />,
            cell: (info) => <span className="text-[11px] font-mono text-foreground">{info.getValue() || "-"}</span>,
        }),
        columnHelper.accessor("emergency_contact", {
            header: ({ column }) => <SortableHeader label="Emergency" column={column} />,
            cell: (info) => <span className="text-[11px] font-mono text-foreground">{info.getValue() || "-"}</span>,
        }),
        columnHelper.accessor("address", {
            header: ({ column }) => <SortableHeader label="Address" column={column} />,
            cell: (info) => <span className="text-[11px] text-foreground truncate max-w-[150px]">{info.getValue() || "-"}</span>,
        }),
        columnHelper.accessor("department", {
            header: ({ column }) => <SortableHeader label="Department" column={column} />,
            cell: (info) => <span className="text-[11px] text-foreground">{info.getValue()}</span>,
        }),
        columnHelper.accessor("status", {
            header: ({ column }) => <SortableHeader label="Status" column={column} />,
            cell: (info) => (
                <Badge variant="outline" size="xs" className={`capitalize ${statusStyles[info.getValue()]}`}>
                    {info.getValue()}
                </Badge>
            ),
        }),
        columnHelper.accessor("last_visit", {
            header: ({ column }) => <SortableHeader label="Last Visit" column={column} />,
            cell: (info) => <span className="text-[11px] text-foreground">{formatDate(info.getValue())}</span>,
        }),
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
                        <DropdownMenuItem className="gap-2 text-[11px]" onClick={() => onView(info.row.original)}><Eye className="h-3.5 w-3.5" /> View Profile</DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 text-[11px]" onClick={() => onEdit(info.row.original)}><Edit className="h-3.5 w-3.5" /> Edit</DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ),
        }),
    ];
