import { useState, useMemo } from "react";
import { useReactTable, getCoreRowModel, getFilteredRowModel, getSortedRowModel } from "@tanstack/react-table";
import { useTableState } from "@/hooks/useTableState";
import { Search, Plus, Eye, ChevronDown, MoreHorizontal, FileText, Receipt, Loader2, Filter, Download } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { VirtualTable, SelectionHeader, SelectionCell } from "@/components/ui/virtual-table";
import { ColumnVisibility } from "@/components/ui/column-visibility";
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
    DropdownMenuSeparator, DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ExportDialog } from "@/components/ui/export-dialog";
import {
    useInvoices, useCreateInvoice, useUpdateInvoice,
    usePayments, useCreatePayment, useInsuranceClaims,
    type Invoice,
} from "@/hooks/useBilling";
import { toast } from "sonner";
import {
    getInvoiceColumns, getPaymentColumns, getClaimColumns, invHelper,
    statusStyles, formatCurrency,
} from "@/components/billing/BillingTable";
import { NewInvoiceDialog, CollectPaymentDialog, ViewInvoiceDialog, ViewPaymentDialog, ViewClaimDialog } from "@/components/billing/BillingDialogs";
import type { Payment, InsuranceClaim } from "@/hooks/useBilling";

import { useFormatter } from "@/hooks/useFormatter";
import { useUserResolver } from "@/hooks/useUserResolver";

