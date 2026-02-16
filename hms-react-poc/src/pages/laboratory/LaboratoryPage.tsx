import { useState, useMemo, useRef } from "react";
import { useReactTable, getCoreRowModel, getFilteredRowModel, getSortedRowModel, createColumnHelper } from "@tanstack/react-table";
import { useTableState } from "@/hooks/useTableState";
import { Search, Plus, AlertTriangle, CheckCircle, Clock, FlaskConical, Loader2, ChevronDown, Download, ArrowLeft, Upload, FileText, Eye, X, Trash2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { VirtualTable, SelectionHeader, SelectionCell, SortableHeader } from "@/components/ui/virtual-table";
import { ColumnVisibility } from "@/components/ui/column-visibility";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useLabOrders, useCreateLabOrder, useUpdateLabOrder, useLabResults, useLabSamples, useTestNameList, useCreateTestNameListItem, useDeleteTestNameListItem } from "@/hooks/useLaboratory";
import { getLabColumns, statusStyles } from "@/components/laboratory/LaboratoryTable";
import { NewLabOrderDialog, ViewLabOrderDialog } from "@/components/laboratory/LaboratoryDialogs";
import type { LabOrder, LabResult, TestNameListItem } from "@/hooks/useLaboratory";
import { toast } from "sonner";
import { ExportDialog } from "@/components/ui/export-dialog";

import { useFormatter } from "@/hooks/useFormatter";
import { useUserResolver } from "@/hooks/useUserResolver";

const interpretationStyles: Record<string, string> = { normal: "status-badge-success", low: "status-badge-info", high: "status-badge-warning", critical_low: "status-badge-critical", critical_high: "bg-[hsl(var(--status-critical))] text-[hsl(var(--status-critical-foreground))] border-transparent", abnormal: "status-badge-warning" };

/* ── Column definitions for Results VirtualTable ── */
const resultColumnHelper = createColumnHelper<LabResult>();
const getResultColumns = () => [
  resultColumnHelper.accessor("parameter", { header: ({ column }) => <SortableHeader label="Parameter" column={column} />, cell: (info) => <span className="font-medium text-[11px]">{info.getValue()}</span> }),
  resultColumnHelper.accessor("value", { header: ({ column }) => <SortableHeader label="Value" column={column} />, cell: (info) => <span className={`font-mono font-bold text-[11px] ${(info.row.original.interpretation || "").includes("critical") ? "text-[hsl(var(--status-critical))]" : info.row.original.interpretation === "high" ? "text-[hsl(var(--status-warning))]" : ""}`}>{info.getValue()}</span> }),
  resultColumnHelper.accessor("unit", { header: ({ column }) => <SortableHeader label="Unit" column={column} />, cell: (info) => <span className="text-muted-foreground text-[11px]">{info.getValue()}</span> }),
  resultColumnHelper.accessor("reference_range", { header: ({ column }) => <SortableHeader label="Reference Range" column={column} />, cell: (info) => <span className="text-muted-foreground text-[11px]">{info.getValue()}</span> }),
  resultColumnHelper.accessor("interpretation", { header: ({ column }) => <SortableHeader label="Interpretation" column={column} />, cell: (info) => <Badge variant="outline" size="xs" className={`capitalize ${interpretationStyles[info.getValue() || ""] || ""}`}>{(info.getValue() || "").replace("_", " ")}</Badge> }),
];

/* ── Column definitions for Test Name List VirtualTable ── */
const testColumnHelper = createColumnHelper<TestNameListItem>();

