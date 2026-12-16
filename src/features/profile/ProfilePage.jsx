import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Camera,
  Check,
  Clock,
  Edit3,
  ImagePlus,
  Infinity as InfinityIcon,
  Loader2,
  LogOut,
  Mail,
  RotateCcw,
  Settings2,
  Timer,
  Trash2,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { authService } from "@/services/authService";
import { userService } from "@/services/userService";
import { cn, getMediaUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { UserAvatar } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CHAT_BACKGROUND_PRESETS,
  getChatBackgroundProps,
} from "@/features/chat/chatBackgrounds";

const STATUS_BADGE = {
  online: { label: "Online", variant: "success" },
  away: { label: "Away", variant: "warning" },
  busy: { label: "Busy", variant: "destructive" },
  offline: { label: "Offline", variant: "secondary" },
};

const AUTO_DELETE_OPTIONS = [
  {
    id: "immediately",
    label: "Immediately",
    description: "Clear seen chats right after you leave a conversation",
    icon: Trash2,
  },
  {
    id: "2_days",
    label: "2 Days",
    description: "Auto-remove messages older than 48 hours",
    icon: Timer,
  },
  {
    id: "7_days",
    label: "7 Days",
    description: "Auto-remove messages older than 7 days",
    icon: Clock,
  },
  {
    id: "never",
    label: "Never",
    description: "Keep all conversation history indefinitely",
    icon: InfinityIcon,
  },
];

