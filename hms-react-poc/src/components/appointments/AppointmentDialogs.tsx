import { Loader2, X, CalendarPlus, Calendar, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";

interface BookAppointmentDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    form: { patient_name: string; department: string; doctor: string; appointment_time: string; duration: string; reason: string };
    setForm: React.Dispatch<React.SetStateAction<BookAppointmentDialogProps["form"]>>;
    onSubmit: () => void;
    isPending: boolean;
    currentDate: Date;
    departments: string[];
    doctors: string[];
}

export const BookAppointmentDialog = ({ open, onOpenChange, form, setForm, onSubmit, isPending, currentDate, departments, doctors }: BookAppointmentDialogProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Calendar className="h-3.5 w-3.5 text-primary" /> Book Appointment</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 -mt-2">
                <div className="p-2 rounded bg-muted/50 text-[11px] flex items-center gap-2 mb-2">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-muted-foreground">Scheduling for:</span>
                    <span className="font-bold text-primary">{format(currentDate, "MMM d, yyyy")}</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Patient Name</Label><Input value={form.patient_name} onChange={(e) => setForm(f => ({ ...f, patient_name: e.target.value }))} className="h-8 text-[11px]" /></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Doctor</Label>
                        <Select value={form.doctor} onValueChange={(v) => setForm(f => ({ ...f, doctor: v }))}>
                            <SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder="Select doctor" /></SelectTrigger>
                            <SelectContent>
                                {doctors.map((d) => <SelectItem key={d} value={d} className="text-[11px]">{d}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Department</Label>
                        <Select value={form.department} onValueChange={(v) => setForm(f => ({ ...f, department: v }))}>
                            <SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder="Select department" /></SelectTrigger>
                            <SelectContent>
                                {departments.map((d) => <SelectItem key={d} value={d} className="text-[11px]">{d}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Time</Label><Input type="time" value={form.appointment_time} onChange={(e) => setForm(f => ({ ...f, appointment_time: e.target.value }))} className="h-8 text-[11px]" /></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Duration</Label><Select value={form.duration} onValueChange={(v) => setForm(f => ({ ...f, duration: v }))}><SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="15 min" className="text-[11px]">15 min</SelectItem><SelectItem value="30 min" className="text-[11px]">30 min</SelectItem><SelectItem value="45 min" className="text-[11px]">45 min</SelectItem><SelectItem value="60 min" className="text-[11px]">60 min</SelectItem></SelectContent></Select></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Reason</Label><Input value={form.reason} onChange={(e) => setForm(f => ({ ...f, reason: e.target.value }))} className="h-8 text-[11px]" /></div>
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => onOpenChange(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
                <Button className="medical-gradient text-primary-foreground border-0" onClick={onSubmit} disabled={isPending}>
                    {isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <CalendarPlus className="h-4 w-4 mr-1.5" />}
                    Book Appointment
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
);

/* ───── Block Slot Dialog ───── */
interface BlockSlotDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    form: { time: string; duration: string; reason: string };
    setForm: React.Dispatch<React.SetStateAction<BlockSlotDialogProps["form"]>>;
    onSubmit: () => void;
    isPending: boolean;
    currentDate: Date;
}

export const BlockSlotDialog = ({ open, onOpenChange, form, setForm, onSubmit, isPending, currentDate }: BlockSlotDialogProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-sm">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Ban className="h-3.5 w-3.5 text-destructive" /> Block Time Slot</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 -mt-2">
                <div className="p-2 rounded bg-muted/50 text-[11px] flex items-center gap-2 mb-2">
                    <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-muted-foreground">Blocking on:</span>
                    <span className="font-bold text-destructive">{format(currentDate, "MMM d, yyyy")}</span>
                </div>
                <div className="space-y-3">
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Time</Label><Input type="time" value={form.time} onChange={(e) => setForm(f => ({ ...f, time: e.target.value }))} className="h-8 text-[11px]" /></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Duration</Label>
                        <Select value={form.duration} onValueChange={(v) => setForm(f => ({ ...f, duration: v }))}>
                            <SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="15 min" className="text-[11px]">15 min</SelectItem>
                                <SelectItem value="30 min" className="text-[11px]">30 min</SelectItem>
                                <SelectItem value="45 min" className="text-[11px]">45 min</SelectItem>
                                <SelectItem value="60 min" className="text-[11px]">60 min</SelectItem>
                                <SelectItem value="120 min" className="text-[11px]">2 hours</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Reason (optional)</Label><Input value={form.reason} onChange={(e) => setForm(f => ({ ...f, reason: e.target.value }))} placeholder="e.g. Lunch break, Meeting" className="h-8 text-[11px]" /></div>
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => onOpenChange(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
                <Button variant="destructive" onClick={onSubmit} disabled={isPending}>
                    {isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Ban className="h-4 w-4 mr-1.5" />}
                    Block Slot
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
);