const BillingPage = () => {
    const { data: invoices = [], isLoading } = useInvoices();
    const { data: payments = [] } = usePayments();
    const { data: claims = [] } = useInsuranceClaims();
    const createInvoice = useCreateInvoice();
    const updateInvoice = useUpdateInvoice();
    const createPayment = useCreatePayment();
    const { formatDate, formatDateTime } = useFormatter();
    const { resolve } = useUserResolver();

    const [activeTab, setActiveTab] = useState("invoices");
    const [newOpen, setNewOpen] = useState(false);
    const [payOpen, setPayOpen] = useState(false);
    const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
    const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
    const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
    const [selectedClaimId, setSelectedClaimId] = useState<string | null>(null);
    const [form, setForm] = useState({ patient_name: "", mrn: "", visit_number: "", total_amount: "", payment_type: "Self Pay" });
    const [payAmount, setPayAmount] = useState("");
    const [payMethod, setPayMethod] = useState("Cash");
    const [viewInvOpen, setViewInvOpen] = useState(false);
    const [viewInvoice, setViewInvoice] = useState<Invoice | null>(null);
    const [viewPayOpen, setViewPayOpen] = useState(false);
    const [viewPayment, setViewPayment] = useState<Payment | null>(null);
    const [viewClaimOpen, setViewClaimOpen] = useState(false);
    const [viewClaim, setViewClaim] = useState<InsuranceClaim | null>(null);

    const invTs = useTableState("billing-invoices");
    const payTs = useTableState("billing-payments");
    const claimTs = useTableState("billing-claims");
    const [invStatusFilter, setInvStatusFilter] = useState<string | null>(null);
    const [claimStatusFilter, setClaimStatusFilter] = useState<string | null>(null);
    const [exportInvOpen, setExportInvOpen] = useState(false);
    const [exportPayOpen, setExportPayOpen] = useState(false);
    const [exportClaimOpen, setExportClaimOpen] = useState(false);

    const handleCreate = () => {
        const inv = `INV-${new Date().getFullYear()}-${String(invoices.length + 1).padStart(4, "0")}`;
        const total = parseFloat(form.total_amount) || 0;
        createInvoice.mutate({
            invoice_number: inv, patient_name: form.patient_name, mrn: form.mrn,
            visit_number: form.visit_number, invoice_date: new Date().toISOString().split("T")[0],
            total_amount: total, amount_paid: 0, balance_due: total, status: "draft",
            payment_type: form.payment_type, patient_id: null, visit_id: null,
        } as any, {
            onSuccess: () => {
                setNewOpen(false);
                setForm({ patient_name: "", mrn: "", visit_number: "", total_amount: "", payment_type: "Self Pay" });
            },
        });
    };

    const handlePay = () => {
        if (!selectedInvoice) return;
        const amt = parseFloat(payAmount) || 0;
        const rn = `RCP-${new Date().getFullYear()}-${String(payments.length + 1).padStart(4, "0")}`;
        createPayment.mutate({
            receipt_number: rn, invoice_id: selectedInvoice.id, patient_name: selectedInvoice.patient_name,
            amount: amt, payment_method: payMethod, payment_date: new Date().toISOString().split("T")[0], status: "completed",
        } as any, {
            onSuccess: () => {
                const newPaid = selectedInvoice.amount_paid + amt;
                const newBal = selectedInvoice.total_amount - newPaid;
                updateInvoice.mutate({ id: selectedInvoice.id, amount_paid: newPaid, balance_due: Math.max(0, newBal), status: newBal <= 0 ? "paid" : "partial" });
                setPayOpen(false); setPayAmount(""); setPayMethod("Cash");
            },
        });
    };

    // Filtered data
    const filteredInvoices = useMemo(() => invStatusFilter ? invoices.filter((i) => i.status === invStatusFilter) : invoices, [invoices, invStatusFilter]);
    const filteredClaims = useMemo(() => claimStatusFilter ? claims.filter((c) => c.status === claimStatusFilter) : claims, [claims, claimStatusFilter]);

    // Override the actions column for invoices with actual handlers
    const selectCol = {
        id: "select",
        header: ({ table }: any) => <SelectionHeader table={table} />,
        cell: ({ row }: any) => <SelectionCell row={row} />,
        size: 40, enableSorting: false, enableColumnFilter: false, enableResizing: false,
    };

    const invoiceColumnsWithActions = useMemo(() => {
        const cols = [selectCol, ...getInvoiceColumns(formatDate, formatDateTime, (inv) => { setViewInvoice(inv); setViewInvOpen(true); }, resolve)];
        cols[cols.length - 1] = invHelper.display({
            id: "actions",
            header: () => null,
            cell: (info) => (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem className="gap-2 text-xs"><Eye className="h-3.5 w-3.5" /> View</DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 text-xs" onClick={() => { setSelectedInvoice(info.row.original); setPayOpen(true); }}><Receipt className="h-3.5 w-3.5" /> Collect Payment</DropdownMenuItem>
                        <DropdownMenuItem className="gap-2 text-xs" onClick={() => toast.success("Invoice printed (mock)")}><FileText className="h-3.5 w-3.5" /> Print Invoice</DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ),
        });
        return cols;
    }, [formatDate, formatDateTime, resolve]);

    const paymentColumnsFormatted = useMemo(() => [selectCol, ...getPaymentColumns(formatDate, formatDateTime, (p) => { setViewPayment(p); setViewPayOpen(true); }, resolve)], [formatDate, formatDateTime, resolve]);
    const claimColumnsFormatted = useMemo(() => [selectCol, ...getClaimColumns(formatDate, formatDateTime, (c) => { setViewClaim(c); setViewClaimOpen(true); }, resolve)], [formatDate, formatDateTime, resolve]);

    // Tables
    const invoiceTable = useReactTable({ data: filteredInvoices, columns: invoiceColumnsWithActions, state: invTs.tableState, ...invTs.tableHandlers, enableRowSelection: true, columnResizeMode: "onChange", getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel() });
    const paymentTable = useReactTable({ data: payments, columns: paymentColumnsFormatted, state: payTs.tableState, ...payTs.tableHandlers, enableRowSelection: true, columnResizeMode: "onChange", getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel() });
    const claimTable = useReactTable({ data: filteredClaims, columns: claimColumnsFormatted, state: claimTs.tableState, ...claimTs.tableHandlers, enableRowSelection: true, columnResizeMode: "onChange", getCoreRowModel: getCoreRowModel(), getFilteredRowModel: getFilteredRowModel(), getSortedRowModel: getSortedRowModel() });

    // Checkbox-selected invoice (for enabling actions)
    const invCheckedRows = invoiceTable.getSelectedRowModel().rows;
    const checkedInvoice = invCheckedRows.length > 0 ? (invCheckedRows[0].original as Invoice) : null;
    const hasInvCheckbox = !!checkedInvoice;

    const handleOpenNewInvoice = () => {
        if (checkedInvoice) {
            setForm(f => ({ ...f, patient_name: checkedInvoice.patient_name || "", mrn: checkedInvoice.mrn || "", visit_number: checkedInvoice.visit_number || "" }));
        }
        setNewOpen(true);
    };

    const handleOpenCollectPayment = () => {
        if (checkedInvoice) {
            setSelectedInvoice(checkedInvoice);
            setPayOpen(true);
        }
    };

    if (isLoading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>;

    const invoiceStatuses = ["draft", "finalized", "sent", "partial", "paid", "overdue", "cancelled"];
    const claimStatuses = ["pending", "partial", "paid", "denied"];

    return (
        <div className="space-y-4 animate-fade-in">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground"><Receipt className="h-4 w-4 text-primary" /> Billing</h1>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" className="gap-2" disabled={!hasInvCheckbox} onClick={handleOpenCollectPayment}><Receipt className="h-4 w-4" /> Collect Payment</Button>
                    <Button className="gap-2 medical-gradient text-primary-foreground hover:opacity-90 border-0" disabled={!hasInvCheckbox} onClick={handleOpenNewInvoice}><Plus className="h-4 w-4" /> New Invoice</Button>
                </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList>
                    <TabsTrigger value="invoices">Invoices</TabsTrigger>
                    <TabsTrigger value="payments">Payments</TabsTrigger>
                    <TabsTrigger value="claims">Insurance Claims</TabsTrigger>
                </TabsList>

                <TabsContent value="invoices"><Card><CardHeader className="px-4 py-2.5 shrink-0"><div className="flex items-center gap-3">
                    <div className="relative w-[250px]"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" /><Input placeholder="Search..." value={invTs.globalFilter} onChange={(e) => invTs.setGlobalFilter(e.target.value)} className="pl-8 h-7 text-xs bg-muted/40 border-input focus:border-primary/30" /></div>
                    <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="sm" className={`gap-1.5 h-7 ${invStatusFilter ? "border-primary text-primary" : ""}`}><Filter className="h-3.5 w-3.5" />{invStatusFilter ? invStatusFilter.charAt(0).toUpperCase() + invStatusFilter.slice(1) : "Status"}</Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="start"><DropdownMenuLabel className="text-xs">Filter by Status</DropdownMenuLabel><DropdownMenuSeparator /><DropdownMenuItem onClick={() => setInvStatusFilter(null)} className="text-xs">All Statuses</DropdownMenuItem>{invoiceStatuses.map((s) => (<DropdownMenuItem key={s} onClick={() => setInvStatusFilter(s)} className="text-xs capitalize"><Badge variant="outline" className={`text-[9px] mr-2 ${statusStyles[s]}`}>{s}</Badge>{s}</DropdownMenuItem>))}</DropdownMenuContent>
                    </DropdownMenu>
                    <span className="text-[11px] text-muted-foreground ml-auto">{invoiceTable.getRowModel().rows.length} invoices</span>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="gap-1.5 h-7">Actions <ChevronDown className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuLabel className="text-muted-foreground uppercase opacity-70 text-[10px]">Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-[11px] gap-2" disabled={!hasInvCheckbox} onClick={handleOpenNewInvoice}><Plus className="h-3.5 w-3.5" /> New Invoice</DropdownMenuItem>
                            <DropdownMenuItem className="text-[11px] gap-2" onClick={() => setExportInvOpen(true)}><Download className="h-3.5 w-3.5" /> Export</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <ColumnVisibility table={invoiceTable} />
                </div></CardHeader><CardContent className="p-0"><VirtualTable table={invoiceTable} columnCount={invoiceColumnsWithActions.length} emptyMessage="No invoices found." maxHeight="calc(100vh - 250px)" onRowClick={(row) => setSelectedInvoiceId(row.id)} rowClassName={(row) => (selectedInvoiceId === row.id ? "bg-primary/20" : "")} /></CardContent></Card></TabsContent>

                <TabsContent value="payments"><Card><CardHeader className="px-4 py-2.5 shrink-0"><div className="flex items-center gap-3">
                    <div className="relative w-[250px]"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" /><Input placeholder="Search..." value={payTs.globalFilter} onChange={(e) => payTs.setGlobalFilter(e.target.value)} className="pl-8 h-8 text-xs bg-muted/40 border-input focus:border-primary/30" /></div>
                    <span className="text-[11px] text-muted-foreground ml-auto">{paymentTable.getRowModel().rows.length} payments</span>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="gap-1.5 h-7">Actions <ChevronDown className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuLabel className="text-muted-foreground uppercase opacity-70 text-[10px]">Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-[11px] gap-2" onClick={() => setExportPayOpen(true)}><Download className="h-3.5 w-3.5" /> Export</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <ColumnVisibility table={paymentTable} />
                </div></CardHeader><CardContent className="p-0"><VirtualTable table={paymentTable} columnCount={paymentColumnsFormatted.length} emptyMessage="No payments found." maxHeight="calc(100vh - 285px)" onRowClick={(row) => setSelectedPaymentId(row.id)} rowClassName={(row) => (selectedPaymentId === row.id ? "bg-primary/20" : "")} /></CardContent></Card></TabsContent>

                <TabsContent value="claims"><Card><CardHeader className="px-4 py-2.5 shrink-0"><div className="flex items-center gap-3">
                    <div className="relative w-[250px]"><Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" /><Input placeholder="Search..." value={claimTs.globalFilter} onChange={(e) => claimTs.setGlobalFilter(e.target.value)} className="pl-8 h-8 text-xs bg-muted/40 border-input focus:border-primary/30" /></div>
                    <DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" size="sm" className={`gap-1.5 h-8 ml-auto ${claimStatusFilter ? "border-primary text-primary" : ""}`}><Filter className="h-3.5 w-3.5" />{claimStatusFilter ? claimStatusFilter.charAt(0).toUpperCase() + claimStatusFilter.slice(1) : "Status"}</Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="start"><DropdownMenuLabel className="text-xs">Filter by Status</DropdownMenuLabel><DropdownMenuSeparator /><DropdownMenuItem onClick={() => setClaimStatusFilter(null)} className="text-xs">All Statuses</DropdownMenuItem>{claimStatuses.map((s) => (<DropdownMenuItem key={s} onClick={() => setClaimStatusFilter(s)} className="text-xs capitalize"><Badge variant="outline" className={`text-[9px] mr-2 ${statusStyles[s]}`}>{s}</Badge>{s}</DropdownMenuItem>))}</DropdownMenuContent>
                    </DropdownMenu>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="gap-1.5 h-7">Actions <ChevronDown className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                            <DropdownMenuLabel className="text-muted-foreground uppercase opacity-70 text-[10px]">Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-[11px] gap-2" onClick={() => setExportClaimOpen(true)}><Download className="h-3.5 w-3.5" /> Export</DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <ColumnVisibility table={claimTable} />
                </div></CardHeader><CardContent className="p-0 flex-1 min-h-0"><VirtualTable table={claimTable} columnCount={claimColumnsFormatted.length} emptyMessage="No claims found." maxHeight="calc(100vh - 290px)" onRowClick={(row) => setSelectedClaimId(row.id)} rowClassName={(row) => (selectedClaimId === row.id ? "bg-primary/20" : "")} /></CardContent></Card></TabsContent>
            </Tabs>

            <NewInvoiceDialog open={newOpen} onOpenChange={setNewOpen} form={form} setForm={setForm} onSubmit={handleCreate} isPending={createInvoice.isPending} />
            <CollectPaymentDialog open={payOpen} onOpenChange={setPayOpen} patientName={selectedInvoice?.patient_name || ""} balanceDue={selectedInvoice?.balance_due ?? 0} payAmount={payAmount} setPayAmount={setPayAmount} payMethod={payMethod} setPayMethod={setPayMethod} onSubmit={handlePay} isPending={createPayment.isPending} />
            <ViewInvoiceDialog open={viewInvOpen} onOpenChange={setViewInvOpen} invoice={viewInvoice} />
            <ViewPaymentDialog open={viewPayOpen} onOpenChange={setViewPayOpen} payment={viewPayment} />
            <ViewClaimDialog open={viewClaimOpen} onOpenChange={setViewClaimOpen} claim={viewClaim} />
            <ExportDialog open={exportInvOpen} onOpenChange={setExportInvOpen} title="Export Invoices" filename="invoices_export" headers={["Invoice #", "MRN", "Patient", "Visit", "Date", "Total", "Paid", "Balance", "Status"]} rows={invoices.map(i => [i.invoice_number, i.mrn, i.patient_name, i.visit_number, i.invoice_date, i.total_amount, i.amount_paid, i.balance_due, i.status])} />
            <ExportDialog open={exportPayOpen} onOpenChange={setExportPayOpen} title="Export Payments" filename="payments_export" headers={["Receipt #", "Patient", "Amount", "Method", "Date", "Status"]} rows={payments.map(p => [p.receipt_number, p.patient_name, p.amount, p.payment_method, p.payment_date, p.status])} />
            <ExportDialog open={exportClaimOpen} onOpenChange={setExportClaimOpen} title="Export Claims" filename="claims_export" headers={["Claim #", "Patient", "Billed", "Allowed", "Paid", "Status"]} rows={claims.map(c => [c.claim_number, c.patient_name, c.billed_amount, c.allowed_amount, c.paid_amount, c.status])} />
        </div>
    );
};

export default BillingPage;
