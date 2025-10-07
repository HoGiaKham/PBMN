# 🔌 Socket Integration Guide - Backend & Frontend

## 📋 Architecture Overview

```
Backend (NestJS)                    Frontend (Next.js)
┌────────────────────┐             ┌──────────────────────┐
│ NotificationGateway│◄───────────►│   SocketProvider    │
│  - handleConnection│   Socket.IO │   - Auto connect     │
│  - handleJoin      │             │   - joinGroup()      │
│  - handleLeave     │             │   - leaveGroup()     │
│  - sendToUser      │             └──────────┬───────────┘
│  - sendToGroup     │                        │
│  - sendToAll       │             ┌──────────▼───────────┐
└────────┬───────────┘             │ ChatEventProvider    │
         │                         │  - Join channel room │
         │                         │  - Listen events     │
         └─────────────────────────┤  - Distribute to UI  │
           Emit events             └──────────┬───────────┘
                                              │
                                   ┌──────────┼──────────┐
                                   ▼          ▼          ▼
                              ChatPage  Sidebar  ChatMessage
```

## 🎯 Backend Requirements

### 1. Add Handlers to NotificationGateway

```typescript
// notification.gateway.ts
import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  SubscribeMessage,     // ← ADD
  MessageBody,          // ← ADD
  ConnectedSocket,      // ← ADD
} from "@nestjs/websockets";
import { Server, Socket } from "socket.io";

@WebSocketGateway({
  cors: true,
  namespace: isProd ? "/api/api/notification" : "/notification",
})
export class NotificationGateway implements OnGatewayInit, OnGatewayConnection {
  @WebSocketServer() server: Server;

  // ✅ Handler for dynamic join
  @SubscribeMessage('join')
  handleJoinGroup(
    @ConnectedSocket() client: Socket,
    @MessageBody() groupId: string,
  ) {
    client.join(groupId);
    this.logger.debug(`Client ${client.id} joined: ${groupId}`);
    return { success: true, groupId };
  }

  // ✅ Handler for dynamic leave
  @SubscribeMessage('leave')
  handleLeaveGroup(
    @ConnectedSocket() client: Socket,
    @MessageBody() groupId: string,
  ) {
    client.leave(groupId);
    this.logger.debug(`Client ${client.id} left: ${groupId}`);
    return { success: true, groupId };
  }

  // Update method signature to support custom event names
  sendToGroup(
    groupId: string,
    data: NotificationPayload,
    emitter: string = "notify"  // ← Add parameter
  ) {
    this.server.to(groupId).emit(emitter, data);
    this.logger.debug(`sendToGroup ${groupId} on ${emitter}`);
  }
}
```

### 2. Send Events from Services

#### Example: Facebook Message Service

```typescript
// facebook-message.service.ts
import { Injectable } from '@nestjs/common';
import { NotificationGateway } from '@/interfaces/notification.gateway';

@Injectable()
export class FacebookMessageService {
  constructor(
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async createMessage(dto: CreateMessageDto) {
    // 1. Save message to database
    const newMessage = await this.messageRepository.save({...});
    
    // 2. Update conversation snippet
    await this.conversationRepository.update(
      dto.conversationId,
      { snippet: dto.text, updatedAt: new Date() }
    );
    
    const updatedConversation = await this.conversationRepository.findOne(
      dto.conversationId
    );
    
    // 3. ✅ Send real-time events to frontend
    const roomId = `channel:${dto.channelId}`;
    
    // Send new message event
    this.notificationGateway.sendToGroup(
      roomId,
      newMessage,
      `channel:${dto.channelId}:new_message`  // ← Custom event name
    );
    
    // Send conversation update event
    this.notificationGateway.sendToGroup(
      roomId,
      updatedConversation,
      `channel:${dto.channelId}:conversation_update`
    );
    
    return newMessage;
  }
}
```

### 3. Event Naming Convention

```typescript
// Pattern: {resource}:{id}:{action}

✅ GOOD:
- `channel:123:new_message`
- `channel:123:conversation_update`
- `channel:123:typing_start`
- `user:456:notification`

❌ BAD:
- `new_message` (too generic)
- `message` (ambiguous)
- `update` (what resource?)
```

## 📱 Frontend Integration

### 1. Socket Connection (Already Setup)

```typescript
// SocketContext.tsx - Already implemented
const socket = io(`${API_BASE_URL}/notification`, {
  query: { userId: user.id },
  transports: ["websocket"],
})
```

### 2. Auto Join Channel Room

