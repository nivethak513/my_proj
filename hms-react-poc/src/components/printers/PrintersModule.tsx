import { useEffect, useMemo, useState } from "react";
import {
  createColumnHelper,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import { useTableState } from "@/hooks/useTableState";
import {
  CheckCircle,
  Copy,
  Loader2,
  MoreVertical,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Search,
  Server,
  Trash2,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ColumnVisibility } from "@/components/ui/column-visibility";
import { SortableHeader, VirtualTable } from "@/components/ui/virtual-table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useCreatePrinter,
  useDeletePrintJob,
  useDeletePrinter,
  usePrintJobs,
  usePrinters,
  usePrinterLogs,
  useSeedPrintJobs,
  useLogActions,
  usePrintServerConfig,
  useUpdatePrinter,
} from "@/hooks/printing/usePrinters";
import type { LocalLogItem, PrintJobItem, PrinterItem } from "@/types/printing";

const PANEL_KEY = "printers-panel-size-v1";

function loadLeftPanel() {
  if (typeof window === "undefined") return 30;
  const raw = Number(window.localStorage.getItem(PANEL_KEY));
  if (Number.isNaN(raw)) return 30;
  return Math.min(50, Math.max(20, raw));
}

const PRINT_JOB_COLUMN_ORDER: (keyof PrintJobItem)[] = [
  "job_id",
  "printer_name",
  "template_name",
  "copies",
  "status",
  "requested_by",
  "created_at",
  "updated_at",
  "created_by",
  "modified_by",
  "printer_id",
];

const LOG_COLUMN_ORDER: (keyof LocalLogItem)[] = [
  "recorded_at",
  "level",
  "source",
  "message",
  "details",
  "id",
];

