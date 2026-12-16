import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { MessageSquareDashed } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { userService } from "@/services/userService";
import { chatService } from "@/services/chatService";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/common/EmptyState";
import { FriendListSidebar } from "@/features/chat/FriendListSidebar";
import { ConversationHeader } from "@/features/chat/ConversationHeader";
import { MessageList } from "@/features/chat/MessageList";
import { FriendProfilePanel } from "@/features/chat/FriendProfilePanel";
import { ChatSettingsPanel } from "@/features/chat/ChatSettingsPanel";

export function ChatPage() {
  const { user, setIsChatSection } = useAuth();
  const location = useLocation();

  const [friends, setFriends] = useState([]);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [isFriendTyping, setIsFriendTyping] = useState(false);
  const [activePanel, setActivePanel] = useState("messages");
  const [activeChatSettings, setActiveChatSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchFriends = useCallback(async () => {
    try {
      const data = await userService.getFriends();
      setFriends(data);
    } catch {
      // Handled gracefully with empty state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFriends();
  }, [fetchFriends, user]);

  // Open friend chat directly when navigated from Discover or Notifications
  useEffect(() => {
    const targetFriendId = location.state?.friendId;
    if (!targetFriendId || friends.length === 0) return;

    const match = friends.find((f) => f._id === targetFriendId);
    if (match) {
      setSelectedFriend(match);
      setActivePanel("messages");
      setActiveChatSettings(null);
      setIsChatSection(true);
    }
  }, [location.state, friends, setIsChatSection]);

  useEffect(() => {
    return () => setIsChatSection(false);
  }, [setIsChatSection]);

  const handleSelectFriend = (friend) => {
    setIsFriendTyping(false);
    setActivePanel("messages");
    setActiveChatSettings(null);
    setSelectedFriend(friend);
    setIsChatSection(true);
  };

  const handleBack = () => {
    setIsFriendTyping(false);
    setActivePanel("messages");
    setActiveChatSettings(null);
    setSelectedFriend(null);
    setIsChatSection(false);
  };

  const handleUserStatusChange = useCallback(({ userId, status, lastSeen }) => {
    setFriends((prev) =>
      prev.map((f) => (f._id === userId ? { ...f, status, lastSeen } : f))
    );
    setSelectedFriend((prev) =>
      prev && prev._id === userId ? { ...prev, status, lastSeen } : prev
    );
  }, []);

  const handleTogglePin = useCallback(async (friend) => {
    const nextPinned = !friend.isPinned;
    try {
      const updated = await chatService.updateChatSettings(friend._id, {
        isPinned: nextPinned,
      });

      setFriends((prev) =>
        prev.map((f) =>
          f._id === friend._id
            ? { ...f, isPinned: updated.isPinned, pinnedAt: updated.pinnedAt }
            : f
        )
      );
      setSelectedFriend((prev) =>
        prev && prev._id === friend._id
          ? {
              ...prev,
              isPinned: updated.isPinned,
              pinnedAt: updated.pinnedAt,
            }
          : prev
      );
      setActiveChatSettings((prev) =>
        prev ? { ...prev, isPinned: updated.isPinned, pinnedAt: updated.pinnedAt } : prev
      );
      toast.success(nextPinned ? "Chat pinned to top" : "Chat unpinned");
    } catch {
      toast.error("Failed to update pin status");
    }
  }, []);

  const handleToggleMute = useCallback(async (friend) => {
    const nextMuted = !friend.isMuted;
    try {
      const updated = await chatService.updateChatSettings(friend._id, {
        isMuted: nextMuted,
      });

      setFriends((prev) =>
        prev.map((f) =>
          f._id === friend._id ? { ...f, isMuted: updated.isMuted } : f
        )
      );
      setSelectedFriend((prev) =>
        prev && prev._id === friend._id
          ? { ...prev, isMuted: updated.isMuted }
          : prev
      );
      setActiveChatSettings((prev) =>
        prev ? { ...prev, isMuted: updated.isMuted } : prev
      );
      toast.info(nextMuted ? "Chat muted" : "Chat unmuted");
    } catch {
      toast.error("Failed to update mute status");
    }
  }, []);

  const handleUnfriendSuccess = (removedId) => {
    setFriends((prev) => prev.filter((f) => f._id !== removedId));
    handleBack();
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-background">
      {/* Friends Panel */}
      <div
        className={cn(
          "h-full w-full shrink-0 border-r lg:w-80",
          selectedFriend ? "hidden lg:block" : "block"
        )}
      >
        <FriendListSidebar
          friends={friends}
          selectedFriend={selectedFriend}
          loading={loading}
          onSelectFriend={handleSelectFriend}
          onTogglePin={handleTogglePin}
          onToggleMute={handleToggleMute}
        />
      </div>

      {/* Active Conversation Panel */}
      <div
        className={cn(
          "h-full min-w-0 flex-1 flex-col",
          selectedFriend ? "flex" : "hidden lg:flex"
        )}
      >
        {selectedFriend ? (
          <>
            <ConversationHeader
              friend={selectedFriend}
              isTyping={isFriendTyping}
              activePanel={activePanel}
              onSelectPanel={setActivePanel}
              onTogglePin={handleTogglePin}
              onToggleMute={handleToggleMute}
              onBack={handleBack}
            />
            <div className="flex min-h-0 flex-1 overflow-hidden">
              <div
                className={cn(
                  "min-h-0 flex-1 flex-col",
                  activePanel !== "messages" ? "hidden" : "flex"
                )}
              >
                <MessageList
                  selectedFriend={selectedFriend}
                  friends={friends}
                  chatSettings={activeChatSettings}
                  onChatSettingsLoaded={setActiveChatSettings}
                  onTypingChange={setIsFriendTyping}
                  onUserStatusChange={handleUserStatusChange}
                />
              </div>

              {activePanel === "profile" && (
                <FriendProfilePanel
                  friend={selectedFriend}
                  onClose={() => setActivePanel("messages")}
                  onOpenSettings={() => setActivePanel("settings")}
                  onUnfriend={handleUnfriendSuccess}
                />
              )}

              {activePanel === "settings" && (
                <ChatSettingsPanel
                  friend={selectedFriend}
                  chatSettings={activeChatSettings}
                  onSettingsUpdated={setActiveChatSettings}
                  onTogglePin={handleTogglePin}
                  onToggleMute={handleToggleMute}
                  onClose={() => setActivePanel("messages")}
                />
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-1 items-center justify-center bg-muted/20 p-6">
            <EmptyState
              icon={MessageSquareDashed}
              title="Select a conversation"
              description="Choose a friend from the left sidebar to read messages, pin or mute chats, or customize settings."
              className="max-w-md border-border/60 bg-card/70"
            />
          </div>
        )}
      </div>
    </div>
  );
}
