import { createColumnHelper } from "@tanstack/react-table";
import { Eye, MoreHorizontal, Key, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SortableHeader } from "@/components/ui/virtual-table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { UserRecord } from "@/hooks/useUsersTable";

export const roleStyles: Record<string, string> = { doctor: "status-badge-info", nurse: "status-badge-success", lab_technician: "status-badge-warning", radiologist: "status-badge-info", pharmacist: "status-badge-success", billing: "status-badge-warning", receptionist: "bg-muted text-muted-foreground border-border", admin: "status-badge-critical", super_admin: "bg-[hsl(var(--status-critical))] text-[hsl(var(--status-critical-foreground))] border-transparent" };
export const modules = ["Patients", "Visits", "Clinical", "Medications", "Laboratory", "Radiology", "Billing", "Queue", "Users", "Settings", "Audit"];
export const roles = ["Doctor", "Nurse", "Lab Tech", "Radiologist", "Pharmacist", "Billing", "Receptionist", "Admin"];

const columnHelper = createColumnHelper<UserRecord>();

export const getUserColumns = (
    onToggleActive: (user: UserRecord) => void,
    formatDateTime: (d: any) => string,
) => [
        columnHelper.accessor("employee_id", { header: ({ column }) => <SortableHeader label="Employee ID" column={column} />, cell: (info) => <span className="font-mono text-[11px] font-medium text-primary">{info.getValue()}</span> }),
        columnHelper.accessor("name", { header: ({ column }) => <SortableHeader label="Name" column={column} />, cell: (info) => (<div><div className="font-bold">{info.getValue()}</div><div className="text-[11px] font-mono text-primary">{info.row.original.email}</div></div>) }),
        columnHelper.accessor("role", { header: ({ column }) => <SortableHeader label="Role" column={column} />, cell: (info) => <Badge variant="outline" className={`text-[10px] capitalize ${roleStyles[info.getValue()] || ""}`}>{info.getValue().replace("_", " ")}</Badge> }),
        columnHelper.accessor("department", { header: ({ column }) => <SortableHeader label="Department" column={column} /> }),
        columnHelper.accessor("is_active", { header: ({ column }) => <SortableHeader label="Status" column={column} />, cell: (info) => <Badge variant="outline" className={`text-[10px] ${info.getValue() ? "status-badge-success" : "status-badge-critical"}`}>{info.getValue() ? "Active" : "Inactive"}</Badge> }),
        columnHelper.accessor("created_at", {
            header: ({ column }) => <SortableHeader label="Created At" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{formatDateTime(info.getValue())}</span>,
        }),
        columnHelper.accessor("created_by", {
            header: ({ column }) => <SortableHeader label="Created By" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{info.getValue() || "-"}</span>,
        }),
        columnHelper.accessor("updated_at", {
            header: ({ column }) => <SortableHeader label="Updated At" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{formatDateTime(info.getValue())}</span>,
        }),
        columnHelper.accessor("modified_by", {
            header: ({ column }) => <SortableHeader label="Modified By" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{info.getValue() || "-"}</span>,
        }),
        columnHelper.accessor("last_login", { header: ({ column }) => <SortableHeader label="Last Login" column={column} />, cell: (info) => <span className="text-[11px] font-mono">{formatDateTime(info.getValue())}</span> }),
        columnHelper.display({ id: "actions", cell: (info) => (<DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem className="gap-2 text-[11px]"><Eye className="h-3.5 w-3.5" /> View</DropdownMenuItem><DropdownMenuItem className="gap-2 text-[11px]"><Key className="h-3.5 w-3.5" /> Permissions</DropdownMenuItem><DropdownMenuItem className="gap-2 text-[11px]" onClick={() => onToggleActive(info.row.original)}><Lock className="h-3.5 w-3.5" /> {info.row.original.is_active ? "Deactivate" : "Activate"}</DropdownMenuItem></DropdownMenuContent></DropdownMenu>) }),
    ];
