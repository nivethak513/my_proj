import {
  Users, Bed, FlaskConical, ScanLine, CreditCard, Ticket,
  TrendingUp, TrendingDown, Activity, Clock, Loader2, LayoutDashboard,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, AreaChart, Area,
} from "recharts";
import { useDashboardStats, useRecentActivity } from "@/hooks/useDashboard";
import { useVisits } from "@/hooks/useVisits";

const formatCurrency = (n: number) => n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : `₹${n.toLocaleString("en-IN")}`;

const Dashboard = () => {
  const { data: stats, isLoading } = useDashboardStats();
  const { data: recentLogs = [] } = useRecentActivity();
  const { data: visits = [] } = useVisits();

  // Derive department data from visits
  const deptMap: Record<string, number> = {};
  visits.forEach((v) => { if (v.department) deptMap[v.department] = (deptMap[v.department] || 0) + 1; });
  const departmentData = Object.entries(deptMap).map(([name, patients]) => ({ name, patients })).sort((a, b) => b.patients - a.patients).slice(0, 6);

  const bedData = [
    { name: "Occupied", value: visits.filter(v => v.status === "in_progress" && v.bed && v.bed !== "-").length, color: "hsl(187, 97%, 28%)" },
    { name: "Available", value: Math.max(0, 32), color: "hsl(152, 69%, 38%)" },
    { name: "Reserved", value: visits.filter(v => v.status === "open" && v.bed && v.bed !== "-").length, color: "hsl(38, 92%, 50%)" },
    { name: "Maintenance", value: 0, color: "hsl(0, 84%, 60%)" },
  ];

  const kpis = [
    { label: "Total Patients", value: stats?.totalPatients?.toLocaleString() ?? "0", change: "", trend: "up" as const, icon: Users, color: "text-primary" },
    { label: "Active Visits", value: String(stats?.activeVisits ?? 0), change: "", trend: "up" as const, icon: Activity, color: "text-medical-emerald" },
    { label: "Bed Occupancy", value: bedData[0].value > 0 ? `${Math.round((bedData[0].value / (bedData[0].value + bedData[1].value)) * 100)}%` : "0%", change: "", trend: "down" as const, icon: Bed, color: "text-medical-cyan" },
    { label: "Lab Orders Today", value: String(stats?.labOrdersToday ?? 0), change: "", trend: "up" as const, icon: FlaskConical, color: "text-status-info" },
    { label: "Pending Bills", value: formatCurrency(stats?.pendingBills ?? 0), change: "", trend: "up" as const, icon: CreditCard, color: "text-status-warning" },
    { label: "Queue Now", value: String(stats?.queueNow ?? 0), change: "", trend: "down" as const, icon: Ticket, color: "text-medical-teal-mid" },
  ];

  const severityMap: Record<string, string> = {
    create: "info", update: "warning", delete: "critical", login: "info", logout: "info", read: "info", export: "warning", print: "info",
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="h-7 w-7 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground"><LayoutDashboard className="h-4 w-4 text-primary" /> Dashboard</h1>
        </div>
        <Badge variant="outline" className="gap-1.5 px-3 py-1.5 text-xs font-medium border-status-success/30 text-status-success">
          <Activity className="h-3 w-3 animate-pulse-soft" /> Live
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((stat) => (
          <Card key={stat.label} className="hover:shadow-md transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="h-7 w-9 rounded-lg bg-muted flex items-center justify-center">
                  <stat.icon className={`h-4.5 w-4.5 ${stat.color}`} />
                </div>
              </div>
              <div className="text-2xl font-bold tracking-tight">{stat.value}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{stat.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Department Load */}
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Department Patient Load</CardTitle></CardHeader>
          <CardContent>
            {departmentData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={departmentData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(195, 20%, 88%)" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11 }} width={80} />
                  <Tooltip />
                  <Bar dataKey="patients" fill="hsl(187, 97%, 28%)" radius={[0, 4, 4, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">No visit data yet</div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">Recent Activity</CardTitle>
              <Badge variant="secondary" className="text-[10px]">Live Feed</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentLogs.length > 0 ? recentLogs.map((item: any) => {
              const sev = severityMap[item.action] || "info";
              return (
                <div key={item.id} className="flex items-start gap-3 group">
                  <div className={`mt-0.5 h-2 w-2 rounded-full shrink-0 ${sev === "critical" ? "bg-status-critical animate-pulse-soft" : sev === "success" ? "bg-status-success" : sev === "warning" ? "bg-status-warning" : "bg-status-info"}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground leading-snug">{item.object_repr || `${item.action} on ${item.model_name}`}</p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">{new Date(item.timestamp).toLocaleTimeString()}</span>
                      <span className="text-xs text-muted-foreground">• {item.user_email}</span>
                    </div>
                  </div>
                </div>
              );
            }) : (
              <div className="text-sm text-muted-foreground text-center py-8">No recent activity</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Dashboard;
