import { Barcode, UserPlus, Eye, Edit, X, Loader2, Filter, Save, Check, User, Phone, MapPin } from "lucide-react";
import { useFormatter } from "@/hooks/useFormatter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Patient } from "@/hooks/usePatients";
import { statusStyles } from "./PatientTable";

/* ───── Register Patient Dialog ───── */
interface RegisterDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    form: { first_name: string; last_name: string; date_of_birth: string; age: string; gender: string; phone: string; email: string; blood_group: string; address: string; street_address: string; city: string; state: string; zip_code: string; country: string; emergency_contact: string; next_of_kin_name: string; next_of_kin_relationship: string; insurance_id: string; department: string };
    setForm: (form: any) => void;
    onSubmit: () => void;
    isPending: boolean;
    nextMrn: string;
    nextBarcode: string;
}

export const RegisterPatientDialog = ({ open, onOpenChange, form, setForm, onSubmit, isPending, nextMrn, nextBarcode }: RegisterDialogProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-5xl">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><UserPlus className="h-3.5 w-3.5 text-primary" /> Register New Patient</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-4 gap-x-4 gap-y-3">
                <div className="col-span-4"><div className="flex items-center gap-2 border-b border-primary/20 pb-1.5"><User className="h-3.5 w-3.5 text-primary" /><Label className="text-[10px] font-bold uppercase text-primary tracking-wider">Personal Information</Label></div></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">First Name *</Label><Input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} placeholder="First name" className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Last Name *</Label><Input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} placeholder="Last name" className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Date of Birth</Label><Input type="date" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} className="h-8 text-[11px]" /></div>

                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Age</Label><Input type="number" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} placeholder="Age" className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Gender</Label>
                    <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v })}><SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Male" className="text-[11px]">Male</SelectItem><SelectItem value="Female" className="text-[11px]">Female</SelectItem><SelectItem value="Other" className="text-[11px]">Other</SelectItem></SelectContent></Select>
                </div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Phone *</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone number" className="h-8 text-[11px]" /></div>

                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email address" className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Blood Group</Label>
                    <Select value={form.blood_group} onValueChange={(v) => setForm({ ...form, blood_group: v })}><SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => <SelectItem key={bg} value={bg} className="text-[11px]">{bg}</SelectItem>)}</SelectContent></Select>
                </div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Insurance ID</Label><Input value={form.insurance_id} onChange={(e) => setForm({ ...form, insurance_id: e.target.value })} placeholder="Insurance ID" className="h-8 text-[11px]" /></div>

                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Department</Label>
                    <Select value={form.department} onValueChange={(v) => setForm({ ...form, department: v })}><SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder="Select department" /></SelectTrigger><SelectContent>{["Cardiology", "Obstetrics", "Neurology", "Oncology", "Orthopedics", "Dermatology", "Pulmonology", "ENT", "Nephrology", "Emergency", "Pediatrics"].map((d) => <SelectItem key={d} value={d} className="text-[11px]">{d}</SelectItem>)}</SelectContent></Select>
                </div>

                <div className="col-span-4 pt-2"><div className="flex items-center gap-2 border-b border-primary/20 pb-1.5"><Phone className="h-3.5 w-3.5 text-primary" /><Label className="text-[10px] font-bold uppercase text-primary tracking-wider">Emergency Contact / Next of Kin</Label></div></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Next of Kin Name</Label><Input value={form.next_of_kin_name} onChange={(e) => setForm({ ...form, next_of_kin_name: e.target.value })} placeholder="Full name of relation" className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Relationship</Label><Input value={form.next_of_kin_relationship} onChange={(e) => setForm({ ...form, next_of_kin_relationship: e.target.value })} placeholder="e.g. Spouse, Father" className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Emergency Phone</Label><Input value={form.emergency_contact} onChange={(e) => setForm({ ...form, emergency_contact: e.target.value })} placeholder="Phone number" className="h-8 text-[11px]" /></div>
                <div className="invisible" />

                <div className="col-span-4 pt-2"><div className="flex items-center gap-2 border-b border-primary/20 pb-1.5"><MapPin className="h-3.5 w-3.5 text-primary" /><Label className="text-[10px] font-bold uppercase text-primary tracking-wider">Mailing Address</Label></div></div>
                <div className="col-span-2 space-y-1.5"><Label className="text-[11px] font-medium">Street Address</Label><Input value={form.street_address} onChange={(e) => setForm({ ...form, street_address: e.target.value })} placeholder="Apartment, suite, unit, building, floor, etc." className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">City</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City" className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">State / Province</Label><Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="State" className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Zip / Postal Code</Label><Input value={form.zip_code} onChange={(e) => setForm({ ...form, zip_code: e.target.value })} placeholder="Zip" className="h-8 text-[11px]" /></div>
                <div className="space-y-1.5"><Label className="text-[11px] font-medium">Country</Label><Input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} placeholder="Country" className="h-8 text-[11px]" /></div>
                <div className="col-span-1 space-y-1.5"><Label className="text-[11px] font-medium">Additional Info</Label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Landmarks, etc." className="h-8 text-[11px]" /></div>
                <div className="invisible" />
            </div>
            <div className="p-3 rounded-lg bg-muted/50 mt-2 flex items-center gap-6">
                <div className="flex items-center gap-2 text-xs text-muted-foreground"><Barcode className="h-4 w-4" /><span>MRN:</span><span className="font-mono font-bold text-primary">{nextMrn}</span></div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground"><Barcode className="h-4 w-4" /><span>Barcode:</span><span className="font-mono font-bold text-primary">{nextBarcode}</span></div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => onOpenChange(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
                <Button className="medical-gradient text-primary-foreground border-0" onClick={onSubmit} disabled={isPending}>{isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <UserPlus className="h-4 w-4 mr-1.5" />} Register Patient</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
);

