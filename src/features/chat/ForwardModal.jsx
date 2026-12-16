import { useMemo, useState } from "react";
import { CornerUpRight, Loader2, Search } from "lucide-react";
import { cn, getMediaUrl } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { UserAvatar } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function getPreviewLabel(message) {
  if (!message) return "";
  if (message.messageType === "image") return "Photo message";
  if (message.messageType === "video") return "Video message";
  if (message.messageType === "document") return "Document attachment";
  return message.content || "";
}

export function ForwardModal({
  open,
  friends,
  messageIds,
  messages,
  isForwarding,
  onClose,
  onConfirm,
}) {
  const [search, setSearch] = useState("");
  const [selectedFriends, setSelectedFriends] = useState([]);

  const filteredFriends = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return friends;
    return friends.filter(
      (f) =>
        f.username?.toLowerCase().includes(query) ||
        f.name?.toLowerCase().includes(query)
    );
  }, [friends, search]);

  const singleMessage =
    messageIds.length === 1
      ? messages.find((m) => m._id === messageIds[0])
      : null;

  const toggleFriend = (friendId) => {
    setSelectedFriends((prev) =>
      prev.includes(friendId)
        ? prev.filter((id) => id !== friendId)
        : [...prev, friendId]
    );
  };

  const handleOpenChange = (nextOpen) => {
    if (!nextOpen && !isForwarding) {
      setSearch("");
      setSelectedFriends([]);
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            Forward{" "}
            {messageIds.length > 1
              ? `${messageIds.length} Messages`
              : "Message"}
          </DialogTitle>
          <DialogDescription>
            Choose one or more friends to forward to
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border bg-muted/40 px-3 py-2.5 text-sm text-foreground">
          {singleMessage ? (
            <p className="line-clamp-2 text-muted-foreground">
              {getPreviewLabel(singleMessage)}
            </p>
          ) : (
            <p className="font-medium text-foreground">
              {messageIds.length} messages selected to forward
            </p>
          )}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search friends..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9 pl-9"
          />
        </div>

        <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
          {filteredFriends.length > 0 ? (
            filteredFriends.map((friend) => {
              const checked = selectedFriends.includes(friend._id);
              return (
                <div
                  key={friend._id}
                  onClick={() => toggleFriend(friend._id)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 transition-colors",
                    checked
                      ? "border-primary/40 bg-primary/10"
                      : "border-transparent bg-muted/40 hover:bg-muted"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <UserAvatar
                      src={getMediaUrl(friend.avatar)}
                      name={friend.name || friend.username}
                      status={friend.status || "offline"}
                      size="sm"
                    />
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {friend.name || friend.username}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        @{friend.username}
                      </p>
                    </div>
                  </div>
                  <div onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleFriend(friend._id)}
                      aria-label={`Forward to ${friend.username}`}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No friends found
            </p>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isForwarding}
            onClick={() => handleOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={selectedFriends.length === 0 || isForwarding}
            onClick={() => onConfirm(selectedFriends)}
          >
            {isForwarding ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CornerUpRight className="h-4 w-4" />
            )}
            Forward
            {selectedFriends.length > 0 ? ` (${selectedFriends.length})` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
