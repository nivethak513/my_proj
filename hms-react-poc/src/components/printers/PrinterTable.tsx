import { createColumnHelper } from "@tanstack/react-table";
import { Eye, MoreHorizontal, CheckCircle, XCircle, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SortableHeader } from "@/components/ui/virtual-table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { PrinterDevice, LabelTemplate } from "@/hooks/usePrinters";

export const statusStyles: Record<string, string> = { online: "status-badge-success", offline: "status-badge-critical", idle: "status-badge-info", printing: "status-badge-warning", error: "status-badge-critical" };

const printColumnHelper = createColumnHelper<PrinterDevice>();
const labelColumnHelper = createColumnHelper<LabelTemplate>();

export const getPrinterColumns = (
    onSetDefault: (id: string) => void,
    formatDateTime: (d: any) => string,
) => [
        printColumnHelper.accessor("name", { header: ({ column }) => <SortableHeader label="Printer Name" column={column} />, cell: (info) => <span className="font-medium">{info.getValue()}</span> }),
        printColumnHelper.accessor("location", { header: ({ column }) => <SortableHeader label="Location" column={column} />, cell: (info) => <span className="text-[11px]">{info.getValue()}</span> }),
        printColumnHelper.accessor("printer_type", { header: ({ column }) => <SortableHeader label="Type" column={column} />, cell: (info) => <Badge variant="secondary" className="text-[10px] capitalize">{(info.getValue() || "").replace("_", " ")}</Badge> }),
        printColumnHelper.accessor("status", { header: ({ column }) => <SortableHeader label="Status" column={column} />, cell: (info) => <Badge variant="outline" className={`text-[10px] capitalize ${statusStyles[info.getValue()]}`}>{info.getValue()}</Badge> }),
        printColumnHelper.accessor("ip_address", { header: ({ column }) => <SortableHeader label="IP Address" column={column} />, cell: (info) => <span className="font-mono text-[11px]">{info.getValue()}</span> }),
        printColumnHelper.accessor("department", { header: ({ column }) => <SortableHeader label="Department" column={column} /> }),
        printColumnHelper.accessor("is_default", { header: "Default", cell: (info) => info.getValue() ? <CheckCircle className="h-4 w-4 text-[hsl(var(--status-success))]" /> : <XCircle className="h-4 w-4 text-muted-foreground/30" /> }),
        printColumnHelper.accessor("created_at", {
            header: ({ column }) => <SortableHeader label="Created At" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{formatDateTime(info.getValue())}</span>,
        }),
        printColumnHelper.accessor("created_by", {
            header: ({ column }) => <SortableHeader label="Created By" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{info.getValue() || "-"}</span>,
        }),
        printColumnHelper.accessor("updated_at", {
            header: ({ column }) => <SortableHeader label="Updated At" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{formatDateTime(info.getValue())}</span>,
        }),
        printColumnHelper.accessor("modified_by", {
            header: ({ column }) => <SortableHeader label="Modified By" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{info.getValue() || "-"}</span>,
        }),
        printColumnHelper.display({ id: "actions", cell: (info) => (<DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem className="gap-2 text-[11px]"><Eye className="h-3.5 w-3.5" /> Details</DropdownMenuItem><DropdownMenuItem className="gap-2 text-[11px]" onClick={() => onSetDefault(info.row.original.id)}><CheckCircle className="h-3.5 w-3.5" /> Set Default</DropdownMenuItem><DropdownMenuItem className="gap-2 text-[11px]"><Settings className="h-3.5 w-3.5" /> Configure</DropdownMenuItem></DropdownMenuContent></DropdownMenu>) }),
    ];

export const getLabelColumns = (
    formatDateTime: (d: any) => string,
) => [
        labelColumnHelper.accessor("name", { header: ({ column }) => <SortableHeader label="Template Name" column={column} />, cell: (info) => <span className="font-medium">{info.getValue()}</span> }),
        labelColumnHelper.accessor("label_type", { header: ({ column }) => <SortableHeader label="Type" column={column} />, cell: (info) => <Badge variant="secondary" className="text-[10px] capitalize">{(info.getValue() || "").replace("_", " ")}</Badge> }),
        labelColumnHelper.display({ id: "dimensions", header: "Dimensions", cell: (info) => <span className="font-mono text-[11px]">{info.row.original.width}" × {info.row.original.height}"</span> }),
        labelColumnHelper.accessor("orientation", { header: ({ column }) => <SortableHeader label="Orientation" column={column} />, cell: (info) => <span className="capitalize text-[11px]">{info.getValue()}</span> }),
        labelColumnHelper.accessor("is_active", { header: "Active", cell: (info) => <Badge variant="outline" className={`text-[10px] ${info.getValue() ? "status-badge-success" : "bg-muted text-muted-foreground border-border"}`}>{info.getValue() ? "Active" : "Inactive"}</Badge> }),
        labelColumnHelper.accessor("created_at", {
            header: ({ column }) => <SortableHeader label="Created At" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{formatDateTime(info.getValue())}</span>,
        }),
        labelColumnHelper.accessor("created_by", {
            header: ({ column }) => <SortableHeader label="Created By" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{info.getValue() || "-"}</span>,
        }),
        labelColumnHelper.accessor("updated_at", {
            header: ({ column }) => <SortableHeader label="Updated At" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{formatDateTime(info.getValue())}</span>,
        }),
        labelColumnHelper.accessor("modified_by", {
            header: ({ column }) => <SortableHeader label="Modified By" column={column} />,
            cell: (info) => <span className="text-[10px] text-muted-foreground">{info.getValue() || "-"}</span>,
        }),
        labelColumnHelper.display({ id: "actions", cell: () => (<DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-7 w-7"><MoreHorizontal className="h-3.5 w-3.5" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem className="gap-2 text-[11px]"><Eye className="h-3.5 w-3.5" /> Preview</DropdownMenuItem><DropdownMenuItem className="gap-2 text-[11px]"><Settings className="h-3.5 w-3.5" /> Edit Template</DropdownMenuItem></DropdownMenuContent></DropdownMenu>) }),
    ];
