import { useEffect, useState } from "react";
import { Users, Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useUsers } from "@/hooks/users/useUsers";
import { userService } from "@/services/users/userService";
import { userSettingsService } from "@/services/users/userSettingsService";
import type { User } from "@/types/users";
import { UserResolver } from "@/utils/users/userResolver";
import { createDefaultPermissions, isUserAdmin } from "@/utils/users/userPermissions";
import UserList from "@/components/users/UserList";
import UserDetails from "@/components/users/UserDetails";
import { toast } from "sonner";
import { usersApi } from "@/api/modules";

const NEW_USER_FORM_KEY = "users-page-newUserForm";

const UsersModule = () => {
  const { user: authUser } = useAuth();
  const { data: users = [], isLoading, refetch } = useUsers();

  const [selectedUser, setSelectedUser] = useState<User | null>(() => {
    if (typeof window === "undefined") return null;
    const raw = window.localStorage.getItem(NEW_USER_FORM_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      window.localStorage.removeItem(NEW_USER_FORM_KEY);
      return null;
    }
  });
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [leftPanelWidth, setLeftPanelWidth] = useState<number>(() => userSettingsService.getLeftPanelWidth(50));
  const [isSaving, setIsSaving] = useState(false);
  const [isAuthAdmin, setIsAuthAdmin] = useState(false);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden || !selectedUser || selectedUser.id) return;
      window.localStorage.setItem(NEW_USER_FORM_KEY, JSON.stringify(selectedUser));
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [selectedUser]);

  const clearNewUserFormPersistence = () => {
    if (typeof window === "undefined") return;
    window.localStorage.removeItem(NEW_USER_FORM_KEY);
  };

  useEffect(() => {
    if (users.length) UserResolver.initialize(users);
  }, [users]);

  useEffect(() => {
    if (!authUser || !users.length) {
      setCurrentUser(null);
      return;
    }
    const authEmail = String(authUser.email || "").toLowerCase();
    const current = users.find(
      (u) =>
        u.user_id === authUser.id ||
        u.id === authUser.id ||
        String(u.email || "").toLowerCase() === authEmail,
    );
    setCurrentUser(current || null);
  }, [authUser, users]);

  useEffect(() => {
    let active = true;
    const resolveAdmin = async () => {
      if (!authUser) {
        if (active) setIsAuthAdmin(false);
        return;
      }

      const appRole = String((authUser as any)?.app_metadata?.role || "").toLowerCase();
      const appRoles = Array.isArray((authUser as any)?.app_metadata?.roles)
        ? ((authUser as any).app_metadata.roles as any[]).map((r) => String(r).toLowerCase())
        : [];

      const metadataAdmin =
        appRole === "admin" ||
        appRole === "super_admin" ||
        appRoles.includes("admin") ||
        appRoles.includes("super_admin");

      if (metadataAdmin) {
        if (active) setIsAuthAdmin(true);
        return;
      }

      // Query user roles via FastAPI
      try {
        const roles = await usersApi.roles(authUser.id);
        if (!active) return;
        const hasAdminRole = Array.isArray(roles) && roles.some((row: any) => {
          const role = String(row?.role || "").toLowerCase();
          return role === "admin" || role === "super_admin";
        });
        setIsAuthAdmin(hasAdminRole);
      } catch {
        if (active) setIsAuthAdmin(false);
      }
    };

    resolveAdmin();
    return () => {
      active = false;
    };
  }, [authUser]);

  useEffect(() => {
    userSettingsService.saveLeftPanelWidth(leftPanelWidth);
  }, [leftPanelWidth]);

  useEffect(() => {
    if (!users.length || selectedUser) return;
    const savedId = userSettingsService.getSelectedUserId();
    if (!savedId) return;
    const found = users.find((u) => u.id === savedId);
    if (found) setSelectedUser(found);
  }, [users, selectedUser]);

  const handleSelectUser = (user: User) => {
    clearNewUserFormPersistence();
    setSelectedUser(user);
    if (user.id) userSettingsService.saveSelectedUserId(user.id);
  };

  const handleAddUser = () => {
    const newUser: User = {
      id: "",
      name: "",
      email: "",
      role: "ReadOnly",
      status: "Active",
      permissions: createDefaultPermissions("ReadOnly"),
      projectIds: [],
    };
    setSelectedUser(newUser);
  };

  const handleSaveUser = async (userToSave: User, password?: string) => {
    try {
      setIsSaving(true);
      if (!userToSave.id) {
        if (!password) throw new Error("Password required for new user");
        const created = await userService.createUser({
          name: userToSave.name,
          email: userToSave.email,
          role: userToSave.role,
          password,
          projectIds: userToSave.projectIds,
        });
        clearNewUserFormPersistence();
        await refetch();
        setSelectedUser(created);
        toast.success("User created");
      } else {
        await userService.updateUser(userToSave);
        await refetch();
        setSelectedUser(userToSave);
        toast.success("User updated");
      }
    } catch (error: any) {
      toast.error(error?.message || "Failed to save user");
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteUser = async (userToDelete: User) => {
    try {
      setIsSaving(true);
      await userService.deleteUser(userToDelete);
      await refetch();
      if (selectedUser?.id === userToDelete.id) setSelectedUser(null);
      toast.success("User deleted");
    } catch (error: any) {
      toast.error(error?.message || "Failed to delete user");
    } finally {
      setIsSaving(false);
    }
  };

  const getUserPermissions = (user: User | null) => {
    if (!user) {
      if (isAuthAdmin) return { canView: true, canCreate: true, canEdit: true, canDelete: true, isAdmin: true };
      return { canView: false, canCreate: false, canEdit: false, canDelete: false, isAdmin: false };
    }
    const permissions = user.permissions && Object.keys(user.permissions).length > 0 ? user.permissions : createDefaultPermissions(user.role);
    const canView = permissions?.users?.canView ?? false;
    const canCreate = permissions?.users?.canCreate ?? false;
    const canEdit = permissions?.users?.canEdit ?? false;
    const canDelete = permissions?.users?.canDelete ?? false;
    const canManageRoles = permissions?.users?.canManageRoles ?? false;
    const admin = isUserAdmin(user.role);

    const computed = {
      canView: admin || canView,
      canCreate: admin || canCreate,
      canEdit: admin || canEdit || canManageRoles,
      canDelete: admin || canDelete,
      isAdmin: admin,
    };
    if (isAuthAdmin) {
      return { canView: true, canCreate: true, canEdit: true, canDelete: true, isAdmin: true };
    }
    return computed;
  };

  const perms = getUserPermissions(currentUser);

  if (isLoading && users.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col space-y-4 animate-fade-in text-[11px]">
      <div className="flex items-center justify-between">
        <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground">
          <Users className="h-4 w-4 text-primary" /> Users
        </h1>
        <Button
          onClick={handleAddUser}
          disabled={!perms.canCreate}
          className="gap-2 medical-gradient text-primary-foreground hover:opacity-90 border-0"
        >
          <Plus className="w-4 h-4" /> Add New User
        </Button>
      </div>

      <div className="flex-1 min-h-0 flex overflow-hidden">
        <div className="h-full min-h-0 flex-1" style={{ flex: `${leftPanelWidth}%`, minWidth: "20%", maxWidth: "80%" }}>
          <div className="h-full min-h-0 flex flex-col">
            <div className="flex-1 flex flex-col min-h-0 border border-gray-300 rounded shadow-sm bg-white overflow-hidden">
              <UserList
                users={users}
                selectedUser={selectedUser}
                onSelectUser={handleSelectUser}
                onDeleteUser={handleDeleteUser}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                canCreate={perms.canCreate}
                canEdit={perms.canEdit}
                canDelete={perms.canDelete}
                currentUser={currentUser}
              />
            </div>
          </div>
        </div>

        <div
          className="w-1.5 h-full cursor-col-resize hover:bg-primary/20 transition-colors flex items-center justify-center group relative z-50 -mx-0.5"
          onMouseDown={(e) => {
            e.preventDefault();
            const startX = e.clientX;
            const startWidth = leftPanelWidth;
            const container = (e.currentTarget as HTMLElement).parentElement;
            if (!container) return;

            const onMouseMove = (moveEvent: MouseEvent) => {
              const rect = container.getBoundingClientRect();
              const deltaPercent = ((moveEvent.clientX - startX) / rect.width) * 100;
              setLeftPanelWidth(Math.min(80, Math.max(20, startWidth + deltaPercent)));
            };

            const onMouseUp = () => {
              document.removeEventListener("mousemove", onMouseMove);
              document.removeEventListener("mouseup", onMouseUp);
              document.body.style.cursor = "default";
              document.body.style.userSelect = "auto";
            };

            document.addEventListener("mousemove", onMouseMove);
            document.addEventListener("mouseup", onMouseUp);
            document.body.style.cursor = "col-resize";
            document.body.style.userSelect = "none";
          }}
        >
          <div className="w-0.5 h-8 bg-border group-hover:bg-primary/50 rounded-full transition-colors" />
          <div className="absolute inset-y-0 -inset-x-2 cursor-col-resize" />
        </div>

        <div className="h-full min-h-0 flex-1" style={{ flex: `${100 - leftPanelWidth}%`, minWidth: "20%" }}>
          <div className="h-full min-h-0 flex flex-col">
            <div className="flex-1 flex flex-col min-h-0 border border-gray-300 rounded shadow-sm bg-white overflow-hidden">
              <UserDetails
                selectedUser={selectedUser}
                onSave={handleSaveUser}
                onCancel={() => {
                  clearNewUserFormPersistence();
                  setSelectedUser(null);
                }}
                currentUser={currentUser}
                isLoading={isSaving}
              />
            </div>
          </div>
        </div>
      </div>

      {isSaving ? (
        <div className="fixed inset-0 bg-black/20 flex items-center justify-center z-50">
          <div className="bg-white p-4 rounded-md shadow-lg flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-[11px]">Saving...</span>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default UsersModule;
