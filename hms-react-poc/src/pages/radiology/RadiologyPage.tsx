import { useState, useMemo } from "react";
import { useReactTable, getCoreRowModel, getFilteredRowModel, getSortedRowModel, createColumnHelper } from "@tanstack/react-table";
import { useTableState } from "@/hooks/useTableState";
import { Search, Plus, AlertTriangle, CheckCircle, Clock, ScanLine, Loader2, ChevronDown, Download, ArrowLeft, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { VirtualTable, SelectionHeader, SelectionCell, SortableHeader } from "@/components/ui/virtual-table";
import { ColumnVisibility } from "@/components/ui/column-visibility";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useRadOrders, useCreateRadOrder, useUpdateRadOrder, useRadReports, useProcedureList, useCreateProcedureListItem, useDeleteProcedureListItem } from "@/hooks/useRadiology";
import { getRadColumns } from "@/components/radiology/RadiologyTable";
import { NewRadOrderDialog, ViewRadOrderDialog } from "@/components/radiology/RadiologyDialogs";
import { ExportDialog } from "@/components/ui/export-dialog";
import type { RadOrder, ProcedureListItem } from "@/hooks/useRadiology";

/* ── Column definitions for Procedure List VirtualTable ── */
const procColumnHelper = createColumnHelper<ProcedureListItem>();

import { useFormatter } from "@/hooks/useFormatter";
import { useUserResolver } from "@/hooks/useUserResolver";

