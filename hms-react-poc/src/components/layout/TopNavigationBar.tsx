import { useLocation, Link, NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Users, UserCog, Stethoscope,
  FlaskConical, ScanLine, CreditCard, Ticket, CalendarDays,
  Printer, Barcode, Settings, ShieldCheck, Bell, User,
  ChevronDown, Hospital, Bed, BedDouble, Building2, Pill, LogOut,
  AlertTriangle, CheckCircle, Info, Clock, Workflow,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useQuery } from "@tanstack/react-query";
import { usersApi, infrastructureApi } from "@/api/modules";

interface NavItem {
  label: string;
  path: string;
  icon: typeof LayoutDashboard;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { label: "Dashboard", path: "/", icon: LayoutDashboard },
    ],
  },
  {
    label: "Patient Care",
    items: [
      { label: "Patients", path: "/patients", icon: Users },
      { label: "Visits & ADT", path: "/visits", icon: Bed },
      { label: "Clinical", path: "/clinical", icon: Stethoscope },
      { label: "Medications", path: "/medications", icon: Pill },
    ],
  },
  {
    label: "Diagnostics",
    items: [
      { label: "Laboratory", path: "/laboratory", icon: FlaskConical },
      { label: "Radiology", path: "/radiology", icon: ScanLine },
    ],
  },
  {
    label: "Operations",
    items: [
      { label: "Billing", path: "/billing", icon: CreditCard },
      { label: "Queue / Tokens", path: "/queue", icon: Ticket },
      { label: "Appointments", path: "/appointments", icon: CalendarDays },
    ],
  },
  {
    label: "Infrastructure",
    items: [
      { label: "Hospital", path: "/hospitals", icon: Hospital },
      { label: "Department", path: "/departments", icon: Building2 },
      { label: "Ward", path: "/wards", icon: BedDouble },
      { label: "Bed", path: "/beds", icon: Bed },
    ],
  },
  {
    label: "Administration",
    items: [
      { label: "Users & Roles", path: "/users", icon: UserCog },
      { label: "Labels", path: "/labels", icon: Barcode },
      { label: "Printers", path: "/printers", icon: Printer },
      { label: "Settings", path: "/settings", icon: Settings },
      { label: "Audit Logs", path: "/audit-logs", icon: ShieldCheck },
    ],
  },
  {
    label: "App Flow",
    items: [
      { label: "App Flow", path: "/app-flow", icon: Workflow },
    ],
  },
];

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";