const LaboratoryPage = () => {
  const { data: orders = [], isLoading } = useLabOrders();
  const { data: results = [] } = useLabResults();
  const { data: samples = [] } = useLabSamples();
  const { data: testNameList = [] } = useTestNameList();
  const createOrder = useCreateLabOrder();
  const updateOrder = useUpdateLabOrder();
  const createTestItem = useCreateTestNameListItem();
  const deleteTestItem = useDeleteTestNameListItem();
  const { formatDateTime } = useFormatter();
  const { resolve } = useUserResolver();
  const ts = useTableState("laboratory");
  const resultsTs = useTableState("laboratory-results");
  const testListTs = useTableState("laboratory-test-list");
  const [activeTab, setActiveTab] = useState("orders");
  const [newTestName, setNewTestName] = useState("");
  const [newTestCategory, setNewTestCategory] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<LabOrder | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [viewOrder, setViewOrder] = useState<LabOrder | null>(null);
  const [form, setForm] = useState({ patient_name: "", mrn: "", test_name: "", sample_type: "Blood", priority: "routine" });

  // PDF report state
  const [pdfReports, setPdfReports] = useState<Record<string, { name: string; url: string }>>({});
  const [viewPdfOpen, setViewPdfOpen] = useState(false);
  const [viewPdfUrl, setViewPdfUrl] = useState("");
  const [viewPdfName, setViewPdfName] = useState("");
  const pdfInputRef = useRef<HTMLInputElement>(null);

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
  const filteredResults = useMemo(() => {
    if (!isPatientView) return results;
    const ids = new Set(filteredOrders.map(o => o.id));
    return results.filter(r => r.lab_order_id && ids.has(r.lab_order_id));
  }, [results, filteredOrders, isPatientView]);
  const filteredSamples = useMemo(() => {
    if (!isPatientView) return samples;
    const ids = new Set(filteredOrders.map(o => o.id));
    return samples.filter(s => s.lab_order_id && ids.has(s.lab_order_id));
  }, [samples, filteredOrders, isPatientView]);

  const handleCreate = () => {
    const on = `LO-${new Date().getFullYear()}-${String(orders.length + 1).padStart(4, "0")}`;
    createOrder.mutate({ order_number: on, patient_name: form.patient_name, mrn: form.mrn, test_name: form.test_name, category: "Chemistry", sample_id: `S-${new Date().getFullYear()}-${String(orders.length + 1).padStart(4, "0")}`, priority: form.priority, status: "ordered", ordered_by: null, ordered_at: new Date().toISOString(), is_critical: false, patient_id: null, visit_id: null } as any, { onSuccess: () => { setNewOpen(false); setForm({ patient_name: "", mrn: "", test_name: "", sample_type: "Blood", priority: "routine" }); } });
  };

  // Handle Order # click — navigate to Results tab filtered by that order
  const handleOrderClick = (order: LabOrder) => {
    setSelectedOrder(order);
    setActiveTab("results");
  };

  // Handle viewing samples for a specific order
  const handleViewSamples = (order: LabOrder) => {
    setSelectedOrder(order);
    setActiveTab("samples");
  };

  // Clear order filter
  const handleClearOrderFilter = () => setSelectedOrder(null);

  // PDF upload handler
  const handlePdfUpload = (orderId: string) => {
    const input = pdfInputRef.current;
    if (!input) return;
    input.dataset.orderId = orderId;
    input.click();
  };

  const handlePdfFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const orderId = e.target.dataset.orderId;
    if (!file || !orderId) return;
    if (file.type !== "application/pdf") { toast.error("Please select a PDF file"); return; }
    const reader = new FileReader();
    reader.onload = () => {
      setPdfReports(prev => ({ ...prev, [orderId]: { name: file.name, url: reader.result as string } }));
      toast.success(`Report "${file.name}" uploaded`);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleViewPdf = (orderId: string) => {
    const report = pdfReports[orderId];
    if (!report) return;
    setViewPdfUrl(report.url);
    setViewPdfName(report.name);
    setViewPdfOpen(true);
  };

  // Filtered results/samples based on selected order
  const displayResults = useMemo(() => {
    if (!selectedOrder) return filteredResults;
    return filteredResults.filter(r => r.lab_order_id === selectedOrder.id);
  }, [filteredResults, selectedOrder]);

  const displaySamples = useMemo(() => {
    if (!selectedOrder) return filteredSamples;
    return filteredSamples.filter(s => s.lab_order_id === selectedOrder.id);
  }, [filteredSamples, selectedOrder]);

  const columns = useMemo(() => [{
    id: "select",
    header: ({ table }: any) => <SelectionHeader table={table} />,
    cell: ({ row }: any) => <SelectionCell row={row} />,
    size: 40, enableSorting: false, enableColumnFilter: false, enableResizing: false,
  }, ...getLabColumns(
    (id) => updateOrder.mutate({ id, status: "verified" }),
    formatDateTime,
    (order) => { setViewOrder(order); setViewOpen(true); },
    handleOrderClick,
    resolve
  )], [updateOrder, formatDateTime, resolve]);

  const table = useReactTable({ data: filteredOrders, columns, state: ts.tableState, ...ts.tableHandlers, enableRowSelection: true, columnResizeMode: "onChange", getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel() });

  /* ── Results VirtualTable ── */
  const resultColumns = useMemo(() => getResultColumns(), []);
  const resultsTable = useReactTable({ data: displayResults, columns: resultColumns, state: resultsTs.tableState, ...resultsTs.tableHandlers, columnResizeMode: "onChange", getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel() });

  /* ── Test Name List VirtualTable ── */
  const testListColumns = useMemo(() => [
    testColumnHelper.accessor("name", { header: ({ column }) => <SortableHeader label="Name" column={column} />, cell: (info) => <span className="font-medium text-[11px]">{info.getValue()}</span> }),
    testColumnHelper.accessor("category", { header: ({ column }) => <SortableHeader label="Category" column={column} />, cell: (info) => <span className="text-[11px] text-muted-foreground">{info.getValue() || "-"}</span> }),
    testColumnHelper.accessor("is_active", { header: ({ column }) => <SortableHeader label="Status" column={column} />, cell: (info) => <Badge variant="outline" className={`text-[10px] ${info.getValue() ? "status-badge-success" : "status-badge-info"}`}>{info.getValue() ? "Active" : "Inactive"}</Badge>, size: 80 }),
    testColumnHelper.display({ id: "actions", size: 60, cell: (info) => <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => deleteTestItem.mutate(info.row.original.id)}><Trash2 className="h-3.5 w-3.5" /></Button> }),
  ], [deleteTestItem]);
  const testListTable = useReactTable({ data: testNameList, columns: testListColumns, state: testListTs.tableState, ...testListTs.tableHandlers, columnResizeMode: "onChange", getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel() });

  // Checkbox-selected order (for enabling actions)
  const checkedRows = table.getSelectedRowModel().rows;
  const checkedOrder = checkedRows.length > 0 ? (checkedRows[0].original as LabOrder) : null;
  const hasCheckboxSelection = !!checkedOrder;

  if (isLoading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>;

  const displayOrders = filteredOrders;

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
          <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground"><FlaskConical className="h-4 w-4 text-primary" /> Laboratory</h1>
          {isPatientView && <Button variant="outline" size="sm" className="gap-1.5 h-7" onClick={() => { window.location.href = "/patients"; }}><ArrowLeft className="h-3.5 w-3.5" /> Back to Patients</Button>}
          {isPatientView && <span className="text-[10px] text-muted-foreground border rounded px-2 py-0.5">{urlParams.name} • {urlParams.mrn}</span>}
        </div>
        <Button className="gap-2 medical-gradient text-primary-foreground hover:opacity-90 border-0" disabled={!isPatientView && !hasCheckboxSelection} onClick={handleOpenNew}><Plus className="h-4 w-4" /> New Lab Order</Button>
      </div>
      <div className="flex gap-4">{[{ label: "Pending Orders", value: String(displayOrders.filter(o => o.status === "ordered").length), icon: Clock, color: "text-status-warning" }, { label: "In Processing", value: String(displayOrders.filter(o => o.status === "processing").length), icon: FlaskConical, color: "text-primary" }, { label: "Critical Values", value: String(displayOrders.filter(o => o.is_critical).length), icon: AlertTriangle, color: "text-status-critical" }, { label: "Completed", value: String(displayOrders.filter(o => ["verified", "final"].includes(o.status)).length), icon: CheckCircle, color: "text-status-success" }].map((s) => (<Card key={s.label} className="flex-1 min-w-0"><CardContent className="p-4 flex items-center gap-3"><div className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center shrink-0"><s.icon className={`h-4 w-4 ${s.color}`} /></div><div className="min-w-0"><div className="text-xl font-bold truncate">{s.value}</div><div className="text-xs text-muted-foreground truncate">{s.label}</div></div></CardContent></Card>))}</div>
      <Tabs value={activeTab} onValueChange={setActiveTab}><TabsList><TabsTrigger value="orders">Lab Orders</TabsTrigger><TabsTrigger value="results">Results</TabsTrigger><TabsTrigger value="samples">Sample Tracking</TabsTrigger><TabsTrigger value="test_list">Test Name List</TabsTrigger></TabsList>
        <TabsContent value="orders"><Card><CardHeader className="px-4 py-2.5 shrink-0"><div className="flex items-center gap-3"><div className="relative w-[250px]"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" /><Input placeholder="Search..." value={ts.globalFilter} onChange={(e) => ts.setGlobalFilter(e.target.value)} className="pl-8 h-7 text-xs bg-muted/40 border-input focus:border-primary/30" /></div><span className="text-[11px] text-muted-foreground ml-auto">{table.getRowModel().rows.length} orders</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="gap-1.5 h-7">Actions <ChevronDown className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuLabel className="text-muted-foreground uppercase opacity-70 text-[10px]">Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-[11px] gap-2" disabled={!isPatientView && !hasCheckboxSelection} onClick={handleOpenNew}><Plus className="h-3.5 w-3.5" /> New Lab Order</DropdownMenuItem>
                <DropdownMenuItem className="text-[11px] gap-2" onClick={() => setExportOpen(true)}><Download className="h-3.5 w-3.5" /> Export</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <ColumnVisibility table={table} /></div></CardHeader><CardContent className="p-0">
          <VirtualTable
            table={table}
            columnCount={columns.length}
            emptyMessage="No lab orders yet."
            maxHeight="calc(100vh - 330px)"
            onRowClick={(row) => setSelectedOrderId(row.id)}
            rowClassName={(row) => (selectedOrderId === row.id ? "bg-primary/20" : "")}
          />
        </CardContent></Card></TabsContent>
        <TabsContent value="results"><Card><CardHeader className="px-4 py-2.5 shrink-0"><div className="flex items-center justify-between"><div className="flex items-center gap-2"><CardTitle className="text-sm font-semibold">Lab Results</CardTitle>{selectedOrder && (<Badge variant="secondary" className="text-[10px] gap-1 font-mono">{selectedOrder.order_number} — {selectedOrder.test_name}<button onClick={handleClearOrderFilter} className="ml-1 hover:text-primary"><X className="h-3 w-3" /></button></Badge>)}</div><div className="flex items-center gap-2">{selectedOrder && (<><Button variant="outline" size="sm" className="gap-1.5 h-7 text-[11px]" onClick={() => handlePdfUpload(selectedOrder.id)}><Upload className="h-3.5 w-3.5" /> Upload PDF Report</Button>{pdfReports[selectedOrder.id] && (<Button variant="outline" size="sm" className="gap-1.5 h-7 text-[11px]" onClick={() => handleViewPdf(selectedOrder.id)}><Eye className="h-3.5 w-3.5" /> View Report</Button>)}</>)}</div></div></CardHeader><CardContent className="p-0">{selectedOrder && pdfReports[selectedOrder.id] && (<div className="mx-4 mb-3 p-2.5 rounded-lg border border-primary/20 bg-primary/5 flex items-center gap-3"><FileText className="h-4 w-4 text-primary shrink-0" /><div className="flex-1 min-w-0"><div className="text-[11px] font-medium truncate">{pdfReports[selectedOrder.id].name}</div><div className="text-[10px] text-muted-foreground">PDF Report attached</div></div><Button variant="ghost" size="sm" className="h-6 text-[10px] gap-1 text-primary" onClick={() => handleViewPdf(selectedOrder.id)}><Eye className="h-3 w-3" /> View</Button></div>)}
          <VirtualTable table={resultsTable} columnCount={resultColumns.length} emptyMessage={selectedOrder ? "No results for this order yet" : "No results yet"} maxHeight="calc(100vh - 340px)" rowClassName={(row) => (row.interpretation || "").includes("critical") ? "bg-[hsl(var(--status-critical)/0.05)]" : undefined} />
        </CardContent></Card></TabsContent>
        <TabsContent value="samples"><Card><CardHeader className="px-4 py-2.5 shrink-0"><div className="flex items-center gap-2"><CardTitle className="text-sm font-semibold">Sample Lifecycle Tracking</CardTitle>{selectedOrder && (<Badge variant="secondary" className="text-[10px] gap-1 font-mono">{selectedOrder.order_number} — {selectedOrder.test_name}<button onClick={handleClearOrderFilter} className="ml-1 hover:text-primary"><X className="h-3 w-3" /></button></Badge>)}</div></CardHeader><CardContent className="space-y-4 overflow-auto" style={{maxHeight: "calc(100vh - 340px)"}}>{displaySamples.length > 0 ? displaySamples.map((s) => (<div key={s.id} className="flex items-center gap-4 p-3 rounded-lg border border-border"><div className="flex-1"><div className="flex items-center gap-2"><span className="font-mono text-xs font-medium text-primary">{s.sample_id}</span><span className="text-sm font-medium">{s.patient_name}</span></div><div className="text-xs text-muted-foreground mt-0.5">{s.sample_type}</div></div><div className="w-48"><Progress value={s.progress ?? 0} className="h-2" /></div><Badge variant="outline" size="xs" className={`capitalize ${statusStyles[s.status] || "status-badge-info"}`}>{s.status}</Badge></div>)) : <div className="text-center text-muted-foreground py-8">{selectedOrder ? "No samples for this order yet" : "No samples tracked yet"}</div>}</CardContent></Card></TabsContent>
        <TabsContent value="test_list">
          <Card>
            <CardHeader className="px-4 py-2.5 shrink-0">
              <div className="flex items-center gap-3">
                <div className="relative w-[250px]"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" /><Input placeholder="Search tests..." value={testListTs.globalFilter} onChange={(e) => testListTs.setGlobalFilter(e.target.value)} className="pl-8 h-7 text-xs bg-muted/40 border-input focus:border-primary/30" /></div>
                <span className="text-[11px] text-muted-foreground ml-auto">{testListTable.getRowModel().rows.length} tests</span>
              </div>
              <div className="flex items-center gap-2 mt-3">
                <Input placeholder="Test name *" value={newTestName} onChange={(e) => setNewTestName(e.target.value)} className="h-8 text-[11px] flex-1" />
                <Input placeholder="Category (optional)" value={newTestCategory} onChange={(e) => setNewTestCategory(e.target.value)} className="h-8 text-[11px] w-[180px]" />
                <Button size="sm" className="gap-1.5 h-8 medical-gradient text-primary-foreground border-0" disabled={!newTestName.trim() || createTestItem.isPending} onClick={() => { createTestItem.mutate({ name: newTestName.trim(), category: newTestCategory.trim() || null }); setNewTestName(""); setNewTestCategory(""); }}><Plus className="h-3.5 w-3.5" /> Add</Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <VirtualTable table={testListTable} columnCount={testListColumns.length} emptyMessage="No tests in list. Add one above." maxHeight="calc(100vh - 450px)" />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      <input ref={pdfInputRef} type="file" accept="application/pdf" className="hidden" onChange={handlePdfFileChange} />
      <NewLabOrderDialog open={newOpen} onOpenChange={setNewOpen} form={form} setForm={setForm} onSubmit={handleCreate} isPending={createOrder.isPending} testNameList={testNameList} />
      <ViewLabOrderDialog open={viewOpen} onOpenChange={setViewOpen} order={viewOrder} />
      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} title="Export Lab Orders" filename="lab_orders_export" headers={["Order #", "MRN", "Patient", "Test", "Sample", "Priority", "Status"]} rows={displayOrders.map(o => [o.order_number, o.mrn, o.patient_name, o.test_name, o.sample_id, o.priority, o.status])} />

      {/* PDF Viewer Dialog */}
      <Dialog open={viewPdfOpen} onOpenChange={setViewPdfOpen}>
        <DialogContent className="max-w-4xl h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-sm"><FileText className="h-4 w-4 text-primary" /> {viewPdfName}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-0">
            <iframe src={viewPdfUrl} className="w-full h-full rounded border" title="Lab Report PDF" />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LaboratoryPage;
