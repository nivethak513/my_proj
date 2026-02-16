import { useState, useMemo, useEffect, useRef } from "react";
import { useReactTable, getCoreRowModel, getFilteredRowModel, getSortedRowModel, createColumnHelper } from "@tanstack/react-table";
import { useTableState } from "@/hooks/useTableState";
import { Search, Plus, Thermometer, Heart, Activity, Loader2, FileText, Download, Eye, ArrowLeft, Pill, FlaskConical, ScanLine, AlertCircle, Stethoscope, ClipboardList, Upload, X, Hospital, ChevronDown } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { VirtualTable, SelectionHeader, SelectionCell, SortableHeader } from "@/components/ui/virtual-table";
import { ColumnVisibility } from "@/components/ui/column-visibility";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { useClinicalNotes, useCreateClinicalNote, useUpdateClinicalNote, useVitalSigns, useAllergies, useCreateAllergy, usePatientNotes, usePatientVitals, usePatientAllergies, usePatientMedications, usePatientLabOrders, usePatientRadiologyOrders } from "@/hooks/useClinical";
import { getClinicalColumns, severityStyles } from "@/components/clinical/ClinicalTable";
import { NewNoteDialog, ViewNoteDialog, NewAllergyDialog } from "@/components/clinical/ClinicalDialogs";
import type { ClinicalNote, LabOrder as ClinicalLabOrder, Allergy } from "@/hooks/useClinical";
import { usePatientVisits } from "@/hooks/useVisits";
import { useLabResults } from "@/hooks/useLaboratory";
import { useUserResolver } from "@/hooks/useUserResolver";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSearchParams, useNavigate } from "react-router-dom";
import { ExportDialog } from "@/components/ui/export-dialog";
import { useFormatter } from "@/hooks/useFormatter";
import { toast } from "sonner";

const interpretationStyles: Record<string, string> = { normal: "status-badge-success", low: "status-badge-info", high: "status-badge-warning", critical_low: "status-badge-critical", critical_high: "bg-[hsl(var(--status-critical))] text-[hsl(var(--status-critical-foreground))] border-transparent", abnormal: "status-badge-warning" };

const TH = "text-[11px] font-semibold uppercase text-muted-foreground h-8 whitespace-nowrap";

