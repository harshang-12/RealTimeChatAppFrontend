import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Check,
  CheckCheck,
  Loader2,
  MessageCircle,
  Trash2,
  User,
  UserCheck,
  UserPlus,
  Wifi,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { notificationService } from "@/services/notificationService";
import { userService } from "@/services/userService";
import { cn, getMediaUrl } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/common/EmptyState";
import { UserProfileView } from "@/features/profile/UserProfileView";

const FILTER_TABS = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "friend_request", label: "Requests" },
  { id: "user_online", label: "Online" },
  { id: "new_message", label: "Messages" },
];

const TYPE_META = {
  friend_request: {
    icon: UserPlus,
    iconBg: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    label: "Friend Request",
  },
  request_accepted: {
    icon: UserCheck,
    iconBg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    label: "Accepted",
  },
  user_online: {
    icon: Wifi,
    iconBg: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    label: "Online Now",
  },
  new_message: {
    icon: MessageCircle,
    iconBg: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
    label: "Message",
  },
};

function formatTimeAgo(dateStr) {
  if (!dateStr) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const { setUnreadNotifications, latestNotification } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState(null);
  const [viewingActor, setViewingActor] = useState(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const data = await notificationService.getNotifications({ filter, limit: 30 });
      setNotifications(data.notifications || []);
      if (typeof data.unreadCount === "number") {
        setUnreadNotifications(data.unreadCount);
      }
    } catch {
      toast.error("Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, [filter, setUnreadNotifications]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Refresh list smoothly when a new real-time notification arrives
  useEffect(() => {
    if (!latestNotification) return;
    loadNotifications();
  }, [latestNotification, loadNotifications]);

  const handleMarkRead = async (notif) => {
    if (notif.isRead) return;
    try {
      await notificationService.markAsRead(notif._id);
      setNotifications((prev) =>
        prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n))
      );
      setUnreadNotifications((c) => Math.max(0, c - 1));
    } catch {
      toast.error("Failed to mark as read");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadNotifications(0);
      toast.success("All notifications marked as read");
    } catch {
      toast.error("Failed to mark all as read");
    }
  };

  const handleClearAll = async () => {
    try {
      await notificationService.clearAll();
      setNotifications([]);
      setUnreadNotifications(0);
      toast.info("All notifications cleared");
    } catch {
      toast.error("Failed to clear notifications");
    }
  };

  const handleDeleteOne = async (notif) => {
    try {
      await notificationService.deleteNotification(notif._id);
      setNotifications((prev) => prev.filter((n) => n._id !== notif._id));
      if (!notif.isRead) {
        setUnreadNotifications((c) => Math.max(0, c - 1));
      }
    } catch {
      toast.error("Failed to delete notification");
    }
  };

  const handleFriendRequestAction = async (notif, action) => {
    setActingId(notif._id);
    try {
      const senderId = notif.actor?._id;
      if (action === "accept") {
        await userService.acceptFriendRequest(senderId);
        toast.success("Friend request accepted!");
      } else {
        await userService.declineFriendRequest(senderId);
        toast.info("Friend request declined");
      }

      setNotifications((prev) =>
        prev.map((n) =>
          n._id === notif._id
            ? {
                ...n,
                isRead: true,
                actionStatus: action === "accept" ? "accepted" : "declined",
              }
            : n
        )
      );
      if (!notif.isRead) {
        setUnreadNotifications((c) => Math.max(0, c - 1));
      }
    } catch (err) {
      toast.error(err.response?.data?.message || `Failed to ${action} request`);
    } finally {
      setActingId(null);
    }
  };

  const handleOpenChat = async (notif) => {
    if (!notif.isRead) {
      await handleMarkRead(notif);
    }
    navigate("/app/chat", { state: { friendId: notif.actor?._id } });
  };

  if (viewingActor) {
    return (
      <div className="p-4 sm:p-8">
        <UserProfileView
          userId={viewingActor._id}
          initialUser={viewingActor}
          backLabel="Back to Notifications"
          onBack={() => setViewingActor(null)}
          onOpenChat={(friendId) =>
            navigate("/app/chat", { state: { friendId } })
          }
          onRelationChange={loadNotifications}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl p-4 sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Notifications
          </h1>
          <p className="text-sm text-muted-foreground">
            Friend requests, acceptances, missed messages, and when friends come online
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={notifications.every((n) => n.isRead)}
            onClick={handleMarkAllRead}
          >
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={notifications.length === 0}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={handleClearAll}
          >
            <Trash2 className="h-4 w-4" />
            Clear all
          </Button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mb-6 flex flex-wrap gap-1.5 rounded-xl border bg-card p-1 w-fit">
        {FILTER_TABS.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="You're all caught up"
          description="Friend requests, accepted invites, new messages, and online alerts will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((notif) => {
            const meta = TYPE_META[notif.type] || TYPE_META.new_message;
            const TypeIcon = meta.icon;
            const actor = notif.actor;
            const isBusy = actingId === notif._id;

            return (
              <div
                key={notif._id}
                onClick={() => handleMarkRead(notif)}
                className={cn(
                  "flex flex-col justify-between gap-4 rounded-2xl border p-4 shadow-sm transition-all sm:flex-row sm:items-center",
                  notif.isRead
                    ? "bg-card"
                    : "border-primary/30 bg-primary/[0.04] ring-1 ring-primary/10"
                )}
              >
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setViewingActor(actor);
                    }}
                    className="relative shrink-0 rounded-full focus:outline-none"
                    title="View profile"
                  >
                    <UserAvatar
                      src={getMediaUrl(actor?.avatar)}
                      name={actor?.name || actor?.username}
                      status={actor?.status || "offline"}
                      size="lg"
                    />
                  </button>

                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium",
                          meta.iconBg
                        )}
                      >
                        <TypeIcon className="h-3 w-3" />
                        {meta.label}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatTimeAgo(notif.updatedAt || notif.createdAt)}
                      </span>
                      {!notif.isRead && (
                        <span className="h-2 w-2 rounded-full bg-primary" />
                      )}
                    </div>

                    <p className="text-sm font-semibold text-foreground">
                      {notif.title}
                    </p>
                    <p className="text-xs text-muted-foreground">{notif.message}</p>
                  </div>
                </div>

                <div
                  className="flex flex-wrap items-center gap-2 self-end sm:self-center shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {notif.type === "friend_request" &&
                    notif.actionStatus === "pending" && (
                      <>
                        <Button
                          size="xs"
                          disabled={isBusy}
                          onClick={() => handleFriendRequestAction(notif, "accept")}
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          Accept
                        </Button>
                        <Button
                          size="xs"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => handleFriendRequestAction(notif, "decline")}
                        >
                          <X className="h-3.5 w-3.5" />
                          Decline
                        </Button>
                      </>
                    )}

                  {notif.type === "friend_request" &&
                    notif.actionStatus === "accepted" && (
                      <Badge variant="success">Accepted</Badge>
                    )}

                  {notif.type === "friend_request" &&
                    notif.actionStatus === "declined" && (
                      <Badge variant="secondary">Declined</Badge>
                    )}

                  {(notif.type === "request_accepted" ||
                    notif.type === "user_online" ||
                    notif.type === "new_message") && (
                    <Button
                      size="xs"
                      onClick={() => handleOpenChat(notif)}
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      Message
                    </Button>
                  )}

                  <Button
                    size="xs"
                    variant="outline"
                    onClick={() => setViewingActor(actor)}
                  >
                    <User className="h-3.5 w-3.5" />
                    Profile
                  </Button>

                  <Button
                    size="icon-sm"
                    variant="ghost"
                    onClick={() => handleDeleteOne(notif)}
                    aria-label="Dismiss notification"
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
