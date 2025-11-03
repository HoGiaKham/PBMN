import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import { Response } from "express";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { FacebookAttachmentsService } from "./facebook-attachments.service";

/**
 * Controller xử lý Facebook attachments
 * Base route: /facebook/attachments
 */
@Controller("facebook/attachments")
@UseGuards(JwtAuthGuard)
export class FacebookAttachmentsController {
  constructor(
    private readonly facebookAttachmentsService: FacebookAttachmentsService,
  ) { }

  /**
   * Upload multiple files lên Facebook Message Attachments
   *
   * POST /facebook/attachments/message-attachments
   *
   * Body:
   * - pageId: string (Facebook Page ID)
   * - accessToken: string (Page Access Token)
   * - files: File[] (multipart/form-data)
   *
   * Response:
   * {
   *   success: true,
   *   count: 2,
   *   attachments: [
   *     { id: "fb-attachment-id", type: "image", name: "...", size: 123, ... }
   *   ]
   * }
   */
  @Post("message-attachments")
  @UseInterceptors(FilesInterceptor("files", 10)) // Max 10 files
  async uploadAttachments(
    @UploadedFiles() files: Express.Multer.File[],
    @Body("pageId") pageId: string,
    @Body("accessToken") accessToken: string,
    @CurrentUserId() userId: number,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException("No files provided");
    }

    if (!pageId || !accessToken) {
      throw new BadRequestException("pageId and accessToken are required");
    }

    files.forEach((file) => {
      file.originalname = Buffer.from(file.originalname, "latin1").toString(
        "utf8",
      );
    });

    // Upload từng file và collect results
    const results = await Promise.all(
      files.map((file) =>
        this.facebookAttachmentsService.uploadAttachmentToFacebook(
          file,
          pageId,
          accessToken,
          userId,
        ),
      ),
    );

    return {
      success: true,
      count: results.length,
      attachments: results,
    };
  }

  /**
   * Get danh sách attachments của một Facebook page
   *
   * GET /facebook/attachments/page?pageId={pageId}
   *
   * Query:
   * - pageId: string (Facebook Page ID)
   *
   * Response:
   * {
   *   count: 10,
   *   attachments: [...]
   * }
   */
  @Get("page")
  async getPageAttachments(@Query("pageId") pageId: string) {
    if (!pageId) {
      throw new BadRequestException("pageId is required");
    }

    const attachments =
      await this.facebookAttachmentsService.getPageAttachments(pageId);

    return {
      count: attachments.length,
      attachments,
    };
  }

  /**
   * Get attachment file by ID (stream file binary)
   *
   * GET /facebook/attachments?id={attachmentId}
   *
   * Query:
   * - id: string (attachment ID - có thể là Facebook attachment_id hoặc DB upload_file.id)
   *
   * Response:
   * - Binary file stream (image/video/audio/file)
   * - Headers: Content-Type, Content-Disposition
   */
  @Get()
  async getAttachment(
    @Query("id") attachmentId: string,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    if (!attachmentId) {
      throw new BadRequestException("attachmentId is required");
    }

    const result =
      await this.facebookAttachmentsService.getAttachmentFile(attachmentId);

    if (!result) {
      throw new NotFoundException(`Attachment ${attachmentId} not found`);
    }

    // Set response headers
    res.set({
      "Content-Type": result.mimeType || "application/octet-stream",
      "Content-Disposition": `inline; filename="${result.filename}"`,
      "Content-Length": result.size,
    });

    return new StreamableFile(result.stream);
  }

  /**
   * Get attachments metadata by message ID
   *
   * GET /facebook/attachments/metadata/:messageId?accessToken={accessToken}
   *
   * Params:
   * - messageId: string (Facebook message ID - messageId field)
   *
   * Query:
   * - accessToken: string (Page Access Token - frontend truyền lên)
   *
   * Flow:
   * 1. Call Facebook API với fields: "id,sticker,attachments"
   * 2. Normalize attachments
   * 3. Trả về HttpResult với normalized attachments
   *
   * Response:
   * HttpResult với data: { count, attachments: [...] }
   */
  @Get("metadata/:messageId")
  async getAttachmentsMetadata(
    @Param("messageId") messageId: string,
    @Query("accessToken") accessToken: string,
  ): Promise<HttpResult> {
    if (!messageId) {
      throw new BadRequestException("messageId parameter is required");
    }

    if (!accessToken) {
      throw new BadRequestException("accessToken query parameter is required");
    }

    // Service tự xử lý tất cả logic với accessToken từ frontend
    const result = await this.facebookAttachmentsService.getAttachmentsMetadataByMessageId(
      messageId,
      accessToken
    );

    return {
      success: true,
      message: "Attachments metadata retrieved successfully",
      data: result,
    };
  }
}
