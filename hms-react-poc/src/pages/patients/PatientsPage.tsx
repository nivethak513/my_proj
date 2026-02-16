import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useReactTable, getCoreRowModel, getFilteredRowModel, getSortedRowModel } from "@tanstack/react-table";
import { useTableState } from "@/hooks/useTableState";
import {
  Search, UserPlus, Filter, Download, Loader2, Users, Check, X,
  Printer, Eye, FileText, Ticket, ChevronDown, Edit, Trash2, History, Plus,
  CalendarDays, Hospital, ScanLine, FlaskConical,
} from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { VirtualTable, SelectionHeader, SelectionCell } from "@/components/ui/virtual-table";
import { ColumnVisibility } from "@/components/ui/column-visibility";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { usePatients, useCreatePatient, useUpdatePatient, useDeletePatient, type Patient } from "@/hooks/usePatients";
import { useFormatter } from "@/hooks/useFormatter";
import { useUserResolver } from "@/hooks/useUserResolver";
import { getPatientColumns } from "@/components/patients/PatientTable";
import {
  RegisterPatientDialog, ViewPatientDialog, EditPatientDialog,
} from "@/components/patients/PatientDialogs";
import { ExportDialog } from "@/components/ui/export-dialog";
import { useLabels } from "@/hooks/printing/useLabels";
import { usePrinters, useCreatePrintJob } from "@/hooks/printing/usePrinters";
import { useCreateQueueToken, useQueueTokens } from "@/hooks/useQueue";
import { useNumberGenerator } from "@/hooks/useNumberGenerator";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
  DropdownMenuSeparator, DropdownMenuLabel, DropdownMenuSub, DropdownMenuSubContent,
  DropdownMenuSubTrigger, DropdownMenuPortal,
} from "@/components/ui/dropdown-menu";

