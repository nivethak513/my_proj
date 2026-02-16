import { Loader2, X, ScanLine, Info } from "lucide-react";
import { useFormatter } from "@/hooks/useFormatter";
import type { RadOrder, ProcedureListItem } from "@/hooks/useRadiology";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface NewRadOrderDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    form: { patient_name: string; mrn: string; procedure_name: string; modality: string; body_part: string; priority: string };
    setForm: React.Dispatch<React.SetStateAction<NewRadOrderDialogProps["form"]>>;
    onSubmit: () => void;
    isPending: boolean;
    procedureList?: ProcedureListItem[];
}

export const NewRadOrderDialog = ({ open, onOpenChange, form, setForm, onSubmit, isPending, procedureList = [] }: NewRadOrderDialogProps) => {
    const activeProcedures = procedureList.filter(p => p.is_active);
    const handleProcedureChange = (name: string) => {
        const proc = procedureList.find(p => p.name === name);
        setForm(f => ({
            ...f,
            procedure_name: name,
            modality: proc?.modality || f.modality,
            body_part: proc?.body_part || f.body_part,
        }));
    };
    return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><ScanLine className="h-3.5 w-3.5 text-primary" /> New Imaging Order</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 -mt-2">
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Patient Name</Label><Input value={form.patient_name} onChange={(e) => setForm(f => ({ ...f, patient_name: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">MRN</Label><Input value={form.mrn} onChange={(e) => setForm(f => ({ ...f, mrn: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Procedure *</Label>
                    <Select value={form.procedure_name} onValueChange={handleProcedureChange}>
                        <SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder="Select procedure" /></SelectTrigger>
                        <SelectContent className="max-h-[200px]">
                            {activeProcedures.map(p => <SelectItem key={p.id} value={p.name} className="text-[11px]">{p.name}{p.modality ? ` (${p.modality})` : ""}</SelectItem>)}
                            {activeProcedures.length === 0 && <div className="px-2 py-1.5 text-[11px] text-muted-foreground">No procedures. Add from Procedure List tab.</div>}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[11px] font-medium">Modality</Label>
                    <Select value={form.modality} onValueChange={(v) => setForm(f => ({ ...f, modality: v }))}>
                        <SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="CT" className="text-[11px]">CT</SelectItem>
                            <SelectItem value="MRI" className="text-[11px]">MRI</SelectItem>
                            <SelectItem value="X-Ray" className="text-[11px]">X-Ray</SelectItem>
                            <SelectItem value="Ultrasound" className="text-[11px]">Ultrasound</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Body Part</Label><Input value={form.body_part} onChange={(e) => setForm(f => ({ ...f, body_part: e.target.value }))} className="h-8 text-[11px]" /></div>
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
                    {isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <ScanLine className="h-4 w-4 mr-1.5" />}
                    Create Order
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
    );
};

interface ViewRadOrderDialogProps { open: boolean; onOpenChange: (open: boolean) => void; order: RadOrder | null }

export const ViewRadOrderDialog = ({ open, onOpenChange, order }: ViewRadOrderDialogProps) => {
    const { formatDateTime } = useFormatter();
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Info className="h-3.5 w-3.5 text-primary" /> Radiology Order Details</DialogTitle>
                </DialogHeader>
                {order && <div className="grid grid-cols-2 gap-3 pt-2">
                    {Object.entries({ "Order #": order.order_number, "Accession #": order.accession_number, MRN: order.mrn, Patient: order.patient_name, Procedure: order.procedure_name, Modality: order.modality, "Body Part": order.body_part, Priority: order.priority, Status: order.status, "Ordered By": order.ordered_by, "Scheduled": formatDateTime(order.scheduled_date), "Critical Finding": order.has_critical_finding ? "Yes" : "No" }).map(([k, v]) => (
                        <div key={k} className="space-y-0.5"><div className="text-[11px] font-medium text-muted-foreground uppercase tracking-tight">{k}</div><div className="text-[11px] font-semibold">{(v as string) || "-"}</div></div>
                    ))}
                </div>}
            </DialogContent>
        </Dialog>
    );
};
