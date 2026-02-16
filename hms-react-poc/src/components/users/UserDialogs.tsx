import { Loader2, X, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface AddUserDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    form: { employee_id: string; name: string; email: string; role: string; department: string; phone: string };
    setForm: React.Dispatch<React.SetStateAction<AddUserDialogProps["form"]>>;
    onSubmit: () => void;
    isPending: boolean;
}

export const AddUserDialog = ({ open, onOpenChange, form, setForm, onSubmit, isPending }: AddUserDialogProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><UserPlus className="h-3.5 w-3.5 text-primary" /> Add User</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 -mt-2">
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Employee ID *</Label><Input value={form.employee_id} onChange={(e) => setForm(f => ({ ...f, employee_id: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Full Name *</Label><Input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Email *</Label><Input value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">User Role</Label><Select value={form.role} onValueChange={(v) => setForm(f => ({ ...f, role: v }))}><SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="doctor" className="text-[11px]">Doctor</SelectItem><SelectItem value="nurse" className="text-[11px]">Nurse</SelectItem><SelectItem value="lab_technician" className="text-[11px]">Lab Technician</SelectItem><SelectItem value="radiologist" className="text-[11px]">Radiologist</SelectItem><SelectItem value="pharmacist" className="text-[11px]">Pharmacist</SelectItem><SelectItem value="billing" className="text-[11px]">Billing</SelectItem><SelectItem value="receptionist" className="text-[11px]">Receptionist</SelectItem><SelectItem value="admin" className="text-[11px]">Admin</SelectItem></SelectContent></Select></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Department</Label><Input value={form.department} onChange={(e) => setForm(f => ({ ...f, department: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Phone</Label><Input value={form.phone} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))} className="h-8 text-[11px]" /></div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => onOpenChange(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
                <Button className="medical-gradient text-primary-foreground border-0" onClick={onSubmit} disabled={isPending}>
                    {isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <UserPlus className="h-4 w-4 mr-1.5" />}
                    Add User
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
);