const RadiologyPage = () => {
  const { data: orders = [], isLoading } = useRadOrders();
  const { data: reports = [] } = useRadReports();
  const { data: procedureList = [] } = useProcedureList();
  const createOrder = useCreateRadOrder();
  const updateOrder = useUpdateRadOrder();
  const createProcItem = useCreateProcedureListItem();
  const deleteProcItem = useDeleteProcedureListItem();
  const { formatDateTime } = useFormatter();
  const { resolve } = useUserResolver();
  const ts = useTableState("radiology");
  const procTs = useTableState("radiology-proc-list");
  const [activeTab, setActiveTab] = useState("orders");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [viewOrder, setViewOrder] = useState<RadOrder | null>(null);
  const [newProcName, setNewProcName] = useState("");
  const [newProcModality, setNewProcModality] = useState("");
  const [newProcBodyPart, setNewProcBodyPart] = useState("");
  const [form, setForm] = useState({
    patient_name: "", mrn: "", procedure_name: "",
    modality: "CT", body_part: "", priority: "routine",
  });

  /* ── Patient context from URL (when navigating from Patients page) ── */
  const urlParams = useMemo(() => {
    const sp = new URLSearchParams(window.location.search);
    return { mrn: sp.get("mrn") || "", name: sp.get("patient_name") || "", id: sp.get("patient_id") || "" };
  }, []);
  const isPatientView = !!urlParams.mrn;

  const filteredOrders = useMemo(
    () => isPatientView ? orders.filter(o => o.mrn === urlParams.mrn) : orders,
    [orders, isPatientView, urlParams.mrn]
  );
  const filteredReports = useMemo(() => {
    if (!isPatientView) return reports;
    const ids = new Set(filteredOrders.map(o => o.id));
    return reports.filter(r => r.radiology_order_id && ids.has(r.radiology_order_id));
  }, [reports, filteredOrders, isPatientView]);

  const handleCreate = () => {
    const on = `RO-${new Date().getFullYear()}-${String(orders.length + 1).padStart(4, "0")}`;
    createOrder.mutate({
      order_number: on, accession_number: `ACC-${String(orders.length + 1).padStart(3, "0")}`,
      patient_name: form.patient_name, mrn: form.mrn, procedure_name: form.procedure_name,
      modality: form.modality, body_part: form.body_part, priority: form.priority,
      status: "ordered", ordered_by: null, scheduled_date: new Date().toISOString(),
      has_critical_finding: false, patient_id: null, visit_id: null,
    } as any, {
      onSuccess: () => {
        setNewOpen(false);
        setForm({ patient_name: "", mrn: "", procedure_name: "", modality: "CT", body_part: "", priority: "routine" });
      },
    });
  };

  const columns = useMemo(() => [{
    id: "select",
    header: ({ table }: any) => <SelectionHeader table={table} />,
    cell: ({ row }: any) => <SelectionCell row={row} />,
    size: 40, enableSorting: false, enableColumnFilter: false, enableResizing: false,
  }, ...getRadColumns(
    (id) => updateOrder.mutate({ id, status: "reported" }),
    formatDateTime,
    (order) => { setViewOrder(order); setViewOpen(true); },
    resolve
  )], [updateOrder, formatDateTime, resolve]);

  const table = useReactTable({
    data: filteredOrders, columns, state: ts.tableState,
    ...ts.tableHandlers, enableRowSelection: true,
    columnResizeMode: "onChange",
    getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  /* ── Procedure List VirtualTable ── */
  const procColumns = useMemo(() => [
    procColumnHelper.accessor("name", { header: ({ column }) => <SortableHeader label="Name" column={column} />, cell: (info) => <span className="font-medium text-[11px]">{info.getValue()}</span> }),
    procColumnHelper.accessor("modality", { header: ({ column }) => <SortableHeader label="Modality" column={column} />, cell: (info) => <span className="text-[11px] text-muted-foreground">{info.getValue() || "-"}</span> }),
    procColumnHelper.accessor("body_part", { header: ({ column }) => <SortableHeader label="Body Part" column={column} />, cell: (info) => <span className="text-[11px] text-muted-foreground">{info.getValue() || "-"}</span> }),
    procColumnHelper.accessor("is_active", { header: ({ column }) => <SortableHeader label="Status" column={column} />, cell: (info) => <Badge variant="outline" className={`text-[10px] ${info.getValue() ? "status-badge-success" : "status-badge-info"}`}>{info.getValue() ? "Active" : "Inactive"}</Badge>, size: 80 }),
    procColumnHelper.display({ id: "actions", size: 60, cell: (info) => <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => deleteProcItem.mutate(info.row.original.id)}><Trash2 className="h-3.5 w-3.5" /></Button> }),
  ], [deleteProcItem]);
  const procTable = useReactTable({ data: procedureList, columns: procColumns, state: procTs.tableState, ...procTs.tableHandlers, columnResizeMode: "onChange", getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel() });
  // Checkbox-selected order (for enabling actions)
  const checkedRows = table.getSelectedRowModel().rows;
  const checkedOrder = checkedRows.length > 0 ? (checkedRows[0].original as RadOrder) : null;
  const hasCheckboxSelection = !!checkedOrder;

  if (isLoading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>;

  const displayOrders = filteredOrders;
  const stats = [
    { label: "Pending", value: String(displayOrders.filter(o => ["ordered", "scheduled"].includes(o.status)).length), icon: Clock, color: "text-status-warning" },
    { label: "In Progress", value: String(displayOrders.filter(o => o.status === "in_progress").length), icon: ScanLine, color: "text-primary" },
    { label: "Critical", value: String(displayOrders.filter(o => o.has_critical_finding).length), icon: AlertTriangle, color: "text-status-critical" },
    { label: "Reported", value: String(displayOrders.filter(o => ["reported", "verified", "final"].includes(o.status)).length), icon: CheckCircle, color: "text-status-success" },
  ];

  const handleOpenNew = () => {
    if (isPatientView) {
      setForm(f => ({ ...f, patient_name: urlParams.name, mrn: urlParams.mrn }));
    } else if (checkedOrder) {
      setForm(f => ({ ...f, patient_name: checkedOrder.patient_name || "", mrn: checkedOrder.mrn || "" }));
    }
    setNewOpen(true);
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground"><ScanLine className="h-4 w-4 text-primary" /> Radiology</h1>
          {isPatientView && <Button variant="outline" size="sm" className="gap-1.5 h-7" onClick={() => { window.location.href = "/patients"; }}><ArrowLeft className="h-3.5 w-3.5" /> Back to Patients</Button>}
          {isPatientView && <span className="text-[10px] text-muted-foreground border rounded px-2 py-0.5">{urlParams.name} • {urlParams.mrn}</span>}
        </div>
        <Button className="gap-2 medical-gradient text-primary-foreground hover:opacity-90 border-0" disabled={!isPatientView && !hasCheckboxSelection} onClick={handleOpenNew}><Plus className="h-4 w-4" /> New Imaging Order</Button>
      </div>

      <div className="flex gap-4">
        {stats.map((s) => (
          <Card key={s.label} className="flex-1 min-w-0"><CardContent className="p-4 flex items-center gap-3">
            <div className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center shrink-0"><s.icon className={`h-4 w-4 ${s.color}`} /></div>
            <div className="min-w-0"><div className="text-xl font-bold truncate">{s.value}</div><div className="text-xs text-muted-foreground truncate">{s.label}</div></div>
          </CardContent></Card>
        ))}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList><TabsTrigger value="orders">Orders</TabsTrigger><TabsTrigger value="reports">Reports</TabsTrigger><TabsTrigger value="proc_list">Procedure List</TabsTrigger></TabsList>
        <TabsContent value="orders">
          <Card>
            <CardHeader className="px-4 py-2.5 shrink-0"><div className="flex items-center gap-3"><div className="relative w-[250px]"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" /><Input placeholder="Search..." value={ts.globalFilter} onChange={(e) => ts.setGlobalFilter(e.target.value)} className="pl-8 h-8 text-xs bg-muted/40 border-input focus:border-primary/30" /></div><span className="text-[11px] text-muted-foreground ml-auto">{table.getRowModel().rows.length} orders</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="gap-1.5 h-7">Actions <ChevronDown className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuLabel className="text-muted-foreground uppercase opacity-70 text-[10px]">Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-[11px] gap-2" disabled={!isPatientView && !hasCheckboxSelection} onClick={handleOpenNew}><Plus className="h-3.5 w-3.5" /> New Order</DropdownMenuItem>
                <DropdownMenuItem className="text-[11px] gap-2" onClick={() => setExportOpen(true)}><Download className="h-3.5 w-3.5" /> Export</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <ColumnVisibility table={table} /></div></CardHeader>
            <CardContent className="p-0">
              <VirtualTable
                table={table}
                columnCount={columns.length}
                emptyMessage="No imaging orders yet."
                maxHeight="calc(100vh - 340px)"
                onRowClick={(row) => setSelectedOrderId(row.id)}
                rowClassName={(row) => (selectedOrderId === row.id ? "bg-primary/20" : "")}
              />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="reports">
          <Card>
            <CardHeader><CardTitle className="text-sm font-semibold">Radiology Reports</CardTitle></CardHeader>
            <CardContent className="space-y-4 overflow-auto" style={{maxHeight: "calc(100vh - 340px)"}}>
              {filteredReports.length > 0 ? filteredReports.map((r) => (
                <div key={r.id} className="p-4 border rounded-lg space-y-3">
                  {r.is_critical && <div className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-[hsl(var(--status-critical))]" /><span className="text-[11px] font-medium text-[hsl(var(--status-critical))]">Critical Finding</span></div>}
                  <div><div className="text-[11px] font-semibold uppercase text-muted-foreground mb-1">Findings</div><p className="text-[11px] leading-relaxed">{r.findings || "No findings"}</p></div>
                  <div><div className="text-[11px] font-semibold uppercase text-muted-foreground mb-1">Impression</div><p className="text-[11px] leading-relaxed font-medium">{r.impression || "No impression"}</p></div>
                  <div className="flex items-center gap-4 pt-2 border-t border-border text-[11px] text-muted-foreground"><span>Reported by: {r.reported_by || "-"}</span><span>Verified by: {r.verified_by || "-"}</span></div>
                </div>
              )) : <div className="text-center text-muted-foreground py-8">No reports yet</div>}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="proc_list">
          <Card>
            <CardHeader className="px-4 py-2.5 shrink-0">
              <div className="flex items-center gap-3">
                <div className="relative w-[250px]"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" /><Input placeholder="Search procedures..." value={procTs.globalFilter} onChange={(e) => procTs.setGlobalFilter(e.target.value)} className="pl-8 h-7 text-xs bg-muted/40 border-input focus:border-primary/30" /></div>
                <span className="text-[11px] text-muted-foreground ml-auto">{procTable.getRowModel().rows.length} procedures</span>
              </div>
              <div className="flex items-center gap-2 mt-3">
                <Input placeholder="Procedure name *" value={newProcName} onChange={(e) => setNewProcName(e.target.value)} className="h-8 text-[11px] flex-1" />
                <Input placeholder="Modality" value={newProcModality} onChange={(e) => setNewProcModality(e.target.value)} className="h-8 text-[11px] w-[120px]" />
                <Input placeholder="Body Part" value={newProcBodyPart} onChange={(e) => setNewProcBodyPart(e.target.value)} className="h-8 text-[11px] w-[120px]" />
                <Button size="sm" className="gap-1.5 h-8 medical-gradient text-primary-foreground border-0" disabled={!newProcName.trim() || createProcItem.isPending} onClick={() => { createProcItem.mutate({ name: newProcName.trim(), modality: newProcModality.trim() || null, body_part: newProcBodyPart.trim() || null }); setNewProcName(""); setNewProcModality(""); setNewProcBodyPart(""); }}><Plus className="h-3.5 w-3.5" /> Add</Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <VirtualTable table={procTable} columnCount={procColumns.length} emptyMessage="No procedures in list. Add one above." maxHeight="calc(100vh - 450px)" />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <NewRadOrderDialog open={newOpen} onOpenChange={setNewOpen} form={form} setForm={setForm} onSubmit={handleCreate} isPending={createOrder.isPending} procedureList={procedureList} />
      <ViewRadOrderDialog open={viewOpen} onOpenChange={setViewOpen} order={viewOrder} />
      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} title="Export Radiology" filename="radiology_export" headers={["Order #", "MRN", "Patient", "Procedure", "Modality", "Body Part", "Priority", "Status"]} rows={displayOrders.map(o => [o.order_number, o.mrn, o.patient_name, o.procedure_name, o.modality, o.body_part, o.priority, o.status])} />
    </div>
  );
};

export default RadiologyPage;