const ClinicalPage = () => {
  const navigate = useNavigate();
  const { resolve } = useUserResolver();
  const [searchParams, setSearchParams] = useSearchParams();
  const patientMrn = searchParams.get("mrn") || undefined;
  const patientName = searchParams.get("patient_name") || undefined;
  const patientId = searchParams.get("patient_id") || undefined;
  const isPatientView = !!patientMrn;

  // General queries (for non-patient view)
  const { data: allNotes = [], isLoading } = useClinicalNotes();
  const { data: allVitals = [] } = useVitalSigns();
  const { data: allAllergies = [] } = useAllergies();

  // Patient-specific queries
  const { data: pNotes = [] } = usePatientNotes(patientMrn);
  const { data: pVitals = [] } = usePatientVitals(patientMrn);
  const { data: pAllergies = [] } = usePatientAllergies(patientId);
  const { data: pMeds = [] } = usePatientMedications(patientId);
  const { data: pLabs = [] } = usePatientLabOrders(patientId);
  const { data: pRadiology = [] } = usePatientRadiologyOrders(patientId);
  const { data: pVisits = [] } = usePatientVisits(patientId);

  // Use patient-specific or general data
  const notes = isPatientView ? pNotes : allNotes;
  const vitals = isPatientView ? pVitals : allVitals;
  const allergies = isPatientView ? pAllergies : allAllergies;

  const createNote = useCreateClinicalNote();
  const updateNote = useUpdateClinicalNote();
  const createAllergy = useCreateAllergy();
  const { formatDateTime, formatTime, formatDate } = useFormatter();
  const ts = useTableState("clinical");
  const [activeTab, setActiveTab] = useState(isPatientView ? "doctor_notes" : "notes");
  const [newNoteOpen, setNewNoteOpen] = useState(false);
  const [newAllergyOpen, setNewAllergyOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [viewNoteOpen, setViewNoteOpen] = useState(false);
  const [viewNote, setViewNote] = useState<ClinicalNote | null>(null);

  // Lab order results viewer state
  const [selectedLabOrder, setSelectedLabOrder] = useState<ClinicalLabOrder | null>(null);
  const { data: labResults = [] } = useLabResults(selectedLabOrder?.id);
  const [labPdfReports, setLabPdfReports] = useState<Record<string, { name: string; url: string }>>({});
  const [viewPdfOpen, setViewPdfOpen] = useState(false);
  const [viewPdfUrl, setViewPdfUrl] = useState("");
  const [viewPdfName, setViewPdfName] = useState("");
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const handleLabOrderClick = (order: ClinicalLabOrder) => {
    setSelectedLabOrder(order);
  };

  const handleLabPdfUpload = (orderId: string) => {
    const input = pdfInputRef.current;
    if (!input) return;
    input.dataset.orderId = orderId;
    input.click();
  };

  const handleLabPdfFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const orderId = e.target.dataset.orderId;
    if (!file || !orderId) return;
    if (file.type !== "application/pdf") { toast.error("Please select a PDF file"); return; }
    const reader = new FileReader();
    reader.onload = () => {
      setLabPdfReports(prev => ({ ...prev, [orderId]: { name: file.name, url: reader.result as string } }));
      toast.success(`Report "${file.name}" uploaded`);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleViewLabPdf = (orderId: string) => {
    const report = labPdfReports[orderId];
    if (!report) return;
    setViewPdfUrl(report.url);
    setViewPdfName(report.name);
    setViewPdfOpen(true);
  };

  const emptyNoteForm = { patient_name: patientName || "", mrn: patientMrn || "", visit_number: "", note_type: "soap", title: "", content: "", author: "", author_role: "", department: "", subjective: "", objective: "", assessment: "", plan: "" };
  const [noteForm, setNoteForm] = useState(emptyNoteForm);
  const [allergyForm, setAllergyForm] = useState({ allergen: "", allergy_type: "Drug", severity: "moderate", reaction: "" });
  const [tempUnit, setTempUnit] = useState<"F" | "C">("F");
  const toC = (f: number | null) => f != null ? +((( f - 32) * 5) / 9).toFixed(1) : null;
  const dispTemp = (f: number | null) => f == null ? "-" : tempUnit === "F" ? `${f}°F` : `${toC(f)}°C`;
  const dispTempVal = (f: number | null) => f == null ? "-" : tempUnit === "F" ? String(f) : String(toC(f));

  useEffect(() => {
    if (patientMrn) setActiveTab("doctor_notes");
  }, [patientMrn]);

  const handleCreateNote = () => {
    const finalContent = noteForm.note_type === "soap"
      ? `[Subjective]\n${noteForm.subjective || ""}\n\n[Objective]\n${noteForm.objective || ""}\n\n[Assessment]\n${noteForm.assessment || ""}\n\n[Plan]\n${noteForm.plan || ""}`
      : noteForm.content;
    createNote.mutate({ ...noteForm, content: finalContent, visit_id: null, status: "draft", note_date: new Date().toISOString() } as any, { onSuccess: () => { setNewNoteOpen(false); setNoteForm(emptyNoteForm); } });
  };

  const handleCreateAllergy = () => {
    createAllergy.mutate({ allergen: allergyForm.allergen, allergy_type: allergyForm.allergy_type, severity: allergyForm.severity, reaction: allergyForm.reaction, status: "active", patient_id: patientId || null } as any, { onSuccess: () => { setNewAllergyOpen(false); setAllergyForm({ allergen: "", allergy_type: "Drug", severity: "moderate", reaction: "" }); } });
  };

  const vitalsData = vitals.map(v => ({ time: formatTime(v.recorded_at), temp: tempUnit === "F" ? v.temperature : toC(v.temperature), pulse: v.pulse, bp_sys: v.bp_systolic, bp_dia: v.bp_diastolic, spo2: v.spo2 }));
  const latestVital = vitals.length > 0 ? vitals[vitals.length - 1] : null;

  const columns = useMemo(() => [{
    id: "select",
    header: ({ table }: any) => <SelectionHeader table={table} />,
    cell: ({ row }: any) => <SelectionCell row={row} />,
    size: 40, enableSorting: false, enableColumnFilter: false, enableResizing: false,
  }, ...getClinicalColumns(
    (id) => updateNote.mutate({ id, status: "signed" }),
    formatDateTime,
    (note) => { setViewNote(note); setViewNoteOpen(true); },
    resolve
  )], [updateNote, formatDateTime, resolve]);

  const table = useReactTable({ data: notes, columns, state: ts.tableState, ...ts.tableHandlers, enableRowSelection: true, columnResizeMode: "onChange", getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel() });

  // Checkbox-selected note (for enabling actions)
  const checkedRows = table.getSelectedRowModel().rows;
  const checkedNote = checkedRows.length > 0 ? (checkedRows[0].original as ClinicalNote) : null;
  const hasCheckboxSelection = !!checkedNote;

  const handleOpenNewNote = () => {
    if (checkedNote) {
      setNoteForm(f => ({ ...f, patient_name: checkedNote.patient_name || "", mrn: checkedNote.mrn || "" }));
    }
    setNewNoteOpen(true);
  };

  const allergyColumns = useMemo(() => {
    const ch = createColumnHelper<Allergy>();
    return [
      ch.accessor("allergen", { header: ({ column }) => <SortableHeader label="Allergen" column={column} />, cell: (info) => <span className="font-medium text-[11px]">{info.getValue()}</span> }),
      ch.accessor("allergy_type", { header: ({ column }) => <SortableHeader label="Type" column={column} />, cell: (info) => <span className="text-[11px]">{info.getValue()}</span> }),
      ch.accessor("severity", { header: ({ column }) => <SortableHeader label="Severity" column={column} />, cell: (info) => <Badge variant="outline" size="xs" className={`capitalize ${severityStyles[info.getValue() || ""] || ""}`}>{(info.getValue() || "").replace("_", " ")}</Badge> }),
      ch.accessor("reaction", { header: ({ column }) => <SortableHeader label="Reaction" column={column} />, cell: (info) => <span className="text-[11px]">{info.getValue()}</span> }),
      ch.accessor("status", { header: ({ column }) => <SortableHeader label="Status" column={column} />, cell: (info) => <Badge variant="outline" size="xs" className={`capitalize ${info.getValue() === "active" ? "status-badge-critical" : "status-badge-info"}`}>{info.getValue()}</Badge> }),
      ch.accessor("created_at", { header: ({ column }) => <SortableHeader label="Created At" column={column} />, cell: (info) => <span className="font-mono text-[11px] text-muted-foreground">{formatDateTime(info.getValue())}</span> }),
      ch.accessor("created_by", { header: ({ column }) => <SortableHeader label="Created By" column={column} />, cell: (info) => <span className="text-[11px] text-muted-foreground">{resolve ? resolve(info.getValue()) : (info.getValue() || "-")}</span> }),
      ch.accessor("updated_at", { header: ({ column }) => <SortableHeader label="Updated At" column={column} />, cell: (info) => <span className="font-mono text-[11px] text-muted-foreground">{formatDateTime(info.getValue())}</span> }),
      ch.accessor("modified_by", { header: ({ column }) => <SortableHeader label="Modified By" column={column} />, cell: (info) => <span className="text-[11px] text-muted-foreground">{resolve ? resolve(info.getValue()) : (info.getValue() || "-")}</span> }),
    ];
  }, [formatDateTime, resolve]);

  const allergyTs = useTableState("clinical-allergies");
  const allergyTable = useReactTable({ data: allergies, columns: allergyColumns, state: allergyTs.tableState, ...allergyTs.tableHandlers, columnResizeMode: "onChange", getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel() });

  if (isLoading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>;

  /* ─── Shared sub-components ─── */
  const VitalsCards = () => (
    <div className="flex gap-4">
      {[
        { label: `Temperature (°${tempUnit})`, value: latestVital ? dispTemp(latestVital.temperature) : "-", icon: Thermometer, color: "text-status-warning" },
        { label: "Heart Rate", value: latestVital ? `${latestVital.pulse} bpm` : "-", icon: Heart, color: "text-status-critical" },
        { label: "BP", value: latestVital ? `${latestVital.bp_systolic}/${latestVital.bp_diastolic}` : "-", icon: Activity, color: "text-primary" },
        { label: "SpO2", value: latestVital ? `${latestVital.spo2}%` : "-", icon: Activity, color: "text-status-success" },
      ].map((v) => (<Card key={v.label} className="flex-1 min-w-0"><CardContent className="p-4 flex items-center gap-3"><div className="h-8 w-7 rounded-lg bg-muted flex items-center justify-center shrink-0"><v.icon className={`h-4 w-4 ${v.color}`} /></div><div className="min-w-0"><div className="text-xl font-bold truncate">{v.value}</div><div className="text-xs text-muted-foreground truncate">{v.label}</div></div></CardContent></Card>))}
    </div>
  );

  const VitalsChart = () => (
    <Card>
      <CardHeader><CardTitle className="text-sm font-semibold">Vitals Trend</CardTitle></CardHeader>
      <CardContent>{vitalsData.length > 0 ? (
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={vitalsData}><CartesianGrid strokeDasharray="3 3" stroke="hsl(195, 20%, 88%)" /><XAxis dataKey="time" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} /><Tooltip contentStyle={{ borderRadius: 8, border: "1px solid hsl(195, 20%, 88%)", fontSize: 12 }} /><Line type="monotone" dataKey="pulse" stroke="hsl(0, 84%, 60%)" name="Pulse" strokeWidth={2} dot={{ r: 3 }} /><Line type="monotone" dataKey="bp_sys" stroke="hsl(187, 97%, 28%)" name="Systolic" strokeWidth={2} dot={{ r: 3 }} /><Line type="monotone" dataKey="bp_dia" stroke="hsl(172, 100%, 33%)" name="Diastolic" strokeWidth={2} dot={{ r: 3 }} /><Line type="monotone" dataKey="spo2" stroke="hsl(152, 69%, 38%)" name="SpO2" strokeWidth={2} dot={{ r: 3 }} /></LineChart>
        </ResponsiveContainer>
      ) : <div className="h-[300px] flex items-center justify-center text-muted-foreground">No vitals data yet</div>}</CardContent>
    </Card>
  );

  const AllergiesTable = () => (
    <Card>
      <CardHeader className="px-4 py-2.5 shrink-0"><div className="flex items-center justify-between">
        <CardTitle className="text-sm font-semibold">Allergies</CardTitle>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-muted-foreground">{allergyTable.getRowModel().rows.length} allergies</span>
          <ColumnVisibility table={allergyTable} />
          <Button size="sm" className="gap-1.5 medical-gradient text-primary-foreground border-0 text-[11px] font-semibold" onClick={() => setNewAllergyOpen(true)}><Plus className="h-3.5 w-3.5" /> Add Allergy</Button>
        </div>
      </div></CardHeader>
      <CardContent className="p-0">
        <VirtualTable
          table={allergyTable}
          columnCount={allergyColumns.length}
          emptyMessage="No allergies recorded"
          maxHeight="calc(100vh - 230px)"
        />
      </CardContent>
    </Card>
  );

  const NotesTable = () => (
    <Card>
      <CardHeader className="px-4 py-2.5 shrink-0"><div className="flex items-center gap-3"><div className="relative w-[250px]"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" /><Input placeholder="Search..." value={ts.globalFilter} onChange={(e) => ts.setGlobalFilter(e.target.value)} className="pl-8 h-7 text-xs bg-muted/40 border-input focus:border-primary/30" /></div><span className="text-[11px] text-muted-foreground ml-auto">{table.getRowModel().rows.length} notes</span>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="gap-1.5 h-7">Actions <ChevronDown className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuLabel className="text-muted-foreground uppercase opacity-70 text-[10px]">Actions</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-[11px] gap-2" disabled={!isPatientView && !hasCheckboxSelection} onClick={handleOpenNewNote}><Plus className="h-3.5 w-3.5" /> New Note</DropdownMenuItem>
          <DropdownMenuItem className="text-[11px] gap-2" onClick={() => setExportOpen(true)}><Download className="h-3.5 w-3.5" /> Export</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ColumnVisibility table={table} /></div></CardHeader>
      <CardContent className="p-0">
        <VirtualTable
          table={table}
          columnCount={columns.length}
          emptyMessage="No notes yet."
          maxHeight="calc(100vh - 230px)"
          onRowClick={(row) => setSelectedNoteId(row.id)}
          rowClassName={(row) => (selectedNoteId === row.id ? "bg-primary/20" : "")}
        />
      </CardContent>
    </Card>
  );

  /* ─── Patient-specific view ─── */
  if (isPatientView) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground"><Stethoscope className="h-4 w-4 text-primary" /> Clinical</h1>
            <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => navigate("/patients")}><ArrowLeft className="h-3.5 w-3.5" /> Back to Patients</Button>
          </div>
          <Button className="gap-2 medical-gradient text-primary-foreground hover:opacity-90 border-0" onClick={handleOpenNewNote}><Plus className="h-4 w-4" /> New Note</Button>
        </div>

        <Card className="p-3">
          <div className="flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center"><Stethoscope className="h-5 w-5 text-primary" /></div>
            <div>
              <h2 className="text-sm font-bold">{patientName}</h2>
              <span className="font-mono text-xs text-primary">{patientMrn}</span>
            </div>
          </div>
        </Card>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="flex-wrap">
            <TabsTrigger value="doctor_notes" className="gap-1.5 text-xs"><FileText className="h-3 w-3" /> Doctor Notes</TabsTrigger>
            <TabsTrigger value="vitals" className="gap-1.5 text-xs"><Thermometer className="h-3 w-3" /> Vitals</TabsTrigger>
            <TabsTrigger value="chart" className="gap-1.5 text-xs"><Activity className="h-3 w-3" /> Chart</TabsTrigger>
            <TabsTrigger value="allergies" className="gap-1.5 text-xs"><AlertCircle className="h-3 w-3" /> Allergies List</TabsTrigger>
            <TabsTrigger value="diagnoses" className="gap-1.5 text-xs"><ClipboardList className="h-3 w-3" /> Diagnoses</TabsTrigger>
            <TabsTrigger value="procedures" className="gap-1.5 text-xs"><ScanLine className="h-3 w-3" /> Procedures</TabsTrigger>
            <TabsTrigger value="meds" className="gap-1.5 text-xs"><Pill className="h-3 w-3" /> Meds</TabsTrigger>
            <TabsTrigger value="labs" className="gap-1.5 text-xs"><FlaskConical className="h-3 w-3" /> Lab Orders</TabsTrigger>
            <TabsTrigger value="visits" className="gap-1.5 text-xs"><Hospital className="h-3 w-3" /> Visits</TabsTrigger>
          </TabsList>

          <TabsContent value="doctor_notes" className="space-y-4"><NotesTable /></TabsContent>

          <TabsContent value="vitals" className="space-y-4">
            <VitalsCards />
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold">Vitals History</CardTitle>
                  <Button variant="outline" size="sm" className="h-6 text-[10px] gap-1 px-2" onClick={() => setTempUnit(u => u === "F" ? "C" : "F")}><Thermometer className="h-3 w-3" /> °{tempUnit === "F" ? "C" : "F"}</Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow className="hover:bg-transparent"><TableHead className={TH}>Date/Time</TableHead><TableHead className={TH}>Temp (°{tempUnit})</TableHead><TableHead className={TH}>Pulse</TableHead><TableHead className={TH}>BP</TableHead><TableHead className={TH}>SpO2</TableHead><TableHead className={TH}>RR</TableHead><TableHead className={TH}>Recorded By</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {vitals.length > 0 ? vitals.map((v) => (
                      <TableRow key={v.id} style={{ height: 32 }}>
                        <TableCell className="font-mono text-[11px]">{formatDateTime(v.recorded_at)}</TableCell>
                        <TableCell className="text-[11px]">{dispTempVal(v.temperature)}</TableCell>
                        <TableCell className="text-[11px]">{v.pulse ?? "-"}</TableCell>
                        <TableCell className="text-[11px]">{v.bp_systolic && v.bp_diastolic ? `${v.bp_systolic}/${v.bp_diastolic}` : "-"}</TableCell>
                        <TableCell className="text-[11px]">{v.spo2 ? `${v.spo2}%` : "-"}</TableCell>
                        <TableCell className="text-[11px]">{v.respiratory_rate ?? "-"}</TableCell>
                        <TableCell className="text-[11px] text-muted-foreground">{v.recorded_by || "-"}</TableCell>
                      </TableRow>
                    )) : <TableRow><TableCell colSpan={7} className="h-24 text-center text-muted-foreground">No vitals recorded</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="chart" className="space-y-4">
            <VitalsCards />
            <VitalsChart />
          </TabsContent>

          <TabsContent value="allergies"><AllergiesTable /></TabsContent>

          <TabsContent value="diagnoses">
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">Diagnoses</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow className="hover:bg-transparent"><TableHead className={TH}>Date</TableHead><TableHead className={TH}>Type</TableHead><TableHead className={TH}>Title</TableHead><TableHead className={TH}>Author</TableHead><TableHead className={TH}>Status</TableHead><TableHead className={TH}>Created At</TableHead><TableHead className={TH}>Created By</TableHead><TableHead className={TH}>Updated At</TableHead><TableHead className={TH}>Modified By</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {notes.filter(n => n.note_type === "consultation" || n.note_type === "admission" || n.note_type === "discharge").length > 0
                      ? notes.filter(n => n.note_type === "consultation" || n.note_type === "admission" || n.note_type === "discharge").map(n => (
                        <TableRow key={n.id} style={{ height: 32 }}>
                          <TableCell className="font-mono text-[11px]">{formatDate(n.note_date)}</TableCell>
                          <TableCell><Badge variant="outline" className="text-[10px] uppercase">{n.note_type}</Badge></TableCell>
                          <TableCell className="text-[11px] font-medium">{n.title}</TableCell>
                          <TableCell className="text-[11px]">{n.author}</TableCell>
                          <TableCell><Badge variant="outline" className="text-[10px] capitalize">{n.status}</Badge></TableCell>
                          <TableCell className="font-mono text-[11px] text-muted-foreground">{formatDateTime(n.created_at)}</TableCell>
                          <TableCell className="text-[11px] text-muted-foreground">{n.created_by || "-"}</TableCell>
                          <TableCell className="font-mono text-[11px] text-muted-foreground">{formatDateTime(n.updated_at)}</TableCell>
                          <TableCell className="text-[11px] text-muted-foreground">{n.modified_by || "-"}</TableCell>
                        </TableRow>
                      )) : <TableRow><TableCell colSpan={9} className="h-24 text-center text-muted-foreground">No diagnoses recorded</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="procedures">
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">Procedures &amp; Radiology</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow className="hover:bg-transparent"><TableHead className={TH}>Order #</TableHead><TableHead className={TH}>Procedure</TableHead><TableHead className={TH}>Modality</TableHead><TableHead className={TH}>Body Part</TableHead><TableHead className={TH}>Priority</TableHead><TableHead className={TH}>Status</TableHead><TableHead className={TH}>Date</TableHead><TableHead className={TH}>Created At</TableHead><TableHead className={TH}>Created By</TableHead><TableHead className={TH}>Updated At</TableHead><TableHead className={TH}>Modified By</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {pRadiology.length > 0 ? pRadiology.map(r => (
                      <TableRow key={r.id} style={{ height: 32 }}>
                        <TableCell className="font-mono text-[11px]">{r.order_number}</TableCell>
                        <TableCell className="text-[11px] font-medium">{r.procedure_name}</TableCell>
                        <TableCell className="text-[11px]">{r.modality || "-"}</TableCell>
                        <TableCell className="text-[11px]">{r.body_part || "-"}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px] capitalize">{r.priority}</Badge></TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px] capitalize">{r.status}</Badge></TableCell>
                        <TableCell className="text-[11px] text-muted-foreground">{formatDate(r.scheduled_date || r.created_at)}</TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground">{formatDateTime(r.created_at)}</TableCell>
                        <TableCell className="text-[11px] text-muted-foreground">{r.created_by || "-"}</TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground">{formatDateTime(r.updated_at)}</TableCell>
                        <TableCell className="text-[11px] text-muted-foreground">{r.modified_by || "-"}</TableCell>
                      </TableRow>
                    )) : <TableRow><TableCell colSpan={11} className="h-24 text-center text-muted-foreground">No procedures recorded</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="meds">
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">Medications</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow className="hover:bg-transparent"><TableHead className={TH}>Order #</TableHead><TableHead className={TH}>Medication</TableHead><TableHead className={TH}>Dose</TableHead><TableHead className={TH}>Frequency</TableHead><TableHead className={TH}>Route</TableHead><TableHead className={TH}>Priority</TableHead><TableHead className={TH}>Status</TableHead><TableHead className={TH}>Ordered By</TableHead><TableHead className={TH}>Created At</TableHead><TableHead className={TH}>Created By</TableHead><TableHead className={TH}>Updated At</TableHead><TableHead className={TH}>Modified By</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {pMeds.length > 0 ? pMeds.map(m => (
                      <TableRow key={m.id} style={{ height: 32 }}>
                        <TableCell className="font-mono text-[11px]">{m.order_number}</TableCell>
                        <TableCell className="text-[11px] font-medium">{m.medication}</TableCell>
                        <TableCell className="text-[11px]">{m.dose || "-"}</TableCell>
                        <TableCell className="text-[11px]">{m.frequency || "-"}</TableCell>
                        <TableCell className="text-[11px]">{m.route || "-"}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px] capitalize">{m.priority}</Badge></TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px] capitalize">{m.status}</Badge></TableCell>
                        <TableCell className="text-[11px] text-muted-foreground">{m.ordered_by || "-"}</TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground">{formatDateTime(m.created_at)}</TableCell>
                        <TableCell className="text-[11px] text-muted-foreground">{m.created_by || "-"}</TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground">{formatDateTime(m.updated_at)}</TableCell>
                        <TableCell className="text-[11px] text-muted-foreground">{m.modified_by || "-"}</TableCell>
                      </TableRow>
                    )) : <TableRow><TableCell colSpan={12} className="h-24 text-center text-muted-foreground">No medications recorded</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="labs" className="space-y-4">
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">Lab Orders</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader><TableRow className="hover:bg-transparent"><TableHead className={TH}>Order #</TableHead><TableHead className={TH}>Test Name</TableHead><TableHead className={TH}>Category</TableHead><TableHead className={TH}>Priority</TableHead><TableHead className={TH}>Status</TableHead><TableHead className={TH}>Ordered By</TableHead><TableHead className={TH}>Date</TableHead><TableHead className={TH}>Created At</TableHead><TableHead className={TH}>Created By</TableHead><TableHead className={TH}>Updated At</TableHead><TableHead className={TH}>Modified By</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {pLabs.length > 0 ? pLabs.map(l => (
                      <TableRow key={l.id} style={{ height: 32 }} className={selectedLabOrder?.id === l.id ? "bg-primary/10" : ""}>
                        <TableCell><button onClick={() => handleLabOrderClick(l)} className="font-mono text-[11px] font-medium text-primary hover:underline underline-offset-2 text-left cursor-pointer">{l.order_number}</button></TableCell>
                        <TableCell className="text-[11px] font-medium">{l.test_name}</TableCell>
                        <TableCell className="text-[11px]">{l.category || "-"}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px] capitalize">{l.priority}</Badge></TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px] capitalize">{l.status.replace("_", " ")}</Badge></TableCell>
                        <TableCell className="text-[11px] text-muted-foreground">{l.ordered_by || "-"}</TableCell>
                        <TableCell className="text-[11px]">{formatDate(l.created_at)}</TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground">{formatDateTime(l.created_at)}</TableCell>
                        <TableCell className="text-[11px] text-muted-foreground">{l.created_by || "-"}</TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground">{formatDateTime(l.updated_at)}</TableCell>
                        <TableCell className="text-[11px] text-muted-foreground">{l.modified_by || "-"}</TableCell>
                      </TableRow>
                    )) : <TableRow><TableCell colSpan={11} className="h-24 text-center text-muted-foreground">No lab orders recorded</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Lab Results panel — shown when an order is clicked */}
            {selectedLabOrder && (
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-sm font-semibold">Lab Results</CardTitle>
                      <Badge variant="secondary" className="text-[10px] gap-1 font-mono">
                        {selectedLabOrder.order_number} — {selectedLabOrder.test_name}
                        <button onClick={() => setSelectedLabOrder(null)} className="ml-1 hover:text-primary"><X className="h-3 w-3" /></button>
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" size="sm" className="gap-1.5 h-7 text-[11px]" onClick={() => handleLabPdfUpload(selectedLabOrder.id)}><Upload className="h-3.5 w-3.5" /> Upload PDF Report</Button>
                      {labPdfReports[selectedLabOrder.id] && (
                        <Button variant="outline" size="sm" className="gap-1.5 h-7 text-[11px]" onClick={() => handleViewLabPdf(selectedLabOrder.id)}><Eye className="h-3.5 w-3.5" /> View Report</Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {selectedLabOrder && labPdfReports[selectedLabOrder.id] && (
                    <div className="mx-4 mb-3 p-2.5 rounded-lg border border-primary/20 bg-primary/5 flex items-center gap-3">
                      <FileText className="h-4 w-4 text-primary shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-[11px] font-medium truncate">{labPdfReports[selectedLabOrder.id].name}</div>
                        <div className="text-[10px] text-muted-foreground">PDF Report attached</div>
                      </div>
                      <Button variant="ghost" size="sm" className="h-6 text-[10px] gap-1 text-primary" onClick={() => handleViewLabPdf(selectedLabOrder.id)}><Eye className="h-3 w-3" /> View</Button>
                    </div>
                  )}
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead className={TH}>Parameter</TableHead>
                        <TableHead className={TH}>Value</TableHead>
                        <TableHead className={TH}>Unit</TableHead>
                        <TableHead className={TH}>Reference Range</TableHead>
                        <TableHead className={TH}>Interpretation</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {labResults.length > 0 ? labResults.map((r) => (
                        <TableRow key={r.id} style={{ height: 32 }} className={(r.interpretation || "").includes("critical") ? "bg-[hsl(var(--status-critical)/0.05)]" : ""}>
                          <TableCell className="font-medium whitespace-nowrap text-[11px]">{r.parameter}</TableCell>
                          <TableCell className={`font-mono font-bold whitespace-nowrap text-[11px] ${(r.interpretation || "").includes("critical") ? "text-[hsl(var(--status-critical))]" : r.interpretation === "high" ? "text-[hsl(var(--status-warning))]" : ""}`}>{r.value}</TableCell>
                          <TableCell className="text-muted-foreground whitespace-nowrap text-[11px]">{r.unit}</TableCell>
                          <TableCell className="text-muted-foreground whitespace-nowrap text-[11px]">{r.reference_range}</TableCell>
                          <TableCell><Badge variant="outline" className={`text-[10px] capitalize ${interpretationStyles[r.interpretation || ""] || ""}`}>{(r.interpretation || "").replace("_", " ")}</Badge></TableCell>
                        </TableRow>
                      )) : <TableRow><TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No results for this order yet</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            )}
          </TabsContent>
          <TabsContent value="visits">
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-sm font-semibold">Visits</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className={TH}>Visit #</TableHead>
                      <TableHead className={TH}>Type</TableHead>
                      <TableHead className={TH}>Status</TableHead>
                      <TableHead className={TH}>Department</TableHead>
                      <TableHead className={TH}>Doctor</TableHead>
                      <TableHead className={TH}>Visit Date</TableHead>
                      <TableHead className={TH}>Ward</TableHead>
                      <TableHead className={TH}>Bed</TableHead>
                      <TableHead className={TH}>Payment Type</TableHead>
                      <TableHead className={TH}>Created At</TableHead>
                      <TableHead className={TH}>Created By</TableHead>
                      <TableHead className={TH}>Updated At</TableHead>
                      <TableHead className={TH}>Modified By</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pVisits.length > 0 ? pVisits.map(v => (
                      <TableRow key={v.id} style={{ height: 32 }}>
                        <TableCell className="font-mono text-[11px] font-medium text-primary">{v.visit_number}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px] capitalize">{v.visit_type}</Badge></TableCell>
                        <TableCell><Badge variant="outline" className={`text-[10px] capitalize ${v.status === "open" || v.status === "in_progress" ? "status-badge-success" : v.status === "completed" ? "status-badge-info" : "status-badge-warning"}`}>{v.status.replace("_", " ")}</Badge></TableCell>
                        <TableCell className="text-[11px]">{v.department || "-"}</TableCell>
                        <TableCell className="text-[11px]">{v.doctor || "-"}</TableCell>
                        <TableCell className="text-[11px] font-mono">{formatDate(v.visit_date)}</TableCell>
                        <TableCell className="text-[11px]">{v.ward || "-"}</TableCell>
                        <TableCell className="text-[11px]">{v.bed || "-"}</TableCell>
                        <TableCell className="text-[11px]">{v.payment_type || "-"}</TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground">{formatDateTime(v.created_at)}</TableCell>
                        <TableCell className="text-[11px] text-muted-foreground">{v.created_by || "-"}</TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground">{formatDateTime(v.updated_at)}</TableCell>
                        <TableCell className="text-[11px] text-muted-foreground">{v.modified_by || "-"}</TableCell>
                      </TableRow>
                    )) : <TableRow><TableCell colSpan={13} className="h-24 text-center text-muted-foreground">No visits recorded</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <input ref={pdfInputRef} type="file" accept="application/pdf" className="hidden" onChange={handleLabPdfFileChange} />
        <NewNoteDialog open={newNoteOpen} onOpenChange={setNewNoteOpen} form={noteForm} setForm={setNoteForm} onSubmit={handleCreateNote} isPending={createNote.isPending} />
        <NewAllergyDialog open={newAllergyOpen} onOpenChange={setNewAllergyOpen} form={allergyForm} setForm={setAllergyForm} onSubmit={handleCreateAllergy} />
        <ViewNoteDialog open={viewNoteOpen} onOpenChange={setViewNoteOpen} note={viewNote} />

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
  }

  /* ─── General (all-patients) view ─── */
  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground"><Stethoscope className="h-4 w-4 text-primary" /> Clinical</h1>
        </div>
        <Button className="gap-2 medical-gradient text-primary-foreground hover:opacity-90 border-0" disabled={!hasCheckboxSelection} onClick={handleOpenNewNote}><Plus className="h-4 w-4" /> New Note</Button>
      </div>
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList><TabsTrigger value="notes">Clinical Notes</TabsTrigger><TabsTrigger value="allergies">Allergies List</TabsTrigger></TabsList>
        <TabsContent value="notes"><NotesTable /></TabsContent>
        <TabsContent value="allergies"><AllergiesTable /></TabsContent>
      </Tabs>

      <NewNoteDialog open={newNoteOpen} onOpenChange={setNewNoteOpen} form={noteForm} setForm={setNoteForm} onSubmit={handleCreateNote} isPending={createNote.isPending} />
      <NewAllergyDialog open={newAllergyOpen} onOpenChange={setNewAllergyOpen} form={allergyForm} setForm={setAllergyForm} onSubmit={handleCreateAllergy} />
      <ViewNoteDialog open={viewNoteOpen} onOpenChange={setViewNoteOpen} note={viewNote} />
      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} title="Export Clinical Notes" filename="clinical_notes_export" headers={["Date", "MRN", "Patient", "Type", "Title", "Author", "Dept", "Status"]} rows={notes.map(n => [n.note_date, n.mrn, n.patient_name, n.note_type, n.title, n.author, n.department, n.status])} />
    </div>
  );
};

export default ClinicalPage;
