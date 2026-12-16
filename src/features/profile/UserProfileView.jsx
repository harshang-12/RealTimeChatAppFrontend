import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Image as ImageIcon,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
  UserMinus,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { userService } from "@/services/userService";
import { getMediaUrl } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/ui/avatar";

const STATUS_BADGE = {
  online: { label: "Online", variant: "success" },
  away: { label: "Away", variant: "warning" },
  busy: { label: "Busy", variant: "destructive" },
  offline: { label: "Offline", variant: "secondary" },
};

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatLastSeen(dateStr) {
  if (!dateStr) return "Recently";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return "Recently";
  return d.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function UserProfileView({
  userId,
  initialUser,
  backLabel = "Back",
  onBack,
  onOpenChat,
  onRelationChange,
}) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  const loadProfile = async (id) => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await userService.getUserProfile(id);
      setProfile(data);
    } catch {
      toast.error("Failed to load user profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setProfile(null);
    loadProfile(userId);
  }, [userId]);

  const display = { ...initialUser, ...profile };
  const statusKey = profile?.status || initialUser?.userStatus || initialUser?.status || "offline";
  const statusMeta = STATUS_BADGE[statusKey] || STATUS_BADGE.offline;
  const relation = profile?.relationStatus || initialUser?.relationStatus;

  const handleAction = async (action) => {
    setActing(true);
    try {
      if (action === "send") {
        await userService.sendFriendRequest(userId);
        toast.success("Friend request sent!");
      } else if (action === "cancel") {
        await userService.cancelFriendRequest(userId);
        toast.info("Friend request cancelled");
      } else if (action === "accept") {
        await userService.acceptFriendRequest(userId);
        toast.success("Friend request accepted!");
      } else if (action === "decline") {
        await userService.declineFriendRequest(userId);
        toast.info("Friend request declined");
      } else if (action === "unfriend") {
        await userService.removeFriend(userId);
        toast.info("Removed from friends");
      }

      await loadProfile(userId);
      onRelationChange?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed");
    } finally {
      setActing(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-1.5">
          <ArrowLeft className="h-4 w-4" />
          {backLabel}
        </Button>
        <span className="text-xs font-medium text-muted-foreground">
          User Profile
        </span>
      </div>

      <Card className="overflow-hidden border-border/80 shadow-md">
        <div className="h-28 bg-gradient-to-r from-indigo-600 via-blue-600 to-violet-600 sm:h-32" />

        <CardContent className="relative px-6 pb-6">
          <div className="-mt-12 mb-5 flex flex-wrap items-end justify-between gap-4">
            <UserAvatar
              src={getMediaUrl(display.avatar)}
              name={display.name || display.username}
              status={statusKey}
              size="xl"
              className="ring-4 ring-card"
            />

            <div className="flex flex-wrap items-center gap-2">
              {relation === "not_sent" && (
                <Button
                  size="sm"
                  disabled={acting}
                  onClick={() => handleAction("send")}
                >
                  {acting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserPlus className="h-4 w-4" />
                  )}
                  Add Friend
                </Button>
              )}

              {relation === "request_sent" && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={acting}
                  onClick={() => handleAction("cancel")}
                >
                  {acting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <X className="h-4 w-4" />
                  )}
                  Cancel Request
                </Button>
              )}

              {relation === "request_received" && (
                <>
                  <Button
                    size="sm"
                    disabled={acting}
                    onClick={() => handleAction("accept")}
                  >
                    {acting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="h-4 w-4" />
                    )}
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={acting}
                    onClick={() => handleAction("decline")}
                  >
                    <X className="h-4 w-4" />
                    Decline
                  </Button>
                </>
              )}

              {relation === "friend" && (
                <>
                  {onOpenChat && (
                    <Button size="sm" onClick={() => onOpenChat(userId)}>
                      <MessageCircle className="h-4 w-4" />
                      Message
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={acting}
                    className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => handleAction("unfriend")}
                  >
                    {acting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserMinus className="h-4 w-4" />
                    )}
                    Remove Friend
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="mb-6 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">
                {display.name || display.username}
              </h2>
              <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
              {relation === "friend" && <Badge variant="default">Friend</Badge>}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span>@{display.username}</span>
              {display.email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  {display.email}
                </span>
              )}
              {statusKey === "offline" && display.lastSeen && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5" />
                  Last seen {formatLastSeen(display.lastSeen)}
                </span>
              )}
            </div>
          </div>

          {loading && !profile ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl border bg-muted/30 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  About
                </p>
                <p className="mt-1 text-sm text-foreground">
                  {display.bio || "No bio added yet."}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl border bg-muted/30 p-3.5 text-center">
                  <MessageSquare className="mx-auto mb-1.5 h-4 w-4 text-primary" />
                  <p className="text-lg font-bold text-foreground">
                    {profile?.chatStats?.totalMessages ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground">Messages</p>
                </div>

                <div className="rounded-xl border bg-muted/30 p-3.5 text-center">
                  <ImageIcon className="mx-auto mb-1.5 h-4 w-4 text-primary" />
                  <p className="text-lg font-bold text-foreground">
                    {profile?.chatStats?.mediaCount ?? 0}
                  </p>
                  <p className="text-xs text-muted-foreground">Shared Media</p>
                </div>

                <div className="rounded-xl border bg-muted/30 p-3.5 text-center">
                  <Calendar className="mx-auto mb-1.5 h-4 w-4 text-primary" />
                  <p className="mt-0.5 text-sm font-semibold text-foreground">
                    {formatDate(display.createdAt)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">Joined</p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