```typescript
// ChatEventProvider - Already implemented
useEffect(() => {
  if (!socket || !channelId) return

  // ✅ Auto join channel room
  const roomId = `channel:${channelId}`
  joinGroup(roomId)

  // ✅ Auto leave when unmount
  return () => {
    leaveGroup(roomId)
  }
}, [socket, channelId, joinGroup, leaveGroup])
```

### 3. Listen to Events in Components

```typescript
// ChatPage.tsx
import { useChatMessage, useConversationUpdate } from '@/context/ChatEventContext'

function ChatPage() {
  // Listen to new messages
  useChatMessage(
    useCallback((message: FacebookMessage) => {
      console.log('New message:', message)
      setMessages(prev => [...prev, message])
    }, [])
  )

  // Listen to conversation updates
  useConversationUpdate(
    useCallback((conversation: FacebookConversation) => {
      console.log('Conversation updated:', conversation)
      updateConversationInList(conversation)
    }, [])
  )
}
```

## 🔍 Testing Guide

### Backend Testing

```bash
# 1. Start backend
npm run start:dev

# 2. Use Socket.IO Admin UI or wscat
npm install -g wscat
wscat -c "ws://localhost:3000/notification?userId=123"

# 3. Test join group
> {"event":"join","data":"channel:1"}

# 4. Check logs
# Should see: "Client xxx joined: channel:1"
```

### Frontend Testing

```typescript
// Open browser console
// Should see logs:
[ChatEventProvider] New message received: {...}
[ChatEventProvider] Conversation updated: {...}
```

## 🚨 Common Issues & Solutions

### Issue 1: Frontend không nhận được events

**Symptoms:**
- Backend gửi events nhưng frontend không log gì

**Debug:**
```typescript
// Add debug logs in ChatEventProvider
useEffect(() => {
  console.log('🔌 Socket connected:', !!socket)
  console.log('📍 Channel ID:', channelId)
  console.log('🏠 Joining room:', `channel:${channelId}`)
  
  socket?.on(`channel:${channelId}:new_message`, (data) => {
    console.log('✅ Received new_message event:', data)
  })
}, [socket, channelId])
```

**Solutions:**
- ✅ Check socket connection: `socket.connected`
- ✅ Check event name spelling: `channel:${channelId}:new_message`
- ✅ Check backend has `@SubscribeMessage('join')` handler
- ✅ Check CORS configuration in backend

### Issue 2: Memory leaks

**Symptoms:**
- Multiple subscriptions
- Events triggered multiple times

**Solutions:**
- ✅ Always use `useCallback` for event handlers
- ✅ Provider auto cleanup on unmount
- ✅ Check React DevTools for duplicate providers

### Issue 3: Events gửi đến wrong users

**Symptoms:**
- User A nhận events của User B

**Solutions:**
- ✅ Use `sendToGroup` with `channel:${channelId}` room
- ✅ Don't use `sendToAll` unless really broadcast
- ✅ Users must join correct room before receiving events

## 📊 Performance Best Practices

### Backend

```typescript
// ❌ BAD: sendToAll for channel-specific events
sendToAll({ type: 'NEW_MESSAGE', channelId: 123 })
// → All connected users receive, even if not in channel

// ✅ GOOD: sendToGroup to specific room
sendToGroup(`channel:123`, message, 'channel:123:new_message')
// → Only users in channel:123 room receive
```

### Frontend

```typescript
// ❌ BAD: Inline callback → re-subscribe every render
useChatMessage((msg) => setMessages([...messages, msg]))

// ✅ GOOD: useCallback → stable reference
useChatMessage(
  useCallback((msg) => {
    setMessages(prev => [...prev, msg])
  }, [])
)
```

## 🎓 Summary Checklist

### Backend Setup
- [ ] Add `@SubscribeMessage('join')` handler
- [ ] Add `@SubscribeMessage('leave')` handler
- [ ] Update `sendToGroup` to accept custom event name
- [ ] Use consistent event naming: `{resource}:{id}:{action}`
- [ ] Send events from services after DB operations

### Frontend Setup
- [x] SocketProvider connects with userId
- [x] ChatEventProvider auto joins/leaves channel room
- [x] Custom hooks handle subscriptions
- [x] Auto cleanup on unmount

### Testing
- [ ] Test join/leave group functionality
- [ ] Verify events received in browser console
- [ ] Check no duplicate subscriptions
- [ ] Test cleanup when switching channels

---

**Status: ✅ Frontend Ready | ⏳ Backend Needs Updates**

Frontend đã sẵn sàng. Backend cần thêm handlers cho `join`/`leave` events.

