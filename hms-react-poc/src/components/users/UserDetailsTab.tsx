import { useState } from "react";
import type { User, UserRole, UserStatus } from "@/types/users";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserResolver } from "@/utils/users/userResolver";
import { roleDisplayMap } from "@/utils/users/userPermissions";
import { useQuery } from "@tanstack/react-query";
import { infrastructureApi } from "@/api/modules";
import { Badge } from "@/components/ui/badge";
import { Building2, Hospital, X, ChevronDown, Search } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface UserDetailsTabProps {
  formData: Partial<User>;
  setFormData: (data: Partial<User>) => void;
  password: string;
  setPassword: (password: string) => void;
  confirmPassword: string;
  setConfirmPassword: (password: string) => void;
  isNewUser: boolean;
  readOnly?: boolean;
  canChangePassword?: boolean;
}

const roleOptions = Object.keys(roleDisplayMap) as UserRole[];
const statusOptions: UserStatus[] = ["Active", "Inactive"];

const FieldLabel = ({ children }: { children: string }) => (
  <Label className="text-[11px] font-semibold text-foreground/70 tracking-tight select-none">{children}</Label>
);

const formatDateOnly = (value?: string | null) => {
  if (!value) return "Unknown";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Unknown";
  return d.toLocaleDateString();
};

const formatDateTime = (value?: string | null, empty = "Unknown") => {
  if (!value) return empty;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return empty;
  return d.toLocaleString();
};

/* ─── Hospital Assignment ─── */
const HospitalAssignment = ({ formData, setFormData, readOnly }: { formData: Partial<User>; setFormData: (d: Partial<User>) => void; readOnly?: boolean }) => {
  const [search, setSearch] = useState("");
  const { data: hospitals = [] } = useQuery({
    queryKey: ["hospitals-for-user"],
    queryFn: async () => {
      const data = await infrastructureApi.hospitals.list();
      return data as { id: string; name: string }[];
    },
  });
  const selected = formData.hospital_ids || [];
  const toggle = (id: string) => {
    if (readOnly) return;
    const next = selected.includes(id) ? selected.filter(h => h !== id) : [...selected, id];
    setFormData({ ...formData, hospital_ids: next });
  };
  const filtered = hospitals.filter(h => h.name.toLowerCase().includes(search.toLowerCase()));
  const selectedNames = selected.map(id => hospitals.find(h => h.id === id)?.name).filter(Boolean);
  return (
    <div className="space-y-1.5">
      <FieldLabel>Hospital Assignment</FieldLabel>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild disabled={readOnly}>
          <button className="flex items-center justify-between w-full h-7 px-2 text-[11px] border rounded-md bg-background hover:bg-muted/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            <span className="truncate text-left flex-1 text-muted-foreground">
              {selected.length > 0 ? `${selected.length} hospital${selected.length > 1 ? "s" : ""} selected` : "Select hospitals..."}
            </span>
            <ChevronDown className="h-3 w-3 text-muted-foreground shrink-0 ml-1" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-[var(--radix-dropdown-menu-trigger-width)] p-0" onCloseAutoFocus={(e) => e.preventDefault()}>
          <div className="p-1.5 border-b">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
              <Input placeholder="Search hospitals..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-6 pl-7 text-[10px] bg-muted/40 border-input" autoFocus />
            </div>
          </div>
          <div className="max-h-[180px] overflow-y-auto p-1">
            {filtered.map(h => (
              <label key={h.id} className="flex items-center gap-2 px-2 py-1.5 hover:bg-[#e3f4f3] rounded cursor-pointer text-[11px] transition-colors">
                <input type="checkbox" checked={selected.includes(h.id)} onChange={() => toggle(h.id)} className="h-3 w-3 rounded accent-primary cursor-pointer" />
                <Hospital className="h-3 w-3 text-muted-foreground" /> {h.name}
              </label>
            ))}
            {filtered.length === 0 && <div className="px-2 py-3 text-center text-[10px] text-muted-foreground">No hospitals found</div>}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {selected.map(id => {
            const h = hospitals.find(h => h.id === id);
            return h ? (
              <Badge key={id} variant="outline" className="text-[10px] gap-1 pr-1">
                <Hospital className="h-2.5 w-2.5" /> {h.name}
                {!readOnly && <button onClick={() => toggle(id)} className="ml-0.5 hover:text-destructive"><X className="h-2.5 w-2.5" /></button>}
              </Badge>
            ) : null;
          })}
        </div>
      )}
    </div>
  );
};

