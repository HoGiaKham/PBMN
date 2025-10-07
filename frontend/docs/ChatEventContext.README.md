# ChatEventContext - Real-time Event Management Pattern

## 📋 Tổng quan

`ChatEventContext` là một Context-based event system được thiết kế để quản lý real-time events từ Socket.IO trong React một cách **type-safe**, **memory-safe** và tuân thủ **best practices**.

## 🎯 Vấn đề giải quyết

### ❌ Vấn đề với Global EventBus Pattern

```typescript
// ❌ BAD: Global singleton - dễ memory leak
eventBus.subscribe("message:new", handler)
// Quên unsubscribe → memory leak
```

**Nhược điểm:**
- ❌ Dễ quên unsubscribe → memory leak
- ❌ Không tự động cleanup khi component unmount
- ❌ Khó debug khi có nhiều subscribers
- ❌ Không type-safe
- ❌ Khó test và mock

### ✅ Giải pháp với Context Pattern

```typescript
// ✅ GOOD: Auto cleanup, type-safe
useChatMessage((message) => {
  console.log(message)
})
// Tự động unsubscribe khi component unmount
```

**Ưu điểm:**
- ✅ **Auto cleanup** - Tự động unsubscribe khi unmount
- ✅ **Type-safe** - Strong typing cho mọi event
- ✅ **React-friendly** - Leverage React lifecycle
- ✅ **Memory-safe** - Không có memory leaks
- ✅ **Testable** - Dễ mock và test

## 🏗️ Kiến trúc

```
┌─────────────────────────────────────────┐
│          Socket.IO Backend              │
└────────────┬────────────────────────────┘
             │ Events: channel:X:new_message
             │         channel:X:conversation_update
             ▼
┌─────────────────────────────────────────┐
│       ChatEventProvider (Context)       │
│  - Subscribe to Socket events           │
│  - Distribute to child components       │
│  - Auto cleanup on unmount              │
└────────────┬────────────────────────────┘
             │
      ┌──────┴──────────┐
      ▼                 ▼
┌──────────┐      ┌──────────────┐
│ ChatPage │      │ Conversation │
│          │      │ ListSidebar  │
└──────────┘      └──────────────┘
```

## 📖 Sử dụng

### 1. Wrap component với Provider

```tsx
// app/(private)/(chat-page)/chat/[id]/page.tsx
import { ChatEventProvider } from "@/context/ChatEventContext"

export default function Page({ params }) {
  const channel = await getChannelById(params.id)
  
  return (
    <ChatEventProvider channelId={channel.id}>
      <ChatPage channel={channel} />
    </ChatEventProvider>
  )
}
```

### 2. Lắng nghe events trong child components

#### Option A: Hook đơn lẻ

```tsx
import { useChatMessage, useConversationUpdate } from "@/context/ChatEventContext"

function ChatPage() {
  // Lắng nghe tin nhắn mới
  useChatMessage(
    useCallback((message) => {
      console.log("New message:", message)
      setMessages(prev => [...prev, message])
    }, [])
  )

  // Lắng nghe conversation update
  useConversationUpdate(
    useCallback((conversation) => {
      console.log("Conversation updated:", conversation)
      updateConversationInList(conversation)
    }, [])
  )

  return <div>...</div>
}
```

#### Option B: Hook tổng hợp

```tsx
import { useChatEvents } from "@/context/ChatEventContext"

function ChatPage() {
  useChatEvents({
    onNewMessage: useCallback((message) => {
      setMessages(prev => [...prev, message])
    }, []),
    
    onConversationUpdate: useCallback((conversation) => {
      updateConversationInList(conversation)
    }, [])
  })

  return <div>...</div>
}
```

### 3. Best Practices khi sử dụng callbacks

#### ✅ GOOD: Wrap với useCallback

```tsx
// ✅ Stable callback reference → không re-subscribe không cần thiết
useChatMessage(
  useCallback((message) => {
    if (message.conversationId === selectedId) {
      setMessages(prev => [...prev, message])
    }
  }, [selectedId]) // Chỉ re-subscribe khi selectedId thay đổi
)
```

#### ❌ BAD: Inline callback

```tsx
// ❌ Callback mới mỗi lần render → re-subscribe liên tục
useChatMessage((message) => {
  setMessages(prev => [...prev, message])
})
```

## 🔒 Memory Safety

### Auto Cleanup Mechanism

```tsx
export function useChatMessage(callback: EventCallback<"message:new">) {
  const { subscribe } = useChatEventContext()

  useEffect(() => {
    const unsubscribe = subscribe("message:new", callback)
    
    // ✅ Tự động cleanup khi:
    // - Component unmount
    // - callback thay đổi (deps change)
    return unsubscribe
  }, [callback, subscribe])
}
```

### Provider Cleanup

