import { Loader2, X, Hospital, Info } from "lucide-react";
import { useFormatter } from "@/hooks/useFormatter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Visit } from "@/hooks/useVisits";
import { useDepartments, useDoctors, useWards, useBeds, usePaymentTypes } from "@/hooks/useAppointments";

interface NewVisitDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    form: { patient_name: string; mrn: string; visit_type: string; department: string; doctor: string; ward: string; bed: string; payment_type: string };
    setForm: React.Dispatch<React.SetStateAction<{ patient_name: string; mrn: string; visit_type: string; department: string; doctor: string; ward: string; bed: string; payment_type: string }>>;
    onSubmit: () => void;
    isPending: boolean;
}

export const NewVisitDialog = ({ open, onOpenChange, form, setForm, onSubmit, isPending }: NewVisitDialogProps) => {
    const { data: departments = [] } = useDepartments();
    const { data: doctors = [] } = useDoctors();
    const { data: wards = [] } = useWards();
    const { data: beds = [] } = useBeds();
    const { data: paymentTypes = [] } = usePaymentTypes();

    // Filter beds by selected ward
    const filteredBeds = form.ward
        ? beds.filter(b => {
            const ward = wards.find(w => w.name === form.ward);
            return ward ? b.ward_id === ward.id : true;
          })
        : beds;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Hospital className="h-3.5 w-3.5 text-primary" /> New Visit</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-2 gap-4 -mt-2">
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Patient Name *</Label><Input value={form.patient_name} onChange={(e) => setForm(f => ({ ...f, patient_name: e.target.value }))} className="h-8 text-[11px]" /></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">MRN</Label><Input value={form.mrn} onChange={(e) => setForm(f => ({ ...f, mrn: e.target.value }))} className="h-8 text-[11px]" readOnly={!!form.mrn} /></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Visit Type</Label>
                        <Select value={form.visit_type} onValueChange={(v) => setForm(f => ({ ...f, visit_type: v }))}>
                            <SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="opd" className="text-[11px]">OPD</SelectItem>
                                <SelectItem value="ipd" className="text-[11px]">IPD</SelectItem>
                                <SelectItem value="emergency" className="text-[11px]">Emergency</SelectItem>
                                <SelectItem value="day_care" className="text-[11px]">Day Care</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Department</Label>
                        <Select value={form.department} onValueChange={(v) => setForm(f => ({ ...f, department: v }))}>
                            <SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder="Select department" /></SelectTrigger>
                            <SelectContent>{departments.map(d => <SelectItem key={d.id} value={d.name} className="text-[11px]">{d.name}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Doctor</Label>
                        <Select value={form.doctor} onValueChange={(v) => setForm(f => ({ ...f, doctor: v }))}>
                            <SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder="Select doctor" /></SelectTrigger>
                            <SelectContent>{doctors.map(d => <SelectItem key={d} value={d} className="text-[11px]">{d}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Ward</Label>
                        <Select value={form.ward} onValueChange={(v) => setForm(f => ({ ...f, ward: v, bed: "" }))}>
                            <SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder="Select ward" /></SelectTrigger>
                            <SelectContent>{wards.map(w => <SelectItem key={w.id} value={w.name} className="text-[11px]">{w.name}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Bed</Label>
                        <Select value={form.bed} onValueChange={(v) => setForm(f => ({ ...f, bed: v }))}>
                            <SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder="Select bed" /></SelectTrigger>
                            <SelectContent>{filteredBeds.map(b => <SelectItem key={b.id} value={b.bed_number} className="text-[11px]">{b.bed_number}{b.status !== "available" ? ` (${b.status})` : ""}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Payment</Label>
                        <Select value={form.payment_type} onValueChange={(v) => setForm(f => ({ ...f, payment_type: v }))}>
                            <SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder="Select payment" /></SelectTrigger>
                            <SelectContent>{paymentTypes.map(p => <SelectItem key={p} value={p} className="text-[11px]">{p}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
                    <Button className="medical-gradient text-primary-foreground border-0" onClick={onSubmit} disabled={isPending}>
                        {isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Hospital className="h-4 w-4 mr-1.5" />}
                        Create Visit
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

interface ViewVisitDialogProps { open: boolean; onOpenChange: (open: boolean) => void; visit: Visit | null }

export const ViewVisitDialog = ({ open, onOpenChange, visit }: ViewVisitDialogProps) => {
    const { formatDate } = useFormatter();
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Info className="h-3.5 w-3.5 text-primary" /> Visit Details</DialogTitle>
                </DialogHeader>
                {visit && <div className="grid grid-cols-2 gap-3 pt-2">
                    {Object.entries({ "Visit #": visit.visit_number, Patient: visit.patient_name, MRN: visit.mrn, Type: visit.visit_type, Status: visit.status, Department: visit.department, Doctor: visit.doctor, Ward: visit.ward, Bed: visit.bed, Date: formatDate(visit.visit_date), Payment: visit.payment_type }).map(([k, v]) => (
                        <div key={k} className="space-y-0.5"><div className="text-[11px] font-medium text-muted-foreground uppercase tracking-tight">{k}</div><div className="text-[11px] font-semibold">{(v as string) || "-"}</div></div>
                    ))}
                </div>}
            </DialogContent>
        </Dialog>
    );
};
