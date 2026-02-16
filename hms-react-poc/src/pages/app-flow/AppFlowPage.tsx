import { useState } from "react";
import {
  ChevronDown, ChevronRight, Monitor, Server, Database, Shield, Cloud,
  Users, Stethoscope, FlaskConical, ScanLine, CreditCard, Pill, Bed,
  CalendarDays, Ticket, Hospital, Building2, BedDouble, UserCog, Settings,
  Printer, Barcode, ShieldCheck, LayoutDashboard, ArrowDown, ArrowRight,
  Layers, Lock, Globe, HardDrive, Workflow, GitBranch, Cpu, FileCode,
  CircuitBoard, Palette, Box, Zap, Eye,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/*  Collapsible Section                                                */
/* ------------------------------------------------------------------ */
const Section = ({
  title, icon: Icon, color, defaultOpen = true, children, badge,
}: {
  title: string; icon: any; color: string; defaultOpen?: boolean; children: React.ReactNode; badge?: string;
}) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-border rounded-lg overflow-hidden bg-card">
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "w-full flex items-center gap-2.5 px-4 py-2.5 text-left transition-colors hover:bg-muted/40",
          open && "border-b border-border"
        )}
      >
        {open ? <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" /> : <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />}
        <Icon className={cn("h-4 w-4", color)} />
        <span className="text-xs font-semibold uppercase tracking-wider">{title}</span>
        {badge && <Badge variant="outline" className="ml-auto text-[9px] px-1.5 py-0">{badge}</Badge>}
      </button>
      {open && <div className="p-4">{children}</div>}
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  Flow Arrow                                                         */
/* ------------------------------------------------------------------ */
const FlowArrow = ({ label, direction = "down" }: { label?: string; direction?: "down" | "right" }) => (
  <div className={cn("flex items-center justify-center gap-1.5 py-1", direction === "right" ? "flex-row" : "flex-col")}>
    {direction === "down" ? (
      <ArrowDown className="h-4 w-4 text-primary animate-pulse" />
    ) : (
      <ArrowRight className="h-4 w-4 text-primary animate-pulse" />
    )}
    {label && <span className="text-[9px] text-muted-foreground font-medium uppercase tracking-wide">{label}</span>}
  </div>
);

/* ------------------------------------------------------------------ */
/*  Module Card                                                        */
/* ------------------------------------------------------------------ */
const ModuleCard = ({
  icon: Icon, label, description, color = "text-primary", items,
}: {
  icon: any; label: string; description?: string; color?: string; items?: string[];
}) => (
  <div className="group border border-border rounded-lg p-3 bg-background hover:border-primary/40 hover:shadow-sm transition-all cursor-default">
    <div className="flex items-center gap-2 mb-1.5">
      <div className={cn("h-7 w-7 rounded-md flex items-center justify-center bg-primary/10 shrink-0")}>
        <Icon className={cn("h-3.5 w-3.5", color)} />
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold truncate">{label}</p>
        {description && <p className="text-[9px] text-muted-foreground leading-tight">{description}</p>}
      </div>
    </div>
    {items && items.length > 0 && (
      <div className="mt-2 flex flex-wrap gap-1">
        {items.map((item) => (
          <Badge key={item} variant="secondary" className="text-[8px] px-1.5 py-0 font-normal">{item}</Badge>
        ))}
      </div>
    )}
  </div>
);

/* ------------------------------------------------------------------ */
/*  Tech Badge                                                         */
/* ------------------------------------------------------------------ */
const TechBadge = ({ icon: Icon, label, sub }: { icon: any; label: string; sub?: string }) => (
  <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-background hover:border-primary/30 transition-colors">
    <Icon className="h-4 w-4 text-primary shrink-0" />
    <div>
      <p className="text-[10px] font-semibold">{label}</p>
      {sub && <p className="text-[8px] text-muted-foreground">{sub}</p>}
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/*  Layer Box                                                          */
/* ------------------------------------------------------------------ */
const LayerBox = ({
  label, color, children, className,
}: {
  label: string; color: string; children: React.ReactNode; className?: string;
}) => (
  <div className={cn("rounded-lg border-2 border-dashed p-3 relative", color, className)}>
    <span className="absolute -top-2.5 left-3 bg-card px-2 text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
      {label}
    </span>
    {children}
  </div>
);

/* ================================================================== */
/*  MAIN PAGE                                                          */
/* ================================================================== */
export default function AppFlowPage() {
  return (
    <div className="h-full overflow-y-auto custom-scrollbar -mx-6 -mt-4 -mb-6">
      <div className="max-w-6xl mx-auto px-6 py-6 space-y-5">

        {/* Page Header */}
        <div className="flex items-center gap-3 mb-2">
          <div className="h-9 w-9 rounded-xl medical-gradient flex items-center justify-center">
            <Workflow className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-sm font-bold">System Architecture & Application Flow</h1>
            <p className="text-[10px] text-muted-foreground">Interactive diagram — click sections to expand / collapse</p>
          </div>
        </div>

        {/* ============================================================ */}
        {/*  1. HIGH-LEVEL ARCHITECTURE                                   */}
        {/* ============================================================ */}
        <Section title="High-Level Architecture" icon={Layers} color="text-primary" badge="4 Layers" defaultOpen={false}>
          <div className="space-y-2">
            {/* Presentation Layer */}
            <LayerBox label="Presentation Layer (Client)" color="border-blue-300/50">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                <ModuleCard icon={Monitor} label="React 18 SPA" description="Vite + TypeScript" items={["JSX", "Hooks", "Context"]} />
                <ModuleCard icon={Palette} label="UI Framework" description="Tailwind CSS + shadcn/ui" items={["Radix Primitives", "Lucide Icons"]} />
                <ModuleCard icon={Eye} label="TanStack Table" description="Virtual scrolling tables" items={["Sorting", "Filtering", "Resizing", "Persistence"]} />
                <ModuleCard icon={Zap} label="TanStack Query" description="Server-state management" items={["Caching", "Mutations", "Invalidation"]} />
              </div>
            </LayerBox>

            <FlowArrow label="HTTPS / REST API Calls (Bearer JWT)" />

            {/* API Layer */}
            <LayerBox label="API & Auth Layer (FastAPI)" color="border-emerald-300/50">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                <ModuleCard icon={Server} label="FastAPI" description="Async Python REST API" items={["Uvicorn", "Pydantic v2", "OpenAPI /docs"]} />
                <ModuleCard icon={Lock} label="JWT Authentication" description="python-jose + passlib" items={["Email/Password", "Access Token", "Refresh Token"]} />
                <ModuleCard icon={Shield} label="Route Guards" description="Dependency injection" items={["get_current_user", "Role checks", "Token refresh"]} />
                <ModuleCard icon={Globe} label="CORS Middleware" description="Cross-origin support" items={["Configurable origins", "Credentials"]} />
              </div>
            </LayerBox>

            <FlowArrow label="Async SQLAlchemy + asyncpg" />

            {/* Database Layer */}
            <LayerBox label="Database Layer" color="border-amber-300/50">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                <ModuleCard icon={Database} label="PostgreSQL 15" description="Supabase-hosted" items={["30+ Tables", "Foreign Keys", "Constraints", "Triggers"]} />
                <ModuleCard icon={HardDrive} label="SQLAlchemy 2.0" description="Async ORM" items={["Mapped columns", "Relationships", "Session management"]} />
                <ModuleCard icon={GitBranch} label="Alembic" description="Schema migrations" items={["Autogenerate", "Version-controlled", "Async runner"]} />
              </div>
            </LayerBox>

            <FlowArrow label="Direct connection (asyncpg)" />

            {/* Infrastructure Layer */}
            <LayerBox label="Infrastructure & Hosting" color="border-purple-300/50">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                <ModuleCard icon={Cloud} label="Supabase Cloud" description="Managed PostgreSQL" items={["Auto-scaling", "Backups", "SSL"]} />
                <ModuleCard icon={Server} label="FastAPI Server" description="Uvicorn (local / deployed)" items={["Hot reload", "Port 8000", "ASGI"]} />
                <ModuleCard icon={Globe} label="Frontend Hosting" description="Vite Dev / Netlify / Vercel" items={["CDN", "Port 8080", "CI/CD"]} />
              </div>
            </LayerBox>
          </div>
        </Section>

        {/* ============================================================ */}
        {/*  2. APPLICATION MODULES                                       */}
        {/* ============================================================ */}
        <Section title="Application Modules & Interactions" icon={Box} color="text-blue-500" badge="6 Groups · 18 Modules" defaultOpen={false}>
          <div className="space-y-4">
            {/* Core Patient Flow */}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Core Patient Flow</p>
              <div className="flex flex-wrap items-center gap-2">
                <ModuleCard icon={Users} label="Patients" description="Registration, MRN, demographics" color="text-blue-500" />
                <FlowArrow direction="right" label="admit" />
                <ModuleCard icon={Bed} label="Visits & ADT" description="Admit, Discharge, Transfer" color="text-blue-500" />
                <FlowArrow direction="right" label="treat" />
                <ModuleCard icon={Stethoscope} label="Clinical" description="Vitals, notes, assessments" color="text-blue-500" />
              </div>
            </div>

            {/* Orders & Diagnostics */}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Orders & Diagnostics</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <ModuleCard icon={Pill} label="Medications" description="Med orders, MAR, administration" color="text-green-600"
                  items={["Medication List", "Route select", "Dose/Frequency", "Med Admin Record"]} />
                <ModuleCard icon={FlaskConical} label="Laboratory" description="Lab orders, results, samples" color="text-amber-600"
                  items={["Test Name List", "Sample Tracking", "Results Entry", "Auto-status"]} />
                <ModuleCard icon={ScanLine} label="Radiology" description="Imaging orders, reports" color="text-purple-600"
                  items={["Procedure List", "Modality select", "Report Entry", "Status flow"]} />
              </div>
            </div>

            {/* Operations */}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Operations</p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <ModuleCard icon={CreditCard} label="Billing" description="Invoices, payments, claims" color="text-emerald-600"
                  items={["Invoice generation", "Payment recording", "Insurance claims"]} />
                <ModuleCard icon={Ticket} label="Queue / Tokens" description="Patient queue management" color="text-orange-500"
                  items={["Token generation", "Priority queue", "Department routing"]} />
                <ModuleCard icon={CalendarDays} label="Appointments" description="Scheduling, slot management" color="text-indigo-500"
                  items={["Time slots", "Doctor availability", "Slot blocking"]} />
              </div>
            </div>

            {/* Infrastructure */}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Infrastructure</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <ModuleCard icon={Hospital} label="Hospital" description="Facility master" color="text-red-500" />
                <ModuleCard icon={Building2} label="Department" description="Linked to hospital" color="text-red-500" />
                <ModuleCard icon={BedDouble} label="Ward" description="Linked to department" color="text-red-500" />
                <ModuleCard icon={Bed} label="Bed" description="Linked to ward" color="text-red-500" />
              </div>
              <div className="flex items-center gap-1 mt-2 px-2">
                <span className="text-[9px] text-muted-foreground">Hospital</span>
                <ArrowRight className="h-3 w-3 text-muted-foreground" />
                <span className="text-[9px] text-muted-foreground">Department</span>
                <ArrowRight className="h-3 w-3 text-muted-foreground" />
                <span className="text-[9px] text-muted-foreground">Ward</span>
                <ArrowRight className="h-3 w-3 text-muted-foreground" />
                <span className="text-[9px] text-muted-foreground">Bed</span>
                <span className="text-[9px] text-muted-foreground ml-2">(cascading FK relationship)</span>
              </div>
            </div>

            {/* Administration */}
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Administration</p>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                <ModuleCard icon={UserCog} label="Users & Roles" color="text-slate-600" />
                <ModuleCard icon={Barcode} label="Labels" color="text-slate-600" />
                <ModuleCard icon={Printer} label="Printers" color="text-slate-600" />
                <ModuleCard icon={Settings} label="Settings" color="text-slate-600" />
                <ModuleCard icon={ShieldCheck} label="Audit Logs" color="text-slate-600" />
              </div>
            </div>
          </div>
        </Section>

        {/* ============================================================ */}
        {/*  3. DETAILED DATA FLOW                                        */}
        {/* ============================================================ */}
        <Section title="Detailed Data Flow" icon={GitBranch} color="text-amber-500" defaultOpen={false} badge="End-to-End">
          <div className="space-y-1">
            {/* Numbered flow steps */}
            {[
              { step: 1, title: "User Authentication", desc: "User signs in via FastAPI /auth/login endpoint. Server verifies credentials with bcrypt, issues JWT access + refresh token pair. Tokens stored in localStorage.", color: "bg-blue-500" },
              { step: 2, title: "Route Guard", desc: "ProtectedRoute component checks for stored access token → calls /auth/me to validate → redirects to /auth if invalid. Auto-refresh on 401.", color: "bg-blue-500" },
              { step: 3, title: "Page Load & Data Fetch", desc: "React component mounts → useQuery hook fires → api client sends REST request to FastAPI (e.g. /api/v1/patients) with Bearer JWT in Authorization header.", color: "bg-emerald-500" },
              { step: 4, title: "FastAPI Route Processing", desc: "FastAPI receives request → get_current_user dependency decodes JWT → async SQLAlchemy session queries PostgreSQL via asyncpg → Pydantic schema serializes response.", color: "bg-emerald-500" },
              { step: 5, title: "Client-Side Rendering", desc: "TanStack Query caches JSON response → React renders UI → TanStack Table handles sorting, filtering, column visibility, virtual scroll.", color: "bg-amber-500" },
              { step: 6, title: "User Mutation (Create/Update/Delete)", desc: "User fills dialog form → useMutation fires → api client POSTs/PUTs/DELETEs to FastAPI → Pydantic validates input → SQLAlchemy persists → DB constraints enforce integrity.", color: "bg-amber-500" },
              { step: 7, title: "Cache Invalidation", desc: "On mutation success → queryClient.invalidateQueries() → stale data refetched from FastAPI → UI auto-updates. Toast notification shown via Sonner.", color: "bg-purple-500" },
              { step: 8, title: "State Persistence", desc: "Table state (sorting, column sizing, visibility, order) persisted to localStorage via useTableState hook (debounced 300ms).", color: "bg-purple-500" },
            ].map(({ step, title, desc, color }) => (
              <div key={step} className="flex gap-3 py-2">
                <div className={cn("h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white shrink-0 mt-0.5", color)}>
                  {step}
                </div>
                <div>
                  <p className="text-[11px] font-semibold">{title}</p>
                  <p className="text-[10px] text-muted-foreground leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </Section>

        {/* ============================================================ */}
        {/*  4. AUTH & AUTHORIZATION FLOW                                  */}
        {/* ============================================================ */}
        <Section title="Authentication & Authorization" icon={Lock} color="text-red-500" defaultOpen={false}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Authentication Flow (FastAPI JWT)</p>
              <div className="space-y-1 pl-2 border-l-2 border-blue-300/50">
                {[
                  "User navigates to /auth",
                  "Enters email + password",
                  "Frontend POSTs to FastAPI /auth/login",
                  "Server verifies password hash (bcrypt via passlib)",
                  "JWT access token (30 min) + refresh token (7 days) issued",
                  "Tokens stored in localStorage (hms_access_token)",
                  "useAuth() hook calls /auth/me to load user profile",
                  "ProtectedRoute checks token on every route",
                  "On 401 → auto-refresh via /auth/refresh → retry",
                ].map((s, i) => (
                  <div key={i} className="flex items-start gap-2 py-0.5">
                    <div className="h-4 w-4 rounded-full bg-blue-500/15 flex items-center justify-center shrink-0 mt-0.5">
                      <span className="text-[8px] font-bold text-blue-600">{i + 1}</span>
                    </div>
                    <span className="text-[10px] text-foreground">{s}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Authorization (FastAPI Dependencies)</p>
              <div className="space-y-2">
                {[
                  { policy: "JWT", desc: "Every API route uses get_current_user dependency to decode and verify Bearer token", color: "text-green-600" },
                  { policy: "ROLE", desc: "User role (super_admin, admin, doctor, nurse, etc.) stored in JWT claims for future RBAC", color: "text-blue-600" },
                  { policy: "CRUD", desc: "All authenticated users can perform CRUD — role-based restrictions planned", color: "text-amber-600" },
                  { policy: "DB", desc: "PostgreSQL enforces NOT NULL, UNIQUE, FK, CHECK constraints as last line of defense", color: "text-red-600" },
                ].map(({ policy, desc, color }) => (
                  <div key={policy} className="flex items-start gap-2">
                    <Badge variant="outline" className={cn("text-[9px] px-1.5 py-0 shrink-0 mt-0.5 font-mono", color)}>{policy}</Badge>
                    <span className="text-[10px] text-muted-foreground">{desc}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 p-2.5 rounded-md bg-muted/50 border border-border">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Where Validation Happens</p>
                <div className="space-y-1">
                  <p className="text-[9px]"><span className="font-semibold text-blue-600">Client:</span> Required field checks, form validation, type coercion</p>
                  <p className="text-[9px]"><span className="font-semibold text-emerald-600">FastAPI:</span> Pydantic v2 request/response validation, JWT verification, dependency injection</p>
                  <p className="text-[9px]"><span className="font-semibold text-amber-600">Database:</span> NOT NULL, UNIQUE, FK constraints, CHECK constraints, server defaults</p>
                </div>
              </div>
            </div>
          </div>
        </Section>

        {/* ============================================================ */}
        {/*  5. DATABASE SCHEMA OVERVIEW                                   */}
        {/* ============================================================ */}
        <Section title="Database Interaction & Schema" icon={Database} color="text-amber-600" defaultOpen={false} badge="30+ Tables">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {[
              { group: "Patient Care", tables: ["patients", "visits", "clinical_notes", "vital_signs", "allergies"] },
              { group: "Orders", tables: ["medication_orders", "medication_administrations", "lab_orders", "lab_results", "lab_samples", "radiology_orders", "radiology_reports"] },
              { group: "Master Lists", tables: ["medication_list", "test_name_list", "procedure_list"] },
              { group: "Operations", tables: ["invoices", "payments", "insurance_claims", "appointments", "queue_tokens"] },
              { group: "Infrastructure", tables: ["hospitals", "departments", "wards", "beds"] },
              { group: "Administration", tables: ["users", "profiles", "user_roles", "rbac_permissions", "audit_logs"] },
              { group: "Printing", tables: ["printers", "label_templates", "print_jobs"] },
              { group: "Settings", tables: ["application_settings"] },
            ].map(({ group, tables }) => (
              <div key={group} className="border border-border rounded-lg p-2.5 bg-background">
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">{group}</p>
                <div className="space-y-0.5">
                  {tables.map((t) => (
                    <p key={t} className="text-[10px] font-mono text-foreground">{t}</p>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 p-2.5 rounded-md bg-muted/50 border border-border">
            <p className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Database Features Used</p>
            <div className="flex flex-wrap gap-1.5">
              {["SQLAlchemy 2.0 ORM", "Alembic Migrations", "Foreign Keys (CASCADE)", "CHECK Constraints", "Unique Constraints", "UUID PKs (gen_random_uuid)", "TIMESTAMPTZ", "ARRAY columns", "JSON columns", "Server Defaults", "asyncpg driver"].map((f) => (
                <Badge key={f} variant="secondary" className="text-[8px] px-1.5 py-0">{f}</Badge>
              ))}
            </div>
          </div>
        </Section>

        {/* ============================================================ */}
        {/*  6. TECH STACK                                                 */}
        {/* ============================================================ */}
        <Section title="Complete Tech Stack" icon={CircuitBoard} color="text-violet-500" defaultOpen={false} badge="Full Stack">
          <div className="space-y-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Frontend</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <TechBadge icon={FileCode} label="React 18" sub="UI library" />
                <TechBadge icon={FileCode} label="TypeScript" sub="Type safety" />
                <TechBadge icon={Zap} label="Vite" sub="Build tool & dev server" />
                <TechBadge icon={Palette} label="Tailwind CSS" sub="Utility-first styling" />
                <TechBadge icon={Box} label="shadcn/ui" sub="Radix-based components" />
                <TechBadge icon={Eye} label="TanStack Table v8" sub="Headless data tables" />
                <TechBadge icon={Zap} label="TanStack Query v5" sub="Async state management" />
                <TechBadge icon={GitBranch} label="React Router v6" sub="Client-side routing" />
              </div>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Backend</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <TechBadge icon={Server} label="FastAPI" sub="Async Python web framework" />
                <TechBadge icon={Zap} label="Uvicorn" sub="ASGI server (hot reload)" />
                <TechBadge icon={Lock} label="python-jose" sub="JWT token creation & decoding" />
                <TechBadge icon={Shield} label="passlib + bcrypt" sub="Password hashing" />
                <TechBadge icon={Box} label="Pydantic v2" sub="Request/response validation" />
                <TechBadge icon={FileCode} label="pydantic-settings" sub="Env-based config" />
              </div>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Database & ORM</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <TechBadge icon={Database} label="PostgreSQL 15" sub="Supabase-hosted" />
                <TechBadge icon={HardDrive} label="SQLAlchemy 2.0" sub="Async ORM (mapped_column)" />
                <TechBadge icon={Cpu} label="asyncpg" sub="High-perf async PG driver" />
                <TechBadge icon={GitBranch} label="Alembic" sub="Autogenerated migrations" />
              </div>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-2">Tooling & Dev Experience</p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                <TechBadge icon={FileCode} label="ESLint" sub="Code linting" />
                <TechBadge icon={Palette} label="Lucide React" sub="Icon library" />
                <TechBadge icon={Zap} label="Sonner" sub="Toast notifications" />
                <TechBadge icon={Cloud} label="Supabase MCP" sub="Database tooling" />
              </div>
            </div>
          </div>
        </Section>

        {/* ============================================================ */}
        {/*  7. SUMMARY                                                    */}
        {/* ============================================================ */}
        <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-2">
          <h3 className="text-xs font-bold flex items-center gap-2"><Workflow className="h-3.5 w-3.5 text-primary" /> Architecture Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5 text-[10px] text-muted-foreground leading-relaxed">
            <p>
              <span className="font-semibold text-foreground">Frontend:</span> React 18 SPA built with Vite and TypeScript. Uses TanStack Table for all data grids (with virtual scrolling, resizable columns, persisted state) and TanStack Query for server-state with automatic caching and cache invalidation on mutations.
            </p>
            <p>
              <span className="font-semibold text-foreground">UI Layer:</span> Tailwind CSS for styling, shadcn/ui (Radix primitives) for accessible components, Lucide for iconography. Consistent design language with medical-gradient theme throughout.
            </p>
            <p>
              <span className="font-semibold text-foreground">API Layer:</span> Custom FastAPI backend with async SQLAlchemy ORM. RESTful routes under /api/v1/* with Pydantic v2 request/response schemas. Full OpenAPI docs at /docs. CORS configured for frontend origins.
            </p>
            <p>
              <span className="font-semibold text-foreground">Auth:</span> FastAPI JWT authentication (python-jose + passlib/bcrypt). Access tokens (30 min) + refresh tokens (7 days). Frontend auto-refreshes on 401. ProtectedRoute guards all app routes.
            </p>
            <p>
              <span className="font-semibold text-foreground">Database:</span> PostgreSQL 15 (Supabase-hosted) with 30+ tables managed by SQLAlchemy 2.0 mapped columns and Alembic migrations. Uses UUIDs, foreign keys, CHECK constraints, ARRAY/JSON columns, and server defaults.
            </p>
            <p>
              <span className="font-semibold text-foreground">Infrastructure:</span> Hierarchical Hospital → Department → Ward → Bed structure with cascading foreign keys. Master lists (medications, tests, procedures) for standardized order entry. Async DB access via asyncpg.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