```tsx
export function ChatEventProvider({ children, channelId }) {
  const listenersRef = useRef(new Map())

  useEffect(() => {
    // Subscribe to socket events...
    
    return () => {
      // ✅ Cleanup socket listeners khi channelId change hoặc unmount
      socket.off(`channel:${channelId}:new_message`)
      socket.off(`channel:${channelId}:conversation_update`)
    }
  }, [socket, channelId])

  useEffect(() => {
    return () => {
      // ✅ Clear all local listeners on unmount
      listenersRef.current.clear()
    }
  }, [])
}
```

## 🧪 Testing

### Mock Provider

```tsx
import { ChatEventProvider } from "@/context/ChatEventContext"

const mockSocket = {
  on: jest.fn(),
  off: jest.fn(),
}

test("component handles new messages", () => {
  render(
    <SocketContext.Provider value={{ socket: mockSocket }}>
      <ChatEventProvider channelId={123}>
        <YourComponent />
      </ChatEventProvider>
    </SocketContext.Provider>
  )
  
  // Simulate socket event
  const handler = mockSocket.on.mock.calls[0][1]
  handler({ id: 1, text: "Hello" })
  
  // Assert UI updates
})
```

## 🔧 Mở rộng thêm Event Types

```typescript
// 1. Thêm type vào ChatEventMap
interface ChatEventMap {
  "message:new": FacebookMessage
  "conversation:update": FacebookConversation
  "typing:start": { userId: string }  // ← New event
  "typing:stop": { userId: string }   // ← New event
}

// 2. Thêm logic trong Provider
useEffect(() => {
  if (!socket || !channelId) return

  const handleTypingStart = (data) => {
    const listeners = listenersRef.current.get("typing:start")
    listeners?.forEach(callback => callback(data))
  }

  socket.on(`channel:${channelId}:typing_start`, handleTypingStart)
  
  return () => {
    socket.off(`channel:${channelId}:typing_start`, handleTypingStart)
  }
}, [socket, channelId])

// 3. Tạo custom hook (optional)
export function useTypingIndicator(callback: EventCallback<"typing:start">) {
  const { subscribe } = useChatEventContext()
  useEffect(() => {
    const unsubscribe = subscribe("typing:start", callback)
    return unsubscribe
  }, [callback, subscribe])
}
```

## 📊 Performance Considerations

### Efficient Data Structures

```typescript
// ✅ GOOD: Map + Set cho O(1) operations
const listenersRef = useRef<Map<string, Set<Function>>>(new Map())

// Add: O(1)
listeners.get(event).add(callback)

// Remove: O(1)
listeners.get(event).delete(callback)

// Iterate: O(n) where n = number of listeners for that event
```

### Prevent Re-renders

```typescript
// ✅ Use useCallback to prevent unnecessary re-subscriptions
const handleMessage = useCallback((message) => {
  // Logic here
}, [/* minimal deps */])

useChatMessage(handleMessage)
```

## 🚨 Common Pitfalls

### 1. Quên wrap với useCallback

```tsx
// ❌ BAD: Re-subscribe mỗi lần render
useChatMessage((message) => {
  console.log(message)
})

// ✅ GOOD: Stable reference
useChatMessage(useCallback((message) => {
  console.log(message)
}, []))
```

### 2. Sử dụng ngoài Provider

```tsx
// ❌ ERROR: "useChatEventContext must be used within ChatEventProvider"
function MyComponent() {
  useChatMessage(...)  // ← Component này không nằm trong Provider
}

// ✅ SOLUTION: Đảm bảo component nằm trong Provider tree
<ChatEventProvider channelId={123}>
  <MyComponent />
</ChatEventProvider>
```

### 3. Provider ở level quá cao

```tsx
// ❌ BAD: Provider ở app level → không cleanup khi chuyển route
<ChatEventProvider channelId={channelId}>
  <AppLayout />
</ChatEventProvider>

// ✅ GOOD: Provider ở page level → cleanup khi unmount page
function ChatPage() {
  return (
    <ChatEventProvider channelId={channelId}>
      <ChatContent />
    </ChatEventProvider>
  )
}
```

## 🎓 Tóm tắt Best Practices

1. ✅ **Wrap với Provider** ở đúng level (page-level, không phải app-level)
2. ✅ **Sử dụng useCallback** cho callbacks để tránh re-subscribe
3. ✅ **Minimize dependencies** trong useCallback
4. ✅ **Type-safe** - Tận dụng TypeScript để catch errors sớm
5. ✅ **Trust React lifecycle** - Không cần manual cleanup
6. ✅ **Test thoroughly** - Mock provider và test cleanup behavior

## 📚 Tham khảo

- [React Context Best Practices](https://react.dev/learn/passing-data-deeply-with-context)
- [useCallback Hook](https://react.dev/reference/react/useCallback)
- [Observer Pattern](https://refactoring.guru/design-patterns/observer)
- [Socket.IO Client API](https://socket.io/docs/v4/client-api/)

