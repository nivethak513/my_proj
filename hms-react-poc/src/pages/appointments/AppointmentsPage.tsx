import { useState, useEffect } from "react";
import { CalendarDays, Plus, ChevronLeft, ChevronRight, Clock, CheckCircle, XCircle, Loader2, Calendar, ArrowLeft, Ban } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useAppointments, useCreateAppointment, useUpdateAppointment, useDepartments, useDoctors } from "@/hooks/useAppointments";
import { format, addDays, subDays } from "date-fns";
import { BookAppointmentDialog, BlockSlotDialog } from "@/components/appointments/AppointmentDialogs";
import { useFormatter } from "@/hooks/useFormatter";

const statusStyles: Record<string, string> = { scheduled: "status-badge-info", completed: "status-badge-success", cancelled: "status-badge-critical", no_show: "status-badge-warning", blocked: "bg-muted text-muted-foreground border-border" };
const slotColors: Record<string, string> = { scheduled: "bg-[hsl(var(--status-info)/0.15)] border-l-4 border-l-[hsl(var(--status-info))]", completed: "bg-[hsl(var(--status-success)/0.1)] border-l-4 border-l-[hsl(var(--status-success))]", cancelled: "bg-[hsl(var(--status-critical)/0.08)] border-l-4 border-l-[hsl(var(--status-critical))]", no_show: "bg-[hsl(var(--status-warning)/0.1)] border-l-4 border-l-[hsl(var(--status-warning))]", blocked: "bg-muted/50 border-l-4 border-l-border" };
const hours = Array.from({ length: 12 }, (_, i) => `${(i + 8).toString().padStart(2, "0")}:00`);

const AppointmentsPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [currentDate, setCurrentDate] = useState(new Date());
  const dateStr = format(currentDate, "yyyy-MM-dd");
  const { data: appointments = [], isLoading } = useAppointments(dateStr);
  const createAppt = useCreateAppointment();
  const updateAppt = useUpdateAppointment();
  const { data: departments = [] } = useDepartments();
  const { data: doctors = [] } = useDoctors();
  const { formatDate, formatDateTime, formatTime } = useFormatter();
  const [activeTab, setActiveTab] = useState("day");
  const [newOpen, setNewOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);
  const [blockForm, setBlockForm] = useState({ time: "09:00", duration: "30 min", reason: "" });
  const [form, setForm] = useState({ patient_name: "", department: "", doctor: "", appointment_time: "09:00", duration: "30 min", reason: "" });
  const [fromPatients, setFromPatients] = useState(false);

  // Auto-open booking dialog with patient context from URL params (e.g. navigating from Patients page)
  useEffect(() => {
    const patientName = searchParams.get("patient_name");
    const book = searchParams.get("book");
    if (patientName && book === "true") {
      setForm((f) => ({ ...f, patient_name: patientName }));
      setNewOpen(true);
      setFromPatients(true);
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = () => {
    createAppt.mutate({ patient_name: form.patient_name, department: form.department, doctor: form.doctor, appointment_time: form.appointment_time, appointment_date: dateStr, duration: form.duration, status: "scheduled", reason: form.reason, patient_id: null } as any, { onSuccess: () => { setNewOpen(false); setForm({ patient_name: "", department: "", doctor: "", appointment_time: "09:00", duration: "30 min", reason: "" }); } });
  };

  const handleBlock = () => {
    createAppt.mutate({ patient_name: "BLOCKED", department: "", doctor: "", appointment_time: blockForm.time, appointment_date: dateStr, duration: blockForm.duration, status: "blocked", reason: blockForm.reason, patient_id: null } as any, { onSuccess: () => { setBlockOpen(false); setBlockForm({ time: "09:00", duration: "30 min", reason: "" }); } });
  };

  const openBookingForSlot = (hour: string) => {
    setForm((f) => ({ ...f, appointment_time: hour }));
    setNewOpen(true);
  };

  if (isLoading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground"><Calendar className="h-4 w-4 text-primary" /> Appointments</h1>
          {fromPatients && <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => navigate("/patients")}><ArrowLeft className="h-3.5 w-3.5" /> Back to Patients</Button>}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2" onClick={() => setBlockOpen(true)}><Ban className="h-4 w-4" /> Block Slots</Button>
          <Button className="gap-2 medical-gradient text-primary-foreground hover:opacity-90 border-0" onClick={() => setNewOpen(true)}><Plus className="h-4 w-4" /> Book Appointment</Button>
        </div>
      </div>

      <div className="flex gap-4">{[
        { label: "Today's Appointments", value: String(appointments.length), icon: CalendarDays, color: "text-primary" },
        { label: "Upcoming", value: String(appointments.filter(a => a.status === "scheduled").length), icon: Clock, color: "text-status-info" },
        { label: "Completed", value: String(appointments.filter(a => a.status === "completed").length), icon: CheckCircle, color: "text-status-success" },
        { label: "No Shows", value: String(appointments.filter(a => a.status === "no_show").length), icon: XCircle, color: "text-status-warning" },
      ].map((s) => (<Card key={s.label} className="flex-1 min-w-0"><CardContent className="p-4 flex items-center gap-3"><div className="h-8 w-7 rounded-lg bg-muted flex items-center justify-center shrink-0"><s.icon className={`h-4 w-4 ${s.color}`} /></div><div className="min-w-0"><div className="text-xl font-bold truncate">{s.value}</div><div className="text-xs text-muted-foreground truncate">{s.label}</div></div></CardContent></Card>))}</div>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="icon" onClick={() => setCurrentDate(d => subDays(d, 1))}><ChevronLeft className="h-4 w-4" /></Button>
              <CardTitle className="text-sm font-semibold">{format(currentDate, "EEEE, MMMM d, yyyy")}</CardTitle>
              <Button variant="ghost" size="icon" onClick={() => setCurrentDate(d => addDays(d, 1))}><ChevronRight className="h-4 w-4" /></Button>
            </div>
            <Tabs value={activeTab} onValueChange={setActiveTab}><TabsList className="h-8"><TabsTrigger value="day" className="text-xs h-8">Day</TabsTrigger><TabsTrigger value="list" className="text-xs h-8">List</TabsTrigger></TabsList></Tabs>
          </div>
        </CardHeader>
        <CardContent className="overflow-auto" style={{maxHeight: "calc(100vh - 300px)"}}>
          {activeTab === "day" && (
            <div className="space-y-1">
              {hours.map((hour) => {
                const appts = appointments.filter((a) => a.appointment_time.startsWith(hour.slice(0, 2)));
                return (
                  <div key={hour} className="flex gap-3 min-h-[48px]">
                    <div className="w-16 text-xs text-muted-foreground font-mono pt-1 shrink-0">{hour}</div>
                    <div className="flex-1 border-t border-border pt-1">
                      {appts.length > 0 ? <div className="space-y-1">{appts.map((a) => (
                        <div key={a.id} className={`p-2 rounded-md cursor-pointer hover:opacity-80 transition-opacity ${slotColors[a.status] || ""}`}>
                          <div className="flex items-center justify-between">
                            <div><span className="text-sm font-medium">{a.status === "blocked" ? "BLOCKED" : a.patient_name}</span><span className="text-xs text-muted-foreground ml-2">{formatTime(a.appointment_time)} • {a.duration}</span></div>
                            <div className="flex items-center gap-1">
                              {a.status === "scheduled" && <Button size="sm" variant="ghost" className="h-6 text-xs" onClick={() => updateAppt.mutate({ id: a.id, status: "completed" })}>✓</Button>}
                              <Badge variant="outline" className={`text-[10px] capitalize ${statusStyles[a.status]}`}>{a.status.replace("_", " ")}</Badge>
                            </div>
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5">{a.doctor} • {a.department} • {a.reason}</div>
                        </div>
                      ))}</div> : (
                        <button
                          onClick={() => openBookingForSlot(hour)}
                          className="w-full p-2 rounded-md border border-dashed border-border/60 hover:border-primary/40 hover:bg-primary/5 transition-colors text-left group"
                        >
                          <span className="text-xs text-muted-foreground/60 group-hover:text-primary transition-colors">Available — click to book</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {activeTab === "list" && (
            <Table><TableHeader><TableRow className="hover:bg-transparent"><TableHead className="text-[11px] font-semibold uppercase text-muted-foreground h-8 whitespace-nowrap">Time</TableHead><TableHead className="text-[11px] font-semibold uppercase text-muted-foreground h-8 whitespace-nowrap">Patient</TableHead><TableHead className="text-[11px] font-semibold uppercase text-muted-foreground h-8 whitespace-nowrap">Doctor</TableHead><TableHead className="text-[11px] font-semibold uppercase text-muted-foreground h-8 whitespace-nowrap">Department</TableHead><TableHead className="text-[11px] font-semibold uppercase text-muted-foreground h-8 whitespace-nowrap">Reason</TableHead><TableHead className="text-[11px] font-semibold uppercase text-muted-foreground h-8 whitespace-nowrap">Status</TableHead><TableHead className="text-[11px] font-semibold uppercase text-muted-foreground h-8 whitespace-nowrap">Created At</TableHead><TableHead className="text-[11px] font-semibold uppercase text-muted-foreground h-8 whitespace-nowrap">Created By</TableHead><TableHead className="text-[11px] font-semibold uppercase text-muted-foreground h-8 whitespace-nowrap">Updated At</TableHead><TableHead className="text-[11px] font-semibold uppercase text-muted-foreground h-8 whitespace-nowrap">Modified By</TableHead></TableRow></TableHeader>
              <TableBody>{appointments.length > 0 ? appointments.map((a) => (
                <TableRow key={a.id} style={{ height: 32 }}>
                  <TableCell className="font-mono text-[11px] whitespace-nowrap">{formatTime(a.appointment_time)}</TableCell>
                  <TableCell className="font-medium text-[11px] whitespace-nowrap">{a.patient_name}</TableCell>
                  <TableCell className="text-[11px] whitespace-nowrap">{a.doctor}</TableCell>
                  <TableCell className="text-[11px] whitespace-nowrap">{a.department}</TableCell>
                  <TableCell className="text-[11px] text-muted-foreground whitespace-nowrap truncate max-w-[150px]">{a.reason}</TableCell>
                  <TableCell><Badge variant="outline" size="xs" className={`capitalize ${statusStyles[a.status]}`}>{a.status.replace("_", " ")}</Badge></TableCell>
                  <TableCell className="text-[10px] text-muted-foreground whitespace-nowrap">{formatDate(a.created_at)}</TableCell>
                  <TableCell className="text-[10px] text-muted-foreground whitespace-nowrap">{a.created_by || "-"}</TableCell>
                  <TableCell className="text-[10px] text-muted-foreground whitespace-nowrap">{formatDate(a.updated_at)}</TableCell>
                  <TableCell className="text-[10px] text-muted-foreground whitespace-nowrap">{a.modified_by || "-"}</TableCell>
                </TableRow>
              )) : <TableRow><TableCell colSpan={10} className="h-24 text-center text-muted-foreground">No appointments for this date</TableCell></TableRow>}</TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <BookAppointmentDialog open={newOpen} onOpenChange={setNewOpen} form={form} setForm={setForm} onSubmit={handleCreate} isPending={createAppt.isPending} currentDate={currentDate} departments={departments.map(d => d.name)} doctors={doctors} />
      <BlockSlotDialog open={blockOpen} onOpenChange={setBlockOpen} form={blockForm} setForm={setBlockForm} onSubmit={handleBlock} isPending={createAppt.isPending} currentDate={currentDate} />
    </div>
  );
};

export default AppointmentsPage;
