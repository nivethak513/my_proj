import { useState } from "react";
import {
  Ticket, Volume2, SkipForward, CheckCircle, Clock, AlertTriangle,
  Plus, Monitor, Loader2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useQueueTokens, useCreateQueueToken, useUpdateQueueToken, type QueueToken } from "@/hooks/useQueue";
import { useDepartments } from "@/hooks/useAppointments";
import { toast } from "sonner";
import { IssueTokenDialog } from "@/components/queue/QueueDialogs";

const priorityStyles: Record<string, string> = {
  normal: "status-badge-info", urgent: "status-badge-warning",
  emergency: "status-badge-critical", vip: "bg-[hsl(var(--medical-emerald)/0.1)] text-[hsl(var(--medical-emerald))] border-[hsl(var(--medical-emerald)/0.2)]",
};

const statusStyles: Record<string, string> = {
  waiting: "status-badge-warning", called: "status-badge-info",
  in_progress: "status-badge-success", completed: "bg-muted text-muted-foreground border-border",
  no_show: "status-badge-critical",
};

import { useFormatter } from "@/hooks/useFormatter";

const QueuePage = () => {
  const { data: tokens = [], isLoading } = useQueueTokens();
  const { data: departments = [] } = useDepartments();
  const createToken = useCreateQueueToken();
  const updateToken = useUpdateQueueToken();
  const { formatTime } = useFormatter();
  const [activeTab, setActiveTab] = useState("queue");
  const [issueOpen, setIssueOpen] = useState(false);
  const [form, setForm] = useState({ patient_name: "", department: "", priority: "normal" });

  const waiting = tokens.filter((t) => t.status === "waiting");
  const serving = tokens.filter((t) => t.status === "in_progress" || t.status === "called");

  const handleIssue = () => {
    const tn = `T-${String(tokens.length + 1).padStart(3, "0")}`;
    createToken.mutate({
      token_number: tn, patient_name: form.patient_name, department: form.department,
      priority: form.priority, status: "waiting", issued_at: new Date().toISOString(),
      counter: null, assigned_to: null,
    }, { onSuccess: () => { setIssueOpen(false); setForm({ patient_name: "", department: "", priority: "normal" }); } });
  };

  const handleCall = (t: QueueToken) => { updateToken.mutate({ id: t.id, status: "called", counter: "C-1" }); toast.success(`Calling ${t.token_number}`); };
  const handleSkip = (t: QueueToken) => { updateToken.mutate({ id: t.id, status: "no_show" }); toast.info(`Skipped ${t.token_number}`); };
  const handleStart = (t: QueueToken) => { updateToken.mutate({ id: t.id, status: "in_progress" }); };
  const handleComplete = (t: QueueToken) => { updateToken.mutate({ id: t.id, status: "completed" }); toast.success(`Completed ${t.token_number}`); };

  if (isLoading) return <div className="flex items-center justify-center h-64"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4 animate-fade-in" style={{height: "calc(100vh - 120px)", overflowY: "auto"}}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground"><Ticket className="h-4 w-4 text-primary" /> Queue / Tokens</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2"><Monitor className="h-4 w-4" /> Display Screen</Button>
          <Button className="gap-2 medical-gradient text-primary-foreground hover:opacity-90 border-0" onClick={() => setIssueOpen(true)}><Plus className="h-4 w-4" /> Issue Token</Button>
        </div>
      </div>

      <div className="flex gap-4">
        {[
          { label: "Waiting", value: String(waiting.length), icon: Clock, color: "text-status-warning" },
          { label: "Now Serving", value: String(serving.length), icon: Volume2, color: "text-primary" },
          { label: "Completed", value: String(tokens.filter((t) => t.status === "completed").length), icon: CheckCircle, color: "text-status-success" },
          { label: "No Shows", value: String(tokens.filter((t) => t.status === "no_show").length), icon: AlertTriangle, color: "text-status-critical" },
        ].map((s) => (
          <Card key={s.label} className="flex-1 min-w-0"><CardContent className="p-4 flex items-center gap-3">
            <div className="h-7 w-7 rounded-lg bg-muted flex items-center justify-center"><s.icon className={`h-4 w-4 ${s.color}`} /></div>
            <div><div className="text-xl font-bold">{s.value}</div><div className="text-xs text-muted-foreground">{s.label}</div></div>
          </CardContent></Card>
        ))}
      </div>

      {serving.length > 0 && (
        <Card className="border-primary/20">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold flex items-center gap-2"><Volume2 className="h-4 w-4 text-primary" /> Now Serving</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {serving.map((t) => (
                <div key={t.id} className="p-4 rounded-xl border-2 border-primary/20 bg-[hsl(var(--primary)/0.03)] text-center">
                  <div className="text-4xl font-bold text-primary mb-1">{t.token_number}</div>
                  <div className="text-sm font-medium">{t.patient_name}</div>
                  <div className="text-xs text-muted-foreground mt-1">{t.department} • {t.counter || "-"}</div>
                  <Badge variant="outline" className={`mt-2 text-[10px] capitalize ${statusStyles[t.status]}`}>{t.status.replace("_", " ")}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList><TabsTrigger value="queue">Full Queue</TabsTrigger><TabsTrigger value="display">Display View</TabsTrigger></TabsList>
        <TabsContent value="queue">
          <Card><CardContent className="p-0">
            <Table noWrapper className="min-w-full">
              <TableHeader><TableRow className="hover:bg-transparent">
                <TableHead className="text-[11px] font-semibold text-muted-foreground h-8 whitespace-nowrap">Token #</TableHead>
                <TableHead className="text-[11px] font-semibold text-muted-foreground h-8 whitespace-nowrap">Patient</TableHead>
                <TableHead className="text-[11px] font-semibold text-muted-foreground h-8 whitespace-nowrap">Department</TableHead>
                <TableHead className="text-[11px] font-semibold text-muted-foreground h-8 whitespace-nowrap">Priority</TableHead>
                <TableHead className="text-[11px] font-semibold text-muted-foreground h-8 whitespace-nowrap">Status</TableHead>
                <TableHead className="text-[11px] font-semibold text-muted-foreground h-8 whitespace-nowrap">Issued At</TableHead>
                <TableHead className="text-[11px] font-semibold text-muted-foreground h-8 whitespace-nowrap">Counter</TableHead>
                <TableHead className="text-[11px] font-semibold text-muted-foreground h-8 whitespace-nowrap">Actions</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {tokens.map((t) => (
                  <TableRow key={t.id} className={t.status === "waiting" ? "" : "opacity-75"} style={{ height: 32 }}>
                    <TableCell className="h-8 py-0 font-mono text-lg font-bold text-primary whitespace-nowrap leading-none">{t.token_number}</TableCell>
                    <TableCell className="font-medium text-[11px] whitespace-nowrap">{t.patient_name}</TableCell>
                    <TableCell className="text-[11px] whitespace-nowrap">{t.department}</TableCell>
                    <TableCell><Badge variant="outline" size="xs" className={`uppercase ${priorityStyles[t.priority]}`}>{t.priority}</Badge></TableCell>
                    <TableCell><Badge variant="outline" size="xs" className={`capitalize ${statusStyles[t.status]}`}>{t.status.replace("_", " ")}</Badge></TableCell>
                    <TableCell className="font-mono text-[11px] whitespace-nowrap">{formatTime(t.issued_at)}</TableCell>
                    <TableCell className="font-mono text-[11px] whitespace-nowrap">{t.counter || "-"}</TableCell>
                    <TableCell>
                      {t.status === "waiting" && (
                        <div className="flex gap-1">
                          <Button size="sm" variant="outline" className="h-7 gap-1" onClick={() => handleCall(t)}><Volume2 className="h-3 w-3" /> Call</Button>
                          <Button size="sm" variant="ghost" className="h-7 gap-1" onClick={() => handleSkip(t)}><SkipForward className="h-3 w-3" /> Skip</Button>
                        </div>
                      )}
                      {t.status === "called" && <Button size="sm" className="h-7 gap-1 medical-gradient text-primary-foreground border-0" onClick={() => handleStart(t)}><CheckCircle className="h-3 w-3" /> Start</Button>}
                      {t.status === "in_progress" && <Button size="sm" variant="outline" className="h-7 gap-1" onClick={() => handleComplete(t)}><CheckCircle className="h-3 w-3" /> Complete</Button>}
                    </TableCell>
                  </TableRow>
                ))}
                {tokens.length === 0 && <TableRow><TableCell colSpan={8} className="h-24 text-center text-muted-foreground">No tokens issued yet.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent></Card>
        </TabsContent>
        <TabsContent value="display">
          <Card><CardContent className="p-8">
            <div className="text-center mb-8"><h2 className="text-3xl font-bold text-primary">Waiting Room Display</h2><p className="text-muted-foreground mt-1">Current Queue Status</p></div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {waiting.slice(0, 8).map((t) => (
                <div key={t.id} className="p-6 rounded-xl border-2 border-border text-center hover:border-primary/30 transition-colors">
                  <div className="text-5xl font-bold text-foreground mb-2">{t.token_number}</div>
                  <div className="text-sm text-muted-foreground">{t.department}</div>
                  <Badge variant="outline" className={`mt-2 text-[10px] uppercase ${priorityStyles[t.priority]}`}>{t.priority}</Badge>
                </div>
              ))}
              {waiting.length === 0 && <div className="col-span-4 text-center text-muted-foreground py-12">No patients waiting</div>}
            </div>
          </CardContent></Card>
        </TabsContent>
      </Tabs>

      <IssueTokenDialog open={issueOpen} onOpenChange={setIssueOpen} form={form} setForm={setForm} onSubmit={handleIssue} isPending={createToken.isPending} departments={departments} />
    </div>
  );
};

export default QueuePage;
