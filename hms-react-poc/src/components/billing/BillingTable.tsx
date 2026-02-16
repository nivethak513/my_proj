import { createColumnHelper } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { SortableHeader } from "@/components/ui/virtual-table";
import type { Invoice, Payment, InsuranceClaim } from "@/hooks/useBilling";

export const formatCurrency = (amount: number) =>
    `₹${amount.toLocaleString("en-IN")}`;

export const statusStyles: Record<string, string> = {
    draft: "bg-muted text-muted-foreground border-border",
    finalized: "status-badge-info",
    sent: "status-badge-info",
    partial: "status-badge-warning",
    paid: "status-badge-success",
    overdue: "status-badge-critical",
    cancelled: "status-badge-critical",
    pending: "status-badge-warning",
    denied: "status-badge-critical",
    completed: "status-badge-success",
};

/* ───── Invoice columns ───── */
/* ───── Invoice columns ───── */
const invHelper = createColumnHelper<Invoice>();
export const getInvoiceColumns = (
    formatDate: (d: any) => string,
    formatDateTime: (d: any) => string,
    onViewRecord?: (invoice: Invoice) => void,
    resolve?: (id: string | null | undefined) => string,
) => [
        invHelper.accessor("invoice_number", {
            header: ({ column }) => <SortableHeader label="Invoice #" column={column} />,
            cell: (info) => <span className="font-mono text-[11px] font-medium text-primary">{info.getValue()}</span>,
        }),
        invHelper.accessor("mrn", {
            header: ({ column }) => <SortableHeader label="MRN" column={column} />,
            cell: (info) => (
                <button onClick={() => onViewRecord?.(info.row.original)} className="font-mono text-[11px] text-primary hover:underline underline-offset-2 text-left cursor-pointer">{info.getValue()}</button>
            ),
        }),
        invHelper.accessor("patient_name", {
            header: ({ column }) => <SortableHeader label="Patient" column={column} />,
            cell: (info) => <span className="font-bold text-[11px]">{info.getValue()}</span>,
        }),
        invHelper.accessor("visit_number", {
            header: ({ column }) => <SortableHeader label="Visit" column={column} />,
            cell: (info) => <span className="font-mono text-[11px]">{info.getValue()}</span>,
        }),
        invHelper.accessor("invoice_date", {
            header: ({ column }) => <SortableHeader label="Date" column={column} />,
            cell: (info) => <span className="text-[11px]">{formatDate(info.getValue())}</span>,
        }),
        invHelper.accessor("total_amount", {
            header: ({ column }) => <SortableHeader label="Total" column={column} />,
            cell: (info) => <span className="font-medium">{formatCurrency(info.getValue())}</span>,
        }),
        invHelper.accessor("amount_paid", {
            header: ({ column }) => <SortableHeader label="Paid" column={column} />,
            cell: (info) => <span className="text-[hsl(var(--status-success))]">{formatCurrency(info.getValue())}</span>,
        }),
        invHelper.accessor("balance_due", {
            header: ({ column }) => <SortableHeader label="Balance" column={column} />,
            cell: (info) => (
                <span className={`font-medium ${info.getValue() > 0 ? "text-[hsl(var(--status-critical))]" : ""}`}>
                    {formatCurrency(info.getValue())}
                </span>
            ),
        }),
        invHelper.accessor("payment_type", {
            header: ({ column }) => <SortableHeader label="Type" column={column} />,
            cell: (info) => <span className="text-[11px]">{info.getValue()}</span>,
        }),
        invHelper.accessor("status", {
            header: ({ column }) => <SortableHeader label="Status" column={column} />,
            cell: (info) => (
                <Badge variant="outline" size="xs" className={`capitalize ${statusStyles[info.getValue()] || ""}`}>
                    {info.getValue()}
                </Badge>
            ),
        }),
        invHelper.accessor("created_at", {
            header: ({ column }) => <SortableHeader label="Created At" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{formatDateTime(info.getValue())}</span>,
        }),
        invHelper.accessor("created_by", {
            header: ({ column }) => <SortableHeader label="Created By" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{resolve ? resolve(info.getValue()) : (info.getValue() || "-")}</span>,
        }),
        invHelper.accessor("updated_at", {
            header: ({ column }) => <SortableHeader label="Updated At" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{formatDateTime(info.getValue())}</span>,
        }),
        invHelper.accessor("modified_by", {
            header: ({ column }) => <SortableHeader label="Modified By" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{resolve ? resolve(info.getValue()) : (info.getValue() || "-")}</span>,
        }),
        invHelper.display({
            id: "actions",
            header: () => null,
            cell: () => null, // overridden in page component
        }),
    ];

export { invHelper };

