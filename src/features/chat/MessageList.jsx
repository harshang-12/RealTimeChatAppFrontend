import { useEffect, useRef, useState, useCallback } from "react";
import { Loader2, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { useChatSocket } from "@/hooks/useChatSocket";
import { chatService } from "@/services/chatService";
import { getMediaUrl } from "@/lib/utils";
import { getChatBackgroundProps } from "@/features/chat/chatBackgrounds";
import { UserAvatar } from "@/components/ui/avatar";
import { TypingIndicator } from "@/components/common/TypingIndicator";
import { SelectionToolbar } from "@/features/chat/SelectionToolbar";
import { MessageBubble } from "@/features/chat/MessageBubble";
import { MessageInputBar } from "@/features/chat/MessageInputBar";
import { DeleteConfirmDialog } from "@/features/chat/DeleteConfirmDialog";
import { ForwardModal } from "@/features/chat/ForwardModal";

export function MessageList({
  selectedFriend,
  friends,
  chatSettings,
  onChatSettingsLoaded,
  onTypingChange,
  onUserStatusChange,
}) {
  const { user } = useAuth();

  const [messages, setMessages] = useState([]);
  const [chatId, setChatId] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [isFriendTyping, setIsFriendTyping] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [scrollCounter, setScrollCounter] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  // Interactive message controls
  const [activeMessageId, setActiveMessageId] = useState(null);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editText, setEditText] = useState("");
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedMessageIds, setSelectedMessageIds] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [forwardMessageIds, setForwardMessageIds] = useState([]);
  const [isForwardOpen, setIsForwardOpen] = useState(false);
  const [isForwarding, setIsForwarding] = useState(false);

  const loadingMoreRef = useRef(false);
  const shouldAutoScrollRef = useRef(true);
  const typingTimeoutRef = useRef(null);
  const chatScrollRef = useRef(null);
  const chatEndRef = useRef(null);

  const isOwnMessage = useCallback(
    (msg) => Boolean(user && (msg.sender === user._id || msg.sender?._id === user._id)),
    [user]
  );

  // WebSocket event handlers
  const { sendEvent } = useChatSocket({
    userId: user?._id,
    chatId,
    enabled: Boolean(selectedFriend && user?._id),
    handlers: {
      onError: (errMsg) => {
        setIsForwarding(false);
        toast.error(errMsg);
      },
      onChat: (msg) => {
        shouldAutoScrollRef.current = true;
        setMessages((prev) => [...prev, msg]);
      },
      onUpdateMessage: (updated) => {
        shouldAutoScrollRef.current = false;
        setMessages((prev) =>
          prev.map((m) =>
            m._id === updated._id
              ? {
                  ...m,
                  content: updated.content,
                  messageType: updated.messageType ?? m.messageType,
                  fileType: updated.fileType ?? m.fileType,
                  updatedAt: updated.updatedAt || new Date().toISOString(),
                  isEdited: true,
                }
              : m
          )
        );
        setEditingMessageId((prevId) => {
          if (prevId === updated._id) {
            setEditText("");
            return null;
          }
          return prevId;
        });
      },
      onDeleteMessage: (deletedId) => {
        shouldAutoScrollRef.current = false;
        setMessages((prev) => prev.filter((m) => m._id !== deletedId));
        setSelectedMessageIds((prev) => prev.filter((id) => id !== deletedId));
        setEditingMessageId((prevId) => {
          if (prevId === deletedId) {
            setEditText("");
            return null;
          }
          return prevId;
        });
      },
      onDeleteMessages: (deletedIds) => {
        shouldAutoScrollRef.current = false;
        const deletedSet = new Set(deletedIds);
        setMessages((prev) => prev.filter((m) => !deletedSet.has(m._id)));
        setSelectedMessageIds((prev) => prev.filter((id) => !deletedSet.has(id)));
        setIsSelectionMode(false);
        setEditingMessageId((prevId) => {
          if (deletedSet.has(prevId)) {
            setEditText("");
            return null;
          }
          return prevId;
        });
      },
      onForwardSuccess: (data) => {
        setIsForwarding(false);
        setIsForwardOpen(false);
        setForwardMessageIds([]);
        setIsSelectionMode(false);
        setSelectedMessageIds([]);
        toast.success(
          `Forwarded ${data.count} message${data.count > 1 ? "s" : ""} to ${
            data.targetCount
          } friend${data.targetCount > 1 ? "s" : ""}`
        );
      },
      onTyping: (typing) => {
        setIsFriendTyping(typing);
        onTypingChange?.(typing);
      },
      onUserStatus: (payload) => {
        onUserStatusChange?.(payload);
      },
    },
  });

  // Auto-scroll when new messages arrive or typing starts
  useEffect(() => {
    if (shouldAutoScrollRef.current || isFriendTyping) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [scrollCounter, messages, isFriendTyping]);

  const effectiveAutoDelete =
    chatSettings?.autoDeleteAfter ||
    user?.chatSettings?.autoDeleteAfter ||
    "never";

  // Keep latest autoDelete setting in a ref for unmount cleanup
  const effectiveAutoDeleteRef = useRef(effectiveAutoDelete);
  useEffect(() => {
    effectiveAutoDeleteRef.current = effectiveAutoDelete;
  }, [effectiveAutoDelete]);
  // Load initial conversation messages when friend changes
  useEffect(() => {
    if (!selectedFriend) return;

    let cancelled = false;
    setPage(1);
    setHasMore(true);
    setIsInitialLoading(true);
    setIsFriendTyping(false);
    onTypingChange?.(false);
    setActiveMessageId(null);
    setEditingMessageId(null);
    setEditText("");
    setIsSelectionMode(false);
    setSelectedMessageIds([]);
    setDeleteTarget(null);
    setIsForwardOpen(false);
    setForwardMessageIds([]);
    setIsForwarding(false);
    shouldAutoScrollRef.current = true;

    const loadInitial = async () => {
      try {
        const data = await chatService.getMessages(selectedFriend._id, 1, 20);
        if (cancelled) return;
        setChatId(data.chatId);
        setMessages(data.messages);
        setHasMore(data.messages.length === 20);
        if (data.chatSettings) {
          onChatSettingsLoaded?.(data.chatSettings);
        }
      } catch {
        if (!cancelled) {
          toast.error("Failed to load messages");
        }
      } finally {
        if (!cancelled) {
          setIsInitialLoading(false);
        }
      }
    };

    loadInitial();
    return () => {
      cancelled = true;
      if (effectiveAutoDeleteRef.current === "immediately") {
        chatService.flushImmediate(selectedFriend._id).catch(() => {});
      }
    };
  }, [selectedFriend, onTypingChange, onChatSettingsLoaded]);

  // Pagination: load older messages when scrolled near top
  const loadMoreMessages = async () => {
    if (!hasMore || loadingMoreRef.current) return;

    loadingMoreRef.current = true;
    setIsLoadingMore(true);
    shouldAutoScrollRef.current = false;

    const prevHeight = chatScrollRef.current?.scrollHeight ?? 0;

    try {
      const nextPage = page + 1;
      const data = await chatService.getMessages(selectedFriend._id, nextPage, 20);
      if (data.messages.length < 20) setHasMore(false);

      setMessages((prev) => [...data.messages, ...prev]);
      setPage(nextPage);

      setTimeout(() => {
        if (chatScrollRef.current) {
          chatScrollRef.current.scrollTop =
            chatScrollRef.current.scrollHeight - prevHeight;
        }
      }, 60);
    } catch {
      toast.error("Failed to load older messages");
    } finally {
      loadingMoreRef.current = false;
      setIsLoadingMore(false);
    }
  };

  const handleScroll = () => {
    if (chatScrollRef.current && chatScrollRef.current.scrollTop < 20) {
      loadMoreMessages();
    }
  };

  // Send text or media message
  const handleSend = (type = "text", fileData = null) => {
    const content = type === "text" ? newMessage.trim() : fileData?.url;
    if (!content) return;

    shouldAutoScrollRef.current = true;
    const ok = sendEvent({
      type: "chat",
      chatId,
      senderId: user._id,
      content,
      messageType: type,
      fileType: fileData?.fileType,
    });

    if (!ok) {
      toast.error("Connection lost. Please wait and try again.");
      return;
    }

    if (type === "text") {
      setNewMessage("");
    }
    sendEvent({ type: "stop_typing", chatId, senderId: user._id });
    setScrollCounter((c) => c + 1);
  };

  const handleInputChange = (val) => {
    setNewMessage(val);
    if (!chatId || !user?._id) return;
    sendEvent({ type: "typing", chatId, senderId: user._id });
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      sendEvent({ type: "stop_typing", chatId, senderId: user._id });
    }, 1200);
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const data = await chatService.uploadAttachment(file);
      const fileType = file.type.startsWith("image/")
        ? "image"
        : file.type.startsWith("video/")
        ? "video"
        : "document";
      handleSend(fileType, { url: data.fileUrl, fileType });
    } catch {
      toast.error("Failed to upload file");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  // Selection helpers
  const allMessageIds = messages.filter((m) => m._id).map((m) => m._id);
  const allSelected =
    allMessageIds.length > 0 &&
    allMessageIds.every((id) => selectedMessageIds.includes(id));

  const startSelectionWith = (messageId) => {
    if (!messageId) return;
    setEditingMessageId(null);
    setEditText("");
    setActiveMessageId(null);
    setIsSelectionMode(true);
    setSelectedMessageIds((prev) =>
      prev.includes(messageId) ? prev : [...prev, messageId]
    );
  };

  const toggleSelectMessage = (messageId) => {
    setSelectedMessageIds((prev) =>
      prev.includes(messageId)
        ? prev.filter((id) => id !== messageId)
        : [...prev, messageId]
    );
  };

  const toggleSelectAll = () => {
    setSelectedMessageIds(allSelected ? [] : allMessageIds);
  };

  // Edit helpers
  const startEdit = (msg) => {
    setActiveMessageId(null);
    setEditingMessageId(msg._id);
    setEditText(msg.content || "");
  };

  const cancelEdit = () => {
    setEditingMessageId(null);
    setEditText("");
  };

  const saveEdit = (msg) => {
    const trimmed = editText.trim();
    if (!trimmed) {
      toast.warning("Message cannot be empty");
      return;
    }
    if (trimmed === msg.content) {
      cancelEdit();
      return;
    }

    const ok = sendEvent({
      type: "update_message",
      messageId: msg._id,
      content: trimmed,
    });
    if (!ok) {
      toast.error("Connection lost. Please try again.");
      return;
    }
    cancelEdit();
  };

  // Delete helpers
  const confirmDelete = (deleteFor) => {
    if (!deleteTarget) return;
    const ok =
      deleteTarget.mode === "single"
        ? sendEvent({
            type: "delete_message",
            messageId: deleteTarget.messageId,
            deleteFor,
          })
        : sendEvent({
            type: "delete_messages",
            messageIds: deleteTarget.messageIds,
            deleteFor,
          });

    if (!ok) {
      toast.error("Connection lost. Please try again.");
      return;
    }
    setDeleteTarget(null);
  };

  // Forward helpers
  const openForwardModal = (ids) => {
    const valid = (ids || []).filter(Boolean);
    if (valid.length === 0) return;
    setActiveMessageId(null);
    setForwardMessageIds(valid);
    setIsForwardOpen(true);
  };

  const confirmForward = (targetFriendIds) => {
    setIsForwarding(true);
    const ok = sendEvent({
      type: "forward_messages",
      messageIds: forwardMessageIds,
      targetFriendIds,
    });
    if (!ok) {
      setIsForwarding(false);
      toast.error("Connection lost. Please try again.");
    }
  };

  const activeBgValue =
    chatSettings?.chatBackground !== undefined
      ? chatSettings.chatBackground
      : user?.chatSettings?.chatBackground;
  const chatBgProps = getChatBackgroundProps(activeBgValue);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {isSelectionMode && (
        <SelectionToolbar
          selectedCount={selectedMessageIds.length}
          allSelected={allSelected}
          totalCount={allMessageIds.length}
          onToggleSelectAll={toggleSelectAll}
          onForwardSelected={() => openForwardModal(selectedMessageIds)}
          onDeleteSelected={() =>
            setDeleteTarget({ mode: "bulk", messageIds: selectedMessageIds })
          }
          onCancel={() => {
            setIsSelectionMode(false);
            setSelectedMessageIds([]);
          }}
        />
      )}

      {/* Message Canvas */}
      <div
        ref={chatScrollRef}
        onScroll={handleScroll}
        style={chatBgProps.style}
        className="flex-1 space-y-2.5 overflow-y-auto bg-muted/30 p-3 sm:p-5"
      >
        {isLoadingMore && (
          <div className="flex justify-center py-2">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        )}

        {isInitialLoading ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <MessageSquare className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-foreground">
              Say hello to {selectedFriend.name || selectedFriend.username}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Send your first message to start the conversation.
            </p>
          </div>
        ) : (
          messages.map((msg, index) => (
            <MessageBubble
              key={msg._id || index}
              message={msg}
              friend={selectedFriend}
              isSent={isOwnMessage(msg)}
              isSelected={Boolean(msg._id && selectedMessageIds.includes(msg._id))}
              isEditing={Boolean(msg._id && editingMessageId === msg._id)}
              isActive={activeMessageId === msg._id}
              isSelectionMode={isSelectionMode}
              editText={editText}
              onEditTextChange={setEditText}
              onToggleActive={(id) =>
                setActiveMessageId((prev) => (prev === id ? null : id))
              }
              onToggleSelect={toggleSelectMessage}
              onStartSelection={startSelectionWith}
              onStartEdit={startEdit}
              onSaveEdit={saveEdit}
              onCancelEdit={cancelEdit}
              onForward={openForwardModal}
              onDelete={(id) => setDeleteTarget({ mode: "single", messageId: id })}
            />
          ))
        )}

        {isFriendTyping && (
          <div className="flex items-end gap-2 pt-1">
            <UserAvatar
              src={getMediaUrl(selectedFriend.avatar)}
              name={selectedFriend.name || selectedFriend.username}
              size="xs"
            />
            <TypingIndicator />
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      <MessageInputBar
        value={newMessage}
        uploading={isUploading}
        onChange={handleInputChange}
        onSend={() => handleSend("text")}
        onFileSelect={handleFileSelect}
      />

      <DeleteConfirmDialog
        deleteTarget={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      <ForwardModal
        open={isForwardOpen}
        friends={friends}
        messageIds={forwardMessageIds}
        messages={messages}
        isForwarding={isForwarding}
        onClose={() => {
          setIsForwardOpen(false);
          setForwardMessageIds([]);
        }}
        onConfirm={confirmForward}
      />
    </div>
  );
}
