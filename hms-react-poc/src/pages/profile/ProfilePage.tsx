import { useState, useRef } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Camera, User, Save } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useProfile, useUpdateProfile, useUploadAvatar } from "@/hooks/useProfile";

const ProfilePage = () => {
  const { user } = useAuth();
  const { data: profile, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<{
    display_name?: string;
    phone?: string;
    department?: string;
  }>({});

  const displayName = form.display_name ?? profile?.display_name ?? "";
  const phone = form.phone ?? profile?.phone ?? "";
  const department = form.department ?? profile?.department ?? "";

  const handleSave = () => {
    updateProfile.mutate({
      display_name: displayName || null,
      phone: phone || null,
      department: department || null,
    });
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      return;
    }
    uploadAvatar.mutate(file);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in max-w-2xl mx-auto">
      <div className="flex items-center gap-2 mb-4">
        <h1 className="text-[11px] font-medium uppercase tracking-widest flex items-center gap-2 text-foreground">
          <User className="h-4 w-4 text-primary" /> My Profile
        </h1>
      </div>

      <Card>
        <CardHeader className="px-6 py-4">
          <div className="flex items-center gap-6">
            {/* Avatar */}
            <div className="relative group">
              <div
                onClick={handleAvatarClick}
                className="h-20 w-20 rounded-full overflow-hidden border-2 border-border cursor-pointer flex items-center justify-center bg-muted"
              >
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt="Avatar"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-8 w-8 text-muted-foreground" />
                )}
                <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  {uploadAvatar.isPending ? (
                    <Loader2 className="h-5 w-5 text-white animate-spin" />
                  ) : (
                    <Camera className="h-5 w-5 text-white" />
                  )}
                </div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
            <div>
              <p className="font-bold text-sm">{profile?.display_name || user?.email}</p>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
              {profile?.department && (
                <p className="text-xs text-muted-foreground mt-0.5">{profile.department}</p>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-6 pb-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-[11px] font-medium">Display Name</Label>
              <Input
                value={displayName}
                onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                placeholder="Your name"
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px] font-medium">Email</Label>
              <Input
                value={user?.email ?? ""}
                disabled
                className="h-7 text-xs bg-muted/50"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px] font-medium">Phone</Label>
              <Input
                value={phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="Phone number"
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[11px] font-medium">Department</Label>
              <Input
                value={department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                placeholder="Department"
                className="h-8 text-xs"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              onClick={handleSave}
              disabled={updateProfile.isPending}
              className="gap-2 medical-gradient text-primary-foreground hover:opacity-90 border-0"
            >
              {updateProfile.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Changes
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProfilePage;