/* ───── Payment columns ───── */
const payHelper = createColumnHelper<Payment>();
export const getPaymentColumns = (
    formatDate: (d: any) => string,
    formatDateTime: (d: any) => string,
    onViewRecord?: (payment: Payment) => void,
    resolve?: (id: string | null | undefined) => string,
) => [
        payHelper.accessor("receipt_number", {
            header: ({ column }) => <SortableHeader label="Receipt #" column={column} />,
            cell: (info) => <span className="font-mono text-[11px] font-medium text-primary">{info.getValue()}</span>,
        }),
        payHelper.accessor("mrn", {
            header: ({ column }) => <SortableHeader label="MRN" column={column} />,
            cell: (info) => (
                <button onClick={() => onViewRecord?.(info.row.original)} className="font-mono text-[11px] text-primary hover:underline underline-offset-2 text-left cursor-pointer">{info.getValue()}</button>
            ),
        }),
        payHelper.accessor("patient_name", {
            header: ({ column }) => <SortableHeader label="Patient" column={column} />,
            cell: (info) => <span className="font-medium text-[11px]">{info.getValue()}</span>,
        }),
        payHelper.accessor("amount", {
            header: ({ column }) => <SortableHeader label="Amount" column={column} />,
            cell: (info) => <span className="font-medium">{formatCurrency(info.getValue())}</span>,
        }),
        payHelper.accessor("payment_method", {
            header: ({ column }) => <SortableHeader label="Method" column={column} />,
            cell: (info) => <span className="text-[11px]">{info.getValue()}</span>,
        }),
        payHelper.accessor("payment_date", {
            header: ({ column }) => <SortableHeader label="Date" column={column} />,
            cell: (info) => <span className="text-[11px]">{formatDate(info.getValue())}</span>,
        }),
        payHelper.accessor("status", {
            header: ({ column }) => <SortableHeader label="Status" column={column} />,
            cell: (info) => (
                <Badge variant="outline" size="xs" className={`capitalize ${statusStyles[info.getValue()] || ""}`}>
                    {info.getValue()}
                </Badge>
            ),
        }),
        payHelper.accessor("created_at", {
            header: ({ column }) => <SortableHeader label="Created At" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{formatDateTime(info.getValue())}</span>,
        }),
        payHelper.accessor("created_by", {
            header: ({ column }) => <SortableHeader label="Created By" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{resolve ? resolve(info.getValue()) : (info.getValue() || "-")}</span>,
        }),
        payHelper.accessor("updated_at", {
            header: ({ column }) => <SortableHeader label="Updated At" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{formatDateTime(info.getValue())}</span>,
        }),
        payHelper.accessor("modified_by", {
            header: ({ column }) => <SortableHeader label="Modified By" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{resolve ? resolve(info.getValue()) : (info.getValue() || "-")}</span>,
        }),
    ];

/* ───── Claim columns ───── */
const claimHelper = createColumnHelper<InsuranceClaim>();
export const getClaimColumns = (
    formatDate: (d: any) => string,
    formatDateTime: (d: any) => string,
    onViewRecord?: (claim: InsuranceClaim) => void,
    resolve?: (id: string | null | undefined) => string,
) => [
        claimHelper.accessor("claim_number", {
            header: ({ column }) => <SortableHeader label="Claim #" column={column} />,
            cell: (info) => <span className="font-mono text-[11px] font-medium text-primary">{info.getValue()}</span>,
        }),
        claimHelper.accessor("mrn", {
            header: ({ column }) => <SortableHeader label="MRN" column={column} />,
            cell: (info) => (
                <button onClick={() => onViewRecord?.(info.row.original)} className="font-mono text-[11px] text-primary hover:underline underline-offset-2 text-left cursor-pointer">{info.getValue()}</button>
            ),
        }),
        claimHelper.accessor("patient_name", {
            header: ({ column }) => <SortableHeader label="Patient" column={column} />,
            cell: (info) => <span className="font-medium text-[11px]">{info.getValue()}</span>,
        }),
        claimHelper.accessor("billed_amount", {
            header: ({ column }) => <SortableHeader label="Billed" column={column} />,
            cell: (info) => <span>{formatCurrency(info.getValue())}</span>,
        }),
        claimHelper.accessor("allowed_amount", {
            header: ({ column }) => <SortableHeader label="Allowed" column={column} />,
            cell: (info) => <span>{formatCurrency(info.getValue() ?? 0)}</span>,
        }),
        claimHelper.accessor("paid_amount", {
            header: ({ column }) => <SortableHeader label="Paid" column={column} />,
            cell: (info) => <span className="text-[hsl(var(--status-success))]">{formatCurrency(info.getValue() ?? 0)}</span>,
        }),
        claimHelper.accessor("status", {
            header: ({ column }) => <SortableHeader label="Status" column={column} />,
            cell: (info) => (
                <Badge variant="outline" size="xs" className={`capitalize ${statusStyles[info.getValue()] || ""}`}>
                    {info.getValue()}
                </Badge>
            ),
        }),
        claimHelper.accessor("created_at", {
            header: ({ column }) => <SortableHeader label="Created At" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{formatDateTime(info.getValue())}</span>,
        }),
        claimHelper.accessor("created_by", {
            header: ({ column }) => <SortableHeader label="Created By" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{resolve ? resolve(info.getValue()) : (info.getValue() || "-")}</span>,
        }),
        claimHelper.accessor("updated_at", {
            header: ({ column }) => <SortableHeader label="Updated At" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{formatDateTime(info.getValue())}</span>,
        }),
        claimHelper.accessor("modified_by", {
            header: ({ column }) => <SortableHeader label="Modified By" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{resolve ? resolve(info.getValue()) : (info.getValue() || "-")}</span>,
        }),
    ];
