import { Loader2, X, FlaskConical, Info } from "lucide-react";
import { useFormatter } from "@/hooks/useFormatter";
import type { LabOrder, TestNameListItem } from "@/hooks/useLaboratory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface NewLabOrderDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    form: { patient_name: string; mrn: string; test_name: string; sample_type: string; priority: string };
    setForm: React.Dispatch<React.SetStateAction<NewLabOrderDialogProps["form"]>>;
    onSubmit: () => void;
    isPending: boolean;
    testNameList?: TestNameListItem[];
}

export const NewLabOrderDialog = ({ open, onOpenChange, form, setForm, onSubmit, isPending, testNameList = [] }: NewLabOrderDialogProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><FlaskConical className="h-3.5 w-3.5 text-primary" /> New Lab Order</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 -mt-2">
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Patient Name</Label><Input value={form.patient_name} onChange={(e) => setForm(f => ({ ...f, patient_name: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">MRN</Label><Input value={form.mrn} onChange={(e) => setForm(f => ({ ...f, mrn: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Test Name *</Label>
                    <Select value={form.test_name} onValueChange={(v) => setForm(f => ({ ...f, test_name: v }))}>
                        <SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder="Select test" /></SelectTrigger>
                        <SelectContent className="max-h-[200px]">
                            {testNameList.filter(t => t.is_active).map(t => <SelectItem key={t.id} value={t.name} className="text-[11px]">{t.name}{t.category ? ` (${t.category})` : ""}</SelectItem>)}
                            {testNameList.filter(t => t.is_active).length === 0 && <div className="px-2 py-1.5 text-[11px] text-muted-foreground">No tests. Add from Test Name List tab.</div>}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[11px] font-medium">Sample Type</Label>
                    <Select value={form.sample_type} onValueChange={(v) => setForm(f => ({ ...f, sample_type: v }))}>
                        <SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Blood" className="text-[11px]">Blood</SelectItem>
                            <SelectItem value="Urine" className="text-[11px]">Urine</SelectItem>
                            <SelectItem value="CSF" className="text-[11px]">CSF</SelectItem>
                            <SelectItem value="Tissue" className="text-[11px]">Tissue</SelectItem>
                            <SelectItem value="Swab" className="text-[11px]">Swab</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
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
                    {isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <FlaskConical className="h-4 w-4 mr-1.5" />}
                    Create Order
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
);

interface ViewLabOrderDialogProps { open: boolean; onOpenChange: (open: boolean) => void; order: LabOrder | null }

export const ViewLabOrderDialog = ({ open, onOpenChange, order }: ViewLabOrderDialogProps) => {
    const { formatDateTime } = useFormatter();
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Info className="h-3.5 w-3.5 text-primary" /> Lab Order Details</DialogTitle>
                </DialogHeader>
                {order && <div className="grid grid-cols-2 gap-3 pt-2">
                    {Object.entries({ "Order #": order.order_number, MRN: order.mrn, Patient: order.patient_name, Test: order.test_name, Category: order.category, "Sample ID": order.sample_id, Priority: order.priority, Status: order.status, "Ordered By": order.ordered_by, "Ordered At": formatDateTime(order.ordered_at), Critical: order.is_critical ? "Yes" : "No" }).map(([k, v]) => (
                        <div key={k} className="space-y-0.5"><div className="text-[11px] font-medium text-muted-foreground uppercase tracking-tight">{k}</div><div className="text-[11px] font-semibold">{(v as string) || "-"}</div></div>
                    ))}
                </div>}
            </DialogContent>
        </Dialog>
    );
};
