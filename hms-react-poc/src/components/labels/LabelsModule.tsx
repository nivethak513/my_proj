import { useEffect, useMemo, useRef, useState } from "react";
import {
  createColumnHelper,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { useTableState } from "@/hooks/useTableState";
import {
  AlertTriangle,
  Barcode,
  Copy,
  Eye,
  MoreVertical,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Search,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { SortableHeader, VirtualTable } from "@/components/ui/virtual-table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  useCreateLabel,
  useDeleteLabel,
  useDuplicateLabel,
  useLabels,
  useUpdateLabel,
} from "@/hooks/printing/useLabels";
import {
  useCreatePrintJob,
  usePrinters,
  useLogActions,
  usePrintServerConfig,
} from "@/hooks/printing/usePrinters";
import { createDefaultTemplate } from "@/services/printing/labelsMapper";
import type { LabelElement, LabelTemplate, PrinterItem } from "@/types/printing";
import { generateTSPL2WithData, generateZPLFromTemplate } from "@/components/labels/utils/zplGenerator";
import { useNumberGenerator } from "@/hooks/useNumberGenerator";

const PANEL_KEY = "labels-panel-sizes-v1";

type PanelState = { left: number; middle: number };

function clampPanelSizes(state: PanelState): PanelState {
  const left = Math.min(40, Math.max(20, state.left));
  const middle = Math.min(50, Math.max(25, state.middle));
  const right = 100 - left - middle;
  if (right < 30) {
    return { left, middle: 70 - left };
  }
  return { left, middle };
}

function loadPanels(): PanelState {
  if (typeof window === "undefined") return { left: 25, middle: 35 };
  try {
    const parsed = JSON.parse(window.localStorage.getItem(PANEL_KEY) || "");
    return clampPanelSizes({ left: Number(parsed.left) || 25, middle: Number(parsed.middle) || 35 });
  } catch {
    return { left: 25, middle: 35 };
  }
}

function savePanels(panels: PanelState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PANEL_KEY, JSON.stringify(panels));
}

function makeElement(templateId: string, order: number): LabelElement {
  return {
    id: crypto.randomUUID(),
    templateId,
    type: "text",
    x: 2.5,
    y: 2.5,
    width: 18,
    height: 5,
    value: "Sample Text",
    fontSize: 3,
    bold: false,
    rotation: 0,
    name: `Element ${order}`,
  };
}

function mmToPx(mm: number, zoom: number) {
  return mm * 4 * (zoom / 100);
}

function generateJobId() {
  const seq = Math.floor(Math.random() * 999999)
    .toString()
    .padStart(6, "0");
  return `jobs-${seq}`;
}

