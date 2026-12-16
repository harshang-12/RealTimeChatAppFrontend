import { useEffect, useState, useCallback, useRef } from "react";
import { NavLink, Route, Routes, Navigate, useLocation, useNavigate } from "react-router-dom";
import {
  MessageCircle,
  Bell,
  Compass,
  UserCircle2,
  LogOut,
  Sun,
  Moon,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { ENV } from "@/config/env";
import { useAuth } from "@/hooks/useAuth";
import { authService } from "@/services/authService";
import { userService } from "@/services/userService";
import { notificationService } from "@/services/notificationService";
import { cn, getMediaUrl } from "@/lib/utils";
import { AppLogo } from "@/components/common/AppLogo";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/ui/avatar";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ChatPage } from "@/features/chat/ChatPage";
import { NotificationsPage } from "@/features/notifications/NotificationsPage";
import { DiscoverPeoplePage } from "@/features/requests/DiscoverPeoplePage";
import { ProfilePage } from "@/features/profile/ProfilePage";

const NAV_ITEMS = [
  { to: "/app/chat", icon: MessageCircle, label: "Messages" },
  { to: "/app/notifications", icon: Bell, label: "Notifications", hasBadge: true },
  { to: "/app/request-sender", icon: Compass, label: "Discover" },
  { to: "/app/user-profile", icon: UserCircle2, label: "Profile" },
];

export function AppLayout() {
  const {
    user,
    setUser,
    token,
    isChatSection,
    unreadNotifications,
    setUnreadNotifications,
    setLatestNotification,
    theme,
    toggleTheme,
    clearSession,
  } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const pathnameRef = useRef(location.pathname);
  useEffect(() => {
    pathnameRef.current = location.pathname;
  }, [location.pathname]);

  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const fetchCurrentUser = useCallback(async () => {
    if (!token) {
      clearSession();
      navigate("/login", { replace: true });
      return;
    }

    try {
      const userData = await userService.getMe();
      setUser(userData);
    } catch {
      clearSession();
      navigate("/login", { replace: true });
    }
  }, [token, setUser, clearSession, navigate]);

  const syncUnreadNotifications = useCallback(async () => {
    if (!token) return;
    try {
      const count = await notificationService.getUnreadCount();
      setUnreadNotifications(count);
    } catch {
      // Non-critical unread badge sync
    }
  }, [token, setUnreadNotifications]);

  useEffect(() => {
    fetchCurrentUser();
    syncUnreadNotifications();
  }, [fetchCurrentUser, syncUnreadNotifications, location.key]);

  // Global app-level WebSocket listener for real-time notifications & online presence
  useEffect(() => {
    if (!user?._id) return undefined;

    const socket = new WebSocket(ENV.WS_URL);

    socket.onopen = () => {
      socket.send(JSON.stringify({ type: "authenticate", userId: user._id }));
    };

    socket.onmessage = (event) => {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }

      if (data.type === "notification" && data.notification) {
        setLatestNotification(data.notification);
        syncUnreadNotifications();

        const n = data.notification;
        toast(n.title, {
          description: n.message,
          action:
            n.type === "request_accepted" ||
            n.type === "user_online" ||
            n.type === "new_message"
              ? {
                  label: "Message",
                  onClick: () =>
                    navigate("/app/chat", {
                      state: { friendId: n.actor?._id },
                    }),
                }
              : {
                  label: "View",
                  onClick: () => navigate("/app/notifications"),
                },
        });
      } else if (data.type === "notification_removed") {
        syncUnreadNotifications();
      } else if (
        data.type === "message_alert" &&
        !pathnameRef.current.startsWith("/app/chat")
      ) {
        toast(`New message from ${data.senderName}`, {
          description: data.preview,
          action: {
            label: "Open Chat",
            onClick: () =>
              navigate("/app/chat", { state: { friendId: data.senderId } }),
          },
        });
      }
    };

    return () => socket.close();
  }, [user?._id, navigate, setLatestNotification, syncUnreadNotifications]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await authService.logout();
    } catch {
      toast.warning("Signed out locally (server unreachable)");
    } finally {
      setIsLoggingOut(false);
      setIsLogoutOpen(false);
      clearSession();
      navigate("/login", { replace: true });
    }
  };

  const isChatHome = location.pathname.startsWith("/app/chat");

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-background md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r bg-card/90 backdrop-blur-md md:flex">
        <div className="flex items-center justify-between border-b px-4 py-4">
          <AppLogo />
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="rounded-xl text-muted-foreground hover:text-foreground"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </Button>
        </div>

        <nav className="flex-1 space-y-1.5 p-3">
          {NAV_ITEMS.map(({ to, icon: Icon, label, hasBadge }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                  </span>
                  {hasBadge && unreadNotifications > 0 && (
                    <span
                      className={cn(
                        "inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-none",
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-primary text-primary-foreground"
                      )}
                    >
                      {unreadNotifications > 99 ? "99+" : unreadNotifications}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t p-3 space-y-2.5">
          <div
            onClick={() => navigate("/app/user-profile")}
            className="flex cursor-pointer items-center gap-3 rounded-xl bg-muted/50 p-2.5 transition-colors hover:bg-muted"
          >
            <UserAvatar
              src={getMediaUrl(user?.avatar)}
              name={user?.name || user?.username}
              status={user?.status || "online"}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {user?.name || user?.username || "Loading..."}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                @{user?.username || "user"}
              </p>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start gap-2 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setIsLogoutOpen(true)}
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </Button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      {!isChatSection && (
        <header className="flex h-14 shrink-0 items-center justify-between border-b bg-card/90 px-4 backdrop-blur-md md:hidden">
          <div className="flex items-center gap-2">
            {!isChatHome && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => navigate("/app/chat")}
                aria-label="Back to messages"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <AppLogo />
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleTheme}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </Button>
            <button
              type="button"
              onClick={() => navigate("/app/user-profile")}
              className="rounded-full focus:outline-none focus:ring-2 focus:ring-ring"
              aria-label="Open profile"
            >
              <UserAvatar
                src={getMediaUrl(user?.avatar)}
                name={user?.name || user?.username}
                status={user?.status || "online"}
                size="sm"
              />
            </button>
          </div>
        </header>
      )}

      {/* Main Route Content */}
      <main className="min-h-0 flex-1 overflow-y-auto">
        <Routes>
          <Route path="chat" element={<ChatPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route
            path="request-receiver"
            element={<Navigate to="/app/notifications" replace />}
          />
          <Route path="request-sender" element={<DiscoverPeoplePage />} />
          <Route path="user-profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/app/chat" replace />} />
        </Routes>
      </main>

      {/* Mobile Bottom Navigation */}
      {!isChatSection && (
        <nav className="grid shrink-0 grid-cols-4 border-t bg-card/95 px-2 py-1.5 backdrop-blur-md md:hidden">
          {NAV_ITEMS.map(({ to, icon: Icon, label, hasBadge }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  "relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )
              }
            >
              <div className="relative">
                <Icon className="h-4 w-4" />
                {hasBadge && unreadNotifications > 0 && (
                  <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                )}
              </div>
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      )}

      {/* Sign Out Confirmation */}
      <AlertDialog
        open={isLogoutOpen}
        onOpenChange={(open) => !isLoggingOut && setIsLogoutOpen(open)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Sign out of PulseChat?</AlertDialogTitle>
            <AlertDialogDescription>
              You will need to sign back in to access your conversations.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsLogoutOpen(false)}
              disabled={isLoggingOut}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut && <Loader2 className="h-4 w-4 animate-spin" />}
              {isLoggingOut ? "Signing out..." : "Sign out"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
