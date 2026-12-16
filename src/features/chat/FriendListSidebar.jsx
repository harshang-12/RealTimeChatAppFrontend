import { useMemo, useState } from "react";
import { Bell, BellOff, Pin, PinOff, Search, Users } from "lucide-react";
import { cn, getMediaUrl } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { UserAvatar } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";

export function FriendListSidebar({
  friends,
  selectedFriend,
  loading,
  onSelectFriend,
  onTogglePin,
  onToggleMute,
}) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredFriends = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const matched = query
      ? friends.filter(
          (f) =>
            f.username?.toLowerCase().includes(query) ||
            f.name?.toLowerCase().includes(query)
        )
      : [...friends];

    return [...matched].sort((a, b) => {
      if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
        return a.isPinned ? -1 : 1;
      }
      if (a.isPinned && b.isPinned) {
        const pa = a.pinnedAt ? new Date(a.pinnedAt).getTime() : 0;
        const pb = b.pinnedAt ? new Date(b.pinnedAt).getTime() : 0;
        if (pa !== pb) return pb - pa;
      }
      const ua = a.chatUpdatedAt ? new Date(a.chatUpdatedAt).getTime() : 0;
      const ub = b.chatUpdatedAt ? new Date(b.chatUpdatedAt).getTime() : 0;
      return ub - ua;
    });
  }, [friends, searchTerm]);

  return (
    <div className="flex h-full flex-col bg-card">
      <div className="border-b px-4 py-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight text-foreground">
            Messages
          </h2>
          {!loading && (
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
              {friends.length}
            </span>
          )}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search conversations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-9 bg-muted/50 pl-9"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {loading ? (
          <div className="space-y-2 p-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-3 rounded-xl p-2">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredFriends.length > 0 ? (
          <div className="space-y-1">
            {filteredFriends.map((friend) => {
              const isSelected = selectedFriend?._id === friend._id;
              return (
                <div
                  key={friend._id}
                  onClick={() => onSelectFriend(friend)}
                  className={cn(
                    "group flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all",
                    isSelected
                      ? "bg-primary/10 text-foreground ring-1 ring-primary/25"
                      : "text-foreground hover:bg-muted/70"
                  )}
                >
                  <UserAvatar
                    src={getMediaUrl(friend.avatar)}
                    name={friend.name || friend.username}
                    status={friend.status || "offline"}
                    size="md"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-semibold">
                        {friend.name || friend.username}
                      </p>
                      {friend.isPinned && (
                        <Pin className="h-3 w-3 shrink-0 text-primary" />
                      )}
                      {friend.isMuted && (
                        <BellOff className="h-3 w-3 shrink-0 text-muted-foreground" />
                      )}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      @{friend.username}
                    </p>
                  </div>

                  {/* Quick Hover Pin & Mute Buttons */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
                  >
                    <button
                      type="button"
                      onClick={() => onTogglePin?.(friend)}
                      title={friend.isPinned ? "Unpin chat" : "Pin chat"}
                      aria-label={friend.isPinned ? "Unpin chat" : "Pin chat"}
                      className={cn(
                        "rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground",
                        friend.isPinned && "text-primary"
                      )}
                    >
                      {friend.isPinned ? (
                        <PinOff className="h-3.5 w-3.5" />
                      ) : (
                        <Pin className="h-3.5 w-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleMute?.(friend)}
                      title={friend.isMuted ? "Unmute chat" : "Mute chat"}
                      aria-label={friend.isMuted ? "Unmute chat" : "Mute chat"}
                      className={cn(
                        "rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-background hover:text-foreground",
                        friend.isMuted && "text-amber-500"
                      )}
                    >
                      {friend.isMuted ? (
                        <Bell className="h-3.5 w-3.5" />
                      ) : (
                        <BellOff className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-muted-foreground">
              <Users className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-foreground">
              No friends found
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {searchTerm
                ? "Try a different search term."
                : "Visit Discover to add friends and start chatting."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
