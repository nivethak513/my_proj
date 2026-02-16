import { useEffect, useState } from "react";
import type { User } from "@/types/users";
import { User as UserIcon, ShieldCheck, X, Save } from "lucide-react";
import { createDefaultPermissions, isUserAdmin } from "@/utils/users/userPermissions";
import UserDetailsTab from "@/components/users/UserDetailsTab";
import PermissionsTab from "@/components/users/PermissionsTab";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

interface UserDetailsProps {
  selectedUser: User | null;
  onSave: (user: User, password?: string) => Promise<void>;
  onCancel: () => void;
  currentUser: User | null;
  isLoading: boolean;
}

const UserDetails = ({ selectedUser, onSave, onCancel, currentUser, isLoading }: UserDetailsProps) => {
  const [activeTab, setActiveTab] = useState<"details" | "permissions">("details");
  const [formData, setFormData] = useState<Partial<User>>({});
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedUser) {
      setFormData({ ...selectedUser, projectIds: selectedUser.projectIds || [] });
      setPassword("");
      setConfirmPassword("");
      setError(null);
      setActiveTab("details");
      return;
    }
    setFormData({});
    setError(null);
  }, [selectedUser]);

  const getUserPermissions = (user: User | null) => {
    if (!user) return { canEdit: false, canCreate: false, canManageRoles: false, isAdmin: false };

    const effectivePermissions = user.permissions && Object.keys(user.permissions).length > 0 ? user.permissions : createDefaultPermissions(user.role);
    const canEditUsers = effectivePermissions?.users?.canEdit || false;
    const canManageRoles = effectivePermissions?.users?.canManageRoles || false;
    const canCreateUsers = effectivePermissions?.users?.canCreate || false;
    const isAdmin = isUserAdmin(user.role);

    return {
      canEdit: isAdmin || canEditUsers || canManageRoles,
      canCreate: isAdmin || canCreateUsers,
      canManageRoles: isAdmin || canManageRoles,
      isAdmin,
      canEditPermissions: isAdmin || canManageRoles,
    };
  };

  const perms = getUserPermissions(currentUser);
  const isNewUser = selectedUser ? !selectedUser.id : false;

  const validateForm = () => {
    const { name, email } = formData;
    if (!name || !email) {
      setError("Name and Email are required.");
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return false;
    }
    return true;
  };

  const validatePassword = (pass: string, confirm: string) => {
    const p = pass.trim();
    const cp = confirm.trim();
    if (p.length < 8) return "Password must be at least 8 characters long.";
    if (!/[a-z]/.test(p)) return "Password must include at least one lowercase letter.";
    if (!/[A-Z]/.test(p)) return "Password must include at least one uppercase letter.";
    if (!/\d/.test(p)) return "Password must include at least one number.";
    if (p !== cp) return "Passwords do not match.";
    return null;
  };

  const handleSaveClick = async () => {
    if (!selectedUser) return;
    setError(null);

    if (isNewUser && !perms.canCreate) {
      setError("You do not have permission to create users.");
      return;
    }
    if (!isNewUser && !perms.canEdit) {
      setError("You do not have permission to edit users.");
      return;
    }

    if (!validateForm()) return;

    try {
      let finalPassword = password;
      if (isNewUser || password) {
        const passError = validatePassword(password, confirmPassword);
        if (passError) {
          setError(passError);
          return;
        }
        finalPassword = password.trim();
      }

      await onSave({ ...selectedUser, ...formData } as User, finalPassword);
      setPassword("");
      setConfirmPassword("");
    } catch (e: any) {
      setError(e?.message || "Failed to save user");
    }
  };

  return (
    <div className="h-full flex flex-col min-h-0">
      <div className="flex-shrink-0 px-4 py-2 min-h-[41px] border-b border-gray-300 bg-gray-100 flex items-center justify-between">
        <div className="flex items-center">
          <UserIcon className="mr-2 w-4 h-4 text-gray-700" />
          <h3 className="font-medium uppercase text-gray-700 text-[11px]">User Details</h3>
        </div>
      </div>

      <div className="flex-1 flex flex-col bg-white overflow-hidden">
        <div className="flex-shrink-0 flex items-center justify-between border-b border-gray-200/50 bg-white px-4 py-1.5">
          <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "details" | "permissions")}>
            <TabsList className="h-8">
              <TabsTrigger value="details" className="gap-2">
                <UserIcon size={12} /> User Details
              </TabsTrigger>
              <TabsTrigger value="permissions" className="gap-2" disabled={!perms.canEditPermissions}>
                <ShieldCheck size={12} /> Permissions
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="flex gap-2 py-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onCancel}
              disabled={!selectedUser}
              className={`h-7 text-[11px] gap-1 ${
                !selectedUser ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              <X size={12} /> Cancel
            </Button>
            <Button
              onClick={handleSaveClick}
              size="sm"
              disabled={!selectedUser || isLoading || (!isNewUser && !perms.canEdit) || (isNewUser && !perms.canCreate)}
              className={`h-7 text-[11px] gap-1 border-0 ${
                !selectedUser || isLoading || (!isNewUser && !perms.canEdit) || (isNewUser && !perms.canCreate)
                  ? "bg-gray-300 text-gray-500 cursor-not-allowed hover:bg-gray-300"
                  : "medical-gradient text-primary-foreground hover:opacity-90"
              }`}
            >
              <Save size={12} /> {isLoading ? "Saving..." : isNewUser ? "Create" : "Update"}
            </Button>
          </div>
        </div>

        {error ? (
          <div className="flex-shrink-0 px-4 py-2">
            <div className="p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-[11px] text-red-700">{error}</p>
            </div>
          </div>
        ) : null}

        <div className="flex-1 overflow-y-auto min-h-0">
          <div className="p-4 h-full">
            {!selectedUser ? (
              <div className="h-full flex items-center justify-center text-gray-500">
                <p className="text-[11px] text-muted-foreground">Select a user to view details or click "Add New User" to create one.</p>
              </div>
            ) : activeTab === "details" ? (
              <UserDetailsTab
                formData={formData}
                setFormData={setFormData}
                password={password}
                setPassword={setPassword}
                confirmPassword={confirmPassword}
                setConfirmPassword={setConfirmPassword}
                isNewUser={!selectedUser.id}
                readOnly={!perms.canEdit}
                canChangePassword={perms.isAdmin}
              />
            ) : (
              <PermissionsTab
                user={{ ...formData, projectIds: formData.projectIds || [] } as User}
                onUpdate={(u) => setFormData(u)}
                readOnly={!perms.canEditPermissions}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDetails;
