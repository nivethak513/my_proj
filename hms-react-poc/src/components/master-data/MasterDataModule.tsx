import { useMemo, useState, useCallback } from "react";
import {
  createColumnHelper,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { useTableState } from "@/hooks/useTableState";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Search, RefreshCw, ChevronDown, Download, Plus, X, type LucideIcon } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { VirtualTable, SortableHeader, SelectionHeader, SelectionCell } from "@/components/ui/virtual-table";
import { ColumnVisibility } from "@/components/ui/column-visibility";
import { api } from "@/api/client";
import { ExportDialog } from "@/components/ui/export-dialog";
import { toast } from "sonner";

type GenericRow = Record<string, unknown>;

export interface FormFieldDef {
  key: string;
  label: string;
  required?: boolean;
  type?: "text" | "select" | "number";
  placeholder?: string;
  options?: { value: string; label: string }[];
}

interface MasterDataModuleProps {
  title: string;
  table: string;
  icon: LucideIcon;
  keyOrder: string[];
  hideColumns?: string[];
  rowMapper?: (row: GenericRow) => GenericRow;
  headerOverrides?: Record<string, string>;
  formFields?: FormFieldDef[];
}

function toTitle(key: string) {
  return key.replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function toFriendlyId(key: string, value: string) {
  const base = key === "id" ? "record" : key.replace(/_id$/i, "");
  const slugBase = base.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const short = value.replace(/-/g, "").slice(0, 8).toLowerCase();
  return `${slugBase || "record"}-${short}`;
}

function formatCellValue(value: unknown) {
  if (value === null || value === undefined || value === "") return "-";
  if (typeof value === "boolean") return value ? "Active" : "Inactive";
  if (typeof value === "string" && value.includes("T") && value.includes(":")) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toLocaleString();
  }
  return String(value);
}

const columnHelper = createColumnHelper<GenericRow>();

