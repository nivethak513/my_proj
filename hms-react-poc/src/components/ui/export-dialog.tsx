import { useState, useEffect, useMemo } from "react";
import { Download, FileSpreadsheet, FileText, X, Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ExportDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title?: string;
    filename?: string;
    headers: string[];
    rows: (string | number | null | undefined)[][];
    /** Number of selected rows in the table (for "Selected" scope) */
    selectedCount?: number;
}

const formats = [
    { id: "csv", label: "CSV", desc: "Comma-separated values", icon: FileText, ext: ".csv", mime: "text/csv" },
    { id: "tsv", label: "TSV", desc: "Tab-separated values", icon: FileSpreadsheet, ext: ".tsv", mime: "text/tab-separated-values" },
] as const;

type FormatId = (typeof formats)[number]["id"];
type ScopeId = "all" | "selected";

function escapeCell(val: string, sep: string) {
    if (val.includes(sep) || val.includes('"') || val.includes("\n")) {
        return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
}

export function ExportDialog({ open, onOpenChange, title = "Export Data", filename = "export", headers, rows, selectedCount = 0 }: ExportDialogProps) {
    const [format, setFormat] = useState<FormatId>("csv");
    const [customFilename, setCustomFilename] = useState(filename);
    const [scope, setScope] = useState<ScopeId>("all");
    const [selectedCols, setSelectedCols] = useState<boolean[]>(() => headers.map(() => true));

    // Reset column selection when headers change or dialog opens
    useEffect(() => {
        if (open) {
            setSelectedCols(headers.map(() => true));
            setCustomFilename(filename);
        }
    }, [open, headers.length, filename]);

    const activeColCount = selectedCols.filter(Boolean).length;
    const allSelected = activeColCount === headers.length;
    const recordCount = scope === "selected" && selectedCount > 0 ? selectedCount : rows.length;

    const toggleCol = (idx: number) => setSelectedCols(prev => prev.map((v, i) => i === idx ? !v : v));
    const selectAllCols = () => setSelectedCols(headers.map(() => true));
    const clearAllCols = () => setSelectedCols(headers.map(() => false));

    const handleExport = () => {
        if (activeColCount === 0) { toast.error("Select at least one column"); return; }
        const fmt = formats.find(f => f.id === format)!;
        const sep = format === "tsv" ? "\t" : ",";
        const colIndices = selectedCols.map((v, i) => v ? i : -1).filter(i => i >= 0);
        const headerLine = colIndices.map(i => escapeCell(headers[i], sep)).join(sep);
        const dataLines = rows.map(r => colIndices.map(i => escapeCell(String(r[i] ?? ""), sep)).join(sep));
        const content = [headerLine, ...dataLines].join("\n");
        const blob = new Blob([content], { type: fmt.mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${customFilename || filename}${fmt.ext}`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success(`Exported ${rows.length} records as ${fmt.label}`);
        onOpenChange(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-md max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-sm"><Download className="h-4 w-4 text-primary" /> {title}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 flex-1 min-h-0 overflow-y-auto pr-1">
                    {/* Export Scope */}
                    <div className="space-y-1.5">
                        <Label className="text-[11px] font-medium">Export Scope</Label>
                        <div className="flex items-center gap-4">
                            <label className="flex items-center gap-1.5 cursor-pointer">
                                <input type="radio" name="scope" checked={scope === "selected"} onChange={() => setScope("selected")} className="accent-primary h-3.5 w-3.5" disabled={selectedCount === 0} />
                                <span className={cn("text-[11px]", selectedCount === 0 && "text-muted-foreground")}>Selected ({selectedCount})</span>
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer">
                                <input type="radio" name="scope" checked={scope === "all"} onChange={() => setScope("all")} className="accent-primary h-3.5 w-3.5" />
                                <span className="text-[11px]">All ({rows.length})</span>
                            </label>
                        </div>
                    </div>

                    {/* Column Selection */}
                    <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                            <Label className="text-[11px] font-medium">Columns ({activeColCount})</Label>
                            <div className="flex items-center gap-3">
                                <button type="button" className="text-[10px] font-semibold text-primary hover:underline uppercase tracking-wider" onClick={selectAllCols}>Select All</button>
                                <button type="button" className="text-[10px] font-semibold text-primary hover:underline uppercase tracking-wider" onClick={clearAllCols}>Clear</button>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 max-h-[200px] overflow-y-auto border rounded-lg p-2.5 bg-background">
                            {headers.map((h, i) => (
                                <label key={i} className="flex items-center gap-2 py-0.5 cursor-pointer hover:bg-[#e3f4f3] rounded px-1 -mx-1">
                                    <input type="checkbox" checked={selectedCols[i] ?? true} onChange={() => toggleCol(i)} className="accent-primary h-3.5 w-3.5 cursor-pointer shrink-0" />
                                    <span className="text-[11px] truncate">{h}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* File Name */}
                    <div className="space-y-1.5">
                        <Label className="text-[11px] font-medium">File Name</Label>
                        <Input value={customFilename} onChange={e => setCustomFilename(e.target.value)} placeholder="export" className="h-8 text-[11px]" />
                    </div>

                    {/* Format */}
                    <div className="space-y-1.5">
                        <Label className="text-[11px] font-medium">Format</Label>
                        <div className="grid grid-cols-2 gap-2">
                            {formats.map(f => (
                                <button key={f.id} type="button" onClick={() => setFormat(f.id)}
                                    className={cn(
                                        "flex items-center gap-2 px-2.5 py-1.5 rounded-md border text-left transition-all",
                                        format === f.id ? "border-primary bg-primary/5 ring-1 ring-primary/20" : "border-input hover:border-primary/30 hover:bg-[#e3f4f3]"
                                    )}>
                                    <div className={cn("h-6 w-6 rounded flex items-center justify-center shrink-0", format === f.id ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground")}>
                                        <f.icon className="h-3.5 w-3.5" />
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-[11px] font-semibold flex items-center gap-1.5">{f.label}{format === f.id && <Check className="h-3 w-3 text-primary" />}</div>
                                        <div className="text-[10px] text-muted-foreground truncate">{f.desc}</div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}><X className="h-3.5 w-3.5 mr-1.5" /> Cancel</Button>
                    <Button size="sm" className="medical-gradient text-primary-foreground border-0" onClick={handleExport} disabled={activeColCount === 0}>
                        <Download className="h-3.5 w-3.5 mr-1.5" /> Export Data
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default ExportDialog;
