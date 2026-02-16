import { useState, useMemo } from "react";
import { useReactTable, getCoreRowModel, getFilteredRowModel, getSortedRowModel, createColumnHelper } from "@tanstack/react-table";
import { useTableState } from "@/hooks/useTableState";
import { Search, Plus, AlertTriangle, CheckCircle, Clock, Pill, Loader2, ChevronDown, Download, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { VirtualTable, SelectionHeader, SelectionCell, SortableHeader } from "@/components/ui/virtual-table";
import { ColumnVisibility } from "@/components/ui/column-visibility";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useMedOrders, useCreateMedOrder, useUpdateMedOrder, useMedAdministrations, useMedicationList, useCreateMedicationListItem, useDeleteMedicationListItem } from "@/hooks/useMedications";
import { getMedColumns, marStatusStyles } from "@/components/medications/MedicationTable";
import { NewMedOrderDialog, ViewMedOrderDialog } from "@/components/medications/MedicationDialogs";
import { ExportDialog } from "@/components/ui/export-dialog";
import type { MedOrder, MedAdministration, MedicationListItem } from "@/hooks/useMedications";

import { useFormatter } from "@/hooks/useFormatter";
import { useUserResolver } from "@/hooks/useUserResolver";

const MedicationsPage = () => {
  const { data: orders = [], isLoading } = useMedOrders();
  const { data: mars = [] } = useMedAdministrations();
  const { data: medicationList = [] } = useMedicationList();
  const createOrder = useCreateMedOrder();
  const updateOrder = useUpdateMedOrder();
  const createMedItem = useCreateMedicationListItem();
  const deleteMedItem = useDeleteMedicationListItem();
  const { formatDateTime, formatTime } = useFormatter();
  const { resolve } = useUserResolver();
  const ts = useTableState("medications");
  const marTs = useTableState("medications-mar");
  const medListTs = useTableState("medications-list");
  const [activeTab, setActiveTab] = useState("orders");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [viewOrder, setViewOrder] = useState<MedOrder | null>(null);
  const [form, setForm] = useState({ patient_name: "", mrn: "", medication: "", dose: "", route: "Oral", frequency: "OD", priority: "routine" });
  const [newMedName, setNewMedName] = useState("");
  const [newMedCategory, setNewMedCategory] = useState("");
  const [newMedDose, setNewMedDose] = useState("");
  const [newMedRoute, setNewMedRoute] = useState("");
  const [newMedFrequency, setNewMedFrequency] = useState("");

  const handleCreate = () => {
    const on = `MO-${new Date().getFullYear()}-${String(orders.length + 1).padStart(4, "0")}`;
    createOrder.mutate({ order_number: on, patient_name: form.patient_name, mrn: form.mrn, medication: form.medication, dose: form.dose, route: form.route, frequency: form.frequency, priority: form.priority, status: "ordered", ordered_by: null, ordered_at: new Date().toISOString(), allergy_checked: false, interaction_checked: false, patient_id: null, visit_id: null } as any, { onSuccess: () => { setNewOpen(false); setForm({ patient_name: "", mrn: "", medication: "", dose: "", route: "Oral", frequency: "OD", priority: "routine" }); } });
  };

  const columns = useMemo(() => [{
    id: "select",
    header: ({ table }: any) => <SelectionHeader table={table} />,
    cell: ({ row }: any) => <SelectionCell row={row} />,
    size: 40, enableSorting: false, enableColumnFilter: false, enableResizing: false,
  }, ...getMedColumns(
    (id) => updateOrder.mutate({ id, status: "verified" }),
    (id) => updateOrder.mutate({ id, status: "administered" }),
    formatDateTime,
    (order) => { setViewOrder(order); setViewOpen(true); },
    resolve
  )], [updateOrder, formatDateTime, resolve]);

  const table = useReactTable({ data: orders, columns, state: ts.tableState, ...ts.tableHandlers, enableRowSelection: true, columnResizeMode: "onChange", getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel() });

  // MAR columns
  const marColumns = useMemo(() => {
    const ch = createColumnHelper<MedAdministration>();
    return [
      ch.accessor("scheduled_time", { header: ({ column }) => <SortableHeader label="Time" column={column} />, cell: (info) => <span className="font-mono text-[11px]">{formatTime(info.getValue())}</span> }),
      ch.accessor("medication", { header: ({ column }) => <SortableHeader label="Medication" column={column} />, cell: (info) => <span className="font-medium text-[11px]">{info.getValue() || "-"}</span> }),
      ch.accessor("status", { header: ({ column }) => <SortableHeader label="Status" column={column} />, cell: (info) => <Badge variant="outline" size="xs" className={`capitalize ${marStatusStyles[info.getValue()] || ""}`}>{info.getValue()}</Badge> }),
      ch.accessor("administered_by", { header: ({ column }) => <SortableHeader label="Nurse" column={column} />, cell: (info) => <span className="text-[11px] text-muted-foreground">{info.getValue() || "-"}</span> }),
      ch.accessor("notes", { header: ({ column }) => <SortableHeader label="Notes" column={column} />, cell: (info) => <span className="text-[11px] text-muted-foreground">{info.getValue() || "-"}</span> }),
      ch.accessor("created_at", { header: ({ column }) => <SortableHeader label="Created At" column={column} />, cell: (info) => <span className="font-mono text-[11px] text-muted-foreground">{formatDateTime(info.getValue())}</span> }),
    ];
  }, [formatTime, formatDateTime]);

  const marTable = useReactTable({ data: mars, columns: marColumns, state: marTs.tableState, ...marTs.tableHandlers, columnResizeMode: "onChange", getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel() });

  // Medication List columns
  const medListColumns = useMemo(() => {
    const ch = createColumnHelper<MedicationListItem>();
    return [
      ch.accessor("name", { header: ({ column }) => <SortableHeader label="Name" column={column} />, cell: (info) => <span className="font-medium text-[11px]">{info.getValue()}</span> }),
      ch.accessor("category", { header: ({ column }) => <SortableHeader label="Category" column={column} />, cell: (info) => <span className="text-[11px] text-muted-foreground">{info.getValue() || "-"}</span> }),
      ch.accessor("default_dose", { header: ({ column }) => <SortableHeader label="Dose" column={column} />, cell: (info) => <span className="text-[11px] text-muted-foreground">{info.getValue() || "-"}</span> }),
      ch.accessor("default_route", { header: ({ column }) => <SortableHeader label="Route" column={column} />, cell: (info) => <span className="text-[11px] text-muted-foreground">{info.getValue() || "-"}</span> }),
      ch.accessor("default_frequency", { header: ({ column }) => <SortableHeader label="Frequency" column={column} />, cell: (info) => <span className="text-[11px] text-muted-foreground">{info.getValue() || "-"}</span> }),
      ch.accessor("is_active", { header: ({ column }) => <SortableHeader label="Status" column={column} />, cell: (info) => <Badge variant="outline" size="xs" className={info.getValue() ? "status-badge-success" : "status-badge-info"}>{info.getValue() ? "Active" : "Inactive"}</Badge> }),
      ch.display({ id: "actions", header: () => null, cell: (info) => <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => deleteMedItem.mutate(info.row.original.id)}><Trash2 className="h-3.5 w-3.5" /></Button>, size: 60, enableSorting: false, enableResizing: false }),
    ];
  }, [deleteMedItem]);

  const medListTable = useReactTable({ data: medicationList, columns: medListColumns, state: medListTs.tableState, ...medListTs.tableHandlers, columnResizeMode: "onChange", getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel() });

  // Checkbox-selected order (for enabling actions)
  const checkedRows = table.getSelectedRowModel().rows;
  const checkedOrder = checkedRows.length > 0 ? (checkedRows[0].original as MedOrder) : null;
  const hasCheckboxSelection = !!checkedOrder;

  const handleOpenNewOrder = () => {
    if (checkedOrder) {
      setForm(f => ({ ...f, patient_name: checkedOrder.patient_name || "", mrn: checkedOrder.mrn || "" }));
    }
    setNewOpen(true);
  };

  if (isLoading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground"><Pill className="h-4 w-4 text-primary" /> Medications</h1>
        </div>
        <Button className="gap-2 medical-gradient text-primary-foreground hover:opacity-90 border-0" disabled={!hasCheckboxSelection} onClick={handleOpenNewOrder}><Plus className="h-4 w-4" /> New Order</Button>
      </div>
      <div className="flex gap-4">{[{ label: "Active Orders", value: String(orders.filter(o => !["completed", "discontinued"].includes(o.status)).length), icon: Pill, color: "text-primary" }, { label: "Pending Verification", value: String(orders.filter(o => o.status === "ordered").length), icon: Clock, color: "text-status-warning" }, { label: "STAT Orders", value: String(orders.filter(o => o.priority === "stat").length), icon: AlertTriangle, color: "text-status-critical" }, { label: "Administered", value: String(orders.filter(o => o.status === "administered").length), icon: CheckCircle, color: "text-status-success" }].map((s) => (<Card key={s.label} className="flex-1 min-w-0"><CardContent className="p-4 flex items-center gap-3"><div className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center shrink-0"><s.icon className={`h-4 w-4 ${s.color}`} /></div><div className="min-w-0"><div className="text-xl font-bold truncate">{s.value}</div><div className="text-xs text-muted-foreground truncate">{s.label}</div></div></CardContent></Card>))}</div>
      <Tabs value={activeTab} onValueChange={setActiveTab}><TabsList><TabsTrigger value="orders">Orders</TabsTrigger><TabsTrigger value="mar">MAR</TabsTrigger><TabsTrigger value="med_list">Medications List</TabsTrigger></TabsList>
        <TabsContent value="orders"><Card><CardHeader className="px-4 py-2.5 shrink-0"><div className="flex items-center gap-3"><div className="relative w-[250px]"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" /><Input placeholder="Search..." value={ts.globalFilter} onChange={(e) => ts.setGlobalFilter(e.target.value)} className="pl-8 h-7 text-xs bg-muted/40 border-input focus:border-primary/30" /></div><span className="text-[11px] text-muted-foreground ml-auto">{table.getRowModel().rows.length} orders</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="gap-1.5 h-7">Actions <ChevronDown className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuLabel className="text-muted-foreground uppercase opacity-70 text-[10px]">Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-[11px] gap-2" disabled={!hasCheckboxSelection} onClick={handleOpenNewOrder}><Plus className="h-3.5 w-3.5" /> New Order</DropdownMenuItem>
                <DropdownMenuItem className="text-[11px] gap-2" onClick={() => setExportOpen(true)}><Download className="h-3.5 w-3.5" /> Export</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <ColumnVisibility table={table} /></div></CardHeader><CardContent className="p-0">
          <VirtualTable
            table={table}
            columnCount={columns.length}
            emptyMessage="No medication orders."
            maxHeight="calc(100vh - 320px)"
            onRowClick={(row) => setSelectedOrderId(row.id)}
            rowClassName={(row) => (selectedOrderId === row.id ? "bg-primary/20" : "")}
          />
        </CardContent></Card></TabsContent>

        <TabsContent value="mar">
          <Card>
            <CardHeader className="px-4 py-2.5 shrink-0">
              <div className="flex items-center gap-3">
                <div className="relative w-[250px]"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" /><Input placeholder="Search..." value={marTs.globalFilter} onChange={(e) => marTs.setGlobalFilter(e.target.value)} className="pl-8 h-7 text-xs bg-muted/40 border-input focus:border-primary/30" /></div>
                <span className="text-[11px] text-muted-foreground ml-auto">{marTable.getRowModel().rows.length} records</span>
                <ColumnVisibility table={marTable} />
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <VirtualTable
                table={marTable}
                columnCount={marColumns.length}
                emptyMessage="No MAR records"
                maxHeight="calc(100vh - 320px)"
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="med_list">
          <Card>
            <CardHeader className="px-4 py-2.5 shrink-0">
              <div className="flex items-center gap-3">
                <div className="relative w-[250px]"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" /><Input placeholder="Search medications..." value={medListTs.globalFilter} onChange={(e) => medListTs.setGlobalFilter(e.target.value)} className="pl-8 h-7 text-xs bg-muted/40 border-input focus:border-primary/30" /></div>
                <span className="text-[11px] text-muted-foreground ml-auto">{medListTable.getRowModel().rows.length} medications</span>
                <ColumnVisibility table={medListTable} />
              </div>
              <div className="flex items-center gap-2 mt-3 flex-wrap">
                <Input placeholder="Medication name *" value={newMedName} onChange={(e) => setNewMedName(e.target.value)} className="h-8 text-[11px] flex-1 min-w-[150px]" />
                <Input placeholder="Category" value={newMedCategory} onChange={(e) => setNewMedCategory(e.target.value)} className="h-8 text-[11px] w-[120px]" />
                <Input placeholder="Dose" value={newMedDose} onChange={(e) => setNewMedDose(e.target.value)} className="h-8 text-[11px] w-[90px]" />
                <Input placeholder="Route" value={newMedRoute} onChange={(e) => setNewMedRoute(e.target.value)} className="h-8 text-[11px] w-[90px]" />
                <Input placeholder="Frequency" value={newMedFrequency} onChange={(e) => setNewMedFrequency(e.target.value)} className="h-8 text-[11px] w-[90px]" />
                <Button size="sm" className="gap-1.5 h-8 medical-gradient text-primary-foreground border-0" disabled={!newMedName.trim() || createMedItem.isPending} onClick={() => { createMedItem.mutate({ name: newMedName.trim(), category: newMedCategory.trim() || null, default_dose: newMedDose.trim() || null, default_route: newMedRoute.trim() || null, default_frequency: newMedFrequency.trim() || null }); setNewMedName(""); setNewMedCategory(""); setNewMedDose(""); setNewMedRoute(""); setNewMedFrequency(""); }}><Plus className="h-3.5 w-3.5" /> Add</Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <VirtualTable
                table={medListTable}
                columnCount={medListColumns.length}
                emptyMessage="No medications in list. Add one above."
                maxHeight="calc(100vh - 450px)"
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <NewMedOrderDialog open={newOpen} onOpenChange={setNewOpen} form={form} setForm={setForm} onSubmit={handleCreate} isPending={createOrder.isPending} medicationList={medicationList} />
      <ViewMedOrderDialog open={viewOpen} onOpenChange={setViewOpen} order={viewOrder} />
      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} title="Export Medications" filename="medications_export" headers={["Order #", "MRN", "Patient", "Medication", "Dose", "Route", "Frequency", "Priority", "Status"]} rows={orders.map(o => [o.order_number, o.mrn, o.patient_name, o.medication, o.dose, o.route, o.frequency, o.priority, o.status])} />
    </div>
  );
};

export default MedicationsPage;
