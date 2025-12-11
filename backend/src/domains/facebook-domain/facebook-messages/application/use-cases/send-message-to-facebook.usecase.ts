import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { firstValueFrom } from "rxjs";
import {
  FacebookMessageSendFailedException,
  throwFacebookException,
  ValidationException,
} from "src/common/exceptions";
import { AttachmentType } from "src/shared/enums/attachment.enums";
import { FACEBOOK_SEND_MESSAGE_ENDPOINT } from "src/shared/value-objects/facebook.constants";
import {
  AttachmentInfo,
} from "../dto/send-facebook-message.dto";
import { NormalizedAttachment } from "src/domains/message/domain/types/normalized-attachment.type";
import { GetOrUploadAttachmentUseCase } from "./get-or-upload-attachment.usecase";

/**
 * Use case: Gửi tin nhắn đến Facebook và trả về metadata đầy đủ cho attachments
 * Mỗi attachment sẽ có message_id (mid) tương ứng với request gửi đến Facebook
 * 
 * ⚠️ Method này CHỈ gửi lên Facebook, KHÔNG lưu vào database
 * Database sẽ được xử lý bởi MessageService/UseCase
 *
 * @returns {
 *   message_id: string - Main message ID (text message hoặc attachment đầu tiên)
 *   attachments?: Array<NormalizedAttachment> - Metadata đầy đủ cho mỗi attachment (mid, attachmentId, name, type, url, mimeType, size, etc.)
 * }
 */
@Injectable()
export class SendMessageToFacebookUseCase {
  private readonly logger = new Logger(SendMessageToFacebookUseCase.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly getOrUploadAttachmentUseCase: GetOrUploadAttachmentUseCase,
  ) {}

  async execute(
    psid: string,
    message: string | undefined,
    accessToken: string,
    pageId: string,
    attachments?: Array<AttachmentInfo>,
    replyMessageId?: string,
  ): Promise<{
    message_id: string;
    attachments?: NormalizedAttachment[];
  }> {
    const params = { access_token: accessToken };

    // Nếu có attachments, gửi từng attachment riêng lẻ
    if (attachments && attachments.length > 0) {
      try {
        let mainMessageId: string | undefined;
        const attachmentsMetadata: NormalizedAttachment[] = [];

        // Gửi text message trước (nếu có)
        if (message) {
          const messagePayload: any = {
            recipient: { id: psid },
            message: { text: message },
            messaging_type: "MESSAGE_TAG",
            tag: "HUMAN_AGENT",
          };
          
          // Add reply metadata if replyMessageId is provided
          if (replyMessageId) {
            messagePayload.message.metadata = `REPLY_TO_${replyMessageId}`;
          }
          
          const textResponse = await firstValueFrom(
            this.httpService.post(
              FACEBOOK_SEND_MESSAGE_ENDPOINT,
              messagePayload,
              { params },
            ),
          );
          mainMessageId = textResponse.data.message_id;
        }

        // Gửi từng attachment với ĐÚNG TYPE
        for (let i = 0; i < attachments.length; i++) {
          const attachment = attachments[i];
          let attachmentId: string | undefined = attachment.attachmentId;
          let attachmentMsgId: string | undefined;

          // Chỉ IMAGE mới có attachmentId trong entity upload_files
          // VIDEO/FILE/AUDIO không có attachmentId vì không thể reusable lâu dài
          if (attachment.type === AttachmentType.IMAGE && attachmentId) {
            // IMAGE với attachmentId → dùng payload với attachment_id
            const payload = {
              recipient: { id: psid },
              message: {
                attachment: {
                  type: attachment.type,
                  payload: {
                    attachment_id: attachmentId,
                  },
                },
              },
            };

            const response = await firstValueFrom(
              this.httpService.post(FACEBOOK_SEND_MESSAGE_ENDPOINT, payload, {
                params,
              }),
            );

            attachmentMsgId = response.data.message_id;

            // Nếu không có text message, dùng message_id của attachment đầu tiên
            if (!mainMessageId && i === 0) {
              mainMessageId = attachmentMsgId;
            }
          } else {
            // VIDEO/FILE/AUDIO hoặc IMAGE không có attachmentId → upload trong lúc gửi
            attachmentId = await this.getOrUploadAttachmentUseCase.execute(
              pageId,
              attachment.id,
              attachment.type,
              accessToken,
              attachment.url, // URL từ DTO = relativePath
              attachment.name, // Tên file từ DTO
              attachment.mimeType, // MIME type từ DTO
            );

            if (!attachmentId) {
              throw new FacebookMessageSendFailedException(
                `Không thể upload attachment ${attachment.id} lên Facebook`,
                psid,
              );
            }

            // Gửi với attachment_id vừa upload
            const payload = {
              recipient: { id: psid },
              message: {
                attachment: {
                  type: attachment.type,
                  payload: {
                    attachment_id: attachmentId,
                  },
                },
              },
            };

            const response = await firstValueFrom(
              this.httpService.post(FACEBOOK_SEND_MESSAGE_ENDPOINT, payload, {
                params,
              }),
            );

            attachmentMsgId = response.data.message_id;

            // Nếu không có text message, dùng message_id của attachment đầu tiên
            if (!mainMessageId && i === 0) {
              mainMessageId = attachmentMsgId;
            }
          }

          // Lưu metadata cho attachment này với message_id (mid) từ response
          if (attachmentMsgId) {
            // Build URL từ bucket và relativePath nếu có
            let attachmentUrl: string | null = null;
            if (attachment.url) {
              const firstSlashIndex = attachment.url.indexOf("/");
              if (firstSlashIndex > 0) {
                const bucket = attachment.url.substring(0, firstSlashIndex);
                const relativePath = attachment.url.substring(
                  firstSlashIndex + 1,
                );
                attachmentUrl = `${bucket}/${relativePath}`;
              } else {
                attachmentUrl = attachment.url;
              }
            }

            attachmentsMetadata.push({
              id: attachmentMsgId, // Message ID (mid) - ID của message từ Facebook response
              type: attachment.type as NormalizedAttachment["type"],
              size: attachment.size || null,
              url: attachmentUrl,
              mimeType: attachment.mimeType || null,
              name: attachment.name || null,
              attachmentId: attachmentId || null, // Facebook attachment_id
            });
          }
        }

        if (!mainMessageId) {
          throw new FacebookMessageSendFailedException(
            "Không nhận được message_id từ Facebook",
            psid,
          );
        }

        // Return message_id và attachments metadata với đầy đủ mid và attachmentId
        return {
          message_id: mainMessageId,
          attachments:
            attachmentsMetadata.length > 0 ? attachmentsMetadata : undefined,
        };
      } catch (error) {
        this.logger.error(`Failed to send message to ${psid}`, error.stack);
        throwFacebookException(error, "Không thể gửi tin nhắn");
      }
    } else {
      // Gửi text message thông thường
      if (!message) {
        throw new ValidationException(
          "Phải có message hoặc attachments để gửi",
        );
      }

      const payload = {
        recipient: { id: psid },
        message: { text: message },
        messaging_type: "MESSAGE_TAG",
        tag: "HUMAN_AGENT",
      };

      try {
        const response = await firstValueFrom(
          this.httpService.post(FACEBOOK_SEND_MESSAGE_ENDPOINT, payload, {
            params,
          }),
        );

        return {
          message_id: response.data.message_id,
        };
      } catch (error) {
        throwFacebookException(error, "Không thể gửi tin nhắn");
      }
    }
  }
}

