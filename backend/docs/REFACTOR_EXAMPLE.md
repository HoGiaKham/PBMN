# Refactor Example: facebook-message.service.ts

## Before

```typescript
async handleSendMessage(user: User, dto: SendFacebookMessageDto) {
  try {
    const { id: userId, username } = user;
    const { psid, message, conversationId, channelId, attachments } = dto;

    const channel: Channel = await this.channelsService.getById(userId, channelId);
    const accessToken = channel.accountChannels?.find(ac => ac.userId === userId)?.accessToken;

    if (!accessToken) {
      throw new NotFoundException("Không tìm thấy pageAccessToken cho user/channel");
    }

    const fbResponse = await this.sendToFacebook(psid, message, accessToken, attachments);
    // ... rest of logic
    
    return { success: true, messageId: fbResponse.message_id };
  } catch (error) {
    return { success: false, message: error?.response?.error?.message };
  }
}

private async sendToFacebook(...) {
  try {
    const response = await firstValueFrom(
      this.httpService.post(FACEBOOK_SEND_MESSAGE_ENDPOINT, payload, { params })
    );
    return response.data;
  } catch (error) {
    throw new BadRequestException(error?.response?.data || "Không thể gửi tin nhắn Facebook");
  }
}
```

## After

```typescript
import { FacebookApiException, ResourceNotFoundException, UnauthorizedException } from '@/common/exceptions/business.exception';

async handleSendMessage(user: User, dto: SendFacebookMessageDto) {
  const { id: userId, username } = user;
  const { psid, message, conversationId, channelId, attachments } = dto;

  // 1. Validate channel access
  const channel = await this.channelsService.getById(userId, channelId);
  if (!channel) {
    throw new ResourceNotFoundException('Channel', channelId);
  }

  const accessToken = channel.accountChannels?.find(ac => ac.userId === userId)?.accessToken;
  if (!accessToken) {
    throw new UnauthorizedException('Bạn không có quyền gửi tin nhắn cho channel này');
  }

  // 2. Send to Facebook
  const fbResponse = await this.sendToFacebook(psid, message, accessToken, attachments);
  
  const sentAt = new Date();

  // 3. Get attachment details
  const normalizedAttachments = await this.getNormalizedAttachments(
    attachments,
    fbResponse.attachment_message_ids,
    accessToken
  );

  // 4. Save message
  const newMsg = await this.createMessage({
    messageId: fbResponse.message_id,
    conversationId,
    channelId,
    senderPsid: psid,
    senderName: username,
    message: message || undefined,
    attachments: normalizedAttachments,
    sentAt,
    fromInternal: true,
    internalUserId: userId,
    direction: "outbound",
  });

  // 5. Update conversation
  await this.updateConversationAfterSend(conversationId, message, normalizedAttachments, sentAt, channelId);

  // 6. Send socket events
  this.sendSocketEvents(channelId, newMsg, conversation);

  // Return simple response - không cần success flag nữa
  return { messageId: fbResponse.message_id };
}

private async sendToFacebook(
  psid: string,
  message: string | undefined,
  accessToken: string,
  attachments?: Array<{ id: string; type: string }>,
) {
  const params = { access_token: accessToken };

  // Validate input
  if (!message && (!attachments || attachments.length === 0)) {
    throw new ValidationException("Phải có message hoặc attachments để gửi");
  }

  try {
    // Gửi text message và attachments
    const result = await this.sendTextAndAttachments(psid, message, attachments, params);
    return result;
  } catch (error) {
    // Parse Facebook error
    const fbError = error?.response?.data?.error;
    throw new FacebookApiException(
      fbError?.message || "Không thể gửi tin nhắn",
      fbError
    );
  }
}

// Helper method để tách logic
private async sendTextAndAttachments(
  psid: string,
  message: string | undefined,
  attachments: Array<{ id: string; type: string }> | undefined,
  params: any
) {
  let mainMessageId: string | undefined;
  const attachmentMessageIds: string[] = [];

  // Send text message first
  if (message) {
    const response = await firstValueFrom(
      this.httpService.post(FACEBOOK_SEND_MESSAGE_ENDPOINT, {
        recipient: { id: psid },
        message: { text: message },
      }, { params })
    );
    mainMessageId = response.data.message_id;
  }

  // Send attachments
  if (attachments && attachments.length > 0) {
    for (let i = 0; i < attachments.length; i++) {
      const response = await this.sendAttachment(psid, attachments[i], params);
      const attachmentMsgId = response.data.message_id;
      attachmentMessageIds.push(attachmentMsgId);

      if (!mainMessageId && i === 0) {
        mainMessageId = attachmentMsgId;
      }
    }
  }

  if (!mainMessageId) {
    throw new FacebookApiException("Không nhận được message_id từ Facebook");
  }

  return {
    message_id: mainMessageId,
    attachment_message_ids: attachmentMessageIds
  };
}

private async sendAttachment(
  psid: string,
  attachment: { id: string; type: string },
  params: any
) {
  return await firstValueFrom(
    this.httpService.post(
      FACEBOOK_SEND_MESSAGE_ENDPOINT,
      {
        recipient: { id: psid },
        message: {
          attachment: {
            type: attachment.type,
            payload: { attachment_id: attachment.id },
          },
        },
      },
      { params }
    )
  );
}

// Extract attachment normalization
private async getNormalizedAttachments(
  attachments: Array<{ id: string; type: string }> | undefined,
  attachmentMessageIds: string[] | undefined,
  accessToken: string
): Promise<{ data: NormalizedAttachment[] } | null> {
  if (!attachments || attachments.length === 0 || !attachmentMessageIds) {
    return null;
  }

  try {
    const allAttachments: NormalizedAttachment[] = [];

    for (const msgId of attachmentMessageIds) {
      const messageData = await this.getMessageFromFacebook(msgId, accessToken);
      if (messageData?.attachments) {
        const normalized = this.normalizeFacebookAttachments(messageData.attachments);
        if (normalized?.data) {
          allAttachments.push(...normalized.data);
        }
      }
    }

    return allAttachments.length > 0 ? { data: allAttachments } : null;
  } catch (error) {
    // Log warning nhưng không throw - attachments không phải critical
    this.logger.warn(`Không thể lấy attachment details: ${error.message}`);
    
    // Return minimal info
    return {
      data: attachments.map(att => ({
        id: att.id,
        type: att.type,
        url: null,
        size: null,
        mimeType: null,
        name: null,
      })),
    };
  }
}

// Extract conversation update logic
private async updateConversationAfterSend(
  conversationId: number,
  message: string | undefined,
  attachments: { data: NormalizedAttachment[] } | null,
  sentAt: Date,
  channelId: number
) {
  const conversation = await this.conversationRepo.findOne({
    where: { id: conversationId },
  });

  if (!conversation) {
    throw new ResourceNotFoundException('Conversation', conversationId);
  }

  const snippet = generateConversationSnippet(
    message || null,
    attachments,
    "outbound",
    conversation.userName,
  );

  conversation.snippet = snippet;
  conversation.lastMessageAt = sentAt;
  conversation.isRead = true;

  return await this.conversationRepo.save(conversation);
}
```

## Key Improvements

1. **Loại bỏ `{ success, message }` pattern:**
   - Success case: Return data trực tiếp
   - Error case: Throw exception

2. **Exceptions rõ ràng hơn:**
   - `ResourceNotFoundException` cho missing resources
   - `UnauthorizedException` cho permission issues
   - `FacebookApiException` cho Facebook API errors
   - `ValidationException` cho input validation

3. **Code dễ đọc hơn:**
   - Extract các helper methods
   - Mỗi method có single responsibility
   - Không có nested try-catch

4. **Frontend usage trở nên đơn giản:**

```typescript
// Before
const result = await sendMessage(data)
if (result.success) {
  toast.success('Gửi thành công')
} else {
  toast.error(result.message)
}

// After
try {
  await sendMessage(data)
  toast.success('Gửi thành công')
} catch (error) {
  const apiError = ApiError.fromResponse(error)
  toast.error(apiError.getUserMessage())
}

// Or even simpler với ErrorHandler
const result = await ErrorHandler.wrapAsync(
  () => sendMessage(data),
  { showToast: true }
)
if (result) {
  toast.success('Gửi thành công')
}
```