export default function MasterDataModule({
  title,
  table,
  icon: Icon,
  keyOrder,
  hideColumns = [],
  rowMapper,
  headerOverrides = {},
  formFields,
}: MasterDataModuleProps) {
  const ts = useTableState(`master-${table}`);
  const qc = useQueryClient();
  const [selectedRowId, setSelectedRowId] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [formData, setFormData] = useState<Record<string, string>>({});

  const resetForm = useCallback(() => {
    const empty: Record<string, string> = {};
    (formFields || []).forEach((f) => { empty[f.key] = ""; });
    setFormData(empty);
  }, [formFields]);

  const createMutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      return api.post<any>(`/api/v1/infrastructure/${table}`, payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["master-data", table] });
      toast.success(`${title} created`);
      setAddOpen(false);
      resetForm();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleAddSubmit = () => {
    const payload: Record<string, unknown> = {};
    (formFields || []).forEach((f) => {
      const val = formData[f.key]?.trim() || "";
      if (f.type === "number" && val) payload[f.key] = Number(val);
      else payload[f.key] = val || null;
    });
    createMutation.mutate(payload);
  };

  const query = useQuery({
    queryKey: ["master-data", table],
    queryFn: async () => {
      try {
        const data = await api.get<GenericRow[]>(`/api/v1/infrastructure/${table}`);
        return (data || []) as GenericRow[];
      } catch (err: any) {
        // Missing table should not crash the page.
        if (err?.status === 404) return [] as GenericRow[];
        throw err;
      }
    },
    retry: false,
  });

  const rows = useMemo(
    () => ((query.data || []) as GenericRow[]).map((row) => (rowMapper ? rowMapper(row) : row)),
    [query.data, rowMapper]
  );
  const availableKeys = useMemo(() => {
    const keys = new Set<string>();
    rows.forEach((row) => Object.keys(row).forEach((k) => keys.add(k)));
    if (!keys.size) keyOrder.forEach((k) => keys.add(k));
    return Array.from(keys);
  }, [rows, keyOrder]);

  const orderedKeys = useMemo(() => {
    const ordered = keyOrder.filter((k) => availableKeys.includes(k) && !hideColumns.includes(k));
    const remaining = availableKeys.filter((k) => !ordered.includes(k) && !hideColumns.includes(k));
    return [...ordered, ...remaining];
  }, [availableKeys, keyOrder, hideColumns]);

  const columns = useMemo<ColumnDef<GenericRow, any>[]>(() => {
    const selectCol: ColumnDef<GenericRow, any> = {
      id: "select",
      header: ({ table }: any) => <SelectionHeader table={table} />,
      cell: ({ row }: any) => <SelectionCell row={row} />,
      size: 40, enableSorting: false, enableColumnFilter: false, enableResizing: false,
    };
    const cols: ColumnDef<GenericRow, any>[] = [selectCol, ...orderedKeys.map((key) =>
      columnHelper.accessor((row) => row[key], {
        id: key,
        header: ({ column }) => <SortableHeader label={headerOverrides[key] ?? toTitle(key)} column={column} />,
        cell: (info) => {
          const value = info.getValue();
          if (typeof value === "boolean" || key === "is_active") {
            const active = value === true || String(value).toLowerCase() === "true" || String(value).toLowerCase() === "active";
            return (
              <Badge variant="outline" className={`text-[10px] ${active ? "status-badge-success" : "status-badge-critical"}`}>
                {active ? "Active" : "Inactive"}
              </Badge>
            );
          }
          if (typeof value === "string" && (key === "id" || key.endsWith("_id")) && isUuid(value)) {
            return <span className="whitespace-nowrap font-mono">{toFriendlyId(key, value)}</span>;
          }
          return <span className="whitespace-nowrap">{formatCellValue(value)}</span>;
        },
        size: key.includes("created") || key.includes("updated") ? 190 : key === "id" ? 260 : 180,
      })
    )];

    if (cols.length <= 1) {
      cols.push({
        id: "empty",
        header: "Data",
        cell: () => <span>-</span>,
      } as any);
    }

    return cols;
  }, [orderedKeys]);

  const tableInstance = useReactTable({
    data: rows,
    columns,
    state: ts.tableState,
    ...ts.tableHandlers,
    enableRowSelection: true,
    columnResizeMode: "onChange",
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="space-y-4 animate-fade-in h-full flex flex-col">
      <div className="flex items-center justify-between mb-1">
        <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground">
          <Icon className="h-4 w-4 text-primary" /> {title}
        </h1>
        {formFields && formFields.length > 0 && (
          <Button className="gap-2 medical-gradient text-primary-foreground hover:opacity-90 border-0" onClick={() => { resetForm(); setAddOpen(true); }}>
            <Plus className="h-4 w-4" /> New {title}
          </Button>
        )}
      </div>

      <Card className="flex-1 min-h-0">
        <CardHeader className="px-4 py-2.5">
          <div className="flex items-center gap-3">
            <div className="relative w-[260px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder={`Search ${title.toLowerCase()}...`}
                value={ts.globalFilter}
                onChange={(e) => ts.setGlobalFilter(e.target.value)}
                className="pl-8 h-7 text-xs bg-muted/40 border-input focus:border-primary/30"
              />
            </div>
            <span className="text-[11px] text-muted-foreground ml-auto">{tableInstance.getRowModel().rows.length} records</span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="gap-1.5 h-7">Actions <ChevronDown className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuLabel className="text-muted-foreground uppercase opacity-70 text-[10px]">Actions</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {formFields && formFields.length > 0 && <DropdownMenuItem className="text-[11px] gap-2" onClick={() => { resetForm(); setAddOpen(true); }}><Plus className="h-3.5 w-3.5" /> Add {title}</DropdownMenuItem>}
                <DropdownMenuItem className="text-[11px] gap-2" onClick={() => query.refetch()}><RefreshCw className="h-3.5 w-3.5" /> Refresh</DropdownMenuItem>
                <DropdownMenuItem className="text-[11px] gap-2" onClick={() => setExportOpen(true)}><Download className="h-3.5 w-3.5" /> Export</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <ColumnVisibility table={tableInstance} />
          </div>
        </CardHeader>
        <CardContent className="p-0 h-[calc(100%-45px)]">
          {query.isLoading ? (
            <div className="h-full flex items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-primary" />
            </div>
          ) : query.error ? (
            <div className="h-full flex items-center justify-center px-6 text-center text-[11px] text-muted-foreground">
              Failed to load `{table}`. Ensure the `{table}` table exists and is accessible by your current role.
            </div>
          ) : (
            <VirtualTable
              table={tableInstance}
              columnCount={columns.length}
              emptyMessage={`No ${title.toLowerCase()} records found.`}
              maxHeight="100%"
              minHeight="100%"
              onRowClick={(row) => setSelectedRowId(String(row.id || ""))}
              rowClassName={(row) => (selectedRowId === String(row.id || "") ? "bg-primary/20" : "")}
            />
          )}
        </CardContent>
      </Card>
      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} title={`Export ${title}`} filename={`${title.toLowerCase().replace(/\s+/g, "_")}_export`} headers={orderedKeys.map(k => headerOverrides[k] || toTitle(k))} rows={rows.map(r => orderedKeys.map(k => r[k] as string | number | null))} />

      {/* Add New Dialog */}
      {formFields && formFields.length > 0 && (
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><Icon className="h-3.5 w-3.5 text-primary" /> Add {title}</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-2 gap-4 -mt-2">
              {formFields.map((f) => (
                <div key={f.key} className="space-y-1.5">
                  <Label className="text-[11px] font-medium">{f.label}{f.required ? " *" : ""}</Label>
                  {f.type === "select" && f.options ? (
                    <Select value={formData[f.key] || ""} onValueChange={(v) => setFormData((d) => ({ ...d, [f.key]: v }))}>
                      <SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder={f.placeholder || `Select ${f.label.toLowerCase()}`} /></SelectTrigger>
                      <SelectContent className="max-h-[200px]">
                        {f.options.map((o) => <SelectItem key={o.value} value={o.value} className="text-[11px]">{o.label}</SelectItem>)}
                        {f.options.length === 0 && <div className="px-2 py-1.5 text-[11px] text-muted-foreground">No options available</div>}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      type={f.type === "number" ? "number" : "text"}
                      placeholder={f.placeholder || ""}
                      value={formData[f.key] || ""}
                      onChange={(e) => setFormData((d) => ({ ...d, [f.key]: e.target.value }))}
                      className="h-8 text-[11px]"
                    />
                  )}
                </div>
              ))}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAddOpen(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
              <Button
                className="medical-gradient text-primary-foreground border-0"
                onClick={handleAddSubmit}
                disabled={createMutation.isPending || (formFields.some(f => f.required) && formFields.filter(f => f.required).some(f => !formData[f.key]?.trim()))}
              >
                {createMutation.isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Plus className="h-4 w-4 mr-1.5" />}
                Create {title}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
