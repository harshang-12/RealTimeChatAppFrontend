import {
  ArrowLeft,
  Bell,
  BellOff,
  Info,
  MessageCircle,
  Pin,
  PinOff,
  Settings2,
} from "lucide-react";
import { cn, getMediaUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/ui/avatar";

const STATUS_LABEL = {
  online: "Online",
  away: "Away",
  busy: "Busy",
  offline: "Offline",
};

export function ConversationHeader({
  friend,
  isTyping,
  activePanel,
  onSelectPanel,
  onTogglePin,
  onToggleMute,
  onBack,
}) {
  const statusText = STATUS_LABEL[friend.status] || `@${friend.username}`;
  const isProfileOpen = activePanel === "profile";
  const isSettingsOpen = activePanel === "settings";

  return (
    <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b bg-card/90 px-3 backdrop-blur-md sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onBack}
          className="lg:hidden"
          aria-label="Back to friends"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>

        <button
          type="button"
          onClick={() => onSelectPanel(isProfileOpen ? "messages" : "profile")}
          className="flex min-w-0 items-center gap-3 rounded-xl py-1 pr-2 text-left transition-colors hover:bg-muted/60 focus:outline-none"
          title="View friend profile"
        >
          <UserAvatar
            src={getMediaUrl(friend.avatar)}
            name={friend.name || friend.username}
            status={friend.status || "offline"}
            size="md"
          />

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-sm font-semibold text-foreground sm:text-base">
                {friend.name || friend.username}
              </h3>
              {friend.isPinned && (
                <Pin className="h-3.5 w-3.5 shrink-0 text-primary" />
              )}
              {friend.isMuted && (
                <BellOff className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              )}
            </div>
            <p className="truncate text-xs text-muted-foreground">
              {isTyping ? (
                <span className="font-medium text-primary">Typing...</span>
              ) : (
                statusText
              )}
            </p>
          </div>
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <Button
          variant={friend.isPinned ? "secondary" : "ghost"}
          size="icon-sm"
          onClick={() => onTogglePin?.(friend)}
          title={friend.isPinned ? "Unpin chat" : "Pin chat"}
          aria-label={friend.isPinned ? "Unpin chat" : "Pin chat"}
          className={cn(
            "rounded-xl",
            friend.isPinned && "bg-primary/10 text-primary hover:bg-primary/15"
          )}
        >
          {friend.isPinned ? (
            <PinOff className="h-4 w-4" />
          ) : (
            <Pin className="h-4 w-4" />
          )}
        </Button>

        <Button
          variant={friend.isMuted ? "secondary" : "ghost"}
          size="icon-sm"
          onClick={() => onToggleMute?.(friend)}
          title={friend.isMuted ? "Unmute chat" : "Mute chat"}
          aria-label={friend.isMuted ? "Unmute chat" : "Mute chat"}
          className={cn(
            "rounded-xl",
            friend.isMuted &&
              "bg-amber-500/10 text-amber-600 hover:bg-amber-500/15 dark:text-amber-400"
          )}
        >
          {friend.isMuted ? (
            <BellOff className="h-4 w-4" />
          ) : (
            <Bell className="h-4 w-4" />
          )}
        </Button>

        <Button
          variant={isSettingsOpen ? "secondary" : "ghost"}
          size="sm"
          onClick={() => onSelectPanel(isSettingsOpen ? "messages" : "settings")}
          aria-label={isSettingsOpen ? "Back to messages" : "Chat settings"}
          className={cn(
            "gap-1.5 rounded-xl",
            isSettingsOpen && "bg-primary/10 text-primary hover:bg-primary/15"
          )}
        >
          <Settings2 className="h-4 w-4" />
          <span className="hidden sm:inline">Settings</span>
        </Button>

        <Button
          variant={isProfileOpen ? "secondary" : "ghost"}
          size="sm"
          onClick={() => onSelectPanel(isProfileOpen ? "messages" : "profile")}
          aria-label={isProfileOpen ? "Back to messages" : "View friend profile"}
          className={cn(
            "gap-1.5 rounded-xl",
            isProfileOpen && "bg-primary/10 text-primary hover:bg-primary/15"
          )}
        >
          {isProfileOpen ? (
            <>
              <MessageCircle className="h-4 w-4" />
              <span className="hidden sm:inline">Messages</span>
            </>
          ) : (
            <>
              <Info className="h-4 w-4" />
              <span className="hidden sm:inline">Profile</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
