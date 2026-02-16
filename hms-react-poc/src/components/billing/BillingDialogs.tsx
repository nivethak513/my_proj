import { Loader2, X, Receipt, CreditCard, Info } from "lucide-react";
import { useFormatter } from "@/hooks/useFormatter";
import type { Invoice, Payment, InsuranceClaim } from "@/hooks/useBilling";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { formatCurrency } from "./BillingTable";

interface NewInvoiceDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    form: { patient_name: string; mrn: string; visit_number: string; total_amount: string; payment_type: string };
    setForm: React.Dispatch<React.SetStateAction<{ patient_name: string; mrn: string; visit_number: string; total_amount: string; payment_type: string }>>;
    onSubmit: () => void;
    isPending: boolean;
}

export const NewInvoiceDialog = ({ open, onOpenChange, form, setForm, onSubmit, isPending }: NewInvoiceDialogProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Receipt className="h-3.5 w-3.5 text-primary" /> New Invoice</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 -mt-2">
                <div className="space-y-1.5">
                    <Label className="text-[11px] font-medium">Patient Name</Label>
                    <Input value={form.patient_name} onChange={(e) => setForm((f) => ({ ...f, patient_name: e.target.value }))} className="h-8 text-[11px]" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[11px] font-medium">MRN</Label>
                    <Input value={form.mrn} onChange={(e) => setForm((f) => ({ ...f, mrn: e.target.value }))} className="h-8 text-[11px]" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[11px] font-medium">Visit Number</Label>
                    <Input value={form.visit_number} onChange={(e) => setForm((f) => ({ ...f, visit_number: e.target.value }))} className="h-8 text-[11px]" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[11px] font-medium">Total Amount</Label>
                    <Input type="number" value={form.total_amount} onChange={(e) => setForm((f) => ({ ...f, total_amount: e.target.value }))} className="h-8 text-[11px]" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[11px] font-medium">Payment Type</Label>
                    <Input value={form.payment_type} onChange={(e) => setForm((f) => ({ ...f, payment_type: e.target.value }))} className="h-8 text-[11px]" />
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => onOpenChange(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
                <Button className="medical-gradient text-primary-foreground border-0" onClick={onSubmit} disabled={isPending}>
                    {isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Receipt className="h-4 w-4 mr-1.5" />}
                    Create Invoice
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
);

interface CollectPaymentDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    patientName: string;
    balanceDue: number;
    payAmount: string;
    setPayAmount: (val: string) => void;
    payMethod: string;
    setPayMethod: (val: string) => void;
    onSubmit: () => void;
    isPending: boolean;
}

interface ViewInvoiceDialogProps { open: boolean; onOpenChange: (open: boolean) => void; invoice: Invoice | null }

export const ViewInvoiceDialog = ({ open, onOpenChange, invoice }: ViewInvoiceDialogProps) => {
    const { formatDate } = useFormatter();
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Info className="h-3.5 w-3.5 text-primary" /> Invoice Details</DialogTitle>
                </DialogHeader>
                {invoice && <div className="grid grid-cols-2 gap-3 pt-2">
                    {Object.entries({ "Invoice #": invoice.invoice_number, MRN: invoice.mrn, Patient: invoice.patient_name, "Visit #": invoice.visit_number, Date: formatDate(invoice.invoice_date), Total: formatCurrency(invoice.total_amount), Paid: formatCurrency(invoice.amount_paid), Balance: formatCurrency(invoice.balance_due), "Payment Type": invoice.payment_type, Status: invoice.status }).map(([k, v]) => (
                        <div key={k} className="space-y-0.5"><div className="text-[11px] font-medium text-muted-foreground uppercase tracking-tight">{k}</div><div className="text-[11px] font-semibold">{(v as string) || "-"}</div></div>
                    ))}
                </div>}
            </DialogContent>
        </Dialog>
    );
};

interface ViewPaymentDialogProps { open: boolean; onOpenChange: (open: boolean) => void; payment: Payment | null }

export const ViewPaymentDialog = ({ open, onOpenChange, payment }: ViewPaymentDialogProps) => {
    const { formatDate } = useFormatter();
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Info className="h-3.5 w-3.5 text-primary" /> Payment Details</DialogTitle>
                </DialogHeader>
                {payment && <div className="grid grid-cols-2 gap-3 pt-2">
                    {Object.entries({ "Receipt #": payment.receipt_number, MRN: payment.mrn, Patient: payment.patient_name, Amount: formatCurrency(payment.amount), Method: payment.payment_method, Date: formatDate(payment.payment_date), Status: payment.status }).map(([k, v]) => (
                        <div key={k} className="space-y-0.5"><div className="text-[11px] font-medium text-muted-foreground uppercase tracking-tight">{k}</div><div className="text-[11px] font-semibold">{(v as string) || "-"}</div></div>
                    ))}
                </div>}
            </DialogContent>
        </Dialog>
    );
};

interface ViewClaimDialogProps { open: boolean; onOpenChange: (open: boolean) => void; claim: InsuranceClaim | null }

export const ViewClaimDialog = ({ open, onOpenChange, claim }: ViewClaimDialogProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg">
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Info className="h-3.5 w-3.5 text-primary" /> Insurance Claim Details</DialogTitle>
            </DialogHeader>
            {claim && <div className="grid grid-cols-2 gap-3 pt-2">
                {Object.entries({ "Claim #": claim.claim_number, MRN: claim.mrn, Patient: claim.patient_name, Billed: formatCurrency(claim.billed_amount), Allowed: formatCurrency(claim.allowed_amount ?? 0), Paid: formatCurrency(claim.paid_amount ?? 0), Status: claim.status }).map(([k, v]) => (
                    <div key={k} className="space-y-0.5"><div className="text-[11px] font-medium text-muted-foreground uppercase tracking-tight">{k}</div><div className="text-[11px] font-semibold">{(v as string) || "-"}</div></div>
                ))}
            </div>}
        </DialogContent>
    </Dialog>
);

export const CollectPaymentDialog = ({ open, onOpenChange, patientName, balanceDue, payAmount, setPayAmount, payMethod, setPayMethod, onSubmit, isPending }: CollectPaymentDialogProps) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><CreditCard className="h-3.5 w-3.5 text-primary" /> Collect Payment</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 -mt-2">
                <div className="p-2 rounded bg-muted/50 text-[11px] flex justify-between items-center mb-2">
                    <span className="text-muted-foreground">Patient: {patientName}</span>
                    <span className="font-bold text-primary">Balance: {formatCurrency(balanceDue)}</span>
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[11px] font-medium">Amount</Label>
                    <Input type="number" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="h-8 text-[11px]" placeholder="Enter amount" />
                </div>
                <div className="space-y-1.5">
                    <Label className="text-[11px] font-medium">Payment Method</Label>
                    <Input value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="h-8 text-[11px]" />
                </div>
            </div>
            <DialogFooter>
                <Button variant="outline" onClick={() => onOpenChange(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
                <Button className="medical-gradient text-primary-foreground border-0" onClick={onSubmit} disabled={isPending}>
                    {isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <CreditCard className="h-4 w-4 mr-1.5" />}
                    Record Payment
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
);