function formatColumnHeader(key: string) {
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatJobCell(key: keyof PrintJobItem, value: unknown) {
  if (value === null || value === undefined || value === "") return "-";
  if ((key === "created_at" || key === "updated_at") && typeof value === "string") {
    return new Date(value).toLocaleString();
  }
  return String(value);
}

function formatLogCell(key: keyof LocalLogItem, value: unknown) {
  if (value === null || value === undefined || value === "") return "-";
  if (key === "recorded_at" && typeof value === "string") {
    return new Date(value).toLocaleString();
  }
  return String(value);
}

const PrintersModule = () => {
  const { data: printers = [], isLoading } = usePrinters();
  const { data: jobs = [], isLoading: jobsLoading, error: jobsError } = usePrintJobs();
  const { data: logs = [] } = usePrinterLogs();
  const logActions = useLogActions();
  const cfg = usePrintServerConfig();

  const createPrinter = useCreatePrinter();
  const updatePrinter = useUpdatePrinter();
  const deletePrinter = useDeletePrinter();
  const deleteJob = useDeletePrintJob();
  const seedPrintJobs = useSeedPrintJobs();

  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);
  const [tab, setTab] = useState("printer");
  const printerTs = useTableState("printers-list");
  const jobTs = useTableState("printers-jobs");
  const logTs = useTableState("printers-logs");
  const [leftPanel, setLeftPanel] = useState(() => loadLeftPanel());
  const [resizing, setResizing] = useState(false);
  const [newDialog, setNewDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [jobDeleteId, setJobDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState<PrinterItem | null>(null);
  const [serverUrl, setServerUrl] = useState(cfg.getUrl());
  const [serverConnected, setServerConnected] = useState(false);
  const [testStatus, setTestStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [newPrinterForm, setNewPrinterForm] = useState({
    name: "",
    model: "Generic Printer",
    ip_address: "",
    port: "9100",
    description: "",
    status: "inactive" as "active" | "inactive",
  });

  const selectedPrinter = useMemo(() => printers.find((p) => p.id === selectedId) || null, [printers, selectedId]);

  const filteredPrinters = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return printers;
    return printers.filter((p) => p.name.toLowerCase().includes(term) || p.model.toLowerCase().includes(term) || p.ip_address.toLowerCase().includes(term));
  }, [printers, search]);

  const printerColumnHelper = createColumnHelper<PrinterItem>();
  const printerListColumns = useMemo<ColumnDef<PrinterItem>[]>(
    () => [
      printerColumnHelper.accessor("name", {
        header: ({ column }) => <SortableHeader label="Name" column={column} />,
        cell: (info) => <span className="truncate">{info.getValue()}</span>,
        size: 220,
        enableColumnFilter: false,
      }),
      printerColumnHelper.accessor("status", {
        header: ({ column }) => <SortableHeader label="Status" column={column} />,
        cell: (info) => (
          <div className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${info.getValue() === "active" ? "bg-green-500" : "bg-gray-400"}`} />
            {info.getValue() === "active" ? "Active" : "Inactive"}
          </div>
        ),
        size: 120,
        enableColumnFilter: false,
      }),
      printerColumnHelper.accessor("model", {
        header: ({ column }) => <SortableHeader label="Model" column={column} />,
        cell: (info) => <span className="truncate">{info.getValue()}</span>,
        size: 200,
        enableColumnFilter: false,
      }),
      printerColumnHelper.display({
        id: "actions",
        header: "Actions",
        size: 90,
        enableSorting: false,
        enableColumnFilter: false,
        cell: (info) => {
          const printer = info.row.original;
          return (
            <div className="flex justify-center" onClick={(e) => e.stopPropagation()}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-6 w-6">
                    <MoreVertical className="h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="text-[11px]">
                  <DropdownMenuItem className="text-[11px]" onClick={() => setSelectedId(printer.id)}>
                    <CheckCircle className="h-3.5 w-3.5 mr-2" /> Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem className="text-[11px]" onClick={() => handleCopy(printer)}>
                    <Copy className="h-3.5 w-3.5 mr-2" /> Copy
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-[11px] text-red-600 focus:text-red-600"
                    onClick={() => {
                      setDeleteId(printer.id);
                      setDeleteDialog(true);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-2" /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      }),
    ],
    [printerColumnHelper, setSelectedId]
  );

  const printersListTable = useReactTable({
    data: filteredPrinters,
    columns: printerListColumns,
    state: { sorting: printerTs.sorting, columnSizing: printerTs.columnSizing },
    onSortingChange: printerTs.setSorting,
    onColumnSizingChange: printerTs.setColumnSizing,
    columnResizeMode: "onChange",
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  useEffect(() => {
    if (!selectedId && printers.length > 0) setSelectedId(printers[0].id);
  }, [selectedId, printers]);

  useEffect(() => {
    if (selectedPrinter) setForm({ ...selectedPrinter, meta: { ...selectedPrinter.meta } });
  }, [selectedPrinter]);

  useEffect(() => {
    if (typeof window !== "undefined") window.localStorage.setItem(PANEL_KEY, String(leftPanel));
  }, [leftPanel]);

  useEffect(() => {
    if (!resizing) return;
    const onMove = (e: MouseEvent) => {
      const c = document.getElementById("printers-container");
      if (!c) return;
      const rect = c.getBoundingClientRect();
      const width = ((e.clientX - rect.left) / rect.width) * 100;
      setLeftPanel(Math.min(50, Math.max(20, width)));
    };
    const onUp = () => setResizing(false);
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      document.body.style.cursor = "default";
      document.body.style.userSelect = "auto";
    };
  }, [resizing]);

  const handleCreate = async () => {
    if (!newPrinterForm.name.trim()) {
      toast.warning("Printer name is required");
      return;
    }
    await createPrinter.mutateAsync({
      name: newPrinterForm.name,
      model: newPrinterForm.model,
      ip_address: newPrinterForm.ip_address,
      status: newPrinterForm.status,
      meta: { port: newPrinterForm.port, description: newPrinterForm.description },
    });
    setNewDialog(false);
    setNewPrinterForm({ name: "", model: "Generic Printer", ip_address: "", port: "9100", description: "", status: "inactive" });
  };

  const handleSave = async () => {
    if (!form) return;
    await updatePrinter.mutateAsync(form);
    logActions.push({ level: "SUCCESS", source: "Printers", message: `Saved printer settings for ${form.name}` });
  };

  const handleCopy = async (printer: PrinterItem) => {
    await createPrinter.mutateAsync({
      name: `${printer.name} Copy`,
      model: printer.model,
      ip_address: printer.ip_address,
      status: "inactive",
      meta: { ...printer.meta },
    });
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await deletePrinter.mutateAsync(deleteId);
    setDeleteDialog(false);
    if (selectedId === deleteId) {
      const next = printers.find((p) => p.id !== deleteId);
      setSelectedId(next?.id || null);
    }
  };

  const testConnection = async () => {
    if (!form) return;
    setTestStatus({ ok: true, message: "Testing connection..." });
    try {
      const url = cfg.getUrl();
      const response = await fetch(`${url}/printers`, { method: "GET" });
      if (!response.ok) throw new Error(`Server responded ${response.status}`);
      const data = await response.json();
      const match = Array.isArray(data)
        ? data.find((p: any) => p.ipAddress === form.ip_address && String(p.port) === String(form.meta.port))
        : null;
      if (!match) {
        setTestStatus({ ok: false, message: `Printer ${form.ip_address}:${form.meta.port} not found on print server` });
        logActions.push({ level: "WARNING", source: "Printers", message: `Printer not found during connection test (${form.name})` });
        return;
      }
      setTestStatus({ ok: true, message: `Connection successful for ${form.name}` });
      logActions.push({ level: "SUCCESS", source: "Printers", message: `Connection successful for ${form.name}` });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Connection failed";
      setTestStatus({ ok: false, message });
      logActions.push({ level: "ERROR", source: "Printers", message: `Connection test failed for ${form?.name || "printer"}`, details: message });
    }
  };

  const connectServer = async () => {
    cfg.setUrl(serverUrl);
    try {
      const response = await fetch(`${serverUrl}/health`, { method: "GET" });
      if (!response.ok) throw new Error("unhealthy");
      setServerConnected(true);
      toast.success("Connected to print server");
      logActions.push({ level: "SUCCESS", source: "Print Server", message: `Connected to ${serverUrl}` });
    } catch {
      setServerConnected(false);
      toast.error("Failed to connect to print server");
      logActions.push({ level: "ERROR", source: "Print Server", message: `Failed to connect to ${serverUrl}` });
    }
  };

  const disconnectServer = () => {
    setServerConnected(false);
    logActions.push({ level: "INFO", source: "Print Server", message: "Disconnected from print server" });
  };

  const jobsForPrinter = useMemo(() => {
    if (!selectedId) return jobs;
    const filtered = jobs.filter((j) => j.printer_id === selectedId);
    return filtered.length ? filtered : jobs;
  }, [jobs, selectedId]);

  const printJobColumns = useMemo(() => {
    const row = jobsForPrinter[0];
    if (!row) return [] as (keyof PrintJobItem)[];
    const keys = Object.keys(row) as (keyof PrintJobItem)[];
    return PRINT_JOB_COLUMN_ORDER.filter((k) => k !== "id" && keys.includes(k));
  }, [jobsForPrinter]);

  const logColumnsDynamic = useMemo(() => {
    const row = logs[0];
    if (!row) return [] as (keyof LocalLogItem)[];
    const keys = Object.keys(row) as (keyof LocalLogItem)[];
    return LOG_COLUMN_ORDER.filter((k) => keys.includes(k));
  }, [logs]);

  const jobColumns = useMemo<ColumnDef<PrintJobItem>[]>(() => {
    const dynamicColumns: ColumnDef<PrintJobItem>[] = printJobColumns.map((col) => ({
      id: col,
      accessorFn: (row) => row[col],
      header: ({ column }) => <SortableHeader label={formatColumnHeader(col)} column={column} />,
      cell: (info) => {
        const value = formatJobCell(col, info.getValue());
        if (col === "status") {
          return <span className="uppercase text-[10px] px-1 py-0.5 rounded bg-muted whitespace-nowrap">{value}</span>;
        }
        return <span className="whitespace-nowrap">{value}</span>;
      },
      size: col === "job_id" ? 160 : col === "status" ? 120 : 180,
      enableSorting: true,
      enableColumnFilter: false,
    }));

    return [
      ...dynamicColumns,
      {
        id: "actions",
        header: "Actions",
        cell: (info) => (
          <div className="whitespace-nowrap">
            <Button variant="ghost" size="icon" className="h-6 w-6 text-red-600" onClick={() => setJobDeleteId(info.row.original.id)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ),
        size: 90,
        enableSorting: false,
        enableColumnFilter: false,
      },
    ];
  }, [printJobColumns]);

  const jobsTable = useReactTable({
    data: jobsForPrinter,
    columns: jobColumns,
    state: { sorting: jobTs.sorting, columnSizing: jobTs.columnSizing },
    onSortingChange: jobTs.setSorting,
    onColumnSizingChange: jobTs.setColumnSizing,
    columnResizeMode: "onChange",
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const logColumns = useMemo<ColumnDef<LocalLogItem>[]>(() => logColumnsDynamic.map((col) => ({
    id: col,
    accessorFn: (row) => row[col],
    header: ({ column }) => <SortableHeader label={formatColumnHeader(col)} column={column} />,
    cell: (info) => {
      if (col === "level") {
        const level = String(info.getValue() || "").toUpperCase();
        return (
          <span className={`text-[10px] uppercase px-1 py-0.5 rounded whitespace-nowrap ${
            level === "ERROR"
              ? "bg-red-100 text-red-800"
              : level === "WARNING"
                ? "bg-yellow-100 text-yellow-800"
                : level === "SUCCESS"
                  ? "bg-green-100 text-green-800"
                  : "bg-blue-100 text-blue-800"
          }`}>
            {level || "-"}
          </span>
        );
      }
      return <span className="whitespace-nowrap">{formatLogCell(col, info.getValue())}</span>;
    },
    size: col === "message" || col === "details" ? 360 : col === "recorded_at" ? 210 : 150,
    enableSorting: true,
    enableColumnFilter: false,
  })), [logColumnsDynamic]);

  const logsTable = useReactTable({
    data: logs,
    columns: logColumns,
    state: { sorting: logTs.sorting, columnSizing: logTs.columnSizing },
    onSortingChange: logTs.setSorting,
    onColumnSizingChange: logTs.setColumnSizing,
    columnResizeMode: "onChange",
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="px-5 pt-3 pb-2 flex items-center justify-between">
        <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground">
          <Printer className="h-4 w-4" /> PRINTERS
        </h1>
        <Button className="medical-gradient text-primary-foreground border-0 h-8 text-[11px]" onClick={() => setNewDialog(true)}>
          <Plus className="h-3.5 w-3.5 mr-1.5" /> Add New Printer
        </Button>
      </div>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
      ) : (
        <div id="printers-container" className="flex-1 min-h-0 px-4 pb-4 flex">
          <div className="h-full" style={{ width: `${leftPanel}%` }}>
            <Card className="h-full rounded-sm border-gray-300 overflow-hidden">
              <div className="px-3 py-2 border-b border-gray-300 bg-gray-100 flex items-center justify-between">
                <div className="text-[11px] uppercase font-medium">Printers List</div>
                <div className="relative w-[180px]">
                  <Search className="absolute h-3.5 w-3.5 left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input value={search} onChange={(e) => setSearch(e.target.value)} className="h-7 pl-7 text-[11px]" placeholder="Search printers..." />
                </div>
              </div>
              <div className="h-[calc(100%-41px)] overflow-hidden">
                <VirtualTable
                  table={printersListTable}
                  columnCount={printerListColumns.length}
                  emptyMessage="No printers found."
                  minHeight="100%"
                  maxHeight="100%"
                  onRowClick={(row) => setSelectedId(row.id)}
                  rowClassName={(row) => (selectedId === row.id ? "bg-primary/20" : "")}
                />
              </div>
            </Card>
          </div>

          <div className="w-1.5 h-full cursor-col-resize hover:bg-primary/20" onMouseDown={() => setResizing(true)} />

          <div className="h-full" style={{ width: `${100 - leftPanel}%` }}>
            <Card className="h-full rounded-sm border-gray-300 overflow-hidden flex flex-col">
              <div className="px-3 py-2 min-h-[41px] border-b border-gray-300 bg-gray-100 text-[11px] uppercase font-medium flex items-center">Printer Properties</div>

              <Tabs value={tab} onValueChange={setTab} className="h-full flex flex-col">
                <div className="px-3 pt-3">
                  <TabsList>
                    <TabsTrigger value="printer" className="text-[11px]">Printers</TabsTrigger>
                    <TabsTrigger value="jobs" className="text-[11px]">Print Jobs</TabsTrigger>
                    <TabsTrigger value="server" className="text-[11px]">Print Server</TabsTrigger>
                    <TabsTrigger value="logs" className="text-[11px]">Logs</TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="printer" className="flex-1 p-3 pt-2 overflow-auto">
                  {!form ? (
                    <div className="h-full flex items-center justify-center text-[11px] text-muted-foreground">Select a printer to edit</div>
                  ) : (
                    <div className="h-full flex flex-col border rounded-lg overflow-hidden">
                      <div className="px-3 py-2 border-b bg-gray-100 flex items-center justify-between">
                        <div className="text-[11px] font-medium">Network Printer Settings</div>
                        <div className="flex gap-2">
                          <Button size="sm" className="h-7 text-[11px] medical-gradient text-primary-foreground border-0" onClick={handleSave}><Save className="h-3.5 w-3.5 mr-1" /> Save</Button>
                          <Button size="sm" variant="outline" className="h-7 text-[11px]" onClick={() => selectedPrinter && setForm({ ...selectedPrinter, meta: { ...selectedPrinter.meta } })}><X className="h-3.5 w-3.5 mr-1" /> Cancel</Button>
                        </div>
                      </div>
                      <div className="flex-1 p-4 overflow-auto space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-[11px] block mb-1">Printer Name</label>
                            <Input value={form.name} onChange={(e) => setForm((f) => (f ? { ...f, name: e.target.value } : f))} className="h-7 text-[11px]" />
                          </div>
                          <div>
                            <label className="text-[11px] block mb-1">Model</label>
                            <Input value={form.model} onChange={(e) => setForm((f) => (f ? { ...f, model: e.target.value } : f))} className="h-7 text-[11px]" />
                          </div>
                          <div>
                            <label className="text-[11px] block mb-1">IP Address</label>
                            <Input value={form.ip_address} onChange={(e) => setForm((f) => (f ? { ...f, ip_address: e.target.value } : f))} className="h-7 text-[11px]" />
                          </div>
                          <div>
                            <label className="text-[11px] block mb-1">Port</label>
                            <Input value={form.meta.port} onChange={(e) => setForm((f) => (f ? { ...f, meta: { ...f.meta, port: e.target.value } } : f))} className="h-7 text-[11px]" />
                          </div>
                        </div>

                        <div>
                          <label className="text-[11px] block mb-1">Active</label>
                          <div className="h-7 px-3 border rounded flex items-center justify-between text-[11px]">
                            <span>Enable for user usage</span>
                            <input
                              type="checkbox"
                              checked={form.status === "active"}
                              onChange={(e) => setForm((f) => (f ? { ...f, status: e.target.checked ? "active" : "inactive" } : f))}
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-[11px] block mb-1">Description</label>
                          <Input
                            value={form.meta.description}
                            onChange={(e) => setForm((f) => (f ? { ...f, meta: { ...f.meta, description: e.target.value } } : f))}
                            className="h-7 text-[11px]"
                          />
                        </div>

                        <div className="bg-primary/5 border border-primary/20 rounded-md p-3">
                          <div className="flex items-center justify-between">
                            <div className="text-[11px] font-medium text-primary flex items-center gap-2"><Wifi className="h-4 w-4" /> Test Printer Connection</div>
                            <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={testConnection}>Test Connection</Button>
                          </div>
                          {testStatus && (
                            <div className={`mt-2 text-xs p-2 rounded border ${testStatus.ok ? "bg-green-50 text-green-800 border-green-200" : "bg-red-50 text-red-800 border-red-200"}`}>
                              {testStatus.message}
                            </div>
                          )}
                        </div>

                        <div className="border-t pt-3 grid grid-cols-2 gap-3 text-[11px]">
                          <div><div className="font-medium">Created on:</div><div className="text-muted-foreground">{form.created_at ? new Date(form.created_at).toLocaleDateString() : "Unknown"}</div></div>
                          <div><div className="font-medium">Created by:</div><div className="text-muted-foreground">{form.created_by || "Unknown"}</div></div>
                          <div><div className="font-medium">Modified on:</div><div className="text-muted-foreground">{form.updated_at ? new Date(form.updated_at).toLocaleDateString() : "Unknown"}</div></div>
                          <div><div className="font-medium">Modified by:</div><div className="text-muted-foreground">{form.modified_by || "Unknown"}</div></div>
                        </div>
                      </div>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="jobs" className="flex-1 p-3 pt-2 min-h-0 overflow-hidden">
                  <div className="border rounded-lg h-full overflow-hidden flex flex-col">
                    <div className="px-3 py-2 border-b bg-gray-100 text-[11px] font-medium flex items-center justify-between gap-2">
                      <span>Print Jobs</span>
                      <ColumnVisibility table={jobsTable} />
                    </div>
                    <div className="flex-1 min-h-0 overflow-hidden">
                      {jobsError && (
                        <div className="m-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-[11px] text-red-800">
                          Failed to load print jobs: {jobsError instanceof Error ? jobsError.message : "Unknown error"}
                        </div>
                      )}
                      {jobsLoading ? (
                        <div className="h-full flex items-center justify-center"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
                      ) : (
                        <VirtualTable
                          table={jobsTable}
                          columnCount={jobColumns.length}
                          emptyMessage="No print jobs found."
                          maxHeight="100%"
                          minHeight="100%"
                          onRowClick={(row) => setSelectedJobId(row.id)}
                          rowClassName={(row) => (selectedJobId === row.id ? "bg-primary/20" : "")}
                        />
                      )}
                      {!jobsLoading && !jobsForPrinter.length && (
                        <div className="pb-4 flex justify-center">
                          <Button
                            size="sm"
                            className="h-7 text-[11px]"
                            disabled={seedPrintJobs.isPending}
                            onClick={() =>
                              seedPrintJobs.mutate({
                                printerId: selectedPrinter?.id || null,
                                printerName: selectedPrinter?.name || null,
                              })
                            }
                          >
                            {seedPrintJobs.isPending ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> Creating...
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5 mr-1" /> Seed Sample Jobs (DB)
                              </>
                            )}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="server" className="flex-1 p-3 pt-2 overflow-auto">
                  <div className="border rounded-lg h-full overflow-hidden flex flex-col">
                    <div className="px-3 py-2 border-b bg-gray-100 text-[11px] font-medium flex items-center gap-2"><Server className="h-4 w-4" /> Print Server Configuration</div>
                    <div className="p-4 space-y-4">
                      <div className="border rounded p-3">
                        <h4 className="text-[11px] font-medium mb-2">Print Server Status</h4>
                        <div className="text-[11px] space-y-1">
                          <div>Connection Status: <span className={`px-2 py-0.5 rounded ${serverConnected ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>{serverConnected ? "Connected" : "Disconnected"}</span></div>
                          <div>Server URL: {serverUrl || "Not configured"}</div>
                        </div>
                      </div>

                      <div className="border rounded p-3">
                        <h4 className="text-[11px] font-medium mb-2">Local Printer Server Connection</h4>
                        <div className="flex gap-2">
                          <Input value={serverUrl} onChange={(e) => setServerUrl(e.target.value)} className="h-8 text-[11px]" placeholder="http://localhost:17890" />
                          <Button size="sm" className="h-8 text-[11px]" onClick={connectServer}><Wifi className="h-3.5 w-3.5 mr-1" /> Connect</Button>
                          <Button size="sm" variant="outline" className="h-8 text-[11px]" onClick={disconnectServer}><WifiOff className="h-3.5 w-3.5 mr-1" /> Disconnect</Button>
                          <Button size="sm" variant="outline" className="h-8 text-[11px]" onClick={connectServer}><RefreshCw className="h-3.5 w-3.5 mr-1" /> Refresh</Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="logs" className="flex-1 p-3 pt-2 min-h-0 overflow-hidden">
                  <div className="border rounded-lg h-full overflow-hidden flex flex-col">
                    <div className="px-3 py-2 border-b bg-gray-100 text-[11px] font-medium flex items-center justify-between">
                      <span>Logs</span>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => logActions.refresh()}><RefreshCw className="h-3.5 w-3.5 mr-1" /> Refresh</Button>
                        <Button variant="destructive" size="sm" className="h-7 text-[11px]" onClick={() => logActions.clearAll()}><Trash2 className="h-3.5 w-3.5 mr-1" /> Clear</Button>
                      </div>
                    </div>
                    <div className="flex-1 min-h-0 overflow-hidden">
                      <VirtualTable
                        table={logsTable}
                        columnCount={logColumns.length}
                        emptyMessage="No logs available."
                        maxHeight="100%"
                        minHeight="100%"
                        onRowClick={(row) => setSelectedLogId(row.id)}
                        rowClassName={(row) => (selectedLogId === row.id ? "bg-primary/20" : "")}
                      />
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </Card>
          </div>
        </div>
      )}

      <Dialog open={newDialog} onOpenChange={setNewDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Printer className="h-4 w-4" /> Add Printer</DialogTitle>
            <DialogDescription>Create a new network printer profile.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2"><label className="text-[11px] block mb-1">Printer Name</label><Input value={newPrinterForm.name} onChange={(e) => setNewPrinterForm((p) => ({ ...p, name: e.target.value }))} className="h-8 text-[11px]" /></div>
            <div><label className="text-[11px] block mb-1">Model</label><Input value={newPrinterForm.model} onChange={(e) => setNewPrinterForm((p) => ({ ...p, model: e.target.value }))} className="h-8 text-[11px]" /></div>
            <div><label className="text-[11px] block mb-1">IP Address</label><Input value={newPrinterForm.ip_address} onChange={(e) => setNewPrinterForm((p) => ({ ...p, ip_address: e.target.value }))} className="h-8 text-[11px]" /></div>
            <div><label className="text-[11px] block mb-1">Port</label><Input value={newPrinterForm.port} onChange={(e) => setNewPrinterForm((p) => ({ ...p, port: e.target.value }))} className="h-8 text-[11px]" /></div>
            <div>
              <label className="text-[11px] block mb-1">Status</label>
              <select className="h-8 w-full border rounded px-2 text-[11px]" value={newPrinterForm.status} onChange={(e) => setNewPrinterForm((p) => ({ ...p, status: e.target.value as any }))}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="col-span-2"><label className="text-[11px] block mb-1">Description</label><Input value={newPrinterForm.description} onChange={(e) => setNewPrinterForm((p) => ({ ...p, description: e.target.value }))} className="h-8 text-[11px]" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewDialog(false)}><X className="h-3.5 w-3.5 mr-1" /> Cancel</Button>
            <Button className="medical-gradient text-primary-foreground border-0" onClick={handleCreate}><Plus className="h-3.5 w-3.5 mr-1" /> Add Printer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteDialog} onOpenChange={setDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Trash2 className="h-4 w-4 text-red-500" /> Delete Printer</DialogTitle>
            <DialogDescription>This will remove the printer and its print jobs.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialog(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!jobDeleteId} onOpenChange={(open) => !open && setJobDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Print Job</DialogTitle>
            <DialogDescription>Are you sure you want to delete this print job?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setJobDeleteId(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (!jobDeleteId) return;
                await deleteJob.mutateAsync(jobDeleteId);
                setJobDeleteId(null);
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PrintersModule;
