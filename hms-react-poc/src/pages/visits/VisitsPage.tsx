import { useState, useMemo, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useReactTable, getCoreRowModel, getFilteredRowModel, getSortedRowModel } from "@tanstack/react-table";
import { useTableState } from "@/hooks/useTableState";
import { Search, Plus, Bed, Loader2, Users, AlertTriangle, LogOut, Hospital, ChevronDown, Download, Eye, ArrowLeft } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VirtualTable, SelectionHeader, SelectionCell } from "@/components/ui/virtual-table";
import { ColumnVisibility } from "@/components/ui/column-visibility";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useVisits, useCreateVisit, useUpdateVisit, usePatientVisits, type Visit } from "@/hooks/useVisits";
import { toast } from "sonner";
import { getVisitColumns } from "@/components/visits/VisitTable";
import { NewVisitDialog, ViewVisitDialog } from "@/components/visits/VisitDialogs";
import { BedMapDialog } from "@/components/visits/BedMapDialog";
import { ExportDialog } from "@/components/ui/export-dialog";

import { useFormatter } from "@/hooks/useFormatter";
import { useNumberGenerator } from "@/hooks/useNumberGenerator";
import { useUserResolver } from "@/hooks/useUserResolver";

const VisitsPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const patientMrn = searchParams.get("mrn") || undefined;
  const patientName = searchParams.get("patient_name") || undefined;
  const patientId = searchParams.get("patient_id") || undefined;
  const isPatientView = !!patientId;

  const { data: allVisits = [], isLoading } = useVisits();
  const { data: pVisits = [] } = usePatientVisits(patientId);

  const visits = isPatientView ? pVisits : allVisits;

  const createVisit = useCreateVisit();
  const updateVisit = useUpdateVisit();
  const { formatDate, formatDateTime } = useFormatter();
  const { generateVisitNumber } = useNumberGenerator();
  const { resolve } = useUserResolver();
  const ts = useTableState("visits");

  // Pre-fill global filter from URL search params (legacy behavior for non-patient-view)
  useEffect(() => {
    if (!isPatientView) {
      const mrn = searchParams.get("mrn");
      if (mrn) {
        ts.setGlobalFilter(mrn);
        setSearchParams({}, { replace: true });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [activeTab, setActiveTab] = useState("all");
  const [newOpen, setNewOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [selected, setSelected] = useState<Visit | null>(null);
  const [selectedVisitId, setSelectedVisitId] = useState<string | null>(null);
  const [bedMapOpen, setBedMapOpen] = useState(false);
  const [form, setForm] = useState({
    patient_name: patientName || "", mrn: patientMrn || "",
    visit_type: "opd", department: "", doctor: "", ward: "", bed: "", payment_type: "Self Pay"
  });

  const filteredData = useMemo(() => {
    if (isPatientView) return visits; // patient view tabs handled differently
    if (activeTab === "all") return visits;
    return visits.filter((v) => v.visit_type === activeTab);
  }, [visits, activeTab, isPatientView]);

  const stats = useMemo(() => {
    const src = visits;
    return [
      { label: "Active OPD", value: String(src.filter(v => v.visit_type === "opd" && ["open", "in_progress"].includes(v.status)).length), icon: Users },
      { label: "Active IPD", value: String(src.filter(v => v.visit_type === "ipd" && ["open", "in_progress"].includes(v.status)).length), icon: Bed },
      { label: "Emergency", value: String(src.filter(v => v.visit_type === "emergency" && ["open", "in_progress"].includes(v.status)).length), icon: AlertTriangle },
      { label: "Discharged", value: String(src.filter(v => v.status === "completed").length), icon: LogOut },
    ];
  }, [visits]);

  const handleCreate = () => {
    const vn = generateVisitNumber(allVisits.length + 1);
    createVisit.mutate({
      visit_number: vn, patient_name: form.patient_name, mrn: form.mrn,
      visit_type: form.visit_type, status: "open", department: form.department,
      doctor: form.doctor, visit_date: new Date().toISOString().split("T")[0],
      ward: form.ward || null, bed: form.bed || null, payment_type: form.payment_type,
      patient_id: patientId || null,
    }, { onSuccess: () => { setNewOpen(false); setForm({ patient_name: patientName || "", mrn: patientMrn || "", visit_type: "opd", department: "", doctor: "", ward: "", bed: "", payment_type: "Self Pay" }); } });
  };

  const handleDischarge = (visit: Visit) => {
    updateVisit.mutate({ id: visit.id, status: "completed" });
    toast.success(`Visit ${visit.visit_number} discharged`);
  };

  const columns = useMemo(() => [{
    id: "select",
    header: ({ table }: any) => <SelectionHeader table={table} />,
    cell: ({ row }: any) => <SelectionCell row={row} />,
    size: 40, enableSorting: false, enableColumnFilter: false, enableResizing: false,
  }, ...getVisitColumns(
    (v) => { setSelected(v); setViewOpen(true); },
    (v) => updateVisit.mutate({ id: v.id, status: "in_progress" }),
    handleDischarge,
    formatDate,
    formatDateTime,
    resolve
  )], [updateVisit, formatDate, formatDateTime, resolve]);

  const table = useReactTable({
    data: filteredData, columns, state: ts.tableState,
    ...ts.tableHandlers, enableRowSelection: true,
    columnResizeMode: "onChange",
    getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  // Checkbox-selected visit (for enabling actions)
  const checkedRows = table.getSelectedRowModel().rows;
  const checkedVisit = checkedRows.length > 0 ? (checkedRows[0].original as Visit) : null;
  const hasCheckboxSelection = !!checkedVisit;

  const handleOpenNewVisit = () => {
    if (!isPatientView && checkedVisit) {
      setForm(f => ({ ...f, patient_name: checkedVisit.patient_name || "", mrn: checkedVisit.mrn || "" }));
    }
    setNewOpen(true);
  };

  if (isLoading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>;

  /* ─── Shared visit table card ─── */
  const VisitTableCard = () => (
    <Card>
      <CardHeader className="px-4 py-2.5 shrink-0">
        <div className="flex items-center gap-3">
          <div className="relative w-[250px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input placeholder="Search..." value={ts.globalFilter} onChange={(e) => ts.setGlobalFilter(e.target.value)} className="pl-8 h-7 text-xs bg-muted/40 border-input focus:border-primary/30" />
          </div>
          <span className="text-[11px] text-muted-foreground ml-auto">{table.getRowModel().rows.length} visits</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1.5 h-7">Actions <ChevronDown className="h-3.5 w-3.5" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuLabel className="text-muted-foreground uppercase opacity-70 text-[10px]">Actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-[11px] gap-2" disabled={!isPatientView && !hasCheckboxSelection} onClick={handleOpenNewVisit}><Plus className="h-3.5 w-3.5" /> New Visit</DropdownMenuItem>
              <DropdownMenuItem className="text-[11px] gap-2" disabled={!hasCheckboxSelection} onClick={() => { if (checkedVisit) { setSelected(checkedVisit); setViewOpen(true); } }}><Eye className="h-3.5 w-3.5" /> View</DropdownMenuItem>
              <DropdownMenuItem className="text-[11px] gap-2" onClick={() => setExportOpen(true)}><Download className="h-3.5 w-3.5" /> Export</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <ColumnVisibility table={table} />
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <VirtualTable
          table={table}
          columnCount={columns.length}
          emptyMessage="No visits found."
          maxHeight="calc(100vh - 320px)"
          onRowClick={(row) => setSelectedVisitId(row.id)}
          rowClassName={(row) => (selectedVisitId === row.id ? "bg-primary/20" : "")}
        />
      </CardContent>
    </Card>
  );

  /* ─── Patient-specific view ─── */
  if (isPatientView) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground"><Hospital className="h-4 w-4 text-primary" /> Visits & ADT</h1>
            <Button variant="outline" size="sm" className="gap-1.5 h-7 text-[10px]" onClick={() => navigate("/patients")}><ArrowLeft className="h-3.5 w-3.5" /> Back to Patients</Button>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="gap-2" onClick={() => setBedMapOpen(true)}><Bed className="h-4 w-4" /> Bed Map</Button>
            <Button className="gap-2 medical-gradient text-primary-foreground hover:opacity-90 border-0" onClick={() => setNewOpen(true)}><Plus className="h-4 w-4" /> New Visit</Button>
          </div>
        </div>

        <Card className="p-3">
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center"><Hospital className="h-5 w-5 text-primary" /></div>
            <div>
              <h2 className="text-sm font-bold">{patientName}</h2>
              <span className="font-mono text-xs text-primary">{patientMrn}</span>
            </div>
            <div className="ml-auto flex items-center gap-4 text-xs">
              <div><span className="text-muted-foreground">Total Visits:</span> <span className="font-bold">{pVisits.length}</span></div>
              <div><span className="text-muted-foreground">Active:</span> <span className="font-bold text-status-success">{pVisits.filter(v => ["open", "in_progress"].includes(v.status)).length}</span></div>
            </div>
          </div>
        </Card>

        <div className="flex gap-4">
          {stats.map((s) => (
            <Card key={s.label} className="flex-1 min-w-0"><CardContent className="p-4 flex items-center gap-3">
              <div className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center shrink-0"><s.icon className="h-4 w-4 text-primary" /></div>
              <div className="min-w-0"><div className="text-2xl font-bold truncate">{s.value}</div><div className="text-xs text-muted-foreground truncate">{s.label}</div></div>
            </CardContent></Card>
          ))}
        </div>

        <VisitTableCard />

        <NewVisitDialog open={newOpen} onOpenChange={setNewOpen} form={form} setForm={setForm} onSubmit={handleCreate} isPending={createVisit.isPending} />
        <ViewVisitDialog open={viewOpen} onOpenChange={setViewOpen} visit={selected} />
        <ExportDialog open={exportOpen} onOpenChange={setExportOpen} title="Export Visits" filename="visits_export" headers={["Visit #", "MRN", "Patient", "Type", "Status", "Department", "Doctor", "Date"]} rows={filteredData.map(v => [v.visit_number, v.mrn, v.patient_name, v.visit_type, v.status, v.department, v.doctor, v.visit_date])} />
        <BedMapDialog
          open={bedMapOpen}
          onOpenChange={setBedMapOpen}
          selectedVisit={checkedVisit}
        />
      </div>
    );
  }

  /* ─── General (all-patients) view ─── */
  return (
    <div className="space-y-2 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground"><Hospital className="h-4 w-4 text-primary" /> Visits & ADT</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={() => setBedMapOpen(true)}><Bed className="h-4 w-4" /> Bed Map</Button>
          <Button className="gap-2 medical-gradient text-primary-foreground hover:opacity-90 border-0" disabled={!hasCheckboxSelection} onClick={handleOpenNewVisit}><Plus className="h-4 w-4" /> New Visit</Button>
        </div>
      </div>

      <div className="flex gap-4">
        {stats.map((s) => (
          <Card key={s.label} className="flex-1 min-w-0"><CardContent className="p-4 flex items-center gap-3">
            <div className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center shrink-0"><s.icon className="h-4 w-4 text-primary" /></div>
            <div className="min-w-0"><div className="text-2xl font-bold truncate">{s.value}</div><div className="text-xs text-muted-foreground truncate">{s.label}</div></div>
          </CardContent></Card>
        ))}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="all">All Visits</TabsTrigger>
          <TabsTrigger value="opd">OPD</TabsTrigger>
          <TabsTrigger value="ipd">IPD</TabsTrigger>
          <TabsTrigger value="emergency">Emergency</TabsTrigger>
          <TabsTrigger value="day_care">Day Care</TabsTrigger>
        </TabsList>
      </Tabs>

      <VisitTableCard />

      <NewVisitDialog open={newOpen} onOpenChange={setNewOpen} form={form} setForm={setForm} onSubmit={handleCreate} isPending={createVisit.isPending} />
      <ViewVisitDialog open={viewOpen} onOpenChange={setViewOpen} visit={selected} />
      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} title="Export Visits" filename="visits_export" headers={["Visit #", "MRN", "Patient", "Type", "Status", "Department", "Doctor", "Date"]} rows={filteredData.map(v => [v.visit_number, v.mrn, v.patient_name, v.visit_type, v.status, v.department, v.doctor, v.visit_date])} />
      <BedMapDialog
        open={bedMapOpen}
        onOpenChange={setBedMapOpen}
        selectedVisit={checkedVisit}
      />
    </div>
  );
};

export default VisitsPage;
