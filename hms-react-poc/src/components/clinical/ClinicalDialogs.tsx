import { Loader2, X, FileText, AlertCircle, Info } from "lucide-react";
import { useFormatter } from "@/hooks/useFormatter";
import type { ClinicalNote } from "@/hooks/useClinical";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface NewNoteDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    form: { patient_name: string; mrn: string; visit_number: string; note_type: string; title: string; content: string; author: string; author_role: string; department: string; subjective?: string; objective?: string; assessment?: string; plan?: string };
    setForm: React.Dispatch<React.SetStateAction<NewNoteDialogProps["form"]>>;
    onSubmit: () => void;
    isPending: boolean;
}

export const NewNoteDialog = ({ open, onOpenChange, form, setForm, onSubmit, isPending }: NewNoteDialogProps) => {
    const isSoap = form.note_type === "soap";
    const ta = "w-full rounded-md border border-input bg-background px-3 py-2 text-[11px] resize-none focus:outline-none focus:ring-1 focus:ring-primary";
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-[95vw] md:max-w-4xl max-h-[90vh] flex flex-col gap-0 p-0 overflow-hidden">
                <DialogHeader className="!mx-0 !-mt-0 !mb-1 px-6 py-3 border-b shrink-0 flex flex-row items-center">
                    <DialogTitle className="flex items-center gap-2 text-sm pr-6"><FileText className="h-4 w-4 text-primary" /> New Clinical Note</DialogTitle>
                </DialogHeader>
                <div className="flex-1 overflow-y-auto min-h-0 px-6 py-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5"><Label className="text-[11px] font-medium">Patient Name</Label><Input value={form.patient_name} onChange={(e) => setForm(f => ({ ...f, patient_name: e.target.value }))} className="h-8 text-[11px]" /></div>
                        <div className="space-y-1.5"><Label className="text-[11px] font-medium">MRN</Label><Input value={form.mrn} onChange={(e) => setForm(f => ({ ...f, mrn: e.target.value }))} className="h-8 text-[11px]" /></div>
                        <div className="space-y-1.5"><Label className="text-[11px] font-medium">Note Type</Label><Select value={form.note_type} onValueChange={(v) => setForm(f => ({ ...f, note_type: v }))}><SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger><SelectContent>{["soap", "progress", "admission", "discharge", "consultation", "procedure", "nursing"].map(t => <SelectItem key={t} value={t} className="text-[11px]">{t.toUpperCase()}</SelectItem>)}</SelectContent></Select></div>
                        <div className="space-y-1.5"><Label className="text-[11px] font-medium">Title</Label><Input value={form.title} onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))} className="h-8 text-[11px]" /></div>
                        <div className="space-y-1.5"><Label className="text-[11px] font-medium">Author</Label><Input value={form.author} onChange={(e) => setForm(f => ({ ...f, author: e.target.value }))} className="h-8 text-[11px]" /></div>
                        <div className="space-y-1.5"><Label className="text-[11px] font-medium">Department</Label><Input value={form.department} onChange={(e) => setForm(f => ({ ...f, department: e.target.value }))} className="h-8 text-[11px]" /></div>
                        {isSoap ? (
                            <>
                                <div className="space-y-1.5 col-span-2"><Label className="text-[11px] font-medium">Subjective</Label><textarea value={form.subjective || ""} onChange={(e) => setForm(f => ({ ...f, subjective: e.target.value }))} placeholder="Chief complaint, HPI, ROS..." className={`${ta} h-16`} /></div>
                                <div className="space-y-1.5 col-span-2"><Label className="text-[11px] font-medium">Objective</Label><textarea value={form.objective || ""} onChange={(e) => setForm(f => ({ ...f, objective: e.target.value }))} placeholder="Vitals, physical exam findings..." className={`${ta} h-16`} /></div>
                                <div className="space-y-1.5 col-span-2"><Label className="text-[11px] font-medium">Assessment</Label><textarea value={form.assessment || ""} onChange={(e) => setForm(f => ({ ...f, assessment: e.target.value }))} placeholder="Diagnosis, differential..." className={`${ta} h-16`} /></div>
                                <div className="space-y-1.5 col-span-2"><Label className="text-[11px] font-medium">Plan</Label><textarea value={form.plan || ""} onChange={(e) => setForm(f => ({ ...f, plan: e.target.value }))} placeholder="Treatment plan, orders, follow-up..." className={`${ta} h-16`} /></div>
                            </>
                        ) : (
                            <div className="space-y-1.5 col-span-2"><Label className="text-[11px] font-medium">Content</Label><textarea value={form.content} onChange={(e) => setForm(f => ({ ...f, content: e.target.value }))} className={`${ta} h-24`} /></div>
                        )}
                    </div>
                </div>
                <DialogFooter className="px-6 py-4 border-t shrink-0">
                    <Button variant="outline" onClick={() => onOpenChange(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
                    <Button className="medical-gradient text-primary-foreground border-0" onClick={onSubmit} disabled={isPending}>
                        {isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <FileText className="h-4 w-4 mr-1.5" />}
                        Create Note
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

interface NewAllergyDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    form: { allergen: string; allergy_type: string; severity: string; reaction: string };
    setForm: React.Dispatch<React.SetStateAction<NewAllergyDialogProps["form"]>>;
    onSubmit: () => void;
}

interface ViewNoteDialogProps { open: boolean; onOpenChange: (open: boolean) => void; note: ClinicalNote | null }

export const ViewNoteDialog = ({ open, onOpenChange, note }: ViewNoteDialogProps) => {
    const { formatDateTime } = useFormatter();
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Info className="h-3.5 w-3.5 text-primary" /> Clinical Note Details</DialogTitle>
                </DialogHeader>
                {note && <div className="grid grid-cols-2 gap-3 pt-2">
                    {Object.entries({ "Date/Time": formatDateTime(note.note_date), MRN: note.mrn, Patient: note.patient_name, Type: note.note_type, Title: note.title, Author: note.author, "Author Role": note.author_role, Department: note.department, Status: note.status, "Visit #": note.visit_number, Content: note.content }).map(([k, v]) => (
                        <div key={k} className={`space-y-0.5 ${k === "Content" ? "col-span-2" : ""}`}><div className="text-[11px] font-medium text-muted-foreground uppercase tracking-tight">{k}</div><div className="text-[11px] font-semibold">{(v as string) || "-"}</div></div>
                    ))}
                </div>}
            </DialogContent>
        </Dialog>
    );
};