const LabelsModule = () => {
  const { data: templates = [], isLoading } = useLabels();
  const { data: printers = [] } = usePrinters();
  const createTemplate = useCreateLabel();
  const updateTemplate = useUpdateLabel();
  const deleteTemplate = useDeleteLabel();
  const duplicateTemplate = useDuplicateLabel();
  const createPrintJob = useCreatePrintJob();
  const logs = useLogActions();
  const serverCfg = usePrintServerConfig();
  const { barcodeConfig } = useNumberGenerator();

  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<LabelTemplate | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [showDelete, setShowDelete] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(100);
  const [printDialog, setPrintDialog] = useState(false);
  const [printCopies, setPrintCopies] = useState(1);
  const [printPrinter, setPrintPrinter] = useState("");
  const [printCode, setPrintCode] = useState("");
  const [isPrinting, setIsPrinting] = useState(false);
  const [panels, setPanels] = useState<PanelState>(() => loadPanels());
  const [resizing, setResizing] = useState<"left" | "right" | null>(null);
  const labelTs = useTableState("labels-list");
  const [printerToAdd, setPrinterToAdd] = useState("");
  const previewRef = useRef<HTMLDivElement | null>(null);
  const [draggingElementId, setDraggingElementId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null);

  const filteredTemplates = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return templates;
    return templates.filter((t) => t.name.toLowerCase().includes(term));
  }, [search, templates]);

  const templateColumnHelper = createColumnHelper<LabelTemplate>();
  const templateListColumns = useMemo(
    () => [
      templateColumnHelper.accessor("name", {
        header: ({ column }) => <SortableHeader label="Name" column={column} />,
        cell: (info) => <span className="truncate">{info.getValue()}</span>,
        size: 240,
        enableColumnFilter: false,
      }),
      templateColumnHelper.accessor("isActive", {
        id: "status",
        header: ({ column }) => <SortableHeader label="Status" column={column} />,
        cell: (info) => (
          <div className="flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${info.getValue() ? "bg-green-500" : "bg-gray-400"}`} />
            {info.getValue() ? "Active" : "Inactive"}
          </div>
        ),
        sortingFn: "alphanumeric",
        size: 120,
        enableColumnFilter: false,
      }),
      templateColumnHelper.display({
        id: "actions",
        header: "Actions",
        size: 90,
        enableSorting: false,
        enableColumnFilter: false,
        cell: (info) => {
          const template = info.row.original;
          return (
            <div className="flex justify-center" onClick={(e) => e.stopPropagation()}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-6 w-6">
                    <MoreVertical className="h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="text-[11px]">
                  <DropdownMenuItem onClick={() => setSelectedId(template.id)} className="text-[11px]"><Eye className="h-3.5 w-3.5 mr-2" /> Edit</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleDuplicate(template)} className="text-[11px]"><Copy className="h-3.5 w-3.5 mr-2" /> Copy</DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => {
                      setDeleteId(template.id);
                      setShowDelete(true);
                    }}
                    className="text-[11px] text-red-600 focus:text-red-600"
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
    []
  );

  const templatesListTable = useReactTable({
    data: filteredTemplates,
    columns: templateListColumns,
    state: { sorting: labelTs.sorting, columnSizing: labelTs.columnSizing },
    onSortingChange: labelTs.setSorting,
    onColumnSizingChange: labelTs.setColumnSizing,
    columnResizeMode: "onChange",
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  useEffect(() => {
    if (!selectedId && templates.length > 0) {
      setSelectedId(templates[0].id);
    }
  }, [selectedId, templates]);

  useEffect(() => {
    if (!selectedId) return;
    const found = templates.find((t) => t.id === selectedId);
    if (found) {
      setDraft({ ...found, elements: [...(found.elements || [])] });
      setSelectedElementId(null);
    }
  }, [selectedId, templates]);

  useEffect(() => {
    savePanels(panels);
  }, [panels]);

  useEffect(() => {
    if (!resizing) return;
    const onMove = (e: MouseEvent) => {
      const container = document.getElementById("labels-container");
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      if (resizing === "left") {
        setPanels((prev) => clampPanelSizes({ ...prev, left: x }));
      } else {
        setPanels((prev) => clampPanelSizes({ ...prev, middle: x - prev.left }));
      }
    };
    const onUp = () => setResizing(null);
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

  useEffect(() => {
    if (!draggingElementId || !dragPosition || !draft || !previewRef.current) return;

    const handleGlobalMouseMove = (e: MouseEvent) => {
      if (!previewRef.current || !draft) return;
      const element = draft.elements.find((el) => el.id === draggingElementId);
      if (!element) return;

      const rect = previewRef.current.getBoundingClientRect();
      const pxPerMm = 4 * (zoom / 100);
      const nextX = (e.clientX - rect.left - dragOffset.x) / pxPerMm;
      const nextY = (e.clientY - rect.top - dragOffset.y) / pxPerMm;

      const maxX = Math.max(0, draft.width - element.width);
      const maxY = Math.max(0, draft.height - element.height);

      setDragPosition({
        x: Math.min(maxX, Math.max(0, nextX)),
        y: Math.min(maxY, Math.max(0, nextY)),
      });
    };

    const handleGlobalMouseUp = () => {
      if (dragPosition) {
        updateElement(draggingElementId, { x: dragPosition.x, y: dragPosition.y });
      }
      setDraggingElementId(null);
      setDragPosition(null);
    };

    document.addEventListener("mousemove", handleGlobalMouseMove);
    document.addEventListener("mouseup", handleGlobalMouseUp);
    document.body.style.cursor = "grabbing";
    document.body.style.userSelect = "none";

    return () => {
      document.removeEventListener("mousemove", handleGlobalMouseMove);
      document.removeEventListener("mouseup", handleGlobalMouseUp);
      document.body.style.cursor = "default";
      document.body.style.userSelect = "auto";
    };
  }, [draggingElementId, dragOffset, dragPosition, draft, zoom]);

  const selectedElement = useMemo(
    () => draft?.elements.find((e) => e.id === selectedElementId) || null,
    [draft?.elements, selectedElementId],
  );

  const handleNew = () => {
    setSelectedId(null);
    setDraft(createDefaultTemplate("New Template"));
    setSelectedElementId(null);
  };

  const handleSave = async () => {
    if (!draft?.name.trim()) {
      toast.warning("Template name is required");
      return;
    }
    try {
      if (draft.id) {
        await updateTemplate.mutateAsync(draft);
        setSelectedId(draft.id);
      } else {
        const created = await createTemplate.mutateAsync(draft);
        setSelectedId(created.id);
      }
    } catch {
      // handled in hook
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await deleteTemplate.mutateAsync(deleteId);
    setShowDelete(false);
    setDeleteId(null);
    if (selectedId === deleteId) {
      const next = templates.find((t) => t.id !== deleteId);
      setSelectedId(next?.id || null);
      setDraft(next ? { ...next } : null);
    }
  };

  const handleDuplicate = async (template: LabelTemplate) => {
    await duplicateTemplate.mutateAsync(template);
  };

  const updateDraft = <K extends keyof LabelTemplate>(key: K, value: LabelTemplate[K]) => {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const updateElement = (id: string, patch: Partial<LabelElement>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        elements: prev.elements.map((el) => (el.id === id ? { ...el, ...patch } : el)),
      };
    });
  };

  const addElement = () => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = makeElement(prev.id || "new", prev.elements.length + 1);
      setSelectedElementId(next.id);
      return { ...prev, elements: [...prev.elements, next] };
    });
  };

  const deleteElement = (id: string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return { ...prev, elements: prev.elements.filter((e) => e.id !== id) };
    });
    setSelectedElementId(null);
  };

  const handleElementMouseDown = (e: React.MouseEvent, element: LabelElement) => {
    if (!previewRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    setSelectedElementId(element.id);

    const rect = previewRef.current.getBoundingClientRect();
    setDraggingElementId(element.id);
    setDragPosition({ x: element.x, y: element.y });
    setDragOffset({
      x: e.clientX - rect.left - mmToPx(element.x, zoom),
      y: e.clientY - rect.top - mmToPx(element.y, zoom),
    });
  };

  const unassignedPrinters = useMemo(() => {
    if (!draft) return printers;
    return printers.filter((p) => p.status === "active" && !draft.printerIds.includes(p.id));
  }, [draft, printers]);

  const addPrinterToTemplate = () => {
    if (!draft || !printerToAdd) return;
    if (draft.printerIds.includes(printerToAdd)) return;
    updateDraft("printerIds", [...draft.printerIds, printerToAdd]);
    setPrinterToAdd("");
  };

  const removePrinterFromTemplate = (id: string) => {
    if (!draft) return;
    updateDraft(
      "printerIds",
      draft.printerIds.filter((p) => p !== id),
    );
  };

  const buildPrintCode = (template: LabelTemplate, templatePrinters: PrinterItem[]) => {
    if (!printPrinter) return "";
    const activePrinter = templatePrinters.find((p) => p.id === printPrinter);
    const sample = { tissue_type: "Tissue", sample_date: new Date().toISOString() };
    const bcSettings = { barcodeFormat: barcodeConfig.barcodeFormat };
    if (activePrinter?.model?.toLowerCase().includes("zebra") || activePrinter?.model?.toLowerCase().includes("i3300")) {
      return generateZPLFromTemplate(template, template.elements, "zebra_zd621", sample, bcSettings);
    }
    return generateTSPL2WithData(template, template.elements, sample, "brady_bbp12", bcSettings);
  };

  useEffect(() => {
    if (!printDialog || !draft) return;
    setPrintCode(buildPrintCode(draft, printers));
  }, [printDialog, printPrinter, draft, printers]);

  const executePrint = async () => {
    if (!draft || !printPrinter) return;
    const printer = printers.find((p) => p.id === printPrinter);
    if (!printer) return;

    setIsPrinting(true);
    const serverUrl = serverCfg.getUrl();
    let success = 0;
    let errors = 0;

    for (let i = 0; i < printCopies; i += 1) {
      const payload = {
        printer_id: printer.id,
        printer_name: printer.name,
        template_name: draft.name,
        job_id: generateJobId(),
        copies: 1,
        status: "pending",
        requested_by: "Current User",
      };

      try {
        await createPrintJob.mutateAsync(payload as any);
        const body = {
          printer_ip: printer.ip_address,
          zpl_data: printCode,
          tspl_data: printCode,
        };
        try {
          await fetch(`${serverUrl}/print`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
        } catch {
          // local server might be offline; still keep job queued
        }
        success += 1;
      } catch {
        errors += 1;
      }
    }

    if (success) {
      logs.push({
        level: "SUCCESS",
        source: "Labels",
        message: `Print test sent: ${success} job(s) to ${printer.name}`,
      });
      toast.success(`Sent ${success} print job(s)`);
    }
    if (errors) {
      logs.push({
        level: "ERROR",
        source: "Labels",
        message: `Failed to send ${errors} print job(s)`,
      });
      toast.error(`Failed ${errors} job(s)`);
    }
    setIsPrinting(false);
    if (!errors) setPrintDialog(false);
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="px-5 pt-3 pb-2 flex items-center justify-between">
        <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground">
          <Barcode className="h-4 w-4" /> LABELS
        </h1>
        <Button className="medical-gradient text-primary-foreground border-0 h-8 text-[11px]" onClick={handleNew}>
          <Plus className="h-3.5 w-3.5 mr-1.5" /> Add New Template
        </Button>
      </div>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <div id="labels-container" className="flex-1 min-h-0 px-4 pb-4 flex">
          <div className="h-full" style={{ width: `${panels.left}%` }}>
            <Card className="h-full rounded-sm border-gray-300 overflow-hidden">
              <div className="px-3 py-2 border-b border-gray-300 bg-gray-100 flex items-center justify-between">
                <div className="text-[11px] uppercase font-medium">Template List</div>
                <div className="relative w-[180px]">
                  <Search className="absolute h-3.5 w-3.5 left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input value={search} onChange={(e) => setSearch(e.target.value)} className="h-7 pl-7 text-[11px]" placeholder="Search..." />
                </div>
              </div>
              <div className="h-[calc(100%-41px)] overflow-hidden">
                <VirtualTable
                  table={templatesListTable}
                  columnCount={templateListColumns.length}
                  emptyMessage="No templates found."
                  minHeight="100%"
                  maxHeight="100%"
                  onRowClick={(row) => setSelectedId(row.id)}
                  rowClassName={(row) => (selectedId === row.id ? "bg-primary/20" : "")}
                />
              </div>
            </Card>
          </div>

          <div className="w-1.5 h-full cursor-col-resize hover:bg-primary/20" onMouseDown={() => setResizing("left")} />

          <div className="h-full" style={{ width: `${panels.middle}%` }}>
            <Card className="h-full rounded-sm border-gray-300 overflow-hidden">
              <div className="px-3 py-2 border-b border-gray-300 bg-gray-100 flex items-center justify-between">
                <div className="text-[11px] uppercase font-medium">Template Details</div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="h-7 text-[11px]" onClick={() => setSelectedId(selectedId)}>
                    <X className="h-3.5 w-3.5 mr-1" /> Cancel
                  </Button>
                  <Button size="sm" className="h-7 text-[11px] medical-gradient text-primary-foreground border-0" onClick={handleSave}>
                    <Save className="h-3.5 w-3.5 mr-1" /> Save
                  </Button>
                </div>
              </div>

              <div className="h-[calc(100%-41px)] overflow-auto p-3 space-y-4">
                {!draft ? (
                  <div className="h-full flex items-center justify-center text-[11px] text-muted-foreground">Select a template to edit</div>
                ) : (
                  <>
                    <section className="border rounded-lg p-3 bg-white">
                      <h4 className="text-[11px] font-medium mb-3">General Information</h4>
                      <div className="space-y-3">
                        <div>
                          <label className="text-[11px] block mb-1 text-foreground/70">Name:</label>
                          <Input value={draft.name} onChange={(e) => updateDraft("name", e.target.value)} className="h-7 text-[11px]" />
                        </div>
                        <div>
                          <label className="text-[11px] block mb-1 text-foreground/70">Description:</label>
                          <Input value={draft.description} onChange={(e) => updateDraft("description", e.target.value)} className="h-7 text-[11px]" />
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                          <div>
                            <label className="text-[11px] block mb-1 text-foreground/70">Width (mm):</label>
                            <Input type="number" value={draft.width} onChange={(e) => updateDraft("width", Number(e.target.value) || 25)} className="h-7 text-[11px]" />
                          </div>
                          <div>
                            <label className="text-[11px] block mb-1 text-foreground/70">Height (mm):</label>
                            <Input type="number" value={draft.height} onChange={(e) => updateDraft("height", Number(e.target.value) || 69)} className="h-7 text-[11px]" />
                          </div>
                          <div>
                            <label className="text-[11px] block mb-1 text-foreground/70">Labels/Row:</label>
                            <Input type="number" value={draft.labelsPerRow} onChange={(e) => updateDraft("labelsPerRow", Number(e.target.value) || 1)} className="h-7 text-[11px]" />
                          </div>
                        </div>
                        <div className="flex gap-8 items-end">
                          <div>
                            <label className="text-[11px] block mb-1 text-foreground/70">Orientation:</label>
                            <div className="flex gap-3 text-xs">
                              <label className="flex items-center gap-1">
                                <input type="radio" checked={draft.orientation === "portrait"} onChange={() => updateDraft("orientation", "portrait")} /> Portrait
                              </label>
                              <label className="flex items-center gap-1">
                                <input type="radio" checked={draft.orientation === "landscape"} onChange={() => updateDraft("orientation", "landscape")} /> Landscape
                              </label>
                            </div>
                          </div>
                          <div>
                            <label className="text-[11px] block mb-1 text-foreground/70">Active:</label>
                            <label className="flex items-center gap-2 text-xs">
                              <input type="checkbox" checked={draft.isActive} onChange={(e) => updateDraft("isActive", e.target.checked)} /> Enable template
                            </label>
                          </div>
                        </div>
                      </div>
                    </section>

                    <section className="border rounded-lg p-3 bg-white">
                      <h4 className="text-[11px] font-medium mb-3">Selected Printers</h4>
                      <div className="flex gap-2 mb-3">
                        <Select value={printerToAdd} onValueChange={setPrinterToAdd}>
                          <SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder="Select a printer to add..." /></SelectTrigger>
                          <SelectContent>
                            {unassignedPrinters.map((p) => (
                              <SelectItem key={p.id} value={p.id} className="text-[11px]">{p.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button size="icon" className="h-7 w-7" onClick={addPrinterToTemplate}><Plus className="h-3.5 w-3.5" /></Button>
                      </div>
                      <div className="space-y-1">
                        {draft.printerIds.map((pid) => {
                          const p = printers.find((it) => it.id === pid);
                          return (
                            <div key={pid} className="flex items-center justify-between px-2 py-1 rounded bg-accent/10 text-[11px]">
                              <span>{p?.name || pid}</span>
                              <button onClick={() => removePrinterFromTemplate(pid)} className="text-red-500 hover:text-red-700"><X className="h-3.5 w-3.5" /></button>
                            </div>
                          );
                        })}
                        {draft.printerIds.length === 0 && <div className="text-[10px] text-muted-foreground italic">No printers selected.</div>}
                      </div>
                    </section>

                    <section className="border rounded-lg p-3 bg-white">
                      <h4 className="text-[11px] font-medium mb-3 uppercase">ZPL/TSPL2 Properties</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] block mb-1 text-foreground/70">Reference Point:</label>
                          <Input value={draft.reference} onChange={(e) => updateDraft("reference", e.target.value)} className="h-7 text-[11px]" />
                        </div>
                        <div>
                          <label className="text-[11px] block mb-1 text-foreground/70">Print Density:</label>
                          <Input type="number" value={draft.density} onChange={(e) => updateDraft("density", Number(e.target.value) || 10)} className="h-7 text-[11px]" />
                        </div>
                        <div>
                          <label className="text-[11px] block mb-1 text-foreground/70">Print Speed:</label>
                          <Input type="number" value={draft.speed} onChange={(e) => updateDraft("speed", Number(e.target.value) || 1)} className="h-7 text-[11px]" />
                        </div>
                        <div>
                          <label className="text-[11px] block mb-1 text-foreground/70">Print Direction:</label>
                          <Select value={String(draft.direction)} onValueChange={(v) => updateDraft("direction", Number(v))}>
                            <SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="0" className="text-[11px]">0deg (Normal)</SelectItem>
                              <SelectItem value="90" className="text-[11px]">90deg (Rotated)</SelectItem>
                              <SelectItem value="180" className="text-[11px]">180deg</SelectItem>
                              <SelectItem value="270" className="text-[11px]">270deg</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <label className="text-[11px] block mb-1 text-foreground/70">Code Page:</label>
                          <Input value={draft.codepage} onChange={(e) => updateDraft("codepage", e.target.value)} className="h-7 text-[11px]" />
                        </div>
                      </div>
                    </section>

                    <section className="border rounded-lg p-3 bg-white">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-[11px] font-medium">Elements</h4>
                        <Button size="sm" className="h-7 text-[11px]" onClick={addElement}><Plus className="h-3.5 w-3.5 mr-1" /> Add Element</Button>
                      </div>
                      {selectedElement ? (
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-[11px] block mb-1">Type:</label>
                            <Select value={selectedElement.type} onValueChange={(v: any) => updateElement(selectedElement.id, { type: v })}>
                              <SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {(["text", "barcode", "qrcode", "date", "time", "line", "rectangle", "circle"] as const).map((t) => (
                                  <SelectItem key={t} value={t} className="text-[11px]">{t}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <label className="text-[11px] block mb-1">Rotation:</label>
                            <Select value={String(selectedElement.rotation || 0)} onValueChange={(v) => updateElement(selectedElement.id, { rotation: Number(v) })}>
                              <SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="0" className="text-[11px]">0deg</SelectItem>
                                <SelectItem value="90" className="text-[11px]">90deg</SelectItem>
                                <SelectItem value="180" className="text-[11px]">180deg</SelectItem>
                                <SelectItem value="270" className="text-[11px]">270deg</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div><label className="text-[11px] block mb-1">X (mm):</label><Input type="number" className="h-7 text-[11px]" value={selectedElement.x} onChange={(e) => updateElement(selectedElement.id, { x: Number(e.target.value) || 0 })} /></div>
                          <div><label className="text-[11px] block mb-1">Y (mm):</label><Input type="number" className="h-7 text-[11px]" value={selectedElement.y} onChange={(e) => updateElement(selectedElement.id, { y: Number(e.target.value) || 0 })} /></div>
                          <div><label className="text-[11px] block mb-1">Width (mm):</label><Input type="number" className="h-7 text-[11px]" value={selectedElement.width} onChange={(e) => updateElement(selectedElement.id, { width: Number(e.target.value) || 1 })} /></div>
                          <div><label className="text-[11px] block mb-1">Height (mm):</label><Input type="number" className="h-7 text-[11px]" value={selectedElement.height} onChange={(e) => updateElement(selectedElement.id, { height: Number(e.target.value) || 1 })} /></div>
                          <div className="col-span-2"><label className="text-[11px] block mb-1">Value:</label><Input className="h-7 text-[11px]" value={selectedElement.value || ""} onChange={(e) => updateElement(selectedElement.id, { value: e.target.value })} /></div>
                          <div><label className="text-[11px] block mb-1">Data Binding:</label><Input className="h-7 text-[11px]" value={selectedElement.dataBinding || ""} onChange={(e) => updateElement(selectedElement.id, { dataBinding: e.target.value || undefined })} placeholder="sample_id" /></div>
                          <div><label className="text-[11px] block mb-1">Font Size:</label><Input type="number" className="h-7 text-[11px]" value={selectedElement.fontSize || 3} onChange={(e) => updateElement(selectedElement.id, { fontSize: Number(e.target.value) || 3 })} /></div>
                          <div className="col-span-2 flex items-center justify-between">
                            <label className="text-xs flex items-center gap-2"><input type="checkbox" checked={!!selectedElement.bold} onChange={(e) => updateElement(selectedElement.id, { bold: e.target.checked })} /> Bold</label>
                            <Button variant="ghost" className="text-red-600 hover:text-red-700 hover:bg-red-50 h-7" onClick={() => deleteElement(selectedElement.id)}><Trash2 className="h-3.5 w-3.5 mr-1" /> Remove Element</Button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-[11px] text-muted-foreground text-center py-6">
                          {draft.elements.length ? "Select an element in preview to edit." : "No elements yet. Click Add Element."}
                        </div>
                      )}
                    </section>
                  </>
                )}
              </div>
            </Card>
          </div>

          <div className="w-1.5 h-full cursor-col-resize hover:bg-primary/20" onMouseDown={() => setResizing("right")} />

          <div className="h-full" style={{ width: `${100 - panels.left - panels.middle}%` }}>
            <Card className="h-full rounded-sm border-gray-300 overflow-hidden">
              <div className="px-3 py-2 border-b border-gray-300 bg-gray-100 flex items-center justify-between">
                <div className="text-[11px] uppercase font-medium">Preview</div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" className="h-7 text-[11px]" onClick={() => setPrintDialog(true)} disabled={!draft}><Printer className="h-3.5 w-3.5 mr-1" /> Print Test</Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setZoom((z) => Math.max(50, z - 25))}><ZoomOut className="h-4 w-4" /></Button>
                  <span className="text-[11px] min-w-10 text-center">{zoom}%</span>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setZoom((z) => Math.min(200, z + 25))}><ZoomIn className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setZoom(100)}><RotateCcw className="h-4 w-4" /></Button>
                </div>
              </div>
              <div className="h-[calc(100%-41px)] bg-white overflow-auto p-4">
                {draft ? (
                  <div className="min-h-full flex items-center justify-center">
                    <div
                      ref={previewRef}
                      className="relative border border-gray-300 bg-white"
                      style={{ width: mmToPx(draft.width, zoom), height: mmToPx(draft.height, zoom) }}
                      onClick={() => setSelectedElementId(null)}
                    >
                      <div
                        className="absolute inset-0 opacity-20"
                        style={{
                          backgroundImage:
                            "linear-gradient(to right, rgba(0,0,0,0.1) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.1) 1px, transparent 1px)",
                          backgroundSize: `${mmToPx(2.5, zoom)}px ${mmToPx(2.5, zoom)}px`,
                        }}
                      />
                      {draft.elements.map((el) => {
                        const isText = el.type === "text" || el.type === "date" || el.type === "time";
                        const isDragged = draggingElementId === el.id && dragPosition;
                        const x = isDragged ? dragPosition.x : el.x;
                        const y = isDragged ? dragPosition.y : el.y;
                        return (
                          <div
                            key={el.id}
                            onMouseDown={(e) => handleElementMouseDown(e, el)}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedElementId(el.id);
                            }}
                            className={`absolute ${isText ? "" : "border border-dashed"} ${selectedElementId === el.id ? "border-primary bg-primary/10" : "border-primary/40"} ${isDragged ? "cursor-grabbing opacity-80" : "cursor-move"}`}
                            style={{
                              left: mmToPx(x, zoom),
                              top: mmToPx(y, zoom),
                              width: mmToPx(el.width, zoom),
                              height: mmToPx(el.height, zoom),
                              transform: `rotate(${el.rotation || 0}deg)`,
                              userSelect: "none",
                            }}
                          >
                            <div className="w-full h-full flex items-center justify-center overflow-hidden text-[10px]">
                              {el.type === "barcode" && <span className="font-mono tracking-[2px]">||||| |||| | ||||</span>}
                              {el.type === "qrcode" && <span className="border p-1 text-[9px]">QR</span>}
                              {isText && (
                                <span style={{ fontSize: `${Math.max(8, (el.fontSize || 3) * (zoom / 100) * 3)}px`, fontWeight: el.bold ? 700 : 400 }}>
                                  {el.value || (el.dataBinding ? `[${el.dataBinding}]` : "Sample Text")}
                                </span>
                              )}
                              {(el.type === "line" || el.type === "rectangle" || el.type === "circle") && <span className="text-[9px] text-muted-foreground">{el.type}</span>}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex items-center justify-center text-[11px] text-muted-foreground">Select a template to preview</div>
                )}
              </div>
            </Card>
          </div>
        </div>
      )}

      <Dialog open={showDelete} onOpenChange={setShowDelete}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-red-500" /> Confirm Delete</DialogTitle>
            <DialogDescription>Are you sure you want to delete this template? This action cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDelete(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={printDialog} onOpenChange={setPrintDialog}>
        <DialogContent className="max-w-[850px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Printer className="h-4 w-4" /> Test Print</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-5">
            <div className="space-y-4">
              <div>
                <label className="text-[11px] block mb-1 text-foreground/70">Template</label>
                <Input value={draft?.name || ""} className="h-7 text-[11px]" disabled />
              </div>
              <div>
                <label className="text-[11px] block mb-1 text-foreground/70">Select Printer</label>
                <Select value={printPrinter} onValueChange={setPrintPrinter}>
                  <SelectTrigger className="h-7 text-[11px]"><SelectValue placeholder="-- Select a printer --" /></SelectTrigger>
                  <SelectContent>
                    {printers.map((p) => (
                      <SelectItem key={p.id} value={p.id} className="text-[11px]">
                        {p.name} ({p.model}) - {p.ip_address}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-[11px] block mb-1 text-foreground/70">Copies</label>
                <Input type="number" min={1} max={10} value={printCopies} onChange={(e) => setPrintCopies(Number(e.target.value) || 1)} className="h-8 text-[11px]" />
              </div>
              <Button className="w-full h-8 text-[11px] medical-gradient text-primary-foreground border-0" disabled={!printPrinter || !draft || isPrinting} onClick={executePrint}>
                {isPrinting ? <><Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> Printing...</> : <><Printer className="h-3.5 w-3.5 mr-1" /> Print Label</>}
              </Button>
            </div>
            <div className="border rounded overflow-hidden">
              <div className="px-3 py-2 border-b bg-gray-50 text-[10px] uppercase tracking-tight font-semibold text-muted-foreground">Generated Code</div>
              <textarea readOnly value={printCode} className="w-full h-[320px] p-3 text-[10px] font-mono resize-none focus:outline-none" />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LabelsModule;