/* ─── Department Assignment ─── */
const DepartmentAssignment = ({ formData, setFormData, readOnly }: { formData: Partial<User>; setFormData: (d: Partial<User>) => void; readOnly?: boolean }) => {
  const [search, setSearch] = useState("");
  const { data: departments = [] } = useQuery({
    queryKey: ["departments-for-user"],
    queryFn: async () => {
      const data = await infrastructureApi.departments.list();
      return data as { id: string; name: string }[];
    },
  });
  const selected = formData.department_ids || [];
  const toggle = (id: string) => {
    if (readOnly) return;
    const next = selected.includes(id) ? selected.filter(d => d !== id) : [...selected, id];
    setFormData({ ...formData, department_ids: next });
  };
  const filtered = departments.filter(d => d.name.toLowerCase().includes(search.toLowerCase()));
  return (
    <div className="space-y-1.5">
      <FieldLabel>Department Assignment</FieldLabel>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild disabled={readOnly}>
          <button className="flex items-center justify-between w-full h-7 px-2 text-[11px] border rounded-md bg-background hover:bg-muted/40 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
            <span className="truncate text-left flex-1 text-muted-foreground">
              {selected.length > 0 ? `${selected.length} department${selected.length > 1 ? "s" : ""} selected` : "Select departments..."}
            </span>
            <ChevronDown className="h-3 w-3 text-muted-foreground shrink-0 ml-1" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-[var(--radix-dropdown-menu-trigger-width)] p-0" onCloseAutoFocus={(e) => e.preventDefault()}>
          <div className="p-1.5 border-b">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
              <Input placeholder="Search departments..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-6 pl-7 text-[10px] bg-muted/40 border-input" autoFocus />
            </div>
          </div>
          <div className="max-h-[180px] overflow-y-auto p-1">
            {filtered.map(d => (
              <label key={d.id} className="flex items-center gap-2 px-2 py-1.5 hover:bg-[#e3f4f3] rounded cursor-pointer text-[11px] transition-colors">
                <input type="checkbox" checked={selected.includes(d.id)} onChange={() => toggle(d.id)} className="h-3 w-3 rounded accent-primary cursor-pointer" />
                <Building2 className="h-3 w-3 text-muted-foreground" /> {d.name}
              </label>
            ))}
            {filtered.length === 0 && <div className="px-2 py-3 text-center text-[10px] text-muted-foreground">No departments found</div>}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {selected.map(id => {
            const d = departments.find(d => d.id === id);
            return d ? (
              <Badge key={id} variant="outline" className="text-[10px] gap-1 pr-1">
                <Building2 className="h-2.5 w-2.5" /> {d.name}
                {!readOnly && <button onClick={() => toggle(id)} className="ml-0.5 hover:text-destructive"><X className="h-2.5 w-2.5" /></button>}
              </Badge>
            ) : null;
          })}
        </div>
      )}
    </div>
  );
};