const NavDropdown = ({ group }: { group: NavGroup }) => {
  const location = useLocation();
  const isGroupActive = group.items.some((item) => location.pathname === item.path);

  // Single-item group renders as direct link
  if (group.items.length === 1) {
    const item = group.items[0];
    return (
      <NavLink
        to={item.path}
        className={cn(
          "flex items-center gap-1.5 px-3 py-2 rounded-md text-[11px] font-semibold shrink-0",
          location.pathname === item.path
            ? "text-primary bg-[#e3f4f3]"
            : "text-muted-foreground hover:text-primary hover:bg-[#e3f4f3]"
        )}
      >
        <item.icon className="h-4 w-4" />
        {item.label}
      </NavLink>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className={cn(
            "flex items-center gap-1 px-3 py-2 rounded-md text-[11px] font-semibold cursor-pointer outline-none shrink-0",
            isGroupActive
              ? "text-primary bg-[#e3f4f3]"
              : "text-muted-foreground hover:text-primary hover:bg-[#e3f4f3]"
          )}
        >
          {group.label}
          <ChevronDown className="h-3 w-3" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-52">
        {group.items.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <DropdownMenuItem key={item.path} asChild>
              <NavLink
                to={item.path}
                className={cn(
                  "flex items-center gap-2.5 w-full cursor-pointer",
                  isActive && "text-primary bg-[#e3f4f3] font-medium"
                )}
              >
                <item.icon className={cn("h-4 w-4", isActive ? "text-primary" : "text-muted-foreground")} />
                {item.label}
              </NavLink>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const initialNotifications = [
  { id: "1", icon: AlertTriangle, iconColor: "text-[hsl(var(--status-warning))]", title: "Critical Lab Result", description: "Patient John Smith (MRN-0001) - Potassium level 6.2 mEq/L requires immediate attention", time: "2 min ago", read: false },
  { id: "2", icon: CheckCircle, iconColor: "text-[hsl(var(--status-success))]", title: "Discharge Approved", description: "Patient Maria Garcia (MRN-0003) discharge summary signed by Dr. Patel", time: "15 min ago", read: false },
  { id: "3", icon: Clock, iconColor: "text-primary", title: "Appointment Reminder", description: "3 upcoming appointments in the next 30 minutes for Cardiology dept", time: "28 min ago", read: false },
  { id: "4", icon: Info, iconColor: "text-[hsl(var(--status-info))]", title: "New Radiology Report", description: "CT Chest report available for Patient Robert Chen (MRN-0005)", time: "1 hr ago", read: true },
  { id: "5", icon: AlertTriangle, iconColor: "text-[hsl(var(--status-critical))]", title: "Medication Alert", description: "Drug interaction flagged: Warfarin + Aspirin for Patient Sarah Lee (MRN-0008)", time: "2 hrs ago", read: true },
  { id: "6", icon: CheckCircle, iconColor: "text-[hsl(var(--status-success))]", title: "Bed Assignment Complete", description: "Ward B, Bed 12 assigned to Patient James Wilson (MRN-0012)", time: "3 hrs ago", read: true },
];

const NotificationBell = () => {
  const [notifications, setNotifications] = useState(initialNotifications);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllRead = () => setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  const markRead = (id: string) => setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-7 w-7 relative">
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-0.5 -right-0.5 h-4 w-4 p-0 flex items-center justify-center text-[9px] bg-[hsl(var(--status-critical))] text-[hsl(var(--status-critical-foreground))] border-0">
              {unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between px-3 py-2 border-b">
          <span className="text-xs font-semibold">Notifications</span>
          {unreadCount > 0 && (
            <button className="text-[10px] text-primary hover:underline" onClick={markAllRead}>Mark all as read</button>
          )}
        </div>
        <div className="max-h-[360px] overflow-y-auto">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={cn(
                "flex gap-2.5 px-3 py-2.5 cursor-pointer hover:bg-muted/50 transition-colors border-b last:border-b-0",
                !n.read && "bg-primary/5"
              )}
              onClick={() => markRead(n.id)}
            >
              <div className="shrink-0 mt-0.5">
                <n.icon className={cn("h-4 w-4", n.iconColor)} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className={cn("text-[11px] font-semibold truncate", !n.read && "text-foreground")}>{n.title}</span>
                  {!n.read && <div className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />}
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5 line-clamp-2">{n.description}</p>
                <span className="text-[9px] text-muted-foreground/70 mt-0.5 block">{n.time}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="border-t px-3 py-2 text-center">
          <button className="text-[10px] text-primary hover:underline font-medium">View all notifications</button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

const TopNavigationBar = () => {
  const { user, signOut } = useAuth();
  const { data: profile } = useProfile();
  const navigate = useNavigate();

  // Fetch the user's assigned hospital name
  const { data: hospitalName } = useQuery({
    queryKey: ["user-hospital-name", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      try {
        // Try: get hospital name from users → hospitals
        const users = await usersApi.list();
        const staffRow = users?.find((u: any) => u.user_id === user.id || u.id === user.id);
        if (staffRow?.hospital_ids?.length) {
          const hospitals = await infrastructureApi.hospitals.list();
          const hosp = hospitals?.find((h: any) => staffRow.hospital_ids.includes(h.id));
          if (hosp?.name) return hosp.name as string;
        }
        // Fallback: get the first active hospital
        const allHospitals = await infrastructureApi.hospitals.list();
        if (allHospitals?.length) return allHospitals[0].name as string;
        return null;
      } catch {
        return null;
      }
    },
    enabled: !!user?.id,
  });

  const displayName = profile?.display_name || user?.email || "User";
  const initials = displayName
    .split(" ")
    .map((w: string) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const handleLogout = async () => {
    await signOut();
    navigate("/auth");
  };

  return (
    <header className="h-14 bg-card border-b border-border sticky top-0 z-40 flex items-center justify-between px-4">
      {/* Left: brand + nav */}
      <div className="flex items-center gap-1 min-w-0 flex-1">
        <Link to="/" className="flex items-center h-10 mr-4 shrink-0">
          <img src="/hms_logo.png" alt="HMS Logo" className="h-full w-auto object-contain" />
        </Link>

        <nav className="flex items-center gap-0.5 overflow-x-auto min-w-0 custom-scrollbar pb-1 -mb-1">
          {navGroups.map((group) => (
            <NavDropdown key={group.label} group={group} />
          ))}
        </nav>
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-2">
        {hospitalName && (
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-muted/50 border border-border shrink-0">
            <Hospital className="h-3.5 w-3.5 text-primary" />
            <span className="text-[11px] font-semibold text-foreground truncate max-w-[200px]">{hospitalName}</span>
          </div>
        )}
        <NotificationBell />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 cursor-pointer outline-none rounded-full hover:ring-2 hover:ring-primary/20 transition-all">
              <div className="h-7 w-7 rounded-full overflow-hidden medical-gradient flex items-center justify-center shrink-0">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="Avatar" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-[10px] font-bold text-primary-foreground">{initials}</span>
                )}
              </div>
              <span className="text-[11px] font-medium text-foreground hidden md:block max-w-[120px] truncate">
                {displayName}
              </span>
              <ChevronDown className="h-3 w-3 text-muted-foreground hidden md:block" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel className="py-2">
              <p className="text-xs font-medium truncate">{displayName}</p>
              <p className="text-[10px] text-muted-foreground truncate">{user?.email}</p>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="gap-2 text-[11px] cursor-pointer"
              onClick={() => navigate("/profile")}
            >
              <User className="h-3.5 w-3.5" /> My Profile
            </DropdownMenuItem>
            <DropdownMenuItem
              className="gap-2 text-[11px] cursor-pointer"
              onClick={() => navigate("/settings")}
            >
              <Settings className="h-3.5 w-3.5" /> Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="gap-2 text-[11px] cursor-pointer text-destructive focus:text-destructive"
              onClick={handleLogout}
            >
              <LogOut className="h-3.5 w-3.5" /> Log Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};

export default TopNavigationBar;
