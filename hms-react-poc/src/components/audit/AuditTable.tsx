import { createColumnHelper } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { SortableHeader } from "@/components/ui/virtual-table";
import type { AuditLog } from "@/hooks/useAuditLogs";

export const actionStyles: Record<string, string> = {
    create: "status-badge-success", read: "status-badge-info", update: "status-badge-warning",
    delete: "status-badge-critical", login: "status-badge-info", logout: "bg-muted text-muted-foreground border-border",
    export: "status-badge-warning", print: "status-badge-info",
};

const columnHelper = createColumnHelper<AuditLog>();

export const auditColumns = [
    columnHelper.accessor("timestamp", {
        header: ({ column }) => <SortableHeader label="Timestamp" column={column} />,
        cell: (info) => <span className="font-mono text-[11px]">{new Date(info.getValue()).toLocaleString()}</span>,
    }),
    columnHelper.accessor("user_email", {
        header: ({ column }) => <SortableHeader label="User" column={column} />,
        cell: (info) => (<div><div className="text-[11px] font-medium">{info.getValue()}</div><div className="text-[11px] text-muted-foreground capitalize">{(info.row.original.user_role || "").replace("_", " ")}</div></div>),
    }),
    columnHelper.accessor("action", { header: ({ column }) => <SortableHeader label="Action" column={column} />, cell: (info) => <Badge variant="outline" className={`text-[10px] uppercase ${actionStyles[info.getValue()]}`}>{info.getValue()}</Badge> }),
    columnHelper.accessor("model_name", { header: ({ column }) => <SortableHeader label="Module" column={column} />, cell: (info) => <span className="text-[11px] capitalize">{(info.getValue() || "").replace("_", " ")}</span> }),
    columnHelper.accessor("object_repr", { header: ({ column }) => <SortableHeader label="Description" column={column} />, cell: (info) => <span className="text-[11px]">{info.getValue()}</span> }),
    columnHelper.accessor("department", { header: ({ column }) => <SortableHeader label="Department" column={column} /> }),
    columnHelper.accessor("ip_address", { header: ({ column }) => <SortableHeader label="IP Address" column={column} />, cell: (info) => <span className="font-mono text-[11px] text-muted-foreground">{info.getValue()}</span> }),
];
