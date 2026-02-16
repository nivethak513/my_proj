import { Loader2, X, Pill, Info } from "lucide-react";
import { useFormatter } from "@/hooks/useFormatter";
import type { MedOrder, MedicationListItem } from "@/hooks/useMedications";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface NewMedOrderDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    form: { patient_name: string; mrn: string; medication: string; dose: string; route: string; frequency: string; priority: string };
    setForm: React.Dispatch<React.SetStateAction<NewMedOrderDialogProps["form"]>>;
    onSubmit: () => void;
    isPending: boolean;
    medicationList?: MedicationListItem[];
}

export const NewMedOrderDialog = ({ open, onOpenChange, form, setForm, onSubmit, isPending, medicationList = [] }: NewMedOrderDialogProps) => {
    const activeMeds = medicationList.filter(m => m.is_active);
    const handleMedChange = (name: string) => {
        const med = medicationList.find(m => m.name === name);
        setForm(f => ({
            ...f,
            medication: name,
            dose: med?.default_dose || f.dose,
            route: med?.default_route || f.route,
            frequency: med?.default_frequency || f.frequency,
        }));
    };
    const routes = ["Oral", "IV", "IM", "SC", "Topical", "Inhaled", "Sublingual", "Rectal", "Transdermal", "Ophthalmic", "Otic", "Nasal"];
    return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Pill className="h-3.5 w-3.5 text-primary" /> New Medication Order</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 -mt-2">
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Patient Name</Label><Input value={form.patient_name} onChange={(e) => setForm(f => ({ ...f, patient_name: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">MRN</Label><Input value={form.mrn} onChange={(e) => setForm(f => ({ ...f, mrn: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Medication *</Label>
                    <Select value={form.medication} onValueChange={handleMedChange}>
                        <SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder="Select medication" /></SelectTrigger>
                        <SelectContent className="max-h-[200px]">
                            {activeMeds.map(m => <SelectItem key={m.id} value={m.name} className="text-[11px]">{m.name}{m.category ? ` (${m.category})` : ""}</SelectItem>)}
                            {activeMeds.length === 0 && <div className="px-2 py-1.5 text-[11px] text-muted-foreground">No medications. Add from Medications List tab.</div>}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Dose</Label><Input value={form.dose} onChange={(e) => setForm(f => ({ ...f, dose: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Route</Label>
                    <Select value={form.route} onValueChange={(v) => setForm(f => ({ ...f, route: v }))}>
                        <SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger>
                        <SelectContent className="max-h-[200px]">
                            {routes.map(r => <SelectItem key={r} value={r} className="text-[11px]">{r}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Frequency</Label><Input value={form.frequency} onChange={(e) => setForm(f => ({ ...f, frequency: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5">
                    <Label className="text-[11px] font-medium">Priority</Label>
                    <Select value={form.priority} onValueChange={(v) => setForm(f => ({ ...f, priority: v }))}>
                        <SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="routine" className="text-[11px]">Routine</SelectItem>
                            <SelectItem value="urgent" className="text-[11px]">Urgent</SelectItem>
                            <SelectItem value="stat" className="text-[11px]">STAT</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => onOpenChange(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
                <Button className="medical-gradient text-primary-foreground border-0" onClick={onSubmit} disabled={isPending}>
                    {isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Pill className="h-4 w-4 mr-1.5" />}
                    Create Order
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
    );
};

interface ViewMedOrderDialogProps { open: boolean; onOpenChange: (open: boolean) => void; order: MedOrder | null }

export const ViewMedOrderDialog = ({ open, onOpenChange, order }: ViewMedOrderDialogProps) => {
    const { formatDateTime } = useFormatter();
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Info className="h-3.5 w-3.5 text-primary" /> Medication Order Details</DialogTitle>
                </DialogHeader>
                {order && <div className="grid grid-cols-2 gap-3 pt-2">
                    {Object.entries({ "Order #": order.order_number, MRN: order.mrn, Patient: order.patient_name, Medication: order.medication, Dose: order.dose, Route: order.route, Frequency: order.frequency, Priority: order.priority, Status: order.status, "Ordered By": order.ordered_by, "Ordered At": formatDateTime(order.ordered_at), "Allergy Checked": order.allergy_checked ? "Yes" : "No", "Interaction Checked": order.interaction_checked ? "Yes" : "No" }).map(([k, v]) => (
                        <div key={k} className="space-y-0.5"><div className="text-[11px] font-medium text-muted-foreground uppercase tracking-tight">{k}</div><div className="text-[11px] font-semibold">{(v as string) || "-"}</div></div>
                    ))}
                </div>}
            </DialogContent>
        </Dialog>
    );
};