/* ───── View Patient Dialog ───── */
interface ViewDialogProps { open: boolean; onOpenChange: (open: boolean) => void; patient: Patient | null }

export const ViewPatientDialog = ({ open, onOpenChange, patient }: ViewDialogProps) => {
    const { formatDate } = useFormatter();
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader><DialogTitle className="flex items-center gap-2"><Eye className="h-3.5 w-3.5 text-primary" /> Patient Profile</DialogTitle></DialogHeader>
                {patient && (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div><h3 className="text-lg font-bold">{patient.full_name}</h3><span className="font-mono text-xs text-primary">{patient.mrn}</span></div>
                            <Badge variant="outline" className={`capitalize ${statusStyles[patient.status]}`}>{patient.status}</Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                            {[["First Name", patient.first_name], ["Last Name", patient.last_name], ["DOB", formatDate(patient.date_of_birth) || "-"], ["Age", patient.age ? `${patient.age} years` : "-"], ["Gender", patient.gender || "-"], ["Phone", patient.phone || "-"], ["Email", patient.email || "-"], ["Blood Group", patient.blood_group || "-"], ["Department", patient.department || "-"], ["Insurance ID", patient.insurance_id || "N/A"], ["Last Visit", patient.last_visit || "-"]].map(([label, value]) => (
                                <div key={label}><div className="text-xs text-muted-foreground">{label}</div><div className="font-medium">{value}</div></div>
                            ))}
                            <div className="col-span-1 space-y-1">
                                <div className="text-xs text-muted-foreground">Emergency Contact / Next of Kin</div>
                                <div className="font-medium text-[13px] flex flex-col">
                                    {patient.next_of_kin_name ? (
                                        <>
                                            <span>{patient.next_of_kin_name}</span>
                                            {patient.next_of_kin_relationship && <span className="text-xs text-muted-foreground">{patient.next_of_kin_relationship}</span>}
                                            {patient.emergency_contact && <span className="text-xs text-primary mt-0.5">{patient.emergency_contact}</span>}
                                        </>
                                    ) : (
                                        <span className="text-muted-foreground italic text-xs">{patient.emergency_contact || "No emergency contact"}</span>
                                    )}
                                </div>
                            </div>
                            <div className="col-span-2 space-y-1">
                                <div className="text-xs text-muted-foreground">Detailed Address</div>
                                <div className="font-medium text-sm">
                                    {patient.street_address || patient.city || patient.state || patient.zip_code || patient.country ? (
                                        <>
                                            {patient.street_address && <div>{patient.street_address}</div>}
                                            <div className="flex gap-1.5 capitalize">
                                                {patient.city && <span>{patient.city},</span>}
                                                {patient.state && <span>{patient.state}</span>}
                                                {patient.zip_code && <span className="text-muted-foreground">{patient.zip_code}</span>}
                                            </div>
                                            {patient.country && <div className="text-xs text-muted-foreground mt-0.5 italic">{patient.country}</div>}
                                        </>
                                    ) : (
                                        <span className="text-muted-foreground italic">No address provided</span>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-4 p-3 rounded-lg bg-muted/50">
                            <div className="flex items-center gap-2"><Barcode className="h-4 w-4 text-muted-foreground" /><span className="text-xs text-muted-foreground">MRN:</span><span className="font-mono text-sm font-bold text-primary">{patient.mrn}</span></div>
                            {patient.barcode && <div className="flex items-center gap-2"><Barcode className="h-4 w-4 text-muted-foreground" /><span className="text-xs text-muted-foreground">Barcode:</span><span className="font-mono text-sm font-bold text-primary">{patient.barcode}</span></div>}
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};

/* ───── Edit Patient Dialog ───── */
interface EditDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    patient: Patient | null;
    editForm: Record<string, string>;
    setEditForm: React.Dispatch<React.SetStateAction<Record<string, string>>>;
    onSubmit: () => void;
    isPending: boolean;
}

export const EditPatientDialog = ({ open, onOpenChange, patient, editForm, setEditForm, onSubmit, isPending }: EditDialogProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-5xl">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Edit className="h-3.5 w-3.5 text-primary" /> Edit Patient</DialogTitle>
            </DialogHeader>
            {patient && (
                <div className="grid grid-cols-4 gap-x-4 gap-y-3">
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">First Name</Label><Input defaultValue={patient.first_name} onChange={(e) => setEditForm((f) => ({ ...f, first_name: e.target.value }))} className="h-8 text-[11px]" /></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Last Name</Label><Input defaultValue={patient.last_name} onChange={(e) => setEditForm((f) => ({ ...f, last_name: e.target.value }))} className="h-8 text-[11px]" /></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Date of Birth</Label><Input type="date" defaultValue={patient.date_of_birth ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, date_of_birth: e.target.value }))} className="h-8 text-[11px]" /></div>

                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Age</Label><Input type="number" defaultValue={patient.age ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, age: e.target.value }))} className="h-8 text-[11px]" /></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Gender</Label>
                        <Select defaultValue={patient.gender ?? undefined} onValueChange={(v) => setEditForm((f) => ({ ...f, gender: v }))}><SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Male" className="text-[11px]">Male</SelectItem><SelectItem value="Female" className="text-[11px]">Female</SelectItem><SelectItem value="Other" className="text-[11px]">Other</SelectItem></SelectContent></Select>
                    </div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Phone</Label><Input defaultValue={patient.phone ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))} className="h-8 text-[11px]" /></div>

                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Email</Label><Input defaultValue={patient.email ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))} className="h-8 text-[11px]" /></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Blood Group</Label>
                        <Select defaultValue={patient.blood_group ?? undefined} onValueChange={(v) => setEditForm((f) => ({ ...f, blood_group: v }))}><SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger><SelectContent>{["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((bg) => <SelectItem key={bg} value={bg} className="text-[11px]">{bg}</SelectItem>)}</SelectContent></Select>
                    </div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Insurance ID</Label><Input defaultValue={patient.insurance_id ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, insurance_id: e.target.value }))} className="h-8 text-[11px]" /></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Status</Label>
                        <Select defaultValue={patient.status} onValueChange={(v) => setEditForm((f) => ({ ...f, status: v }))}><SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="active" className="text-[11px]">Active</SelectItem><SelectItem value="inactive" className="text-[11px]">Inactive</SelectItem><SelectItem value="deceased" className="text-[11px]">Deceased</SelectItem></SelectContent></Select>
                    </div>

                    <div className="col-span-4 space-y-1.5 pt-1"><div className="h-px bg-border/50 w-full mb-1" /><Label className="text-[10px] font-bold uppercase text-muted-foreground mr-2 tracking-wider">Emergency Contact / Next of Kin</Label></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Next of Kin Name</Label><Input defaultValue={patient.next_of_kin_name ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, next_of_kin_name: e.target.value }))} className="h-8 text-[11px]" /></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Relationship</Label><Input defaultValue={patient.next_of_kin_relationship ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, next_of_kin_relationship: e.target.value }))} className="h-8 text-[11px]" /></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Emergency Phone</Label><Input defaultValue={patient.emergency_contact ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, emergency_contact: e.target.value }))} className="h-8 text-[11px]" /></div>

                    <div className="col-span-4 space-y-1.5 pt-1"><div className="h-px bg-border/50 w-full mb-1" /><Label className="text-[10px] font-bold uppercase text-muted-foreground mr-2 tracking-wider">Mailing Address</Label></div>
                    <div className="col-span-2 space-y-1.5"><Label className="text-[11px] font-medium">Street Address</Label><Input defaultValue={patient.street_address ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, street_address: e.target.value }))} className="h-8 text-[11px]" /></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">City</Label><Input defaultValue={patient.city ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, city: e.target.value }))} className="h-8 text-[11px]" /></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">State</Label><Input defaultValue={patient.state ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, state: e.target.value }))} className="h-8 text-[11px]" /></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Zip Code</Label><Input defaultValue={patient.zip_code ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, zip_code: e.target.value }))} className="h-8 text-[11px]" /></div>
                    <div className="space-y-1.5"><Label className="text-[11px] font-medium">Country</Label><Input defaultValue={patient.country ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, country: e.target.value }))} className="h-8 text-[11px]" /></div>
                    <div className="col-span-1 space-y-1.5"><Label className="text-[11px] font-medium">Additional Info</Label><Input defaultValue={patient.address ?? ""} onChange={(e) => setEditForm((f) => ({ ...f, address: e.target.value }))} className="h-8 text-[11px]" /></div>
                </div>
            )}
            <DialogFooter>
                <Button variant="outline" onClick={() => onOpenChange(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
                <Button className="medical-gradient text-primary-foreground border-0" onClick={onSubmit} disabled={isPending}>{isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Save className="h-4 w-4 mr-1.5" />} Save Changes</Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
);

