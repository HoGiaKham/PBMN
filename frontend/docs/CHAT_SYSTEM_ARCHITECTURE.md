# 🏗️ Chat System Architecture - Complete Guide

> **Author**: Senior Developer Guide  
> **Last Updated**: 2025-10-13  
> **Status**: Production Ready ✅

---

## 📚 Table of Contents

1. [System Overview](#system-overview)
2. [Architecture Layers](#architecture-layers)
3. [Core Components](#core-components)
4. [Data Flow](#data-flow)
5. [Adding New Events - Step by Step](#adding-new-events---step-by-step)
6. [Best Practices](#best-practices)
7. [Common Patterns](#common-patterns)
8. [Troubleshooting](#troubleshooting)

---

## 🎯 System Overview

### Kiến trúc tổng quan

```
┌─────────────────────────────────────────────────────────────────┐
│                         BACKEND (Socket.IO)                      │
│  - Emit events: channel:{id}:new_message                        │
│                 channel:{id}:conversation_update                 │
│                 channel:{id}:tag_assigned                        │
│                 channel:{id}:tag_unassigned                      │
└────────────────────────┬────────────────────────────────────────┘
                         │ WebSocket Connection
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                    LAYER 1: SocketContext                        │
│  - Manage Socket.IO connection                                   │
│  - Join/Leave rooms (channel groups)                            │
│  - Global socket instance                                        │
└────────────────────────┬────────────────────────────────────────┘
                         │ Provides: socket, joinGroup, leaveGroup
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                  LAYER 2: ChatEventProvider                      │
│  - Subscribe to socket events (channel specific)                │
│  - Distribute events to child components                        │
│  - Type-safe event mapping                                      │
│  - Auto cleanup on unmount/channel change                       │
└────────────────────────┬────────────────────────────────────────┘
                         │ Provides: subscribe method
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                  LAYER 3: ChatPageProvider                       │
│  - State management: conversations, messages                    │
│  - Business logic: update, assign tags, etc.                    │
│  - Optimistic updates                                           │
└────────────────────────┬────────────────────────────────────────┘
                         │ Provides: conversations, messages, actions
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                     LAYER 4: useChatData                         │
│  - Orchestration hook - connects events to state                │
│  - Fetch messages on conversation select                        │
│  - Listen to ChatEventProvider events                           │
│  - Update ChatPageContext state                                 │
└────────────────────────┬────────────────────────────────────────┘
                         │ Used by
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│               LAYER 5: Page Components                           │
│  - /chat/[id]/page.tsx (Single channel)                        │
│  - /multi-chat/[id]/page.tsx (Multi channel group)             │
│  - Render UI, handle user interactions                          │
└─────────────────────────────────────────────────────────────────┘
```

### Responsibility Separation

| Layer | Responsibility | Key Exports |
|-------|---------------|-------------|
| **SocketContext** | Socket connection management | `useSocket()` → {socket, isConnected, joinGroup, leaveGroup} |
| **ChatEventContext** | Event subscription & distribution | `useChatMessage()`, `useConversationUpdate()`, `useTagAssigned()`, `useTagUnassigned()` |
| **ChatPageContext** | State management & business logic | `useChatPageContext()` → {conversations, messages, actions} |
| **useChatData** | Orchestration (glue code) | `{handleSync, handleReload}` |
| **Page Components** | UI rendering & user interaction | React components |

---

## 🧩 Architecture Layers

### LAYER 1: SocketContext

**File**: `src/context/SocketContext.tsx`

**Purpose**: Quản lý kết nối Socket.IO global cho toàn app

```typescript
// Usage
const { socket, isConnected, joinGroup, leaveGroup } = useSocket()

// Socket là global instance - chỉ connect 1 lần khi user login
// namespace: /notification
```

**Key Points**:
- ✅ Singleton socket connection per user
- ✅ Auto connect khi user authenticated
- ✅ Auto disconnect khi user logout
- ✅ Join/Leave rooms cho channel-specific events

**When to modify**: 
- Thêm socket namespace mới
- Thêm global socket events (không liên quan chat)
- Thay đổi auth logic

---

### LAYER 2: ChatEventContext

**File**: `src/context/ChatEventContext.tsx`

**Purpose**: Bridge giữa Socket.IO events và React components

#### Type Definitions

```typescript
// Event types supported
type ChatEventType = 
  | "message:new" 
  | "conversation:update" 
  | "tag:assigned" 
  | "tag:unassigned"

// Payload mapping (STRONGLY TYPED)
interface ChatEventMap {
  "message:new": FacebookMessage
  "conversation:update": FacebookConversation
  "tag:assigned": TagAssignedPayload
  "tag:unassigned": TagUnassignedPayload
}
```

#### Provider Setup

```typescript
// Wrap your chat page with this
<ChatEventProvider channelIds={[123, 456]}>
  <YourChatComponents />
</ChatEventProvider>
```

**What it does**:
1. Nhận `channelIds` array
2. Join tất cả channel rooms: `channel:123`, `channel:456`
3. Subscribe socket events cho mỗi channel
4. Distribute events tới child components qua `subscribe` method
5. Auto cleanup khi channelIds change hoặc unmount

#### Custom Hooks Exported

```typescript
// Hook 1: Lắng nghe tin nhắn mới
useChatMessage((message: FacebookMessage) => {
  console.log("New message:", message)
})

// Hook 2: Lắng nghe conversation update
useConversationUpdate((conversation: FacebookConversation) => {
  console.log("Conversation updated:", conversation)
})

// Hook 3: Lắng nghe tag assigned
useTagAssigned(({ conversationId, tag }) => {
  console.log("Tag assigned:", tag)
})

// Hook 4: Lắng nghe tag unassigned
useTagUnassigned(({ conversationId, tagId }) => {
  console.log("Tag unassigned:", tagId)
})

// Hook 5: Tổng hợp (optional)
useChatEvents({
  onNewMessage: (msg) => {...},
  onConversationUpdate: (conv) => {...},
  onTagAssigned: (payload) => {...},
  onTagUnassigned: (payload) => {...}
})
```

**Key Points**:
- ✅ **Type Safety**: Strong typing cho mọi event
- ✅ **Auto Cleanup**: Tự động unsubscribe khi component unmount
- ✅ **Multi-channel Support**: Subscribe nhiều channels cùng lúc
- ✅ **Efficient**: Map + Set data structure → O(1) add/remove

**When to modify**:
- ✅ Thêm event type mới
- ✅ Thêm custom hook cho event mới
- ❌ KHÔNG thay đổi core logic subscribe/unsubscribe

---

### LAYER 3: ChatPageContext

**File**: `src/context/ChatPageContext.tsx`

**Purpose**: State management cho chat page

#### State Structure

```typescript
interface ChatPageContextValue {
  // State
  conversations: FacebookConversation[]
  selectedConversation: FacebookConversation | undefined
  selectedId: number | undefined
  messages: FacebookMessage[]
  loadingMessages: boolean
  loading: boolean
  
  // Actions
  setConversations: (c: ...) => void
  updateConversation: (c: FacebookConversation) => void
  updateConversationWithTags: (c: FacebookConversation) => void
  assignTagToConversation: (conversationId, tag) => void
  unassignTagFromConversation: (conversationId, tagId) => void
  setMessages: (m: ...) => void
  addMessage: (m: FacebookMessage) => void
  setLoadingMessages: (l: boolean) => void
  setLoading: (l: boolean) => void
}
```

#### Key Methods

**1. updateConversation** (Từ socket - KHÔNG update tags)
```typescript
updateConversation(updated: FacebookConversation) {
  // Merge data, nhưng GIỮ LẠI tags cũ
  // Use case: Socket gửi conversation update (snippet, unread count, etc)
  //           nhưng KHÔNG gửi tags → giữ nguyên tags local
}
```

**2. updateConversationWithTags** (Từ API - update cả tags)
```typescript
updateConversationWithTags(updated: FacebookConversation) {
  // Merge data, BAO GỒM tags
  // Use case: API response có đầy đủ data + tags
}
```

**3. assignTagToConversation** (Realtime tag assignment)
```typescript
assignTagToConversation(conversationId: number, tag: Tag) {
  // Thêm tag vào conversation
  // Tránh duplicate
}
```

**4. unassignTagFromConversation** (Realtime tag removal)
```typescript
unassignTagFromConversation(conversationId: number, tagId: number) {
  // Xóa tag khỏi conversation
}
```

**5. addMessage** (Realtime message)
```typescript
addMessage(msg: FacebookMessage) {
  // Thêm message mới
  // Tránh duplicate (check by message.id)
}
```

#### Selector Hooks (Performance Optimization)

```typescript
// Chỉ rerender khi conversations thay đổi
const { conversations, setConversations, updateConversation } = useConversations()

// Chỉ rerender khi selected conversation thay đổi
const { conversation, selectedId } = useSelectedConversation()

// Chỉ rerender khi messages thay đổi
const { messages, addMessage, setMessages } = useChatMessages()

// Chỉ rerender khi loading state thay đổi
const { loading, setLoading } = useChatSyncState()
```

**Key Points**:
- ✅ **Centralized State**: Single source of truth cho chat data
- ✅ **Optimistic Updates**: Update UI trước, API sau
- ✅ **Performance**: Selector hooks để tránh unnecessary rerenders
- ✅ **Auto Sort**: Conversations tự động sort theo `lastMessageAt`
- ✅ **Duplicate Prevention**: Tránh duplicate messages/tags

**When to modify**:
- Thêm state mới (ví dụ: typing indicators)
- Thêm action mới (ví dụ: delete message)
- Thay đổi business logic (ví dụ: sort logic)

---

### LAYER 4: useChatData

**File**: `src/hooks/useChatData.ts`

**Purpose**: Orchestration hook - kết nối Events → State

#### What it does

```typescript
useChatData({
  selectedId,              // ID của conversation đang chọn
  setMessages,             // Action từ ChatPageContext
  addMessage,              // Action từ ChatPageContext
  updateConversation,      // Action từ ChatPageContext
  setLoadingMessages,      // Action từ ChatPageContext
  setLoading,              // Action từ ChatPageContext
  assignTagToConversation, // Action từ ChatPageContext
  unassignTagFromConversation, // Action từ ChatPageContext
})
```

#### Internal Logic

**1. Fetch messages khi chọn conversation**
```typescript
useEffect(() => {
  if (!selectedId) return
  
  setMessages([])  // Clear old messages IMMEDIATELY
  setLoadingMessages(true)
  
  const data = await getFacebookMessages(selectedId)
  setMessages(data)
  setLoadingMessages(false)
}, [selectedId])
```

**2. Listen to socket events → Update state**
```typescript
// Event: message:new
useChatMessage(useCallback((msg) => {
  if (msg.conversationId === selectedId) {
    addMessage(msg)  // Chỉ add nếu thuộc conversation đang chọn
  }
}, [selectedId, addMessage]))

// Event: conversation:update
useConversationUpdate(useCallback((conv) => {
  updateConversation(conv)  // Update conversation trong list
}, [updateConversation]))

// Event: tag:assigned
useTagAssigned(useCallback(({ conversationId, tag }) => {
  assignTagToConversation(conversationId, tag)
}, [assignTagToConversation]))

// Event: tag:unassigned
useTagUnassigned(useCallback(({ conversationId, tagId }) => {
  unassignTagFromConversation(conversationId, tagId)
}, [unassignTagFromConversation]))
```

**3. Provide utility methods**
```typescript
return {
  handleSync,   // Sync messages từ Facebook API
  handleReload  // Reload messages từ local DB
}
```

**Key Points**:
- ✅ **Glue Code**: Kết nối ChatEventContext ↔ ChatPageContext
- ✅ **useCallback**: Tất cả callbacks đều wrapped để tránh re-subscriptions
- ✅ **Conditional Updates**: Chỉ add message nếu thuộc conversation đang mở
- ✅ **Auto Fetch**: Tự động fetch messages khi selectedId thay đổi

**When to modify**:
- Thêm logic xử lý event mới
- Thêm utility methods (ví dụ: handleDelete)
- Thay đổi fetch logic

---

### LAYER 5: Page Components

**Files**: 
- `src/app/(private)/(chat-page)/chat/[id]/page.tsx` (Single channel)
- `src/app/(private)/(chat-page)/multi-chat/[id]/page.tsx` (Multi-channel group)

#### Single Channel Chat (`/chat/[id]`)

```typescript
export default function Page({ params }) {
  const { id } = use(params)
  const [channel, setChannel] = useState<Channel | null>(null)
  
  // Step 1: Fetch channel data
  useEffect(() => {
    const response = await getChannelById(id)
    setChannel(response)
  }, [id])
  
  const channelIds = useMemo(() => 
    channel ? [channel.id] : [], 
    [channel]
  )
  
  // Step 2: Wrap với ChatEventProvider
  return (
    <ChatEventProvider channelIds={channelIds}>
      <ChatPageContent channel={channel} />
    </ChatEventProvider>
  )
}

function ChatPageContent({ channel }) {
  const selectedId = Number(searchParams.get("conversationId"))
  
  // Step 3: Wrap với ChatPageProvider
  return (
    <ChatPageProvider selectedId={selectedId}>
      <ChatPageMain channel={channel} />
    </ChatPageProvider>
  )
}

function ChatPageMain({ channel }) {
  // Step 4: Use context hooks
  const {
    conversations,
    messages,
    updateConversation,
    addMessage,
    ...
  } = useChatPageContext()
  
  // Step 5: Use orchestration hook
  const { handleSync, handleReload } = useChatData({
    selectedId,
    setMessages,
    addMessage,
    updateConversation,
    ...
  })
  
  // Step 6: Render UI
  return (
    <div>
      <ConversationListSidebar conversations={conversations} />
      <ChatMessage messages={messages} />
      <ConversationInfoSidebar />
    </div>
  )
}
```

#### Multi-Channel Chat (`/multi-chat/[id]`)

**Differences**:
- ✅ `channelIds` là array nhiều channels
- ✅ `ChatEventProvider` subscribe nhiều channels cùng lúc
- ✅ Conversations từ nhiều channels merge lại
- ✅ Có `channelMetadata` để map conversation → channel

**Same pattern**: Provider wrapping và data flow giống hệt single channel

---

## 🔄 Data Flow

### Flow 1: User gửi tin nhắn

```
User types & sends
    ↓
ChatMessage component → sendMessage()
    ↓
API: POST /messages
    ↓
Backend saves to DB
    ↓
Backend emits socket event: channel:{id}:new_message
    ↓
SocketContext receives event
    ↓
ChatEventProvider handles event
    ↓
ChatEventProvider notifies subscribers (useChatMessage)
    ↓
useChatData receives message
    ↓
addMessage(msg) → Update ChatPageContext
    ↓
UI rerenders with new message
```

### Flow 2: Backend gửi tin nhắn mới (customer reply)

```
Facebook webhook → Backend
    ↓
Backend saves to DB
    ↓
Backend emits: channel:{id}:new_message
    ↓
SocketContext receives
    ↓
ChatEventProvider → useChatMessage
    ↓
useChatData → addMessage
    ↓
ChatPageContext updated
    ↓
UI shows new message
```

### Flow 3: Tag được assign (realtime)

```
User assigns tag (API call)
    ↓
API: POST /conversations/{id}/tags
    ↓
Backend saves to DB
    ↓
Backend emits: channel:{id}:tag_assigned
    ↓
ChatEventProvider → useTagAssigned
    ↓
useChatData → assignTagToConversation
    ↓
ChatPageContext updated
    ↓
UI shows tag on conversation
```

### Flow 4: Conversation update (snippet, unread count)

```
Backend detects conversation change
    ↓
Backend emits: channel:{id}:conversation_update
    ↓
ChatEventProvider → useConversationUpdate
    ↓
useChatData → updateConversation
    ↓
ChatPageContext merges data (KEEP old tags)
    ↓
UI updates conversation item
```

---

## 🚀 Adding New Events - Step by Step

### Scenario: Thêm "Typing Indicator" Event

**Requirement**: Hiển thị khi customer đang typing trong conversation

---

#### STEP 1: Define Backend Event

**Backend emits**:
```typescript
// Event name: channel:{channelId}:typing
// Payload: { conversationId: number, psid: string, typing: boolean }
```

---

#### STEP 2: Update ChatEventContext

**File**: `src/context/ChatEventContext.tsx`

**2.1 - Thêm event type**
```typescript
type ChatEventType = 
  | "message:new" 
  | "conversation:update" 
  | "tag:assigned" 
  | "tag:unassigned"
  | "typing"  // ← NEW
```

**2.2 - Thêm payload type**
```typescript
interface TypingPayload {
  conversationId: number
  psid: string
  typing: boolean  // true = đang typing, false = stopped
}

interface ChatEventMap {
  "message:new": FacebookMessage
  "conversation:update": FacebookConversation
  "tag:assigned": TagAssignedPayload
  "tag:unassigned": TagUnassignedPayload
  "typing": TypingPayload  // ← NEW
}
```

**2.3 - Subscribe to socket event trong Provider**
```typescript
export function ChatEventProvider({ children, channelIds }) {
  const { socket, joinGroup, leaveGroup } = useSocket()
  const listenersRef = useRef<Map<ChatEventType, Set<EventCallback<any>>>>(new Map())

  useEffect(() => {
    if (!socket || !channelIds || channelIds.length === 0) return

    // Existing handlers...
    const handleNewMessage = (message: FacebookMessage) => { ... }
    const handleConversationUpdate = (conversation: FacebookConversation) => { ... }
    const handleTagAssigned = (payload: TagAssignedPayload) => { ... }
    const handleTagUnassigned = (payload: TagUnassignedPayload) => { ... }

    // ← NEW: Handler cho typing event
    const handleTyping = (payload: TypingPayload) => {
      const listeners = listenersRef.current.get("typing")
      if (listeners) {
        listeners.forEach((callback) => callback(payload))
      }
    }

    channelIds.forEach((channelId) => {
      const roomId = `channel:${channelId}`
      joinGroup(roomId)

      // Subscribe existing events...
      socket.on(`channel:${channelId}:new_message`, handleNewMessage)
      socket.on(`channel:${channelId}:conversation_update`, handleConversationUpdate)
      socket.on(`channel:${channelId}:tag_assigned`, handleTagAssigned)
      socket.on(`channel:${channelId}:tag_unassigned`, handleTagUnassigned)
      
      // ← NEW: Subscribe typing event
      socket.on(`channel:${channelId}:typing`, handleTyping)
    })

    return () => {
      channelIds.forEach((channelId) => {
        // Cleanup existing...
        socket.off(`channel:${channelId}:new_message`, handleNewMessage)
        socket.off(`channel:${channelId}:conversation_update`, handleConversationUpdate)
        socket.off(`channel:${channelId}:tag_assigned`, handleTagAssigned)
        socket.off(`channel:${channelId}:tag_unassigned`, handleTagUnassigned)
        
        // ← NEW: Cleanup typing
        socket.off(`channel:${channelId}:typing`, handleTyping)
        
        leaveGroup(`channel:${channelId}`)
      })
    }
  }, [socket, channelIdsStr, joinGroup, leaveGroup])

  // ... rest of code
}
```

**2.4 - Tạo custom hook**
```typescript
/**
 * Hook để lắng nghe typing indicator
 * Auto cleanup khi component unmount
 *
 * @example
 * useTypingIndicator((payload) => {
 *   console.log("Typing:", payload)
 *   setTypingUsers(prev => ({ ...prev, [payload.psid]: payload.typing }))
 * })
 */
export function useTypingIndicator(callback: EventCallback<"typing">) {
  const { subscribe } = useChatEventContext()

  useEffect(() => {
    const unsubscribe = subscribe("typing", callback)
    return unsubscribe
  }, [callback, subscribe])
}
```

**2.5 - (Optional) Add to useChatEvents**
```typescript
export function useChatEvents(handlers: {
  onNewMessage?: EventCallback<"message:new">
  onConversationUpdate?: EventCallback<"conversation:update">
  onTagAssigned?: EventCallback<"tag:assigned">
  onTagUnassigned?: EventCallback<"tag:unassigned">
  onTyping?: EventCallback<"typing">  // ← NEW
}) {
  const { subscribe } = useChatEventContext()

  useEffect(() => {
    const unsubscribes: (() => void)[] = []

    if (handlers.onNewMessage) {
      unsubscribes.push(subscribe("message:new", handlers.onNewMessage))
    }
    // ... existing handlers

    // ← NEW
    if (handlers.onTyping) {
      unsubscribes.push(subscribe("typing", handlers.onTyping))
    }

    return () => {
      unsubscribes.forEach((unsubscribe) => unsubscribe())
    }
  }, [
    handlers.onNewMessage,
    handlers.onConversationUpdate,
    handlers.onTagAssigned,
    handlers.onTagUnassigned,
    handlers.onTyping,  // ← NEW
    subscribe,
  ])
}
```

---

#### STEP 3: Update ChatPageContext (If needed)

**Nếu cần state management cho typing indicators**

**File**: `src/context/ChatPageContext.tsx`

```typescript
interface ChatPageContextValue {
  // Existing state...
  conversations: FacebookConversation[]
  messages: FacebookMessage[]
  
  // ← NEW: Typing state
  typingUsers: Record<string, boolean>  // { psid: isTyping }
  
  // Existing actions...
  updateConversation: (c: FacebookConversation) => void
  
  // ← NEW: Typing actions
  setUserTyping: (psid: string, typing: boolean) => void
}

export function ChatPageProvider({ children, selectedId }) {
  const [conversations, setConversations] = useState<FacebookConversation[]>([])
  const [messages, setMessages] = useState<FacebookMessage[]>([])
  
  // ← NEW: State for typing
  const [typingUsers, setTypingUsers] = useState<Record<string, boolean>>({})

  // ← NEW: Action to update typing
  const setUserTyping = useCallback((psid: string, typing: boolean) => {
    setTypingUsers((prev) => ({
      ...prev,
      [psid]: typing,
    }))
    
    // Auto clear after 3 seconds
    if (typing) {
      setTimeout(() => {
        setTypingUsers((prev) => ({
          ...prev,
          [psid]: false,
        }))
      }, 3000)
    }
  }, [])

  const value = useMemo<ChatPageContextValue>(
    () => ({
      // Existing...
      conversations,
      messages,
      
      // ← NEW
      typingUsers,
      setUserTyping,
    }),
    [
      conversations,
      messages,
      typingUsers,
      setUserTyping,
    ],
  )

  return <ChatPageContext.Provider value={value}>{children}</ChatPageContext.Provider>
}

// ← NEW: Selector hook
export function useTypingState() {
  const { typingUsers, setUserTyping } = useChatPageContext()
  return useMemo(
    () => ({ typingUsers, setUserTyping }),
    [typingUsers, setUserTyping],
  )
}
```

---

#### STEP 4: Update useChatData Hook

**File**: `src/hooks/useChatData.ts`

```typescript
import { useTypingIndicator } from "@/context/ChatEventContext"  // ← NEW import

interface UseChatDataProps {
  selectedId: number | undefined
  // Existing props...
  setMessages: (m: ...) => void
  addMessage: (m: ...) => void
  
  // ← NEW
  setUserTyping: (psid: string, typing: boolean) => void
}

export function useChatData({
  selectedId,
  setMessages,
  addMessage,
  updateConversation,
  setLoadingMessages,
  setLoading,
  assignTagToConversation,
  unassignTagFromConversation,
  setUserTyping,  // ← NEW
}: UseChatDataProps) {
  
  // Existing socket listeners...
  useChatMessage(useCallback((msg) => { ... }, [selectedId, addMessage]))
  useConversationUpdate(useCallback(updateConversation, [updateConversation]))
  useTagAssigned(useCallback((payload) => { ... }, [assignTagToConversation]))
  useTagUnassigned(useCallback((payload) => { ... }, [unassignTagFromConversation]))

  // ← NEW: Listen to typing events
  useTypingIndicator(
    useCallback(
      (payload) => {
        // Chỉ update typing nếu thuộc conversation đang mở
        if (payload.conversationId === selectedId) {
          setUserTyping(payload.psid, payload.typing)
        }
      },
      [selectedId, setUserTyping],
    ),
  )

  // Existing functions...
  return { handleSync, handleReload }
}
```

---

#### STEP 5: Use in Page Component

**File**: `src/app/(private)/(chat-page)/chat/[id]/page.tsx`

```typescript
function ChatPageMain({ channel }) {
  const {
    conversations,
    messages,
    updateConversation,
    addMessage,
    setUserTyping,  // ← NEW
    typingUsers,     // ← NEW
  } = useChatPageContext()

  const { handleSync, handleReload } = useChatData({
    selectedId,
    setMessages,
    addMessage,
    updateConversation,
    setLoadingMessages,
    setLoading,
    assignTagToConversation,
    unassignTagFromConversation,
    setUserTyping,  // ← NEW: Pass to useChatData
  })

  return (
    <div>
      <ConversationListSidebar 
        conversations={conversations} 
        typingUsers={typingUsers}  // ← NEW: Pass to child
      />
      <ChatMessage 
        messages={messages} 
        typingUsers={typingUsers}  // ← NEW: Show typing indicator
      />
    </div>
  )
}
```

---

#### STEP 6: Update UI Component

**File**: `src/components/common/chat/ChatMessage.tsx`

```typescript
interface ChatMessageProps {
  messages: FacebookMessage[]
  typingUsers: Record<string, boolean>  // ← NEW
}

export default function ChatMessage({ messages, typingUsers }: ChatMessageProps) {
  return (
    <div>
      {messages.map((msg) => (
        <MessageItem key={msg.id} message={msg} />
      ))}
      
      {/* ← NEW: Typing indicator */}
      {Object.entries(typingUsers).some(([_, typing]) => typing) && (
        <div className="flex items-center gap-2 p-3 text-gray-500">
          <div className="flex gap-1">
            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100" />
            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200" />
          </div>
          <span className="text-sm">Đang nhập...</span>
        </div>
      )}
    </div>
  )
}
```

---

#### STEP 7: Testing

**7.1 - Test ChatEventContext**
```typescript
import { renderHook } from "@testing-library/react"
import { useTypingIndicator } from "@/context/ChatEventContext"

test("useTypingIndicator subscribes and receives events", () => {
  const mockCallback = jest.fn()
  
  renderHook(() => useTypingIndicator(mockCallback), {
    wrapper: ({ children }) => (
      <SocketContext.Provider value={{ socket: mockSocket }}>
        <ChatEventProvider channelIds={[123]}>
          {children}
        </ChatEventProvider>
      </SocketContext.Provider>
    ),
  })

  // Trigger socket event
  const handler = mockSocket.on.mock.calls.find(
    ([event]) => event === "channel:123:typing"
  )[1]
  
  handler({ conversationId: 1, psid: "12345", typing: true })

  expect(mockCallback).toHaveBeenCalledWith({
    conversationId: 1,
    psid: "12345",
    typing: true,
  })
})
```

**7.2 - Test useChatData integration**
```typescript
test("useChatData handles typing events", () => {
  const mockSetUserTyping = jest.fn()
  
  renderHook(() => useChatData({
    selectedId: 1,
    setUserTyping: mockSetUserTyping,
    // ... other props
  }), {
    wrapper: ChatProviders,
  })

  // Simulate typing event
  act(() => {
    socketEmit("channel:123:typing", {
      conversationId: 1,
      psid: "12345",
      typing: true,
    })
  })

  expect(mockSetUserTyping).toHaveBeenCalledWith("12345", true)
})
```

---

### ✅ Checklist khi thêm event mới

- [ ] **Backend**: Emit event với naming convention `channel:{id}:event_name`
- [ ] **ChatEventContext**: 
  - [ ] Thêm type vào `ChatEventType`
  - [ ] Thêm payload type vào `ChatEventMap`
  - [ ] Thêm handler trong Provider's useEffect
  - [ ] Subscribe socket event
  - [ ] Cleanup socket event
  - [ ] Tạo custom hook (ví dụ: `useTypingIndicator`)
  - [ ] (Optional) Add to `useChatEvents` hook
- [ ] **ChatPageContext** (if needed):
  - [ ] Thêm state
  - [ ] Thêm actions
  - [ ] Thêm selector hook
- [ ] **useChatData**:
  - [ ] Import custom hook
  - [ ] Listen to event
  - [ ] Update state với useCallback
- [ ] **Page Component**:
  - [ ] Get state từ context
  - [ ] Pass actions to useChatData
  - [ ] Pass state to UI components
- [ ] **UI Component**:
  - [ ] Render based on new state
- [ ] **Testing**:
  - [ ] Unit test cho custom hook
  - [ ] Integration test cho useChatData
  - [ ] E2E test cho UI

---

## 💡 Best Practices

### 1. Always use useCallback for event handlers

```typescript
// ❌ BAD: Re-subscribe mỗi lần render
useChatMessage((message) => {
  addMessage(message)
})

// ✅ GOOD: Stable reference
useChatMessage(
  useCallback((message) => {
    addMessage(message)
  }, [addMessage])
)
```

### 2. Minimize dependencies trong useCallback

```typescript
// ❌ BAD: Nhiều dependencies
useCallback((message) => {
  if (selectedId && messages.length < 100) {
    addMessage(message)
  }
}, [selectedId, messages, addMessage])  // Re-subscribe khi messages thay đổi!

// ✅ GOOD: Chỉ dependencies thực sự cần thiết
useCallback((message) => {
  if (message.conversationId === selectedId) {
    addMessage(message)
  }
}, [selectedId, addMessage])
```

### 3. Provider hierarchy matters

```typescript
// ✅ CORRECT ORDER
<SocketProvider>           {/* Level 1: Global socket */}
  <ChatEventProvider>      {/* Level 2: Event distribution */}
    <ChatPageProvider>     {/* Level 3: State management */}
      <YourComponents />   {/* Level 4: UI */}
    </ChatPageProvider>
  </ChatEventProvider>
</SocketProvider>

// ❌ WRONG: Sai thứ tự → context không accessible
<ChatEventProvider>
  <SocketProvider>  {/* Socket phải ở ngoài! */}
    ...
  </SocketProvider>
</ChatEventProvider>
```

### 4. Avoid stale closures

```typescript
// ❌ BAD: Stale closure - selectedId cũ
useEffect(() => {
  const handler = (msg) => {
    if (msg.conversationId === selectedId) {  // selectedId = giá trị cũ
      addMessage(msg)
    }
  }
  socket.on("message", handler)
  return () => socket.off("message", handler)
}, [])  // Missing dependencies!

// ✅ GOOD: Dependencies đúng
useEffect(() => {
  const handler = (msg) => {
    if (msg.conversationId === selectedId) {  // selectedId = giá trị mới
      addMessage(msg)
    }
  }
  socket.on("message", handler)
  return () => socket.off("message", handler)
}, [selectedId, addMessage])  // Re-subscribe khi dependencies thay đổi
```

### 5. Type everything

```typescript
// ❌ BAD: any types
const handleEvent = (payload: any) => {
  console.log(payload.conversationId)  // No autocomplete, no type checking
}

// ✅ GOOD: Strong typing
interface TypingPayload {
  conversationId: number
  psid: string
  typing: boolean
}

const handleEvent = (payload: TypingPayload) => {
  console.log(payload.conversationId)  // Full autocomplete & type safety
}
```

### 6. Cleanup is automatic - trust React

```typescript
// ❌ KHÔNG CẦN: Manual cleanup
useEffect(() => {
  const unsubscribe = subscribe("message:new", handler)
  
  // ❌ Không cần manually track unsubscribe
  window.addEventListener("beforeunload", unsubscribe)
  
  return unsubscribe
}, [handler])

// ✅ GOOD: React tự động cleanup khi unmount
useEffect(() => {
  const unsubscribe = subscribe("message:new", handler)
  return unsubscribe  // Đủ rồi!
}, [handler])
```

### 7. Separate concerns

```typescript
// ❌ BAD: Mixing UI logic với data fetching
function ChatPage() {
  const [messages, setMessages] = useState([])
  const [typing, setTyping] = useState(false)
  
  useChatMessage((msg) => setMessages(prev => [...prev, msg]))
  useTypingIndicator((payload) => setTyping(payload.typing))
  
  useEffect(() => { /* fetch data */ }, [])
  
  return <div>...</div>
}

// ✅ GOOD: Tách biệt concerns
function ChatPage() {
  // Data layer
  const { messages, typing } = useChatPageContext()
  const { handleSync } = useChatData({ ... })
  
  // UI layer
  return <ChatUI messages={messages} typing={typing} onSync={handleSync} />
}
```

---

## 🔍 Common Patterns

### Pattern 1: Conditional Event Handling

```typescript
// Chỉ xử lý event cho conversation đang mở
useChatMessage(
  useCallback((message) => {
    if (message.conversationId === selectedId) {
      addMessage(message)
    }
  }, [selectedId, addMessage])
)
```

### Pattern 2: Batch Updates

```typescript
// Update nhiều conversations cùng lúc
useConversationUpdate(
  useCallback((updated) => {
    setConversations((prev) => {
      const map = new Map<number, FacebookConversation>()
      prev.forEach((c) => map.set(c.id, c))
      map.set(updated.id, { ...map.get(updated.id), ...updated })
      return Array.from(map.values()).sort(sortByTime)
    })
  }, [])
)
```

### Pattern 3: Optimistic Updates

```typescript
const handleSendMessage = async (text: string) => {
  // 1. Optimistic update - add message ngay lập tức
  const tempMessage = {
    id: Date.now(),  // Temporary ID
    text,
    createdAt: new Date(),
    isSending: true,  // Flag để show loading
  }
  addMessage(tempMessage)
  
  try {
    // 2. Send to backend
    const savedMessage = await sendMessage(text)
    
    // 3. Replace temp message with real message
    setMessages((prev) => 
      prev.map((m) => m.id === tempMessage.id ? savedMessage : m)
    )
  } catch (error) {
    // 4. Remove temp message on error
    setMessages((prev) => prev.filter((m) => m.id !== tempMessage.id))
    showToast({ type: "ERROR", content: "Gửi tin nhắn thất bại" })
  }
}
```

### Pattern 4: Debounced Events

```typescript
// Typing indicator với debounce
const handleTyping = useMemo(
  () =>
    debounce(() => {
      socket.emit("typing", { conversationId, typing: true })
    }, 300),
  [socket, conversationId]
)

const handleStopTyping = useMemo(
  () =>
    debounce(() => {
      socket.emit("typing", { conversationId, typing: false })
    }, 1000),
  [socket, conversationId]
)

<textarea 
  onChange={(e) => {
    handleTyping()
    handleStopTyping()
  }}
/>
```

### Pattern 5: Multi-Channel Events

```typescript
// ChatEventProvider tự động handle nhiều channels
<ChatEventProvider channelIds={[123, 456, 789]}>
  {/* Events từ tất cả 3 channels đều được receive */}
  <YourComponents />
</ChatEventProvider>

// Trong component, filter by channelId nếu cần
useChatMessage(
  useCallback((message) => {
    if (interestedChannelIds.includes(message.channelId)) {
      addMessage(message)
    }
  }, [interestedChannelIds, addMessage])
)
```

---

## 🐛 Troubleshooting

### Issue 1: Events không được receive

**Symptoms**: Socket events được emit từ backend nhưng UI không update

**Debug steps**:
1. Check socket connection: `const { isConnected } = useSocket()` → phải là `true`
2. Check channel room: Đảm bảo `channelIds` được pass vào `ChatEventProvider`
3. Check event name: Backend emit `channel:123:new_message`, frontend listen `channel:${channelId}:new_message`
4. Check callback dependencies: useCallback có đầy đủ deps không?
5. Log trong handler để xem có được trigger không:
   ```typescript
   const handleNewMessage = (message) => {
     console.log("[ChatEventProvider] Received message:", message)  // ← Add log
     const listeners = listenersRef.current.get("message:new")
     listeners?.forEach((callback) => callback(message))
   }
   ```

### Issue 2: Component re-subscribe liên tục

**Symptoms**: Console logs show subscribe/unsubscribe liên tục

**Cause**: useCallback dependencies thay đổi liên tục

**Solution**:
```typescript
// ❌ BAD: messages reference mới mỗi lần render
useChatMessage(
  useCallback((msg) => {
    setMessages([...messages, msg])
  }, [messages])  // ← Dependency thay đổi liên tục
)

// ✅ GOOD: Dùng functional update
useChatMessage(
  useCallback((msg) => {
    setMessages((prev) => [...prev, msg])
  }, [setMessages])  // ← Stable reference
)
```

### Issue 3: Stale data trong event handler

**Symptoms**: Event handler sử dụng data cũ (ví dụ: selectedId cũ)

**Cause**: Missing dependencies trong useCallback

**Solution**:
```typescript
// ❌ BAD: selectedId không nằm trong deps
useChatMessage(
  useCallback((msg) => {
    if (msg.conversationId === selectedId) {  // ← Stale selectedId
      addMessage(msg)
    }
  }, [addMessage])  // ← Missing selectedId
)

// ✅ GOOD: Add selectedId vào deps
useChatMessage(
  useCallback((msg) => {
    if (msg.conversationId === selectedId) {
      addMessage(msg)
    }
  }, [selectedId, addMessage])  // ← Complete deps
)
```

### Issue 4: Memory leak warnings

**Symptoms**: React warning "Can't perform state update on unmounted component"

**Cause**: Async operations sau khi component unmount

**Solution**:
```typescript
// ✅ Use AbortController hoặc isMounted flag
useEffect(() => {
  let isMounted = true
  
  const fetchData = async () => {
    const data = await fetchMessages()
    if (isMounted) {  // ← Check before setState
      setMessages(data)
    }
  }
  
  fetchData()
  
  return () => {
    isMounted = false  // ← Cleanup
  }
}, [])
```

### Issue 5: Duplicate messages

**Symptoms**: Tin nhắn xuất hiện 2 lần trong UI

**Cause**: Cả optimistic update VÀ socket event đều add message

**Solution**:
```typescript
// ✅ Check duplicate trước khi add
const addMessage = useCallback((msg: FacebookMessage) => {
  setMessages((prev) => {
    // Tránh duplicate by ID
    if (prev.some((m) => m.id === msg.id)) {
      return prev
    }
    return [...prev, msg]
  })
}, [])
```

### Issue 6: Tags không update realtime

**Symptoms**: Assign tag thành công nhưng UI không update

**Cause**: Dùng nhầm `updateConversation` thay vì `assignTagToConversation`

**Solution**:
```typescript
// ❌ BAD: updateConversation GIỮ LẠI tags cũ
useTagAssigned(
  useCallback(({ conversationId, tag }) => {
    // updateConversation sẽ merge data nhưng KHÔNG update tags
    updateConversation({ id: conversationId, tags: [tag] })
  }, [updateConversation])
)

// ✅ GOOD: Dùng assignTagToConversation
useTagAssigned(
  useCallback(({ conversationId, tag }) => {
    assignTagToConversation(conversationId, tag)
  }, [assignTagToConversation])
)
```

---

## 📊 Performance Tips

### 1. Memoize expensive computations

```typescript
// ✅ Memoize sorted conversations
const sortedConversations = useMemo(
  () => conversations.sort((a, b) => 
    new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
  ),
  [conversations]
)
```

### 2. Use selector hooks để tránh unnecessary rerenders

```typescript
// ❌ BAD: Component rerenders khi BẤT KỲ field nào trong context thay đổi
const { conversations, messages, loading, ... } = useChatPageContext()

// ✅ GOOD: Chỉ rerender khi conversations thay đổi
const { conversations } = useConversations()
```

### 3. Virtualize long lists

```typescript
// ✅ Dùng react-window cho conversation list dài
import { FixedSizeList } from "react-window"

<FixedSizeList
  height={600}
  itemCount={conversations.length}
  itemSize={80}
>
  {({ index, style }) => (
    <div style={style}>
      <ConversationItem conversation={conversations[index]} />
    </div>
  )}
</FixedSizeList>
```

### 4. Batch state updates

```typescript
// ✅ Dùng unstable_batchedUpdates cho multiple setState
import { unstable_batchedUpdates } from "react-dom"

unstable_batchedUpdates(() => {
  setConversations(newConversations)
  setMessages(newMessages)
  setLoading(false)
})
```

---

## 🎓 Summary

### Key Takeaways

1. **Layered Architecture**: Socket → Events → State → UI
2. **Type Safety**: Strong typing cho mọi event và payload
3. **Auto Cleanup**: Trust React lifecycle, không cần manual cleanup
4. **useCallback**: Wrap tất cả event handlers để tránh re-subscriptions
5. **Separation of Concerns**: Mỗi layer có responsibility riêng
6. **Scalability**: Dễ dàng thêm events mới mà không ảnh hưởng existing code

### When to use what

| Use Case | Solution |
|----------|----------|
| Thêm event mới | Follow [Step-by-Step Guide](#adding-new-events---step-by-step) |
| Thêm state mới | Update ChatPageContext |
| Thêm UI component | Consume từ ChatPageContext hooks |
| Debug socket issues | Check SocketContext → ChatEventProvider → Handler logs |
| Performance issues | Use selector hooks, memoize, virtualize |

### Architecture Benefits

- ✅ **Maintainable**: Clear separation, easy to find code
- ✅ **Scalable**: Thêm features mới không ảnh hưởng existing
- ✅ **Type-Safe**: Catch errors at compile time
- ✅ **Testable**: Easy to mock và test từng layer
- ✅ **Performance**: Optimized với memoization và selective rerenders

---

**Happy Coding! 🚀**

**Questions?** Refer to existing implementations:
- Single Channel: `/chat/[id]/page.tsx`
- Multi Channel: `/multi-chat/[id]/page.tsx`
- Hook Examples: `src/hooks/useChatData.ts`
- Context: `src/context/ChatEventContext.tsx`

