import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Image as ImageIcon,
  Loader2,
  Mail,
  MessageCircle,
  MessageSquare,
  Settings2,
  UserMinus,
} from "lucide-react";
import { toast } from "sonner";
import { userService } from "@/services/userService";
import { getMediaUrl } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/ui/avatar";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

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

export function FriendProfilePanel({
  friend,
  onClose,
  onOpenSettings,
  onUnfriend,
}) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [confirmUnfriend, setConfirmUnfriend] = useState(false);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    if (!friend?._id) return;

    let cancelled = false;
    setProfile(null);
    setLoading(true);

    userService
      .getUserProfile(friend._id)
      .then((data) => {
        if (!cancelled) setProfile(data);
      })
      .catch(() => {
        if (!cancelled) toast.error("Could not load friend's profile");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [friend?._id]);

  if (!friend) return null;

  const display = { ...friend, ...profile };
  const statusKey = friend.status || display.status || "offline";
  const statusMeta = STATUS_BADGE[statusKey] || STATUS_BADGE.offline;

  const handleUnfriend = async () => {
    setRemoving(true);
    try {
      await userService.removeFriend(friend._id);
      toast.info(`Removed ${display.name || display.username} from friends`);
      setConfirmUnfriend(false);
      onUnfriend?.(friend._id);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to remove friend");
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto bg-muted/30 p-4 sm:p-6">
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Messages
          </Button>
          <span className="text-xs font-medium text-muted-foreground">
            Contact Info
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
                <Button size="sm" onClick={onClose}>
                  <MessageCircle className="h-4 w-4" />
                  Message
                </Button>
                {onOpenSettings && (
                  <Button variant="outline" size="sm" onClick={onOpenSettings}>
                    <Settings2 className="h-4 w-4" />
                    Chat Settings
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => setConfirmUnfriend(true)}
                >
                  <UserMinus className="h-4 w-4" />
                  Remove Friend
                </Button>
              </div>
            </div>

            <div className="mb-6 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-2xl font-bold tracking-tight text-foreground">
                  {display.name || display.username}
                </h2>
                <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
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
                    <p className="text-sm font-semibold text-foreground mt-0.5">
                      {formatDate(
                        profile?.chatStats?.chatStartedAt || display.createdAt
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {profile?.chatStats?.chatStartedAt ? "Chat Started" : "Joined"}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AlertDialog
        open={confirmUnfriend}
        onOpenChange={(next) => !removing && setConfirmUnfriend(next)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Remove {display.name || display.username}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will remove them from your friends list and close this
              conversation.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              variant="outline"
              disabled={removing}
              onClick={() => setConfirmUnfriend(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={removing}
              onClick={handleUnfriend}
            >
              {removing && <Loader2 className="h-4 w-4 animate-spin" />}
              {removing ? "Removing..." : "Remove Friend"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