const PatientsPage = () => {
  const navigate = useNavigate();
  const { data: patients = [], isLoading } = usePatients();
  const createPatient = useCreatePatient();
  const updatePatient = useUpdatePatient();
  const deletePatient = useDeletePatient();
  const { formatDate, formatDateTime } = useFormatter();
  const { resolve } = useUserResolver();
  const { generateMRN, generateBarcodeValue } = useNumberGenerator();

  // Printing
  const { data: labelTemplates = [] } = useLabels();
  const { data: printers = [] } = usePrinters();
  const createPrintJob = useCreatePrintJob();

  // Queue
  const { data: queueTokens = [] } = useQueueTokens();
  const createToken = useCreateQueueToken();

  const ts = useTableState("patients");
  const [registerOpen, setRegisterOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [selectedPatientRowId, setSelectedPatientRowId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [deptFilter, setDeptFilter] = useState("all");
  const [regForm, setRegForm] = useState({ first_name: "", last_name: "", date_of_birth: "", age: "", gender: "Male", phone: "", email: "", blood_group: "", address: "", street_address: "", city: "", state: "", zip_code: "", country: "", emergency_contact: "", next_of_kin_name: "", next_of_kin_relationship: "", insurance_id: "", department: "" });
  const [editForm, setEditForm] = useState<Record<string, string>>({});

  // Print Label dialog
  const [printLabelOpen, setPrintLabelOpen] = useState(false);
  const [printTemplate, setPrintTemplate] = useState("");
  const [printPrinter, setPrintPrinter] = useState("");
  const [printCopies, setPrintCopies] = useState(1);

  // Queue Token dialog
  const [queueOpen, setQueueOpen] = useState(false);
  const [tokenForm, setTokenForm] = useState({ department: "", priority: "normal" });

  // Delete confirm
  const [deleteOpen, setDeleteOpen] = useState(false);

  // History dialog
  const [historyOpen, setHistoryOpen] = useState(false);

  const handleRegister = () => {
    if (!regForm.first_name || !regForm.last_name || !regForm.phone) { toast.error("First Name, Last Name, and Phone are required"); return; }
    const seq = patients.length + 1;
    const nextMrn = generateMRN(seq);
    const nextBarcode = generateBarcodeValue(seq);
    createPatient.mutate({
      mrn: nextMrn,
      barcode: nextBarcode,
      first_name: regForm.first_name,
      last_name: regForm.last_name,
      full_name: `${regForm.first_name} ${regForm.last_name}`.trim(),
      date_of_birth: regForm.date_of_birth || null,
      age: regForm.age ? parseInt(regForm.age) : null,
      gender: regForm.gender,
      phone: regForm.phone,
      email: regForm.email || null,
      blood_group: regForm.blood_group || null,
      address: regForm.address || null,
      street_address: regForm.street_address || null,
      city: regForm.city || null,
      state: regForm.state || null,
      zip_code: regForm.zip_code || null,
      country: regForm.country || null,
      emergency_contact: regForm.emergency_contact || null,
      next_of_kin_name: regForm.next_of_kin_name || null,
      next_of_kin_relationship: regForm.next_of_kin_relationship || null,
      insurance_id: regForm.insurance_id || null,
      department: regForm.department || null,
      status: "active",
      last_visit: null,
    }, { onSuccess: () => { setRegisterOpen(false); setRegForm({ first_name: "", last_name: "", date_of_birth: "", age: "", gender: "Male", phone: "", email: "", blood_group: "", address: "", street_address: "", city: "", state: "", zip_code: "", country: "", emergency_contact: "", next_of_kin_name: "", next_of_kin_relationship: "", insurance_id: "", department: "" }); } });
  };

  const handleEdit = () => {
    if (!selectedPatient) return;
    const first_name = editForm.first_name || selectedPatient.first_name;
    const last_name = editForm.last_name || selectedPatient.last_name;
    updatePatient.mutate({
      id: selectedPatient.id,
      first_name,
      last_name,
      full_name: `${first_name} ${last_name}`.trim(),
      date_of_birth: editForm.date_of_birth || selectedPatient.date_of_birth,
      age: editForm.age ? parseInt(editForm.age) : selectedPatient.age,
      gender: editForm.gender || selectedPatient.gender,
      phone: editForm.phone || selectedPatient.phone,
      email: editForm.email || selectedPatient.email,
      blood_group: editForm.blood_group || selectedPatient.blood_group,
      address: editForm.address || selectedPatient.address,
      street_address: editForm.street_address || selectedPatient.street_address,
      city: editForm.city || selectedPatient.city,
      state: editForm.state || selectedPatient.state,
      zip_code: editForm.zip_code || selectedPatient.zip_code,
      country: editForm.country || selectedPatient.country,
      emergency_contact: editForm.emergency_contact || selectedPatient.emergency_contact,
      next_of_kin_name: editForm.next_of_kin_name || selectedPatient.next_of_kin_name,
      next_of_kin_relationship: editForm.next_of_kin_relationship || selectedPatient.next_of_kin_relationship,
      insurance_id: editForm.insurance_id || selectedPatient.insurance_id,
      status: editForm.status || selectedPatient.status,
    }, { onSuccess: () => setEditOpen(false) });
  };

  const exportHeaders = ["MRN", "First Name", "Last Name", "Full Name", "DOB", "Age", "Gender", "Phone", "Status", "Department", "Last Visit"];
  const exportRows = patients.map((p) => [p.mrn, p.first_name, p.last_name, p.full_name, formatDate(p.date_of_birth), p.age, p.gender, p.phone, p.status, p.department, formatDate(p.last_visit)]);

  const filteredData = useMemo(() => {
    let data = patients;
    if (statusFilter !== "all") data = data.filter((p) => p.status === statusFilter);
    if (deptFilter !== "all") data = data.filter((p) => p.department === deptFilter);
    return data;
  }, [patients, statusFilter, deptFilter]);

  const departments = [...new Set(patients.map((p) => p.department).filter(Boolean))] as string[];

  const columns = useMemo(() => [{
    id: "select",
    header: ({ table }: any) => <SelectionHeader table={table} />,
    cell: ({ row }: any) => <SelectionCell row={row} />,
    size: 40, enableSorting: false, enableColumnFilter: false, enableResizing: false,
  }, ...getPatientColumns(
    (p) => { setSelectedPatient(p); setViewOpen(true); },
    (p) => { setSelectedPatient(p); setEditForm({}); setEditOpen(true); },
    formatDate,
    formatDateTime,
    resolve
  )], [formatDate, formatDateTime, resolve]);

  const table = useReactTable({
    data: filteredData, columns, state: ts.tableState,
    ...ts.tableHandlers, enableRowSelection: true,
    columnResizeMode: "onChange",
    getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel(),
  });

  // ── Selected patients helper ──
  const selectedRows = table.getSelectedRowModel().rows;
  const selectedPatients: Patient[] = selectedRows.map((r) => r.original);
  const selectedCount = Object.keys(ts.rowSelection).filter((k) => ts.rowSelection[k]).length;
  const hasSelection = selectedCount > 0;
  const firstSelected = selectedPatients[0] || null;

  // ── Print Label ──
  const handleOpenPrintLabel = () => {
    if (!hasSelection) return;
    setPrintTemplate("");
    setPrintPrinter("");
    setPrintCopies(1);
    setPrintLabelOpen(true);
  };

  const handlePrintLabel = async () => {
    if (!printTemplate || !printPrinter) { toast.error("Select template and printer"); return; }
    const printer = printers.find((p) => p.id === printPrinter);
    const template = labelTemplates.find((t) => t.id === printTemplate);
    if (!printer || !template) return;
    let success = 0;
    for (const patient of selectedPatients) {
      for (let i = 0; i < printCopies; i++) {
        try {
          await createPrintJob.mutateAsync({
            printer_id: printer.id,
            printer_name: printer.name,
            template_name: template.name,
            job_id: `jobs-${Math.floor(Math.random() * 999999).toString().padStart(6, "0")}`,
            copies: 1,
            status: "pending",
            requested_by: patient.full_name || patient.mrn,
          } as any);
          success++;
        } catch { /* handled in hook */ }
      }
    }
    if (success) toast.success(`Sent ${success} print job(s) for ${selectedPatients.length} patient(s)`);
    setPrintLabelOpen(false);
  };

  // ── View (first selected) ──
  const handleViewSelected = () => {
    if (!firstSelected) return;
    setSelectedPatient(firstSelected);
    setViewOpen(true);
  };

  // ── Edit (first selected) ──
  const handleEditSelected = () => {
    if (!firstSelected) return;
    setSelectedPatient(firstSelected);
    setEditForm({});
    setEditOpen(true);
  };

  // ── Clinical ──
  const handleOpenClinical = () => {
    if (!firstSelected) return;
    const params = new URLSearchParams({
      mrn: firstSelected.mrn,
      patient_name: firstSelected.full_name || `${firstSelected.first_name} ${firstSelected.last_name}`,
      patient_id: firstSelected.id,
    });
    navigate(`/clinical?${params.toString()}`);
  };

  // ── Queue Token ──
  const handleOpenQueue = () => {
    if (!firstSelected) return;
    setTokenForm({ department: firstSelected.department || "", priority: "normal" });
    setQueueOpen(true);
  };

  const handleIssueToken = () => {
    if (!firstSelected) return;
    const tokenNo = `T-${new Date().getFullYear()}-${String((queueTokens.length || 0) + 1).padStart(4, "0")}`;
    createToken.mutate({
      token_number: tokenNo,
      patient_name: firstSelected.full_name || `${firstSelected.first_name} ${firstSelected.last_name}`,
      department: tokenForm.department || null,
      priority: tokenForm.priority,
      status: "waiting",
      issued_at: new Date().toISOString(),
      counter: null,
      assigned_to: null,
    }, {
      onSuccess: () => { setQueueOpen(false); toast.success(`Token ${tokenNo} issued — patient added to waiting list`); },
    });
  };

  // ── Appointment (navigate) ──
  const handleAppointment = () => {
    if (!firstSelected) return;
    const params = new URLSearchParams({ patient_name: firstSelected.full_name || `${firstSelected.first_name} ${firstSelected.last_name}`, mrn: firstSelected.mrn, book: "true" });
    navigate(`/appointments?${params.toString()}`);
  };

  // ── Visit (navigate) ──
  const handleVisit = () => {
    if (!firstSelected) return;
    const params = new URLSearchParams({
      mrn: firstSelected.mrn,
      patient_name: firstSelected.full_name || `${firstSelected.first_name} ${firstSelected.last_name}`,
      patient_id: firstSelected.id,
    });
    navigate(`/visits?${params.toString()}`);
  };

  // ── Radiology (navigate) ──
  const handleRadiology = () => {
    if (!firstSelected) return;
    const params = new URLSearchParams({
      mrn: firstSelected.mrn,
      patient_name: firstSelected.full_name || `${firstSelected.first_name} ${firstSelected.last_name}`,
      patient_id: firstSelected.id,
    });
    navigate(`/radiology?${params.toString()}`);
  };

  // ── Laboratory (navigate) ──
  const handleLaboratory = () => {
    if (!firstSelected) return;
    const params = new URLSearchParams({
      mrn: firstSelected.mrn,
      patient_name: firstSelected.full_name || `${firstSelected.first_name} ${firstSelected.last_name}`,
      patient_id: firstSelected.id,
    });
    navigate(`/laboratory?${params.toString()}`);
  };

  // ── Delete selected ──
  const handleDeleteSelected = async () => {
    let deleted = 0;
    for (const p of selectedPatients) {
      try { await deletePatient.mutateAsync(p.id); deleted++; } catch { /* handled */ }
    }
    if (deleted) toast.success(`Deleted ${deleted} patient(s)`);
    setDeleteOpen(false);
    ts.setRowSelection({});
  };

  if (isLoading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>;

  const nextMrn = generateMRN(patients.length + 1);
  const nextBarcode = generateBarcodeValue(patients.length + 1);

  return (
    <div className="h-full flex flex-col overflow-hidden animate-fade-in gap-4">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground"><Users className="h-4 w-4 text-primary" /> Patients</h1>
        </div>
        <Button className="gap-2 medical-gradient text-primary-foreground hover:opacity-90 border-0" onClick={() => setRegisterOpen(true)}><UserPlus className="h-4 w-4" /> Register Patient</Button>
      </div>

      <Card className="flex-1 min-h-0 flex flex-col">
        <CardHeader className="px-4 py-2.5 shrink-0">
          <div className="flex items-center gap-3">
            <div className="relative w-[250px]"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" /><Input placeholder="Search..." value={ts.globalFilter} onChange={(e) => ts.setGlobalFilter(e.target.value)} className="pl-8 h-7 text-xs bg-muted/40 border-input focus:border-primary/30" /></div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className={`gap-1.5 h-7 ${(statusFilter !== "all" || deptFilter !== "all") ? "border-primary text-primary" : ""}`}>
                  <Filter className="h-3.5 w-3.5" /> Filters
                  {(statusFilter !== "all" || deptFilter !== "all") && <Badge className="ml-1 h-2 w-2 p-0 flex items-center justify-center text-[7px]" variant="secondary">!</Badge>}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48">
                <DropdownMenuLabel className="text-muted-foreground uppercase opacity-70">Table Filters</DropdownMenuLabel>
                <DropdownMenuSeparator />

                <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="text-[11px]">
                    <span className="flex-1">Status</span>
                    {statusFilter !== "all" && <Badge variant="secondary" className="ml-2 h-4 px-1 text-[9px] capitalize">{statusFilter}</Badge>}
                  </DropdownMenuSubTrigger>
                  <DropdownMenuPortal>
                    <DropdownMenuSubContent className="w-40">
                      <DropdownMenuItem onClick={() => setStatusFilter("all")}>
                        {statusFilter === "all" && <Check className="mr-2 h-3 w-3" />} All Statuses
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {["active", "inactive", "deceased"].map((s) => (
                        <DropdownMenuItem key={s} onClick={() => setStatusFilter(s)} className="capitalize">
                          {statusFilter === s && <Check className="mr-2 h-3 w-3" />} {s}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuSubContent>
                  </DropdownMenuPortal>
                </DropdownMenuSub>

                <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="text-[11px]">
                    <span className="flex-1">Department</span>
                    {deptFilter !== "all" && <Badge variant="secondary" className="ml-2 h-4 px-1 text-[9px] capitalize">{deptFilter}</Badge>}
                  </DropdownMenuSubTrigger>
                  <DropdownMenuPortal>
                    <DropdownMenuSubContent className="w-48">
                      <DropdownMenuItem onClick={() => setDeptFilter("all")}>
                        {deptFilter === "all" && <Check className="mr-2 h-3 w-3" />} All Departments
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {departments.map((d) => (
                        <DropdownMenuItem key={d} onClick={() => setDeptFilter(d)}>
                          {deptFilter === d && <Check className="mr-2 h-3 w-3" />} {d}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuSubContent>
                  </DropdownMenuPortal>
                </DropdownMenuSub>

                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => { setStatusFilter("all"); setDeptFilter("all"); }} className="text-xs text-status-critical focus:text-status-critical flex items-center gap-2">
                  <X className="h-3.5 w-3.5" /> Clear All Filters
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            {/* ── Selection-aware toolbar buttons ── */}
            <div className="h-5 w-px bg-border" />
            <Button variant="outline" size="sm" className="gap-1.5 h-7" disabled={!hasSelection} onClick={handleOpenPrintLabel}><Printer className="h-3.5 w-3.5" /> Print Label</Button>
            <Button variant="outline" size="sm" className="gap-1.5 h-7" disabled={!hasSelection} onClick={handleAppointment}><CalendarDays className="h-3.5 w-3.5" /> Appointment</Button>
            <Button variant="outline" size="sm" className="gap-1.5 h-7" disabled={!hasSelection} onClick={handleVisit}><Hospital className="h-3.5 w-3.5" /> Visit</Button>
            <Button variant="outline" size="sm" className="gap-1.5 h-7" disabled={!hasSelection} onClick={handleOpenClinical}><FileText className="h-3.5 w-3.5" /> Clinical</Button>
            <Button variant="outline" size="sm" className="gap-1.5 h-7" disabled={!hasSelection} onClick={handleOpenQueue}><Ticket className="h-3.5 w-3.5" /> Queue</Button>
            <Button variant="outline" size="sm" className="gap-1.5 h-7" disabled={!hasSelection} onClick={handleRadiology}><ScanLine className="h-3.5 w-3.5" /> Radiology</Button>
            <Button variant="outline" size="sm" className="gap-1.5 h-7" disabled={!hasSelection} onClick={handleLaboratory}><FlaskConical className="h-3.5 w-3.5" /> Lab</Button>

            {/* ── Actions dropdown ── */}
            <div className="h-5 w-px bg-border ml-auto" />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5 h-7">Actions <ChevronDown className="h-3.5 w-3.5" /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuLabel className="text-muted-foreground uppercase opacity-70 text-[10px]">Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-[11px] gap-2 py-1" disabled={!hasSelection} onClick={handleOpenPrintLabel}><Printer className="h-3.5 w-3.5" /> Print Label</DropdownMenuItem>
                <DropdownMenuItem className="text-[11px] gap-2 py-1" disabled={!hasSelection} onClick={handleViewSelected}><Eye className="h-3.5 w-3.5" /> View</DropdownMenuItem>
                <DropdownMenuItem className="text-[11px] gap-2 py-1" disabled={!hasSelection} onClick={handleEditSelected}><Edit className="h-3.5 w-3.5" /> Edit</DropdownMenuItem>
                <DropdownMenuItem className="text-[11px] gap-2 py-1" disabled={!hasSelection} onClick={handleAppointment}><CalendarDays className="h-3.5 w-3.5" /> Appointment</DropdownMenuItem>
                <DropdownMenuItem className="text-[11px] gap-2 py-1" disabled={!hasSelection} onClick={handleVisit}><Hospital className="h-3.5 w-3.5" /> Visit</DropdownMenuItem>
                <DropdownMenuItem className="text-[11px] gap-2 py-1" disabled={!hasSelection} onClick={handleOpenClinical}><FileText className="h-3.5 w-3.5" /> Clinical</DropdownMenuItem>
                <DropdownMenuItem className="text-[11px] gap-2 py-1" disabled={!hasSelection} onClick={handleOpenQueue}><Ticket className="h-3.5 w-3.5" /> Queue</DropdownMenuItem>
                <DropdownMenuItem className="text-[11px] gap-2 py-1" disabled={!hasSelection} onClick={handleRadiology}><ScanLine className="h-3.5 w-3.5" /> Radiology</DropdownMenuItem>
                <DropdownMenuItem className="text-[11px] gap-2 py-1" disabled={!hasSelection} onClick={handleLaboratory}><FlaskConical className="h-3.5 w-3.5" /> Laboratory</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-[11px] gap-2 py-1" onClick={() => setExportOpen(true)}><Download className="h-3.5 w-3.5" /> Export</DropdownMenuItem>
                <DropdownMenuItem className="text-[11px] gap-2 py-1 text-red-600 focus:text-red-600" disabled={!hasSelection} onClick={() => setDeleteOpen(true)}><Trash2 className="h-3.5 w-3.5" /> Delete</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-[11px] gap-2 py-1" onClick={() => setRegisterOpen(true)}><Plus className="h-3.5 w-3.5" /> New Patient</DropdownMenuItem>
                <DropdownMenuItem className="text-[11px] gap-2 py-1" disabled={!hasSelection} onClick={() => setHistoryOpen(true)}><History className="h-3.5 w-3.5" /> History</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <ColumnVisibility table={table} />
          </div>
        </CardHeader>
        <CardContent className="p-0 flex-1 min-h-0">
          <VirtualTable
            table={table}
            columnCount={columns.length}
            emptyMessage="No patients found."
            maxHeight="100%"
            onRowClick={(row) => setSelectedPatientRowId(row.id)}
            rowClassName={(row) => (selectedPatientRowId === row.id ? "bg-primary/20" : "")}
          />
          <div className="flex items-center justify-between px-4 py-1.5 border-t border-border">
            <span className="text-[11px] text-muted-foreground">{table.getRowModel().rows.length} patients</span>
            {hasSelection && <span className="text-[11px] text-primary font-medium">{selectedCount} selected</span>}
          </div>
        </CardContent>
      </Card>

      <RegisterPatientDialog open={registerOpen} onOpenChange={setRegisterOpen} form={regForm} setForm={setRegForm} onSubmit={handleRegister} isPending={createPatient.isPending} nextMrn={nextMrn} nextBarcode={nextBarcode} />
      <ViewPatientDialog open={viewOpen} onOpenChange={setViewOpen} patient={selectedPatient} />
      <EditPatientDialog open={editOpen} onOpenChange={setEditOpen} patient={selectedPatient} editForm={editForm} setEditForm={setEditForm} onSubmit={handleEdit} isPending={updatePatient.isPending} />

      {/* ── Print Labels Dialog ── */}
      <Dialog open={printLabelOpen} onOpenChange={setPrintLabelOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Printer className="h-4 w-4" /> Print Labels</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="text-[11px] font-medium">Contents to Print</Label>
              <Input value={`${selectedCount} selected content(s)`} disabled className="h-8 text-[11px] mt-1.5 bg-muted/40" />
            </div>
            <div>
              <Label className="text-[11px] font-medium">Label Template</Label>
              <Select value={printTemplate} onValueChange={setPrintTemplate}>
                <SelectTrigger className="h-8 text-[11px] mt-1.5"><SelectValue placeholder="Select template..." /></SelectTrigger>
                <SelectContent>
                  {labelTemplates.filter((t) => t.isActive).map((t) => (
                    <SelectItem key={t.id} value={t.id} className="text-[11px]">{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[11px] font-medium">Printer</Label>
              <Select value={printPrinter} onValueChange={setPrintPrinter}>
                <SelectTrigger className="h-8 text-[11px] mt-1.5"><SelectValue placeholder="Select printer..." /></SelectTrigger>
                <SelectContent>
                  {printers.filter((p) => p.status === "active").map((p) => (
                    <SelectItem key={p.id} value={p.id} className="text-[11px]">{p.name} ({p.model})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-[11px] font-medium">Number of Copies</Label>
              <Input type="number" min={1} max={20} value={printCopies} onChange={(e) => setPrintCopies(Number(e.target.value) || 1)} className="h-8 text-[11px] mt-1.5" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPrintLabelOpen(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
            <Button className="medical-gradient text-primary-foreground border-0" onClick={handlePrintLabel} disabled={!printTemplate || !printPrinter || createPrintJob.isPending}>
              {createPrintJob.isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Printer className="h-4 w-4 mr-1.5" />}
              Print Labels
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Issue Token / Queue Dialog ── */}
      <Dialog open={queueOpen} onOpenChange={setQueueOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Ticket className="h-4 w-4 text-primary" /> Issue Token</DialogTitle>
          </DialogHeader>
          {firstSelected && (
            <div className="text-[11px] bg-muted/40 rounded px-3 py-2 mb-1">
              <span className="font-medium">{firstSelected.full_name}</span>
              <span className="text-muted-foreground ml-2">MRN: {firstSelected.mrn}</span>
            </div>
          )}
          <div className="space-y-4">
            <div className="space-y-1.5"><Label className="text-[11px] font-medium">Department</Label><Input value={tokenForm.department} onChange={(e) => setTokenForm((f) => ({ ...f, department: e.target.value }))} className="h-8 text-[11px]" /></div>
            <div className="space-y-1.5">
              <Label className="text-[11px] font-medium">Priority</Label>
              <Select value={tokenForm.priority} onValueChange={(v) => setTokenForm((f) => ({ ...f, priority: v }))}>
                <SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="normal" className="text-[11px]">Normal</SelectItem>
                  <SelectItem value="urgent" className="text-[11px]">Urgent</SelectItem>
                  <SelectItem value="emergency" className="text-[11px]">Emergency</SelectItem>
                  <SelectItem value="vip" className="text-[11px]">VIP</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setQueueOpen(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
            <Button className="medical-gradient text-primary-foreground border-0" onClick={handleIssueToken} disabled={createToken.isPending}>
              {createToken.isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Ticket className="h-4 w-4 mr-1.5" />}
              Issue Token
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation ── */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600"><Trash2 className="h-4 w-4" /> Delete Patient(s)</DialogTitle>
          </DialogHeader>
          <p className="text-[11px] text-[#333333]">
            Are you sure you want to delete <strong>{selectedCount}</strong> selected patient(s)? This action cannot be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteSelected} disabled={deletePatient.isPending}>
              {deletePatient.isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Trash2 className="h-4 w-4 mr-1.5" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── History Dialog ── */}
      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><History className="h-4 w-4" /> Patient History</DialogTitle>
          </DialogHeader>
          {firstSelected ? (
            <div className="space-y-3">
              <div className="text-[11px] bg-muted/40 rounded px-3 py-2">
                <span className="font-medium">{firstSelected.full_name}</span>
                <span className="text-muted-foreground ml-2">MRN: {firstSelected.mrn}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <div><span className="text-muted-foreground">Status:</span> <span className="font-medium capitalize">{firstSelected.status}</span></div>
                <div><span className="text-muted-foreground">Department:</span> <span className="font-medium">{firstSelected.department || "-"}</span></div>
                <div><span className="text-muted-foreground">Last Visit:</span> <span className="font-medium">{firstSelected.last_visit ? formatDate(firstSelected.last_visit) : "-"}</span></div>
                <div><span className="text-muted-foreground">Registered:</span> <span className="font-medium">{formatDate(firstSelected.created_at)}</span></div>
              </div>
              <p className="text-[10px] text-muted-foreground italic">Full audit trail will be available in the Audit Logs module.</p>
            </div>
          ) : (
            <p className="text-[11px] text-muted-foreground">No patient selected.</p>
          )}
        </DialogContent>
      </Dialog>
      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} title="Export Patients" filename="patients_export" headers={exportHeaders} rows={exportRows} />
    </div>
  );
};

export default PatientsPage;
