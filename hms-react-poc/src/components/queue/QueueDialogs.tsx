import { Loader2, X, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface IssueTokenDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    form: { patient_name: string; department: string; priority: string };
    setForm: React.Dispatch<React.SetStateAction<IssueTokenDialogProps["form"]>>;
    onSubmit: () => void;
    isPending: boolean;
    departments: { id: string; name: string }[];
}

export const IssueTokenDialog = ({ open, onOpenChange, form, setForm, onSubmit, isPending, departments }: IssueTokenDialogProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Ticket className="h-3.5 w-3.5 text-primary" /> Issue Token</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 -mt-2">
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Patient Name</Label><Input value={form.patient_name} onChange={(e) => setForm(f => ({ ...f, patient_name: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Department</Label>
                    <Select value={form.department} onValueChange={(v) => setForm(f => ({ ...f, department: v }))}>
                        <SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder="Select department" /></SelectTrigger>
                        <SelectContent>
                            {departments.map((d) => <SelectItem key={d.id} value={d.name} className="text-[11px]">{d.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Priority</Label>
                    <Select value={form.priority} onValueChange={(v) => setForm(f => ({ ...f, priority: v }))}>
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
                <Button variant="outline" onClick={() => onOpenChange(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
                <Button className="medical-gradient text-primary-foreground border-0" onClick={onSubmit} disabled={isPending}>
                    {isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Ticket className="h-4 w-4 mr-1.5" />}
                    Issue Token
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
);
