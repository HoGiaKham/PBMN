import {
  Controller,
  Post,
  Get,
  Query,
  UploadedFiles,
  UseInterceptors,
  Body,
  UseGuards,
  BadRequestException,
  NotFoundException,
  Res,
  StreamableFile,
} from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import { Response } from "express";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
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
  ) {}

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

    const result = await this.facebookAttachmentsService.getAttachmentFile(attachmentId);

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
   * Get multiple attachments metadata
   * 
   * GET /facebook/attachments/metadata?ids=id1,id2,id3
   * 
   * Query:
   * - ids: string (comma-separated attachment IDs)
   * 
   * Response:
   * {
   *   attachments: [
   *     { id, filename, mimeType, size, type, ... }
   *   ]
   * }
   */
  @Get("metadata")
  async getAttachmentsMetadata(
    @Query("ids") idsString: string,
  ) {
    if (!idsString) {
      throw new BadRequestException("ids parameter is required");
    }

    const ids = idsString.split(",").map(id => id.trim()).filter(Boolean);

    if (ids.length === 0) {
      throw new BadRequestException("No valid IDs provided");
    }

    const attachments = await this.facebookAttachmentsService.getAttachmentsMetadata(ids);

    return {
      count: attachments.length,
      attachments,
    };
  }

  /**
   * Get Facebook profile picture
   * 
   * GET /facebook/attachments/profile-picture?psid={psid}&accessToken={token}
   * 
   * Query:
   * - psid: string (Page-Scoped ID của user)
   * - accessToken: string (Page Access Token)
   * 
   * Response:
   * {
   *   success: true,
   *   psid: "123456",
   *   profilePicUrl: "https://..."
   * }
   * 
   * Note: Kết quả được cache trong 1 giờ
   */
  @Get("profile-picture")
  async getProfilePicture(
    @Query("psid") psid: string,
    @Query("accessToken") accessToken: string,
  ) {
    if (!psid || !accessToken) {
      throw new BadRequestException("psid and accessToken are required");
    }

    const profilePicUrl =
      await this.facebookAttachmentsService.getProfilePicture(
        psid,
        accessToken,
      );

    if (!profilePicUrl) {
      throw new NotFoundException(`Profile picture not found for PSID: ${psid}`);
    }

    return {
      success: true,
      psid,
      profilePicUrl,
    };
  }
}