export function ProfilePage() {
  const { user, setUser, clearSession } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const bgInputRef = useRef(null);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [uploadingBg, setUploadingBg] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [form, setForm] = useState({ name: "", bio: "", status: "online" });

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || "",
        bio: user.bio || "",
        status: user.status || "online",
      });
    }
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await userService.updateProfile(form);
      if (updated) {
        setUser(updated);
      }
      setEditing(false);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    setAvatarPreview(previewUrl);
    setUploadingAvatar(true);

    try {
      const updated = await userService.uploadAvatar(file);
      if (updated) {
        setUser(updated);
      }
      toast.success("Avatar updated");
    } catch {
      setAvatarPreview("");
      toast.error("Failed to upload avatar");
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  };

  const handleAutoDeleteChange = async (policy) => {
    if (savingSettings || user?.chatSettings?.autoDeleteAfter === policy) return;
    setSavingSettings(true);
    try {
      const updated = await userService.updateChatSettings({
        autoDeleteAfter: policy,
      });
      setUser(updated);
      const label =
        AUTO_DELETE_OPTIONS.find((o) => o.id === policy)?.label || policy;
      toast.success(`Auto-delete set to "${label}"`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update chat settings");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleBackgroundSelect = async (bgValue) => {
    if (savingSettings || (user?.chatSettings?.chatBackground || "") === bgValue) {
      return;
    }
    setSavingSettings(true);
    try {
      const updated = await userService.updateChatSettings({
        chatBackground: bgValue,
      });
      setUser(updated);
      toast.success("Chat background updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update background");
    } finally {
      setSavingSettings(false);
    }
  };

  const handleBackgroundUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBg(true);
    try {
      const updated = await userService.uploadChatBackground(file);
      setUser(updated);
      toast.success("Custom chat background saved");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to upload background");
    } finally {
      setUploadingBg(false);
      e.target.value = "";
    }
  };

  const handleMobileLogout = async () => {
    try {
      await authService.logout();
    } catch {
      toast.warning("Signed out locally");
    } finally {
      clearSession();
      navigate("/login", { replace: true });
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-6">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  const statusMeta = STATUS_BADGE[form.status] || STATUS_BADGE.offline;
  const activeAutoDelete = user.chatSettings?.autoDeleteAfter || "never";
  const activeBg = user.chatSettings?.chatBackground || "";
  const previewBgProps = getChatBackgroundProps(activeBg);
  const isCustomUploadedBg = Boolean(activeBg && !activeBg.startsWith("preset:"));

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4 sm:p-8">
      {/* Profile Card */}
      <Card className="overflow-hidden border-border/80 shadow-lg">
        <div className="h-32 bg-gradient-to-r from-indigo-600 via-blue-600 to-violet-600 sm:h-40" />

        <CardContent className="relative px-6 pb-8">
          <div className="-mt-12 mb-6 flex flex-wrap items-end justify-between gap-4">
            <div className="relative">
              <UserAvatar
                src={avatarPreview || getMediaUrl(user.avatar)}
                name={user.name || user.username}
                status={form.status}
                size="xl"
                className="ring-4 ring-card"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingAvatar}
                aria-label="Upload avatar"
                className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md transition-colors hover:bg-muted"
              >
                {uploadingAvatar ? (
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                ) : (
                  <Camera className="h-4 w-4" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarChange}
              />
            </div>

            {!editing && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditing(true)}
              >
                <Edit3 className="h-4 w-4" />
                Edit profile
              </Button>
            )}
          </div>

          <div className="mb-6 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {user.name || user.username}
              </h1>
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />@{user.username}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                {user.email}
              </span>
            </div>
          </div>

          {editing ? (
            <form onSubmit={handleSave} className="space-y-4 rounded-xl border bg-muted/30 p-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">
                  Display name
                </label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Your full name"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Status</label>
                <Select
                  value={form.status || "online"}
                  onValueChange={(val) => setForm((p) => ({ ...p, status: val }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="online">Online</SelectItem>
                    <SelectItem value="away">Away</SelectItem>
                    <SelectItem value="busy">Busy</SelectItem>
                    <SelectItem value="offline">Offline</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Bio</label>
                <Input
                  value={form.bio}
                  onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
                  placeholder="Tell your friends a bit about yourself"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={saving}
                  onClick={() => {
                    setEditing(false);
                    setForm({
                      name: user.name || "",
                      bio: user.bio || "",
                      status: user.status || "online",
                    });
                  }}
                >
                  <X className="h-4 w-4" />
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={saving}>
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  {saving ? "Saving..." : "Save changes"}
                </Button>
              </div>
            </form>
          ) : (
            <div className="rounded-xl border bg-muted/30 p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                About
              </p>
              <p className="mt-1 text-sm text-foreground">
                {user.bio || "No bio added yet. Click Edit profile to add one."}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Chat Settings Card */}
      <Card className="border-border/80 shadow-lg">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Settings2 className="h-4 w-4" />
              </div>
              <div>
                <CardTitle className="text-lg">Chat Settings</CardTitle>
                <CardDescription>
                  Manage message auto-deletion and customize your chat wallpaper
                </CardDescription>
              </div>
            </div>
            {(savingSettings || uploadingBg) && (
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Auto-delete chats after */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Delete chats after
                </p>
                <p className="text-xs text-muted-foreground">
                  Applies to your personal chat history across conversations
                </p>
              </div>
              <Badge variant="default">
                {AUTO_DELETE_OPTIONS.find((o) => o.id === activeAutoDelete)?.label}
              </Badge>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {AUTO_DELETE_OPTIONS.map(({ id, label, description, icon: Icon }) => {
                const selected = activeAutoDelete === id;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={savingSettings}
                    onClick={() => handleAutoDeleteChange(id)}
                    className={cn(
                      "flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all",
                      selected
                        ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                        : "bg-muted/20 hover:bg-muted/60"
                    )}
                  >
                    <div
                      className={cn(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                        selected
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground">
                        {label}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chat Background Image */}
          <div className="space-y-3 border-t pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Chat background
                </p>
                <p className="text-xs text-muted-foreground">
                  Pick a preset wallpaper or upload your own image
                </p>
              </div>

              <div className="flex items-center gap-2">
                {activeBg && (
                  <Button
                    type="button"
                    size="xs"
                    variant="ghost"
                    disabled={savingSettings || uploadingBg}
                    onClick={() => handleBackgroundSelect("")}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </Button>
                )}
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={uploadingBg || savingSettings}
                  onClick={() => bgInputRef.current?.click()}
                >
                  {uploadingBg ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="h-3.5 w-3.5" />
                  )}
                  Upload Image
                </Button>
                <input
                  ref={bgInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleBackgroundUpload}
                />
              </div>
            </div>

            {/* Mini Live Preview */}
            <div
              style={previewBgProps.style}
              className="space-y-2 rounded-2xl border bg-muted/30 p-4 transition-all"
            >
              <div className="flex justify-start">
                <div className="max-w-[75%] rounded-2xl rounded-bl-sm border bg-card px-3 py-2 text-xs text-card-foreground shadow-sm">
                  Hey! Loving the new chat wallpaper ✨
                </div>
              </div>
              <div className="flex justify-end">
                <div className="max-w-[75%] rounded-2xl rounded-br-sm bg-gradient-to-br from-indigo-500 to-blue-600 px-3 py-2 text-xs text-white shadow-sm">
                  Looks super clean!
                </div>
              </div>
            </div>

            {/* Preset Swatches */}
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
              {CHAT_BACKGROUND_PRESETS.map((preset) => {
                const selected = activeBg === preset.id;
                return (
                  <button
                    key={preset.id || "default"}
                    type="button"
                    disabled={savingSettings}
                    onClick={() => handleBackgroundSelect(preset.id)}
                    className={cn(
                      "group flex flex-col items-center gap-1.5 rounded-xl border p-2 transition-all",
                      selected
                        ? "border-primary ring-2 ring-primary/30"
                        : "hover:border-primary/40"
                    )}
                  >
                    <div
                      style={preset.style}
                      className={cn(
                        "flex h-10 w-full items-center justify-center rounded-lg border",
                        preset.previewClass || "bg-background"
                      )}
                    >
                      {selected && (
                        <Check className="h-4 w-4 text-primary" />
                      )}
                    </div>
                    <span className="truncate w-full text-center text-[11px] font-medium text-foreground">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {isCustomUploadedBg && (
              <p className="text-xs text-muted-foreground">
                Custom uploaded background is currently active.
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Mobile Sign Out */}
      <div className="md:hidden">
        <Button
          variant="outline"
          className="w-full border-destructive/30 text-destructive hover:bg-destructive/10"
          onClick={handleMobileLogout}
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </div>
    </div>
  );
}