export const NewAllergyDialog = ({ open, onOpenChange, form, setForm, onSubmit }: NewAllergyDialogProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><AlertCircle className="h-3.5 w-3.5 text-destructive" /> Add Allergy</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 -mt-2">
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Allergen</Label><Input value={form.allergen} onChange={(e) => setForm(f => ({ ...f, allergen: e.target.value }))} className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Type</Label><Select value={form.allergy_type} onValueChange={(v) => setForm(f => ({ ...f, allergy_type: v }))}><SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Drug" className="text-[11px]">Drug</SelectItem><SelectItem value="Food" className="text-[11px]">Food</SelectItem><SelectItem value="Environmental" className="text-[11px]">Environmental</SelectItem></SelectContent></Select></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Severity</Label><Select value={form.severity} onValueChange={(v) => setForm(f => ({ ...f, severity: v }))}><SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="mild" className="text-[11px]">Mild</SelectItem><SelectItem value="moderate" className="text-[11px]">Moderate</SelectItem><SelectItem value="severe" className="text-[11px]">Severe</SelectItem><SelectItem value="life_threatening" className="text-[11px]">Life Threatening</SelectItem></SelectContent></Select></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Reaction</Label><Input value={form.reaction} onChange={(e) => setForm(f => ({ ...f, reaction: e.target.value }))} className="h-8 text-[11px]" /></div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => onOpenChange(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
                <Button className="medical-gradient text-primary-foreground border-0" onClick={onSubmit}><AlertCircle className="h-4 w-4 mr-1.5" /> Add Allergy</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
);
