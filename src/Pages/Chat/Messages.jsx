import React, { useState, useEffect, useRef } from "react";
import {
  Box,
  Flex,
  Input,
  IconButton,
  Button,
  VStack,
  Text,
  HStack,
  useColorModeValue,
  Avatar,
  Spinner,
  Checkbox,
  Badge,
  AlertDialog,
  AlertDialogBody,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogOverlay,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  useToast,
} from "@chakra-ui/react";
import {
  ArrowForwardIcon,
  AttachmentIcon,
  EditIcon,
  DeleteIcon,
  CheckIcon,
  CloseIcon,
} from "@chakra-ui/icons";
import { FiCheckSquare, FiCornerUpRight } from "react-icons/fi";
import { useUser } from "../../Components/Context/UserContext";
import axios from "axios";
import TypingIndicator from "../../Components/TypingIndicator";

const Messages = ({ selectedFriend, friends = [] }) => {
  const { user, token } = useUser();
  const toast = useToast();

  const [messages, setMessages] = useState([]);
  const [chatId, setChatId] = useState("");
  const [newMessage, setNewMessage] = useState("");
  const [isFriendTyping, setIsFriendTyping] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [counter, setCounter] = useState(0);

  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const loadingRef = useRef(false);
  const shouldAutoScrollRef = useRef(true);

  // Message hover / edit / delete / selection / forward states
  const [activeMessageId, setActiveMessageId] = useState(null);
  const [editingMessageId, setEditingMessageId] = useState(null);
  const [editText, setEditText] = useState("");
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedMessageIds, setSelectedMessageIds] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [forwardMessageIds, setForwardMessageIds] = useState([]);
  const [isForwardOpen, setIsForwardOpen] = useState(false);
  const [forwardTargetIds, setForwardTargetIds] = useState([]);
  const [forwardSearch, setForwardSearch] = useState("");
  const [isForwarding, setIsForwarding] = useState(false);

  const ws = useRef(null);
  const typingTimeout = useRef(null);
  const cancelDeleteRef = useRef(null);

  const apiUrl = import.meta.env.VITE_API_URL;
  const chatEndRef = useRef(null);
  const chatScrollRef = useRef(null);
  const fileInputRef = useRef(null);

  const bgSent = useColorModeValue("blue.500", "blue.400");
  const bgReceived = useColorModeValue("brand.100", "brand.700");
  const textSent = useColorModeValue("white", "gray.100");
  const textReceived = useColorModeValue("brand.800", "gray.100");

  const isOwnMessage = (msg) =>
    Boolean(user && (msg.sender === user._id || msg.sender?._id === user._id));

  const isMessageEdited = (msg) => {
    if (msg.isEdited) return true;
    if (!msg.updatedAt || !msg.createdAt) return false;
    return new Date(msg.updatedAt).getTime() - new Date(msg.createdAt).getTime() > 1000;
  };

  useEffect(() => {
    if (shouldAutoScrollRef.current || isFriendTyping) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [counter, messages, isFriendTyping]);

  // Initialize WebSocket
  useEffect(() => {
    if (!selectedFriend || !user) return;

    const socket = new WebSocket(import.meta.env.VITE_WS_URL);
    ws.current = socket;

    socket.onopen = () => {
      socket.send(JSON.stringify({ type: "authenticate", userId: user._id }));
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.status === "error") {
          setIsForwarding(false);
          toast({
            title: data.error || "Action failed",
            status: "error",
            duration: 3000,
            isClosable: true,
          });
          return;
        }

        if (data.type === "chat" && String(data.chatId) === String(chatId)) {
          shouldAutoScrollRef.current = true;
          setMessages((prev) => [...prev, data.message]);
        }

        if (data.type === "update_message" && String(data.chatId) === String(chatId)) {
          shouldAutoScrollRef.current = false;
          setMessages((prev) =>
            prev.map((m) =>
              m._id === data.message._id
                ? {
                    ...m,
                    content: data.message.content,
                    messageType: data.message.messageType ?? m.messageType,
                    fileType: data.message.fileType ?? m.fileType,
                    updatedAt: data.message.updatedAt || new Date().toISOString(),
                    isEdited: true,
                  }
                : m
            )
          );
          setEditingMessageId((prevId) => {
            if (prevId === data.message._id) {
              setEditText("");
              return null;
            }
            return prevId;
          });
        }

        if (data.type === "delete_message" && String(data.chatId) === String(chatId)) {
          shouldAutoScrollRef.current = false;
          setMessages((prev) => prev.filter((m) => m._id !== data.messageId));
          setSelectedMessageIds((prev) => prev.filter((id) => id !== data.messageId));
          setEditingMessageId((prevId) => {
            if (prevId === data.messageId) {
              setEditText("");
              return null;
            }
            return prevId;
          });
        }

        if (data.type === "delete_messages" && String(data.chatId) === String(chatId)) {
          shouldAutoScrollRef.current = false;
          const deletedSet = new Set(data.messageIds || []);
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
        }

        if (data.type === "forward_success") {
          setIsForwarding(false);
          setIsForwardOpen(false);
          setForwardMessageIds([]);
          setForwardTargetIds([]);
          setForwardSearch("");
          setIsSelectionMode(false);
          setSelectedMessageIds([]);
          toast({
            title: `Forwarded ${data.count} message${data.count > 1 ? "s" : ""} to ${
              data.targetCount
            } friend${data.targetCount > 1 ? "s" : ""}`,
            status: "success",
            duration: 2500,
            isClosable: true,
          });
        }

        if (
          data.type === "typing" &&
          String(data.chatId) === String(chatId) &&
          data.senderId !== user._id
        ) {
          setIsFriendTyping(true);
        }

        if (
          data.type === "stop_typing" &&
          String(data.chatId) === String(chatId) &&
          data.senderId !== user._id
        ) {
          setIsFriendTyping(false);
        }
      } catch {
        // Ignore non-JSON messages
      }
    };

    socket.onclose = () => console.log("🔌 WebSocket closed");
    return () => socket.close();
  }, [selectedFriend, chatId, user, toast]);

  // Fetch chat messages (first load) and reset per-chat UI state
  useEffect(() => {
    if (!selectedFriend) return;
    setPage(1);
    setHasMore(true);
    setIsFriendTyping(false);
    setActiveMessageId(null);
    setEditingMessageId(null);
    setEditText("");
    setIsSelectionMode(false);
    setSelectedMessageIds([]);
    setDeleteTarget(null);
    setIsForwardOpen(false);
    setForwardMessageIds([]);
    setForwardTargetIds([]);
    setForwardSearch("");
    setIsForwarding(false);
    shouldAutoScrollRef.current = true;

    const fetchMessages = async () => {
      const res = await axios.get(`${apiUrl}/chats/${selectedFriend._id}?page=1&limit=20`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setChatId(res.data.chatId);
      setMessages(res.data.messages);
      setHasMore(res.data.messages.length === 20);
    };

    fetchMessages();
  }, [selectedFriend, apiUrl, token]);

  // Load older messages on scroll top
  const loadMoreMessages = async () => {
    if (!hasMore || loadingRef.current) return;

    setIsLoadingMore(true);
    loadingRef.current = true;
    shouldAutoScrollRef.current = false;

    const previousHeight = chatScrollRef.current?.scrollHeight ?? 0;

    try {
      const nextPage = page + 1;
      const res = await axios.get(
        `${apiUrl}/chats/${selectedFriend._id}?page=${nextPage}&limit=20`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const newMessages = res.data.messages;
      if (newMessages.length < 20) setHasMore(false);

      setMessages((prev) => [...newMessages, ...prev]);
      setPage(nextPage);

      setTimeout(() => {
        if (chatScrollRef.current) {
          chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight - previousHeight;
        }
      }, 80);
    } catch (err) {
      console.error("Failed to load older messages", err);
    } finally {
      loadingRef.current = false;
      setIsLoadingMore(false);
    }
  };

  const onScroll = () => {
    if (chatScrollRef.current && chatScrollRef.current.scrollTop < 20) {
      loadMoreMessages();
    }
  };

  // Send message
  const sendMessage = (type = "text", fileData = null) => {
    if ((!newMessage.trim() && !fileData) || !ws.current || ws.current.readyState !== WebSocket.OPEN) {
      return;
    }
    shouldAutoScrollRef.current = true;
    ws.current.send(
      JSON.stringify({
        type: "chat",
        chatId,
        senderId: user._id,
        content: type === "text" ? newMessage.trim() : fileData.url,
        messageType: type,
        fileType: fileData?.fileType,
      })
    );
    setNewMessage("");
    ws.current.send(JSON.stringify({ type: "stop_typing", chatId, senderId: user._id }));

    setCounter((prev) => prev + 1);
  };

  // File upload
  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);

    const res = await axios.post(`${apiUrl}/upload`, formData, {
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" },
    });

    const fileData = {
      url: res.data.fileUrl,
      fileType: file.type.startsWith("image/")
        ? "image"
        : file.type.startsWith("video/")
        ? "video"
        : "document",
    };

    sendMessage(fileData.fileType, fileData);
  };

  // Typing
  const handleTyping = () => {
    if (!ws.current || ws.current.readyState !== WebSocket.OPEN) return;
    ws.current.send(JSON.stringify({ type: "typing", chatId, senderId: user._id }));
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      ws.current?.send(JSON.stringify({ type: "stop_typing", chatId, senderId: user._id }));
    }, 1200);
  };

  // Selection helpers
  const allMessageIds = messages.filter((m) => m._id).map((m) => m._id);
  const allSelected =
    allMessageIds.length > 0 && allMessageIds.every((id) => selectedMessageIds.includes(id));

  const startSelectionWith = (messageId) => {
    if (!messageId) return;
    setEditingMessageId(null);
    setEditText("");
    setActiveMessageId(null);
    setIsSelectionMode(true);
    setSelectedMessageIds((prev) => (prev.includes(messageId) ? prev : [...prev, messageId]));
  };

  const toggleMessageSelection = (messageId) => {
    if (!messageId) return;
    setSelectedMessageIds((prev) =>
      prev.includes(messageId) ? prev.filter((id) => id !== messageId) : [...prev, messageId]
    );
  };

  const handleToggleSelectAll = () => {
    if (allSelected) {
      setSelectedMessageIds([]);
    } else {
      setSelectedMessageIds(allMessageIds);
    }
  };

  const exitSelectionMode = () => {
    setIsSelectionMode(false);
    setSelectedMessageIds([]);
  };

  // Edit helpers
  const startEditing = (msg) => {
    if (!msg._id) return;
    setActiveMessageId(null);
    setEditingMessageId(msg._id);
    setEditText(msg.content || "");
  };

  const cancelEditing = () => {
    setEditingMessageId(null);
    setEditText("");
  };

  const saveEdit = (msg) => {
    const trimmed = editText.trim();
    if (!trimmed) {
      toast({
        title: "Message cannot be empty",
        status: "warning",
        duration: 2000,
        isClosable: true,
      });
      return;
    }

    if (trimmed === msg.content) {
      cancelEditing();
      return;
    }

    if (!ws.current || ws.current.readyState !== WebSocket.OPEN) {
      toast({
        title: "Connection lost. Please try again.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    ws.current.send(
      JSON.stringify({
        type: "update_message",
        messageId: msg._id,
        content: trimmed,
      })
    );
    cancelEditing();
  };

  // Delete helpers
  const requestSingleDelete = (messageId) => {
    if (!messageId) return;
    setActiveMessageId(null);
    setDeleteTarget({ mode: "single", messageId });
  };

  const requestBulkDelete = () => {
    if (selectedMessageIds.length === 0) return;
    setDeleteTarget({ mode: "bulk", messageIds: selectedMessageIds });
  };

  const confirmDelete = (deleteFor) => {
    if (!deleteTarget) return;

    if (!ws.current || ws.current.readyState !== WebSocket.OPEN) {
      toast({
        title: "Connection lost. Please try again.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (deleteTarget.mode === "single") {
      ws.current.send(
        JSON.stringify({
          type: "delete_message",
          messageId: deleteTarget.messageId,
          deleteFor,
        })
      );
    } else {
      ws.current.send(
        JSON.stringify({
          type: "delete_messages",
          messageIds: deleteTarget.messageIds,
          deleteFor,
        })
      );
    }

    setDeleteTarget(null);
  };

  // Forward helpers
  const openForwardModal = (ids) => {
    const validIds = (ids || []).filter(Boolean);
    if (validIds.length === 0) return;
    setActiveMessageId(null);
    setForwardMessageIds(validIds);
    setForwardTargetIds([]);
    setForwardSearch("");
    setIsForwardOpen(true);
  };

  const closeForwardModal = () => {
    if (isForwarding) return;
    setIsForwardOpen(false);
    setForwardMessageIds([]);
    setForwardTargetIds([]);
    setForwardSearch("");
  };

  const toggleForwardFriend = (friendId) => {
    setForwardTargetIds((prev) =>
      prev.includes(friendId) ? prev.filter((id) => id !== friendId) : [...prev, friendId]
    );
  };

  const handleConfirmForward = () => {
    if (forwardMessageIds.length === 0 || forwardTargetIds.length === 0) return;

    if (!ws.current || ws.current.readyState !== WebSocket.OPEN) {
      toast({
        title: "Connection lost. Please try again.",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setIsForwarding(true);
    ws.current.send(
      JSON.stringify({
        type: "forward_messages",
        messageIds: forwardMessageIds,
        targetFriendIds: forwardTargetIds,
      })
    );
  };

  const filteredForwardFriends = friends.filter((f) => {
    const query = forwardSearch.trim().toLowerCase();
    if (!query) return true;
    return (
      f.username?.toLowerCase().includes(query) ||
      f.name?.toLowerCase().includes(query)
    );
  });

  const singleForwardPreviewMsg =
    forwardMessageIds.length === 1
      ? messages.find((m) => m._id === forwardMessageIds[0])
      : null;

  return (
    <Flex direction="column" w="full" h="full" minH={0}>
      {/* Selection Action Toolbar */}
      {isSelectionMode && (
        <Flex
          align="center"
          justify="space-between"
          px={3}
          py={2}
          bg="blue.50"
          borderBottom="1px solid"
          borderColor="brand.200"
          gap={2}
          flexWrap="wrap"
        >
          <HStack spacing={2}>
            <Badge colorScheme="blue" px={2} py={1} borderRadius="md" fontSize="xs">
              {selectedMessageIds.length} selected
            </Badge>
            <Button
              size="xs"
              variant="outline"
              w="auto"
              bg="white"
              color="brand.700"
              borderColor="brand.300"
              _hover={{ bg: "brand.100" }}
              onClick={handleToggleSelectAll}
              isDisabled={allMessageIds.length === 0}
            >
              {allSelected ? "Deselect All" : "Select All"}
            </Button>
          </HStack>

          <HStack spacing={2} flexWrap="wrap">
            <Button
              size="xs"
              w="auto"
              bg="brand.500"
              color="white"
              _hover={{ bg: "brand.600" }}
              leftIcon={<FiCornerUpRight />}
              isDisabled={selectedMessageIds.length === 0}
              onClick={() => openForwardModal(selectedMessageIds)}
            >
              Forward ({selectedMessageIds.length})
            </Button>
            <Button
              size="xs"
              w="auto"
              bg="red.500"
              color="white"
              _hover={{ bg: "red.600" }}
              leftIcon={<DeleteIcon />}
              isDisabled={selectedMessageIds.length === 0}
              onClick={requestBulkDelete}
            >
              Delete ({selectedMessageIds.length})
            </Button>
            <Button
              size="xs"
              variant="ghost"
              w="auto"
              bg="transparent"
              color="brand.700"
              _hover={{ bg: "brand.100" }}
              onClick={exitSelectionMode}
            >
              Cancel
            </Button>
          </HStack>
        </Flex>
      )}

      <VStack
        ref={chatScrollRef}
        onScroll={onScroll}
        flex="1"
        minH={0}
        overflowY="auto"
        spacing={3}
        p={2}
        bg="brand.50"
      >
        {isLoadingMore && (
          <Flex w="full" justify="center" p={1}>
            <Spinner color="brand.500" />
          </Flex>
        )}
        {messages.map((msg, index) => {
          const isSent = isOwnMessage(msg);
          const isSelected = Boolean(msg._id && selectedMessageIds.includes(msg._id));
          const isEditing = Boolean(msg._id && editingMessageId === msg._id);
          const isTextMessage = !msg.messageType || msg.messageType === "text";
          const showHoverActions = !isSelectionMode && !isEditing && Boolean(msg._id);
          const isRowActive = activeMessageId === msg._id;

          return (
            <Flex
              key={msg._id || index}
              w="full"
              justify={isSent ? "flex-end" : "flex-start"}
              align="center"
              px={1}
              py={0.5}
              borderRadius="md"
              bg={isSelected ? "blue.50" : "transparent"}
              cursor={isSelectionMode && msg._id ? "pointer" : "default"}
              onClick={() => {
                if (isSelectionMode && msg._id) {
                  toggleMessageSelection(msg._id);
                }
              }}
            >
              {/* Selection Checkbox on left for received messages */}
              {isSelectionMode && !isSent && msg._id && (
                <Box mr={2} onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    colorScheme="blue"
                    isChecked={isSelected}
                    onChange={() => toggleMessageSelection(msg._id)}
                    aria-label="Select message"
                  />
                </Box>
              )}

              {!isSent && <Avatar name={selectedFriend.username} size="sm" mr={2} />}

              <Flex
                role="group"
                position="relative"
                align="center"
                maxW={isSelectionMode ? "calc(70% - 28px)" : "70%"}
                justify={isSent ? "flex-end" : "flex-start"}
              >
                {/* Hover options for any message */}
                {showHoverActions && (
                  <Box
                    position="absolute"
                    right={isSent ? "100%" : undefined}
                    left={!isSent ? "100%" : undefined}
                    top="50%"
                    transform="translateY(-50%)"
                    pr={isSent ? 2 : 0}
                    pl={!isSent ? 2 : 0}
                    zIndex={10}
                    opacity={isRowActive ? 1 : 0}
                    pointerEvents={isRowActive ? "auto" : "none"}
                    _groupHover={{ opacity: 1, pointerEvents: "auto" }}
                    _focusWithin={{ opacity: 1, pointerEvents: "auto" }}
                    transition="opacity 0.15s ease"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <HStack
                      spacing={0.5}
                      bg="white"
                      border="1px solid"
                      borderColor="brand.100"
                      borderRadius="md"
                      boxShadow="sm"
                      px={1}
                      py={0.5}
                      whiteSpace="nowrap"
                    >
                      <Button
                        size="xs"
                        variant="ghost"
                        w="auto"
                        h="24px"
                        px={1.5}
                        bg="transparent"
                        color="brand.700"
                        _hover={{ bg: "brand.50" }}
                        leftIcon={<FiCheckSquare />}
                        aria-label="Select message"
                        onClick={() => startSelectionWith(msg._id)}
                      >
                        <Box as="span" display={{ base: "none", sm: "inline" }}>
                          Select
                        </Box>
                      </Button>

                      <Button
                        size="xs"
                        variant="ghost"
                        w="auto"
                        h="24px"
                        px={1.5}
                        bg="transparent"
                        color="brand.600"
                        _hover={{ bg: "brand.50" }}
                        leftIcon={<FiCornerUpRight />}
                        aria-label="Forward message"
                        onClick={() => openForwardModal([msg._id])}
                      >
                        <Box as="span" display={{ base: "none", sm: "inline" }}>
                          Forward
                        </Box>
                      </Button>

                      {isSent && isTextMessage && (
                        <Button
                          size="xs"
                          variant="ghost"
                          w="auto"
                          h="24px"
                          px={1.5}
                          bg="transparent"
                          color="blue.600"
                          _hover={{ bg: "blue.50" }}
                          leftIcon={<EditIcon />}
                          aria-label="Edit message"
                          onClick={() => startEditing(msg)}
                        >
                          <Box as="span" display={{ base: "none", sm: "inline" }}>
                            Edit
                          </Box>
                        </Button>
                      )}

                      <Button
                        size="xs"
                        variant="ghost"
                        w="auto"
                        h="24px"
                        px={1.5}
                        bg="transparent"
                        color="red.500"
                        _hover={{ bg: "red.50" }}
                        leftIcon={<DeleteIcon />}
                        aria-label="Delete message"
                        onClick={() => requestSingleDelete(msg._id)}
                      >
                        <Box as="span" display={{ base: "none", sm: "inline" }}>
                          Delete
                        </Box>
                      </Button>
                    </HStack>
                  </Box>
                )}

                {/* Message Bubble */}
                <Box
                  maxW="100%"
                  px={3}
                  py={2}
                  borderRadius="lg"
                  bg={isSent ? bgSent : bgReceived}
                  color={isSent ? textSent : textReceived}
                  boxShadow={isSelected ? "0 0 0 2px #3182ce" : "sm"}
                  onClick={(e) => {
                    if (isSelectionMode || isEditing || !msg._id) return;
                    if (e.target.closest("a, video, input, button")) return;
                    setActiveMessageId((prev) => (prev === msg._id ? null : msg._id));
                  }}
                >
                  {msg.isForwarded && (
                    <HStack spacing={1} opacity={0.8} mb={1}>
                      <FiCornerUpRight size={11} />
                      <Text fontSize="10px" fontStyle="italic" lineHeight="1">
                        Forwarded
                      </Text>
                    </HStack>
                  )}

                  {isEditing ? (
                    <VStack align="stretch" spacing={2} minW={{ base: "180px", sm: "240px" }}>
                      <Input
                        size="sm"
                        mb={0}
                        bg="white"
                        color="gray.800"
                        value={editText}
                        autoFocus
                        onChange={(e) => setEditText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            saveEdit(msg);
                          } else if (e.key === "Escape") {
                            e.preventDefault();
                            cancelEditing();
                          }
                        }}
                      />
                      <HStack justify="flex-end" spacing={1.5}>
                        <Button
                          size="xs"
                          w="auto"
                          bg="white"
                          color="blue.600"
                          _hover={{ bg: "blue.50" }}
                          leftIcon={<CheckIcon />}
                          onClick={() => saveEdit(msg)}
                        >
                          Save
                        </Button>
                        <Button
                          size="xs"
                          w="auto"
                          bg="blue.600"
                          color="white"
                          _hover={{ bg: "blue.700" }}
                          leftIcon={<CloseIcon boxSize={2} />}
                          onClick={cancelEditing}
                        >
                          Cancel
                        </Button>
                      </HStack>
                    </VStack>
                  ) : msg.messageType === "image" ? (
                    <img
                      src={`${import.meta.env.VITE_UPLOAD_URL}${msg.content}`}
                      alt="media"
                      style={{ borderRadius: 8, maxWidth: "200px" }}
                    />
                  ) : msg.messageType === "video" ? (
                    <video
                      src={`${import.meta.env.VITE_UPLOAD_URL}${msg.content}`}
                      controls
                      style={{ borderRadius: 8, maxWidth: "200px" }}
                    />
                  ) : msg.messageType === "document" ? (
                    <a
                      href={`${import.meta.env.VITE_UPLOAD_URL}${msg.content}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      📄 View Document
                    </a>
                  ) : (
                    <Box>
                      <Text whiteSpace="pre-wrap" wordBreak="break-word">
                        {msg.content}
                      </Text>
                      {isMessageEdited(msg) && (
                        <Text
                          fontSize="10px"
                          opacity={0.75}
                          textAlign="right"
                          mt={0.5}
                          lineHeight="1"
                        >
                          edited
                        </Text>
                      )}
                    </Box>
                  )}
                </Box>
              </Flex>

              {/* Selection Checkbox on right for sent messages */}
              {isSelectionMode && isSent && msg._id && (
                <Box ml={2} onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    colorScheme="blue"
                    isChecked={isSelected}
                    onChange={() => toggleMessageSelection(msg._id)}
                    aria-label="Select message"
                  />
                </Box>
              )}
            </Flex>
          );
        })}

        {isFriendTyping && (
          <Flex w="full" justify="flex-start" align="center" mt={-3}>
            <Avatar name={selectedFriend.username} size="sm" mr={2} />
            <TypingIndicator />
          </Flex>
        )}
        <div ref={chatEndRef} />
      </VStack>

      <HStack p={2} bg="white" borderTop="1px solid" borderColor="brand.100">
        <IconButton
          icon={<AttachmentIcon />}
          aria-label="Attach"
          onClick={() => fileInputRef.current.click()}
          colorScheme="blue"
          w="50px"
        />
        <Input
          ref={fileInputRef}
          type="file"
          display="none"
          accept="image/*,video/*,application/pdf"
          onChange={handleFileSelect}
        />
        <Input
          placeholder="Type a message..."
          value={newMessage}
          onChange={(e) => {
            setNewMessage(e.target.value);
            handleTyping();
          }}
          onKeyDown={(e) => e.key === "Enter" && sendMessage()}
        />
        <IconButton
          w="50px"
          icon={<ArrowForwardIcon />}
          aria-label="Send"
          colorScheme="blue"
          onClick={() => sendMessage()}
        />
      </HStack>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        isOpen={Boolean(deleteTarget)}
        leastDestructiveRef={cancelDeleteRef}
        onClose={() => setDeleteTarget(null)}
        isCentered
      >
        <AlertDialogOverlay>
          <AlertDialogContent mx={4}>
            <AlertDialogHeader fontSize="md" fontWeight="bold">
              {deleteTarget?.mode === "bulk"
                ? `Delete ${deleteTarget.messageIds.length} selected message${
                    deleteTarget.messageIds.length > 1 ? "s" : ""
                  }?`
                : "Delete this message?"}
            </AlertDialogHeader>

            <AlertDialogBody fontSize="sm" color="gray.600">
              Choose whether to delete for yourself only or for everyone in this chat.
            </AlertDialogBody>

            <AlertDialogFooter gap={2} flexWrap="wrap">
              <Button
                ref={cancelDeleteRef}
                onClick={() => setDeleteTarget(null)}
                variant="outline"
                w="auto"
                bg="white"
                color="gray.700"
                _hover={{ bg: "gray.100" }}
              >
                Cancel
              </Button>
              <Button
                onClick={() => confirmDelete("for_me")}
                w="auto"
                bg="blue.500"
                color="white"
                _hover={{ bg: "blue.600" }}
              >
                Delete for me
              </Button>
              <Button
                onClick={() => confirmDelete("for_everyone")}
                w="auto"
                bg="red.500"
                color="white"
                _hover={{ bg: "red.600" }}
              >
                Delete for everyone
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>

      {/* Forward Message(s) Modal */}
      <Modal isOpen={isForwardOpen} onClose={closeForwardModal} isCentered size="md">
        <ModalOverlay />
        <ModalContent mx={4}>
          <ModalHeader fontSize="md">
            Forward {forwardMessageIds.length > 1 ? `${forwardMessageIds.length} Messages` : "Message"}
          </ModalHeader>
          <ModalCloseButton w="auto" bg="transparent" color="gray.600" _hover={{ bg: "gray.100" }} />

          <ModalBody>
            <Box
              bg="brand.50"
              border="1px solid"
              borderColor="brand.100"
              borderRadius="md"
              px={3}
              py={2}
              mb={3}
              fontSize="sm"
              color="brand.800"
            >
              {singleForwardPreviewMsg ? (
                <Text noOfLines={2}>
                  {singleForwardPreviewMsg.messageType === "image"
                    ? "📷 Photo message"
                    : singleForwardPreviewMsg.messageType === "video"
                    ? "🎥 Video message"
                    : singleForwardPreviewMsg.messageType === "document"
                    ? "📄 Document message"
                    : singleForwardPreviewMsg.content}
                </Text>
              ) : (
                <Text fontWeight="medium">
                  {forwardMessageIds.length} messages selected to forward
                </Text>
              )}
            </Box>

            <Input
              size="sm"
              mb={3}
              placeholder="Search friends..."
              value={forwardSearch}
              onChange={(e) => setForwardSearch(e.target.value)}
            />

            <VStack align="stretch" spacing={1.5} maxH="240px" overflowY="auto">
              {filteredForwardFriends.length > 0 ? (
                filteredForwardFriends.map((friend) => {
                  const isChecked = forwardTargetIds.includes(friend._id);
                  return (
                    <Flex
                      key={friend._id}
                      align="center"
                      justify="space-between"
                      px={3}
                      py={2}
                      borderRadius="md"
                      bg={isChecked ? "blue.50" : "gray.50"}
                      _hover={{ bg: "blue.50", cursor: "pointer" }}
                      onClick={() => toggleForwardFriend(friend._id)}
                    >
                      <HStack spacing={3}>
                        <Avatar
                          name={friend.username}
                          size="sm"
                          bg="blue.400"
                          color="white"
                        />
                        <Box>
                          <Text fontSize="sm" fontWeight="medium" color="gray.800">
                            {friend.username}
                          </Text>
                          {friend.name && (
                            <Text fontSize="xs" color="gray.500">
                              {friend.name}
                            </Text>
                          )}
                        </Box>
                      </HStack>
                      <Box onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          colorScheme="blue"
                          isChecked={isChecked}
                          onChange={() => toggleForwardFriend(friend._id)}
                          aria-label={`Forward to ${friend.username}`}
                        />
                      </Box>
                    </Flex>
                  );
                })
              ) : (
                <Text fontSize="sm" color="gray.500" textAlign="center" py={4}>
                  No friends found
                </Text>
              )}
            </VStack>
          </ModalBody>

          <ModalFooter gap={2}>
            <Button
              variant="outline"
              w="auto"
              bg="white"
              color="gray.700"
              _hover={{ bg: "gray.100" }}
              onClick={closeForwardModal}
              isDisabled={isForwarding}
            >
              Cancel
            </Button>
            <Button
              w="auto"
              bg="brand.500"
              color="white"
              _hover={{ bg: "brand.600" }}
              leftIcon={<FiCornerUpRight />}
              isDisabled={forwardTargetIds.length === 0 || isForwarding}
              isLoading={isForwarding}
              onClick={handleConfirmForward}
            >
              Forward{forwardTargetIds.length > 0 ? ` (${forwardTargetIds.length})` : ""}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Flex>
  );
};

export default Messages;
