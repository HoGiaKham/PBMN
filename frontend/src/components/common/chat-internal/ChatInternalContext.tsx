"use client";

import {
  ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSocket } from "@/context/SocketContext";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import {
  ChatMemberSummary,
  ChatMessageWithSender,
  ConversationListItem,
  ConversationListResponse,
  ListConversationsQuery,
  SendMessageRequest,
  CreateDirectConversationRequest,
  CreateGroupConversationRequest,
  SearchMembersParams,
} from "@/features/chat-internal/types/chat-internal.types";
import {
  addParticipantsToConversation,
  createDirectConversation,
  createGroupConversation,
  deleteGroupConversation,
  getConversations,
  fetchRoomMessages,
  markMessagesAsRead,
  removeParticipantsFromConversation,
  searchChatMembers,
  sendChatMessage,
  updateGroupConversation,
} from "@/features/chat-internal/services/chat-internal.service";

type MessagesState = Record<string, ChatMessageWithSender[]>;

interface ChatInternalContextValue {
  conversations: ConversationListItem[];
  conversationsLoading: boolean;
  conversationsError: string | null;
  refreshConversations: (params?: ListConversationsQuery) => Promise<ConversationListResponse | null>;
  selectedRoomId: string | null;
  setSelectedRoomId: (roomId: string | null) => void;
  activeConversation: ConversationListItem | undefined;
  messagesByRoom: MessagesState;
  sendMessage: (roomId: string, dto: SendMessageRequest) => Promise<void>;
  createDirect: (dto: CreateDirectConversationRequest) => Promise<ConversationListItem | null>;
  createGroup: (dto: CreateGroupConversationRequest) => Promise<void>;
  updateGroup: (roomId: string, dto: Parameters<typeof updateGroupConversation>[1]) => Promise<void>;
  deleteGroup: (roomId: string) => Promise<void>;
  addParticipants: (roomId: string, userIds: number[], makeAdmins?: boolean) => Promise<void>;
  removeParticipants: (roomId: string, userIds: number[]) => Promise<void>;
  searchMembers: (params?: SearchMembersParams) => Promise<ChatMemberSummary[]>;
  isSocketConnected: boolean;
  lastIncomingMessage?: ChatMessageWithSender & { roomId: string };
}

const ChatInternalContext = createContext<ChatInternalContextValue | undefined>(undefined);

