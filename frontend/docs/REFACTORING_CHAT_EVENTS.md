# Refactoring: Global EventBus → Context Pattern

## 📊 So sánh Before/After

### ❌ BEFORE: Global Singleton EventBus

```typescript
// ❌ lib/server/EventBus.ts - Global singleton
class EventBus {
  private events: Map<string, Set<EventHandler>> = new Map();
  
  subscribe(event: string, handler: EventHandler): () => void {
    // ...
  }
  
  publish(event: string, payload: any): void {
    // ...
  }
}

export const eventBus = new EventBus(); // ← Global instance
```

```typescript
// ❌ Page component - Manual socket → eventBus bridge
export default function Page({ params }) {
  const { socket } = useSocket();
  
  useEffect(() => {
    if (!socket || !channelId) return;

    // Manual bridge: socket → eventBus
    const handleNewMessage = (message: any) => {
      eventBus.publish("message:new", message);  // ← Not type-safe
    };

    socket.on(`channel:${channelId}:new_message`, handleNewMessage);
    
    return () => {
      socket.off(`channel:${channelId}:new_message`, handleNewMessage);
    };
  }, [socket, channelId]);
  
  return <ChatPage channel={channel} />
}
```

```typescript
// ❌ Child component - Manual subscribe/unsubscribe
function ChatPage() {
  useEffect(() => {
    const unsubscribe = eventBus.subscribe("message:new", (message) => {
      setMessages(prev => [...prev, message])
    })
    
    // ⚠️ Dễ quên return cleanup
    return unsubscribe
  }, []) // ⚠️ Missing dependencies → stale closure
}
```

### ✅ AFTER: Context + Custom Hooks Pattern

```typescript
// ✅ context/ChatEventContext.tsx - React-friendly Context
interface ChatEventMap {
  "message:new": FacebookMessage        // ← Type-safe
  "conversation:update": FacebookConversation
}

export function ChatEventProvider({ children, channelId }) {
  const { socket } = useSocket()
  const listenersRef = useRef<Map<string, Set<Function>>>(new Map())

  // Auto subscribe to socket events
  useEffect(() => {
    if (!socket || !channelId) return

    const handleNewMessage = (message: FacebookMessage) => {
      const listeners = listenersRef.current.get("message:new")
      listeners?.forEach(callback => callback(message))
    }

    socket.on(`channel:${channelId}:new_message`, handleNewMessage)
    
    return () => {
      // ✅ Auto cleanup socket listeners
      socket.off(`channel:${channelId}:new_message`, handleNewMessage)
    }
  }, [socket, channelId])

  // Provide subscribe method to children
  const subscribe = useCallback((event, callback) => {
    if (!listenersRef.current.has(event)) {
      listenersRef.current.set(event, new Set())
    }
    listenersRef.current.get(event).add(callback)
    
    return () => {
      listenersRef.current.get(event)?.delete(callback)
    }
  }, [])

  return (
    <ChatEventContext.Provider value={{ subscribe }}>
      {children}
    </ChatEventContext.Provider>
  )
}

// ✅ Custom hooks với auto cleanup
export function useChatMessage(callback: EventCallback<"message:new">) {
  const { subscribe } = useChatEventContext()

  useEffect(() => {
    const unsubscribe = subscribe("message:new", callback)
    return unsubscribe  // ✅ Auto cleanup
  }, [callback, subscribe])
}
```

```typescript
// ✅ Page component - Simple Provider wrap
export default function Page({ params }) {
  const channel = await getChannelById(params.id)
  
  return (
    <ChatEventProvider channelId={channel.id}>
      <ChatPage channel={channel} />
    </ChatEventProvider>
  )
}
```

```typescript
// ✅ Child component - Clean và simple
function ChatPage() {
  // ✅ Type-safe, auto cleanup, React-friendly
  useChatMessage(
    useCallback((message) => {
      setMessages(prev => [...prev, message])
    }, [])
  )
  
  // Hoặc sử dụng hook tổng hợp
  useChatEvents({
    onNewMessage: useCallback((message) => {...}, []),
    onConversationUpdate: useCallback((conv) => {...}, [])
  })
}
```

## 🎯 Lợi ích chính

| Aspect | ❌ EventBus | ✅ Context Pattern |
|--------|------------|-------------------|
| **Type Safety** | ❌ `any` types | ✅ Strong typing |
| **Memory Leaks** | ⚠️ Dễ quên cleanup | ✅ Auto cleanup |
| **React Integration** | ❌ Manual useEffect | ✅ Custom hooks |
| **Testability** | ⚠️ Global state khó mock | ✅ Dễ mock provider |
| **Developer Experience** | ⚠️ Nhiều boilerplate | ✅ Clean API |
| **Debugging** | ⚠️ Khó track subscribers | ✅ React DevTools |
| **Scope Management** | ❌ Global scope | ✅ Component tree scope |

## 🔍 Chi tiết thay đổi

### 1. Socket Subscription Lifecycle

#### ❌ Before: Phân tán ở nhiều nơi

```
┌──────────────┐
│  Page.tsx    │ ← Subscribe socket
└──────┬───────┘
       │ eventBus.publish()
       ▼
┌──────────────┐
│  EventBus    │ ← Global state
└──────┬───────┘
       │
       ▼
┌──────────────┐
│  ChatPage    │ ← eventBus.subscribe()
└──────────────┘
┌──────────────┐
│  Sidebar     │ ← eventBus.subscribe()
└──────────────┘
```

