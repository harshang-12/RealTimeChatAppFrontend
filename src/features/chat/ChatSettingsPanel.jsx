import { useRef, useState } from "react";
import {
  ArrowLeft,
  Bell,
  BellOff,
  Check,
  Clock,
  ImagePlus,
  Infinity as InfinityIcon,
  Loader2,
  Pin,
  PinOff,
  RotateCcw,
  Settings2,
  Sparkles,
  Timer,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { chatService } from "@/services/chatService";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CHAT_BACKGROUND_PRESETS,
  getChatBackgroundProps,
} from "@/features/chat/chatBackgrounds";

const POLICY_LABELS = {
  immediately: "Immediately",
  "2_days": "2 Days",
  "7_days": "7 Days",
  never: "Never",
};

const AUTO_DELETE_OPTIONS = [
  {
    id: "default",
    label: "Profile Default",
    description: "Follow your global Profile chat setting",
    icon: Sparkles,
  },
  {
    id: "immediately",
    label: "Immediately",
    description: "Clear seen chats as soon as you leave this chat",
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
    description: "Keep all history for this conversation",
    icon: InfinityIcon,
  },
];

export function ChatSettingsPanel({
  friend,
  chatSettings,
  onSettingsUpdated,
  onTogglePin,
  onToggleMute,
  onClose,
}) {
  const { user } = useAuth();
  const bgInputRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const [uploadingBg, setUploadingBg] = useState(false);

  const globalAutoDelete = user?.chatSettings?.autoDeleteAfter || "never";
  const globalBg = user?.chatSettings?.chatBackground || "";

  const overrideAutoDelete =
    chatSettings?.overrides?.autoDeleteAfter || "default";
  const overrideBg =
    chatSettings?.overrides?.chatBackground !== undefined
      ? chatSettings.overrides.chatBackground
      : "default";

  const effectiveAutoDelete =
    overrideAutoDelete !== "default" ? overrideAutoDelete : globalAutoDelete;
  const effectiveBg = overrideBg !== "default" ? overrideBg : globalBg;
  const previewBgProps = getChatBackgroundProps(effectiveBg);
  const isCustomUploadedBg = Boolean(
    overrideBg !== "default" && overrideBg && !overrideBg.startsWith("preset:")
  );

  const handleAutoDeleteSelect = async (policy) => {
    if (saving || overrideAutoDelete === policy) return;
    setSaving(true);
    try {
      const updated = await chatService.updateChatSettings(friend._id, {
        autoDeleteAfter: policy,
      });
      onSettingsUpdated?.(updated);
      const label =
        policy === "default"
          ? `Profile Default (${POLICY_LABELS[globalAutoDelete]})`
          : POLICY_LABELS[policy];
      toast.success(`Chat auto-delete set to "${label}"`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update chat settings");
    } finally {
      setSaving(false);
    }
  };

  const handleBackgroundSelect = async (bgValue) => {
    if (saving || overrideBg === bgValue) return;
    setSaving(true);
    try {
      const updated = await chatService.updateChatSettings(friend._id, {
        chatBackground: bgValue,
      });
      onSettingsUpdated?.(updated);
      toast.success(
        bgValue === "default"
          ? "Using your Profile default background"
          : "Background updated for this chat"
      );
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update background");
    } finally {
      setSaving(false);
    }
  };

  const handleBackgroundUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBg(true);
    try {
      const updated = await chatService.uploadChatBackground(friend._id, file);
      onSettingsUpdated?.(updated);
      toast.success("Custom background set for this chat");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to upload background");
    } finally {
      setUploadingBg(false);
      e.target.value = "";
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-muted/30 p-4 sm:p-6">
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={onClose} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Back to Messages
          </Button>
          <span className="text-xs font-medium text-muted-foreground">
            Conversation Settings
          </span>
        </div>

        <Card className="border-border/80 shadow-md">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Settings2 className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-lg">
                    Chat with {friend.name || friend.username}
                  </CardTitle>
                  <CardDescription>
                    Customize auto-delete and wallpaper for this conversation only
                  </CardDescription>
                </div>
              </div>
              {(saving || uploadingBg) && (
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
              )}
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Pin & Mute Controls for this chat */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onTogglePin?.(friend)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all",
                  friend.isPinned
                    ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                    : "bg-muted/20 hover:bg-muted/60"
                )}
              >
                <div
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                    friend.isPinned
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {friend.isPinned ? (
                    <PinOff className="h-4 w-4" />
                  ) : (
                    <Pin className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {friend.isPinned ? "Pinned to top" : "Pin chat"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {friend.isPinned
                      ? "Click to unpin this conversation"
                      : "Keep this chat at the top of your list"}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onToggleMute?.(friend)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all",
                  friend.isMuted
                    ? "border-amber-500/50 bg-amber-500/10 ring-1 ring-amber-500/30"
                    : "bg-muted/20 hover:bg-muted/60"
                )}
              >
                <div
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                    friend.isMuted
                      ? "bg-amber-500 text-white"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {friend.isMuted ? (
                    <BellOff className="h-4 w-4" />
                  ) : (
                    <Bell className="h-4 w-4" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {friend.isMuted ? "Notifications muted" : "Mute chat"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {friend.isMuted
                      ? "Click to unmute alerts for this chat"
                      : "Silence message & online notifications"}
                  </p>
                </div>
              </button>
            </div>

            {/* Auto-delete for this particular chat */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Delete chats after
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Applies only to your view of this conversation
                  </p>
                </div>
                <Badge variant="default">
                  Active: {POLICY_LABELS[effectiveAutoDelete]}
                </Badge>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {AUTO_DELETE_OPTIONS.map(({ id, label, description, icon: Icon }) => {
                  const selected = overrideAutoDelete === id;
                  const finalDesc =
                    id === "default"
                      ? `Currently: ${POLICY_LABELS[globalAutoDelete]}`
                      : description;

                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={saving}
                      onClick={() => handleAutoDeleteSelect(id)}
                      className={cn(
                        "flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all",
                        selected
                          ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                          : "bg-muted/20 hover:bg-muted/60",
                        id === "default" && "sm:col-span-2"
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
                          {finalDesc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Background for this particular chat */}
            <div className="space-y-3 border-t pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    Chat background
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Override wallpaper just for {friend.name || friend.username}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {overrideBg !== "default" && (
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      disabled={saving || uploadingBg}
                      onClick={() => handleBackgroundSelect("default")}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Use Profile Default
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    disabled={uploadingBg || saving}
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

              {/* Mini Preview */}
              <div
                style={previewBgProps.style}
                className="space-y-2 rounded-2xl border bg-muted/30 p-4 transition-all"
              >
                <div className="flex justify-start">
                  <div className="max-w-[75%] rounded-2xl rounded-bl-sm border bg-card px-3 py-2 text-xs text-card-foreground shadow-sm">
                    Custom theme for our chat! 🎨
                  </div>
                </div>
                <div className="flex justify-end">
                  <div className="max-w-[75%] rounded-2xl rounded-br-sm bg-gradient-to-br from-indigo-500 to-blue-600 px-3 py-2 text-xs text-white shadow-sm">
                    Looks awesome!
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                {CHAT_BACKGROUND_PRESETS.map((preset) => {
                  const selected = overrideBg === preset.id;
                  return (
                    <button
                      key={preset.id || "plain"}
                      type="button"
                      disabled={saving}
                      onClick={() => handleBackgroundSelect(preset.id)}
                      className={cn(
                        "flex flex-col items-center gap-1.5 rounded-xl border p-2 transition-all",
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
                        {selected && <Check className="h-4 w-4 text-primary" />}
                      </div>
                      <span className="w-full truncate text-center text-[11px] font-medium text-foreground">
                        {preset.id === "" ? "Plain" : preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {overrideBg === "default" && (
                <p className="text-xs text-muted-foreground">
                  Currently inheriting your global Profile background.
                </p>
              )}
              {isCustomUploadedBg && (
                <p className="text-xs text-muted-foreground">
                  Custom uploaded background is active for this chat.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