export function ChatInternalProvider({ children }: { children: ReactNode }) {
  const { socket, joinGroup, leaveGroup, isConnected: isSocketConnected } = useSocket();
  const { currentUser } = useAuthStore();
  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [conversationsLoading, setConversationsLoading] = useState(false);
  const [conversationsError, setConversationsError] = useState<string | null>(null);
  const [selectedRoomId, setSelectedRoomIdState] = useState<string | null>(null);
  const [messagesByRoom, setMessagesByRoom] = useState<MessagesState>({});
  const joinedRoomsRef = useRef<Set<string>>(new Set());
  const [lastIncomingMessage, setLastIncomingMessage] = useState<
    (ChatMessageWithSender & { roomId: string }) | undefined
  >(undefined);
  const currentUserId = currentUser?.id;

  const synchronizeRoomSubscriptions = useCallback(
    (items: ConversationListItem[]) => {
      const nextRooms = new Set(items.map((item) => item.room.id));
      const current = joinedRoomsRef.current;

      // join new rooms
      nextRooms.forEach((roomId) => {
        if (!current.has(roomId)) {
          joinGroup(roomId);
          current.add(roomId);
        }
      });

      // leave removed rooms
      current.forEach((roomId) => {
        if (!nextRooms.has(roomId)) {
          leaveGroup(roomId);
          current.delete(roomId);
        }
      });
    },
    [joinGroup, leaveGroup],
  );

  const refreshConversations = useCallback(
    async (params?: ListConversationsQuery) => {
      setConversationsLoading(true);
      setConversationsError(null);
      try {
        const response = await getConversations(params);
        setConversations(response.items);
        setMessagesByRoom((prev) => {
          const next: MessagesState = { ...prev };
          response.items.forEach(({ room, lastMessage }) => {
            if (!lastMessage) return;
            const existing = next[room.id] ?? [];
            const hasMessage = existing.some((message) => message.id === lastMessage.id);
            if (!hasMessage) {
              const normalizedLastMessage: ChatMessageWithSender = {
                ...lastMessage,
                readBy: lastMessage.readBy ?? [],
                unreadBy: lastMessage.unreadBy ?? [],
              };
              next[room.id] = [...existing, normalizedLastMessage].sort(
                (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
              );
            }
          });
          return next;
        });
        synchronizeRoomSubscriptions(response.items);
        return response;
      } catch (error) {
        console.error(error);
        setConversationsError("Không thể tải danh sách trò chuyện");
        return null;
      } finally {
        setConversationsLoading(false);
      }
    },
    [synchronizeRoomSubscriptions],
  );

  useEffect(() => {
    void refreshConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const currentRooms = joinedRoomsRef.current;
    return () => {
      currentRooms.forEach((roomId) => {
        leaveGroup(roomId);
      });
      currentRooms.clear();
    };
  }, [leaveGroup]);

  const loadMessages = useCallback(
    async (roomId: string) => {
      try {
        const messages = await fetchRoomMessages(roomId);
        const sortedMessages = [...messages].sort(
          (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
        );
        const normalizedMessages = sortedMessages.map((message) => ({
          ...message,
          readBy: message.readBy ?? [],
          unreadBy: message.unreadBy ?? [],
        }));

        const augmentedMessages =
          currentUserId != null
            ? normalizedMessages.map((message) => {
                const alreadyRead = message.readBy.some((receipt) => receipt.userId === currentUserId);
                if (alreadyRead) return message;
                if (message.senderId === currentUserId) return message;
                return {
                  ...message,
                  readBy: [
                    ...message.readBy,
                    {
                      userId: currentUserId,
                      fullName: currentUser?.fullName ?? null,
                      username: currentUser?.username ?? "",
                      readAt: new Date().toISOString(),
                    },
                  ],
                  unreadBy: message.unreadBy.filter((receipt) => receipt.userId !== currentUserId),
                };
              })
            : normalizedMessages;
        setMessagesByRoom((prev) => ({
          ...prev,
          [roomId]: augmentedMessages,
        }));

        if (currentUserId == null) {
          return;
        }

        const lastFromOthers = [...augmentedMessages]
          .reverse()
          .find((message) => message.senderId !== currentUserId);

        if (lastFromOthers) {
          await markMessagesAsRead(roomId, { upToMessageId: lastFromOthers.id });
        }

        setConversations((prev) =>
          prev.map((item) =>
            item.room.id === roomId ? { ...item, unreadCount: 0 } : item,
          ),
        );
      } catch (error) {
        console.error(error);
      }
    },
    [currentUserId, currentUser],
  );

  useEffect(() => {
    if (!selectedRoomId) return;
    void loadMessages(selectedRoomId);
  }, [selectedRoomId, loadMessages]);

  const handleMessageCreated = useCallback(
    async (payload: { roomId: string; message: ChatMessageWithSender }) => {
      const normalizedMessage: ChatMessageWithSender = {
        ...payload.message,
        readBy: payload.message.readBy ?? [],
        unreadBy: payload.message.unreadBy ?? [],
      };
      setMessagesByRoom((prev) => {
        const prevMessages = prev[payload.roomId] ?? [];
        const exists = prevMessages.some((message) => message.id === normalizedMessage.id);
        const nextMessages = exists
          ? prevMessages
          : [...prevMessages, normalizedMessage].sort(
              (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
            );
        return {
          ...prev,
          [payload.roomId]: nextMessages,
        };
      });

      setConversations((prev) => {
        const index = prev.findIndex((item) => item.room.id === payload.roomId);
        if (index === -1) {
          return prev;
        }
        const updated = [...prev];
        const isOwnMessage = normalizedMessage.senderId === currentUserId;
        const isActiveRoom = selectedRoomId === payload.roomId;
        updated[index] = {
          ...updated[index],
          lastMessage: normalizedMessage,
          unreadCount:
            isOwnMessage || isActiveRoom ? 0 : (updated[index].unreadCount ?? 0) + 1,
        };
        return updated;
      });

      const hasConversation = conversations.some((item) => item.room.id === payload.roomId);
      if (!hasConversation) {
        await refreshConversations();
      }

      const isOwnMessage = normalizedMessage.senderId === currentUserId;
      const isActiveRoom = selectedRoomId === payload.roomId;
      if (isActiveRoom && !isOwnMessage && currentUserId != null) {
        await markMessagesAsRead(payload.roomId, { messageIds: [normalizedMessage.id] });
        setMessagesByRoom((prev) => {
          const messages = prev[payload.roomId] ?? [];
          const nextMessages = messages.map((message) =>
            message.id === normalizedMessage.id
              ? {
                  ...message,
                  readBy: message.readBy.some((receipt) => receipt.userId === currentUserId)
                    ? message.readBy
                    : [
                        ...message.readBy,
                        {
                          userId: currentUserId,
                          fullName: currentUser?.fullName ?? null,
                          username: currentUser?.username ?? "",
                          readAt: new Date().toISOString(),
                        },
                      ],
                  unreadBy: message.unreadBy.filter((receipt) => receipt.userId !== currentUserId),
                }
              : message,
          );
          return {
            ...prev,
            [payload.roomId]: nextMessages,
          };
        });
        setConversations((prev) =>
          prev.map((item) =>
            item.room.id === payload.roomId ? { ...item, unreadCount: 0 } : item,
          ),
        );
      }

      setLastIncomingMessage({ ...normalizedMessage, roomId: payload.roomId });
    },
    [conversations, refreshConversations, currentUserId, selectedRoomId, currentUser],
  );

  const handleRoomsChanged = useCallback(() => {
    void refreshConversations();
  }, [refreshConversations]);

  useEffect(() => {
    if (!socket) return;

    socket.on("chat:room:created", handleRoomsChanged);
    socket.on("chat:group:created", handleRoomsChanged);
    socket.on("chat:group:updated", handleRoomsChanged);
    socket.on("chat:group:deleted", handleRoomsChanged);
    socket.on("chat:group:participants-added", handleRoomsChanged);
    socket.on("chat:group:participants-removed", handleRoomsChanged);
    socket.on("chat:message:created", handleMessageCreated);

    return () => {
      socket.off("chat:room:created", handleRoomsChanged);
      socket.off("chat:group:created", handleRoomsChanged);
      socket.off("chat:group:updated", handleRoomsChanged);
      socket.off("chat:group:deleted", handleRoomsChanged);
      socket.off("chat:group:participants-added", handleRoomsChanged);
      socket.off("chat:group:participants-removed", handleRoomsChanged);
      socket.off("chat:message:created", handleMessageCreated);
    };
  }, [socket, handleRoomsChanged, handleMessageCreated]);

  const sendMessage = useCallback(
    async (roomId: string, dto: SendMessageRequest) => {
      const message = await sendChatMessage(roomId, dto);
      handleMessageCreated({ roomId, message });
      setConversations((prev) =>
        prev.map((item) =>
          item.room.id === roomId ? { ...item, unreadCount: 0 } : item,
        ),
      );
    },
    [handleMessageCreated],
  );

  const createDirect = useCallback(
    async (dto: CreateDirectConversationRequest) => {
      const room = await createDirectConversation(dto);
      const response = await refreshConversations();
      if (room?.id) {
        setSelectedRoomIdState(room.id);
      } else if (response?.items?.length) {
        const target = response.items.find((item) =>
          item.room.participants.some((participant) => participant.userId === dto.recipientId),
        );
        if (target) setSelectedRoomIdState(target.room.id);
      }
      const allItems = response?.items ?? conversations;
      const found = allItems.find((item) => item.room.id === (room?.id ?? selectedRoomId));
      return found ?? null;
    },
    [refreshConversations, conversations, selectedRoomId],
  );

  const createGroup = useCallback(
    async (dto: CreateGroupConversationRequest) => {
      await createGroupConversation(dto);
      await refreshConversations();
    },
    [refreshConversations],
  );

  const updateGroupHandler = useCallback(
    async (roomId: string, dto: Parameters<typeof updateGroupConversation>[1]) => {
      await updateGroupConversation(roomId, dto);
      await refreshConversations();
    },
    [refreshConversations],
  );

  const deleteGroupHandler = useCallback(
    async (roomId: string) => {
      await deleteGroupConversation(roomId);
      await refreshConversations();
    },
    [refreshConversations],
  );

  const addParticipantsHandler = useCallback(
    async (roomId: string, userIds: number[], makeAdmins?: boolean) => {
      await addParticipantsToConversation(roomId, { userIds, makeAdmins });
      await refreshConversations();
    },
    [refreshConversations],
  );

  const removeParticipantsHandler = useCallback(
    async (roomId: string, userIds: number[]) => {
      await removeParticipantsFromConversation(roomId, { userIds });
      await refreshConversations();
    },
    [refreshConversations],
  );

  const searchMembersHandler = useCallback(
    async (params?: SearchMembersParams) => searchChatMembers(params),
    [],
  );

  const selectRoom = useCallback((roomId: string | null) => {
    setSelectedRoomIdState(roomId);
    if (!roomId) {
      return;
    }
    setConversations((prev) =>
      prev.map((item) =>
        item.room.id === roomId ? { ...item, unreadCount: 0 } : item,
      ),
    );
  }, []);

  const activeConversation = useMemo(
    () => conversations.find((item) => item.room.id === selectedRoomId),
    [conversations, selectedRoomId],
  );

  const value: ChatInternalContextValue = {
    conversations,
    conversationsLoading,
    conversationsError,
    refreshConversations,
    selectedRoomId,
    setSelectedRoomId: selectRoom,
    activeConversation,
    messagesByRoom,
    sendMessage,
    createDirect,
    createGroup,
    updateGroup: updateGroupHandler,
    deleteGroup: deleteGroupHandler,
    addParticipants: addParticipantsHandler,
    removeParticipants: removeParticipantsHandler,
    searchMembers: searchMembersHandler,
    isSocketConnected,
    lastIncomingMessage,
  };

  return <ChatInternalContext.Provider value={value}>{children}</ChatInternalContext.Provider>;
}

export function useChatInternal() {
  const context = useContext(ChatInternalContext);
  if (!context) {
    throw new Error("useChatInternal must be used within ChatInternalProvider");
  }
  return context;
}

