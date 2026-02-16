import { useState } from "react";
import { useReactTable, getCoreRowModel, getFilteredRowModel, getSortedRowModel } from "@tanstack/react-table";
import { useTableState } from "@/hooks/useTableState";
import { Search, Download, ShieldCheck, Clock, Loader2, History, ChevronDown } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VirtualTable, SelectionHeader, SelectionCell } from "@/components/ui/virtual-table";
import { ColumnVisibility } from "@/components/ui/column-visibility";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuditLogs } from "@/hooks/useAuditLogs";
import { toast } from "sonner";
import { auditColumns } from "@/components/audit/AuditTable";
import { ExportDialog } from "@/components/ui/export-dialog";

const AuditLogsPage = () => {
  const ts = useTableState("audit-logs");
  const [actionFilter, setActionFilter] = useState("all");
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const { data: logs = [], isLoading } = useAuditLogs(actionFilter);

  const exportHeaders = ["Timestamp", "User", "Role", "Action", "Module", "Description", "IP"];
  const exportRows = logs.map(l => [l.timestamp, l.user_email, l.user_role, l.action, l.model_name, l.object_repr, l.ip_address]);

  const columnsWithSelect = [{
    id: "select",
    header: ({ table }: any) => <SelectionHeader table={table} />,
    cell: ({ row }: any) => <SelectionCell row={row} />,
    size: 40, enableSorting: false, enableColumnFilter: false, enableResizing: false,
  }, ...auditColumns];

  const table = useReactTable({
    data: logs, columns: columnsWithSelect, state: ts.tableState,
    ...ts.tableHandlers, enableRowSelection: true,
    columnResizeMode: "onChange",
    getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  if (isLoading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground"><History className="h-4 w-4 text-primary" /> Audit Logs</h1>
        </div>
      </div>

      <div className="flex gap-4">
        {[
          { label: "Total Events", value: String(logs.length), icon: ShieldCheck, color: "text-primary" },
          { label: "Create Actions", value: String(logs.filter((l) => l.action === "create").length), icon: ShieldCheck, color: "text-status-success" },
          { label: "Update Actions", value: String(logs.filter((l) => l.action === "update").length), icon: ShieldCheck, color: "text-status-warning" },
          { label: "Login Events", value: String(logs.filter((l) => l.action === "login").length), icon: Clock, color: "text-status-info" },
        ].map((s) => (
          <Card key={s.label} className="flex-1 min-w-0"><CardContent className="p-4 flex items-center gap-3">
            <div className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center"><s.icon className={`h-4 w-4 ${s.color}`} /></div>
            <div><div className="text-xl font-bold">{s.value}</div><div className="text-xs text-muted-foreground">{s.label}</div></div>
          </CardContent></Card>
        ))}
      </div>

      <Card>
        <CardHeader className="px-4 py-2.5 shrink-0">
          <div className="flex items-center gap-3">
            <div className="relative w-[250px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input placeholder="Search..." value={ts.globalFilter} onChange={(e) => ts.setGlobalFilter(e.target.value)} className="pl-8 h-7 text-xs bg-muted/40 border-input focus:border-primary/30" />
            </div>
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="w-40 h-7"><SelectValue placeholder="Filter action" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                <SelectItem value="create">Create</SelectItem><SelectItem value="read">Read</SelectItem>
                <SelectItem value="update">Update</SelectItem><SelectItem value="delete">Delete</SelectItem>
                <SelectItem value="login">Login</SelectItem><SelectItem value="logout">Logout</SelectItem>
                <SelectItem value="export">Export</SelectItem><SelectItem value="print">Print</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-[11px] text-muted-foreground ml-auto">{table.getRowModel().rows.length} events</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="gap-1.5 h-7">Actions <ChevronDown className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuLabel className="text-muted-foreground uppercase opacity-70 text-[10px]">Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-[11px] gap-2" onClick={() => setExportOpen(true)}><Download className="h-3.5 w-3.5" /> Export</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <ColumnVisibility table={table} />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <VirtualTable
            table={table}
            columnCount={columnsWithSelect.length}
            emptyMessage="No audit logs found."
            onRowClick={(row) => setSelectedLogId(row.id)}
            rowClassName={(row) => (selectedLogId === row.id ? "bg-primary/20" : "")}
          />
        </CardContent>
      </Card>
      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} title="Export Audit Logs" filename="audit_logs" headers={exportHeaders} rows={exportRows} />
    </div>
  );
};

export default AuditLogsPage;