const UserDetailsTab = ({
  formData,
  setFormData,
  password,
  setPassword,
  confirmPassword,
  setConfirmPassword,
  isNewUser,
  readOnly = false,
  canChangePassword = false,
}: UserDetailsTabProps) => {
  const [showPasswordFields, setShowPasswordFields] = useState(false);

  return (
    <div className="space-y-4 text-[11px]">
      {readOnly ? (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <p className="text-[11px] text-yellow-800">
            <strong>Read-only mode:</strong> You do not have permission to edit user details.
          </p>
        </div>
      ) : null}

      <div className="space-y-1">
        <FieldLabel>Full Name *</FieldLabel>
        <Input
          value={formData.name || ""}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          disabled={readOnly}
          className="h-7 text-[11px]"
        />
      </div>

      <div className="space-y-1">
        <FieldLabel>Email *</FieldLabel>
        <Input
          type="email"
          value={formData.email || ""}
          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
          disabled={readOnly}
          className="h-7 text-[11px]"
        />
      </div>

      <div className="space-y-1">
        <FieldLabel>User Role</FieldLabel>
        <Select
          value={(formData.role as string) || "ReadOnly"}
          onValueChange={(value) => setFormData({ ...formData, role: value as UserRole })}
          disabled={readOnly}
        >
          <SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            {roleOptions.map((role) => (
              <SelectItem key={role} value={role}>{roleDisplayMap[role]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1">
        <FieldLabel>Status</FieldLabel>
        <Select
          value={(formData.status as string) || "Active"}
          onValueChange={(value) => setFormData({ ...formData, status: value as UserStatus })}
          disabled={readOnly}
        >
          <SelectTrigger className="h-7 text-[11px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            {statusOptions.map((status) => (
              <SelectItem key={status} value={status}>{status}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <HospitalAssignment formData={formData} setFormData={setFormData} readOnly={readOnly} />
      <DepartmentAssignment formData={formData} setFormData={setFormData} readOnly={readOnly} />

      {isNewUser ? (
        canChangePassword ? (
          <>
            <div className="space-y-1">
              <FieldLabel>Password *</FieldLabel>
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={readOnly} className="h-7 text-[11px]" />
            </div>
            <div className="space-y-1">
              <FieldLabel>Confirm Password *</FieldLabel>
              <Input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} disabled={readOnly} className="h-7 text-[11px]" />
            </div>
          </>
        ) : (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-[11px] text-yellow-800"><strong>Restricted:</strong> Only Administrators can set passwords for new users.</p>
          </div>
        )
      ) : canChangePassword ? (
        <>
          {!showPasswordFields ? (
            <button
              type="button"
              className="text-primary hover:underline text-[11px] font-medium"
              onClick={() => setShowPasswordFields(true)}
              disabled={readOnly}
            >
              Change Password
            </button>
          ) : (
            <>
              <div className="space-y-1">
                <FieldLabel>New Password</FieldLabel>
                <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={readOnly} className="h-7 text-[11px]" />
              </div>
              <div className="space-y-1">
                <FieldLabel>Confirm New Password</FieldLabel>
                <Input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} disabled={readOnly} className="h-7 text-[11px]" />
              </div>
            </>
          )}
        </>
      ) : (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <p className="text-[11px] text-yellow-800"><strong>Restricted:</strong> Only Administrators can change user passwords.</p>
        </div>
      )}

      {!isNewUser ? (
        <div className="border-t pt-4 mt-4">
          <div className="grid grid-cols-2 gap-3 text-[11px]">
            <div>
              <Label className="text-[11px] text-gray-600">Created on:</Label>
              <div className="text-gray-700 whitespace-nowrap mt-1">{formatDateOnly(formData.created_at)}</div>
            </div>
            <div>
              <Label className="text-[11px] text-gray-600">Created by:</Label>
              <div className="text-gray-700 whitespace-nowrap mt-1">{formData.created_by ? UserResolver.resolveUserName(formData.created_by) : "Unknown"}</div>
            </div>
            <div>
              <Label className="text-[11px] text-gray-600">Modified on:</Label>
              <div className="text-gray-700 whitespace-nowrap mt-1">{formatDateOnly(formData.updated_at)}</div>
            </div>
            <div>
              <Label className="text-[11px] text-gray-600">Modified by:</Label>
              <div className="text-gray-700 whitespace-nowrap mt-1">{formData.modified_by ? UserResolver.resolveUserName(formData.modified_by) : "Unknown"}</div>
            </div>
            <div className="col-span-2 pt-2 border-t border-border/50 mt-2">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-[11px] text-gray-600">Confirmed at:</Label>
                  <div className="text-gray-700 whitespace-nowrap mt-1">{formatDateTime(formData.email_confirmed_at, "Not confirmed")}</div>
                </div>
                <div>
                  <Label className="text-[11px] text-gray-600">Last Signed In:</Label>
                  <div className="text-gray-700 whitespace-nowrap mt-1">{formatDateTime(formData.last_sign_in_at, "Never signed in")}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default UserDetailsTab;