**Vấn đề:**
- Socket subscription ở Page
- Event distribution qua global EventBus
- Child components phải manual subscribe/unsubscribe
- Khó quản lý lifecycle

#### ✅ After: Tập trung trong Provider

```
┌────────────────────────┐
│  ChatEventProvider     │
│  ┌──────────────────┐  │
│  │ Socket Subscribe │  │ ← Single point of socket management
│  └────────┬─────────┘  │
│           │             │
│  ┌────────▼─────────┐  │
│  │ Event Listeners  │  │ ← Manage all listeners
│  └────────┬─────────┘  │
└───────────┼─────────────┘
            │
      ┌─────┴─────┐
      ▼           ▼
┌──────────┐ ┌──────────┐
│ ChatPage │ │ Sidebar  │ ← Simple hooks
└──────────┘ └──────────┘
```

**Ưu điểm:**
- ✅ Single source of truth
- ✅ Automatic lifecycle management
- ✅ React tree scope
- ✅ Easy to debug

### 2. Type Safety

#### ❌ Before: Weak typing

```typescript
eventBus.publish("message:new", message)  // any type
eventBus.subscribe("message:new", (msg) => {
  msg.  // ← No autocomplete, no type checking
})
```

#### ✅ After: Strong typing

```typescript
interface ChatEventMap {
  "message:new": FacebookMessage        // ← Explicit types
  "conversation:update": FacebookConversation
}

useChatMessage((message) => {
  message.  // ← Full autocomplete & type checking
  //       ← .id, .text, .conversationId, etc.
})
```

### 3. Memory Management

#### ❌ Before: Manual cleanup prone to errors

```typescript
// ⚠️ Nhiều cơ hội để quên cleanup
useEffect(() => {
  const unsubscribe = eventBus.subscribe("message:new", handler)
  
  // ❌ Nếu quên return → memory leak
  // ❌ Nếu dependencies sai → stale closure
  // ❌ Nếu handler thay đổi → stale reference
  
  return unsubscribe
}, [/* ⚠️ easy to get wrong */])
```

#### ✅ After: Automatic cleanup

```typescript
// ✅ Cleanup được handle bởi custom hook
useChatMessage(
  useCallback((message) => {
    // Logic here
  }, [/* deps */])
)

// Internal implementation auto cleanup:
export function useChatMessage(callback) {
  const { subscribe } = useChatEventContext()
  
  useEffect(() => {
    const unsubscribe = subscribe("message:new", callback)
    return unsubscribe  // ✅ Always cleanup
  }, [callback, subscribe])
}
```

### 4. Testing

#### ❌ Before: Khó test

```typescript
// ❌ Phải mock global eventBus
jest.mock("@/lib/server/EventBus", () => ({
  eventBus: {
    subscribe: jest.fn(),
    publish: jest.fn(),
  }
}))

test("component", () => {
  render(<ChatPage />)
  
  // ⚠️ Phải manually trigger eventBus callbacks
  const subscribeCall = eventBus.subscribe.mock.calls[0]
  const handler = subscribeCall[1]
  handler({ id: 1, text: "test" })
})
```

#### ✅ After: Dễ test

```typescript
// ✅ Mock provider với custom value
const mockSubscribe = jest.fn(() => jest.fn())

test("component", () => {
  render(
    <ChatEventContext.Provider value={{ subscribe: mockSubscribe }}>
      <ChatPage />
    </ChatEventContext.Provider>
  )
  
  // ✅ Trigger callback thông qua mock
  const callback = mockSubscribe.mock.calls[0][1]
  callback({ id: 1, text: "test" })
  
  // ✅ Assert UI updates
})
```

## 📈 Performance Impact

### Memory Usage

```
Before: N subscribers × M components = Potential leaks
After:  Automatic cleanup → No leaks ✅
```

### Re-render Optimization

```typescript
// ✅ useCallback prevents unnecessary re-subscriptions
useChatMessage(
  useCallback((message) => {
    // Stable reference → không re-subscribe mỗi lần render
  }, [/* minimal deps */])
)
```

### Subscription Efficiency

```typescript
// Efficient data structures
Map<EventType, Set<Callback>>

// Add: O(1)
// Remove: O(1)
// Notify: O(n) where n = subscribers for that event only
```

## 🎓 Migration Guide

### Step 1: Tạo ChatEventContext

```bash
# Tạo file mới
touch src/context/ChatEventContext.tsx
```

### Step 2: Wrap page với Provider

```typescript
// Before
export default function Page() {
  return <ChatPage channel={channel} />
}

// After
export default function Page() {
  return (
    <ChatEventProvider channelId={channel.id}>
      <ChatPage channel={channel} />
    </ChatEventProvider>
  )
}
```

### Step 3: Refactor child components

```typescript
// Before
useEffect(() => {
  const unsub = eventBus.subscribe("message:new", handler)
  return unsub
}, [])

// After
useChatMessage(useCallback(handler, []))
```

### Step 4: Xóa EventBus cũ

```bash
rm src/lib/server/EventBus.ts
```

## 🚀 Kết luận

Context Pattern mang lại:
- ✅ **Better Type Safety** - Catch errors at compile time
- ✅ **Automatic Memory Management** - No more leaks
- ✅ **React-Friendly** - Leverage React lifecycle
- ✅ **Better Developer Experience** - Clean API, easy to use
- ✅ **Testable** - Easy to mock and test
- ✅ **Maintainable** - Clear separation of concerns

**Recommendation:** Luôn ưu tiên Context Pattern khi làm việc với React. Chỉ sử dụng global event buses khi thực sự cần cross-framework communication.

