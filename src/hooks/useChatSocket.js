import { useEffect, useRef, useCallback } from "react";
import { ENV } from "@/config/env";

export function useChatSocket({ userId, chatId, enabled, handlers }) {
  const wsRef = useRef(null);
  const chatIdRef = useRef(chatId);
  const handlersRef = useRef(handlers);

  useEffect(() => {
    chatIdRef.current = chatId;
  }, [chatId]);

  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  useEffect(() => {
    if (!enabled || !userId) return undefined;

    const socket = new WebSocket(ENV.WS_URL);
    wsRef.current = socket;

    socket.onopen = () => {
      socket.send(JSON.stringify({ type: "authenticate", userId }));
    };

    socket.onmessage = (event) => {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }

      const activeChatId = String(chatIdRef.current || "");
      const eventChatId = data.chatId ? String(data.chatId) : "";
      const h = handlersRef.current;

      if (data.status === "error") {
        h.onError?.(data.error || "Action failed");
        return;
      }

      switch (data.type) {
        case "chat":
          if (activeChatId && eventChatId === activeChatId) {
            h.onChat?.(data.message);
          }
          break;
        case "update_message":
          if (activeChatId && eventChatId === activeChatId) {
            h.onUpdateMessage?.(data.message);
          }
          break;
        case "delete_message":
          if (activeChatId && eventChatId === activeChatId) {
            h.onDeleteMessage?.(data.messageId);
          }
          break;
        case "delete_messages":
          if (activeChatId && eventChatId === activeChatId) {
            h.onDeleteMessages?.(data.messageIds || []);
          }
          break;
        case "forward_success":
          h.onForwardSuccess?.(data);
          break;
        case "typing":
          if (activeChatId && eventChatId === activeChatId && data.senderId !== userId) {
            h.onTyping?.(true);
          }
          break;
        case "stop_typing":
          if (activeChatId && eventChatId === activeChatId && data.senderId !== userId) {
            h.onTyping?.(false);
          }
          break;
        case "user_status":
          h.onUserStatus?.(data);
          break;
        default:
          break;
      }
    };

    return () => {
      socket.close();
      wsRef.current = null;
    };
  }, [enabled, userId]);

  const sendEvent = useCallback((payload) => {
    const socket = wsRef.current;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return false;
    }
    socket.send(JSON.stringify(payload));
    return true;
  }, []);

  return { sendEvent };
}
