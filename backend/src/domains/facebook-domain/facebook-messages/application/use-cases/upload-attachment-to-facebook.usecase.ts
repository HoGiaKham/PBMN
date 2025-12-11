import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import FormData from "form-data";
import { firstValueFrom } from "rxjs";
import {
  FacebookAttachmentUploadFailedException,
} from "src/common/exceptions";
import { AttachmentType } from "src/shared/enums/attachment.enums";
import { FACEBOOK_MESSAGE_ATTACHMENTS_ENDPOINT } from "src/shared/value-objects/facebook.constants";

/**
 * Use case: Upload attachment lên Facebook Message Attachments API
 */
@Injectable()
export class UploadAttachmentToFacebookUseCase {
  private readonly logger = new Logger(UploadAttachmentToFacebookUseCase.name);

  constructor(private readonly httpService: HttpService) {}

  async execute(
    pageId: string,
    fileBuffer: Buffer,
    filename: string,
    mimeType: string,
    attachmentType: AttachmentType,
    accessToken: string,
  ): Promise<string> {
    try {
      const form = new FormData();
      form.append(
        "message",
        JSON.stringify({
          attachment: {
            type: attachmentType,
            payload: {
              is_reusable: true, // Video/file/audio không thể reusable lâu dài
            },
          },
        }),
      );
      form.append("filedata", fileBuffer, {
        filename,
        contentType: mimeType,
      });

      const response = await firstValueFrom(
        this.httpService.post(
          FACEBOOK_MESSAGE_ATTACHMENTS_ENDPOINT(pageId),
          form,
          {
            params: { access_token: accessToken },
            headers: form.getHeaders(),
          },
        ),
      );

      const attachmentId = response.data.attachment_id;

      if (!attachmentId) {
        throw new FacebookAttachmentUploadFailedException(
          "Facebook không trả về attachment_id",
          filename,
        );
      }

      return attachmentId;
    } catch (error) {
      this.logger.error(
        `Failed to upload attachment to Facebook: ${filename}`,
        error.stack,
      );

      const fbError = error?.response?.data?.error;
      throw new FacebookAttachmentUploadFailedException(
        fbError?.message || error.message || "Unknown error",
        filename,
        fbError,
      );
    }
  }
}

