import { Loader2, X, Printer, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface AddPrinterDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    form: { name: string; location: string; ip_address: string; printer_type: string; paper_size: string; department: string };
    setForm: React.Dispatch<React.SetStateAction<AddPrinterDialogProps["form"]>>;
    onSubmit: () => void;
    isPending: boolean;
}

export const AddPrinterDialog = ({ open, onOpenChange, form, setForm, onSubmit, isPending }: AddPrinterDialogProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Printer className="h-3.5 w-3.5 text-primary" /> Add Printer</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 -mt-2">
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Name *</Label><Input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Location</Label><Input value={form.location} onChange={(e) => setForm(f => ({ ...f, location: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">IP Address</Label><Input value={form.ip_address} onChange={(e) => setForm(f => ({ ...f, ip_address: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Type</Label><Select value={form.printer_type} onValueChange={(v) => setForm(f => ({ ...f, printer_type: v }))}><SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="thermal_label" className="text-[11px]">Thermal Label</SelectItem><SelectItem value="laser" className="text-[11px]">Laser</SelectItem><SelectItem value="inkjet" className="text-[11px]">Inkjet</SelectItem></SelectContent></Select></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Paper Size</Label><Input value={form.paper_size} onChange={(e) => setForm(f => ({ ...f, paper_size: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Department</Label><Input value={form.department} onChange={(e) => setForm(f => ({ ...f, department: e.target.value }))} className="h-8 text-[11px]" /></div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => onOpenChange(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
                <Button className="medical-gradient text-primary-foreground border-0" onClick={onSubmit} disabled={isPending}>
                    {isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Printer className="h-4 w-4 mr-1.5" />}
                    Add Printer
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
);

interface NewLabelTemplateDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    form: { name: string; label_type: string; width: string; height: string; orientation: string };
    setForm: React.Dispatch<React.SetStateAction<NewLabelTemplateDialogProps["form"]>>;
    onSubmit: () => void;
}

export const NewLabelTemplateDialog = ({ open, onOpenChange, form, setForm, onSubmit }: NewLabelTemplateDialogProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Tag className="h-3.5 w-3.5 text-primary" /> New Label Template</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 -mt-2">
                <div className="space-y-1.5 col-span-2"><Label className="text-[11px] font-medium">Name *</Label><Input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Type</Label><Select value={form.label_type} onValueChange={(v) => setForm(f => ({ ...f, label_type: v }))}><SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="patient_id" className="text-[11px]">Patient ID</SelectItem><SelectItem value="specimen" className="text-[11px]">Specimen</SelectItem><SelectItem value="medication" className="text-[11px]">Medication</SelectItem><SelectItem value="wristband" className="text-[11px]">Wristband</SelectItem></SelectContent></Select></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Orientation</Label><Select value={form.orientation} onValueChange={(v) => setForm(f => ({ ...f, orientation: v }))}><SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="landscape" className="text-[11px]">Landscape</SelectItem><SelectItem value="portrait" className="text-[11px]">Portrait</SelectItem></SelectContent></Select></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Width (in)</Label><Input type="number" value={form.width} onChange={(e) => setForm(f => ({ ...f, width: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Height (in)</Label><Input type="number" value={form.height} onChange={(e) => setForm(f => ({ ...f, height: e.target.value }))} className="h-8 text-[11px]" /></div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => onOpenChange(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
                <Button className="medical-gradient text-primary-foreground border-0" onClick={onSubmit}><Tag className="h-4 w-4 mr-1.5" /> Create Template</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
);
