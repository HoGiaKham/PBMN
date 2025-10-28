import { HttpService } from "@nestjs/axios";
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import { Inject, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Cache } from "cache-manager";
import FormData from "form-data";
import { Client } from "minio";
import { extname } from "path";
import { firstValueFrom } from "rxjs";
import { FacebookAttachmentUploadFailedException } from "src/common/exceptions";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { Readable } from "stream";
import { In, Repository } from "typeorm";
import { UploadFile } from "../../upload/entities/upload-file.entity";


/**
 * Service quản lý upload attachments lên Facebook
 * Upload file lên Facebook Message Attachments API và lưu metadata vào DB
 */
@Injectable()
export class FacebookAttachmentsService {
  private readonly logger = new Logger(FacebookAttachmentsService.name);

  constructor(
    private readonly httpService: HttpService,
    @InjectRepository(UploadFile)
    private readonly uploadFileRepo: Repository<UploadFile>,
    @Inject("MINIO_CLIENT")
    private readonly minioClient: Client,
    @Inject(CACHE_MANAGER)
    private readonly cacheManager: Cache,
  ) { }

  /**
   * Upload attachment lên Facebook và lưu vào DB
   * 
   * Flow:
   * 1. Xác định type từ mimetype (image/video/audio/file)
   * 2. Upload với FormData (multipart/form-data) lên Facebook
   * 3. Set is_reusable=true để có thể gửi lại attachment này nhiều lần
   * 4. Lưu metadata vào DB (UploadFile) với destination="facebook-attachment"
   * 5. Return attachment_id, type, và url từ DB
   * 
   * Endpoint: POST /{pageId}/message_attachments
   * 
   * @param file - File from multer
   * @param pageId - Facebook Page ID
   * @param accessToken - Page Access Token
   * @param userId - User ID để lưu vào DB (optional)
   * @returns Object chứa id, type, url, name, mimeType, size
   */
  async uploadAttachmentToFacebook(
    file: Express.Multer.File,
    pageId: string,
    accessToken: string,
    userId?: number,
  ): Promise<{
    id: string;
    type: "image" | "video" | "audio" | "file" | "template";
    url?: string;
    name?: string;
    mimeType?: string;
    size?: number;
  }> {
    // Xác định type dựa vào mime type
    let attachmentType: "image" | "video" | "audio" | "file" | "template" = "file";
    if (file.mimetype.startsWith("image/")) {
      attachmentType = "image";
    } else if (file.mimetype.startsWith("video/")) {
      attachmentType = "video";
    } else if (file.mimetype.startsWith("audio/")) {
      attachmentType = "audio";
    }

    // Prepare FormData for Facebook
    const form = new FormData();
    form.append("message", JSON.stringify({
      attachment: {
        type: attachmentType,
        payload: {
          is_reusable: true,
        },
      },
    }));
    form.append("filedata", file.buffer, {
      filename: file.originalname,
      contentType: file.mimetype,
    });

    const url = `${FACEBOOK_GRAPH_API_URL}/${pageId}/message_attachments`;

    let attachmentId: string;

    try {
      const response = await firstValueFrom(
        this.httpService.post(url, form, {
          params: { access_token: accessToken },
          headers: form.getHeaders(),
        }),
      );

      attachmentId = response.data.attachment_id;

      this.logger.log(
        `Successfully uploaded attachment to Facebook: ${file.originalname} (ID: ${attachmentId})`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to upload attachment to Facebook: ${file.originalname}`,
        error.stack,
      );

      const fbError = error?.response?.data?.error;
      throw new FacebookAttachmentUploadFailedException(
        fbError?.message || error.message || "Unknown error",
        file.originalname,
        fbError,
      );
    }

    // Lưu metadata vào DB
    try {
      const uploadEntity = this.uploadFileRepo.create({
        bucket: "facebook", // Virtual bucket for Facebook attachments
        filename: file.originalname,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        relativePath: `facebook/attachments/${attachmentId}`, // Virtual path
        userId: userId ?? null,
        extension: extname(file.originalname).replace(".", ""),
        destination: "facebook-attachment",
      });

      await this.uploadFileRepo.save(uploadEntity);

      this.logger.log(
        `Saved Facebook attachment metadata to DB: ${file.originalname} (DB ID: ${uploadEntity.id})`,
      );

      // Return full metadata
      return {
        id: attachmentId, // Facebook attachment ID
        type: attachmentType,
        url: undefined, // Facebook không trả về URL, chỉ có attachment_id
        name: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
      };
    } catch (error) {
      this.logger.error(
        `Failed to save attachment metadata to DB: ${file.originalname}`,
        error.stack,
      );

      // Không throw error ở đây vì upload Facebook đã thành công
      // Chỉ return basic info
      return {
        id: attachmentId,
        type: attachmentType,
        name: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
      };
    }
  }

  /**
   * Get attachment file by ID and stream from MinIO
   * 
   * Flow:
   * 1. Query DB để tìm attachment by ID (upload_file.id) hoặc by relativePath (chứa Facebook attachment_id)
   * 2. Nếu bucket là "facebook" (virtual) → không thể stream (Facebook không cho download)
   * 3. Nếu bucket là real MinIO bucket → stream file từ MinIO
   * 
   * @param attachmentId - DB ID hoặc Facebook attachment ID
   * @returns Stream và metadata
   */
  async getAttachmentFile(attachmentId: string): Promise<{
    stream: Readable;
    filename: string;
    mimeType: string;
    size: number;
  } | null> {
    // Try to find by ID first (numeric ID)
    let uploadFile: UploadFile | null = null;

    const isNumericId = /^\d+$/.test(attachmentId);
    if (isNumericId) {
      uploadFile = await this.uploadFileRepo.findOne({
        where: { id: parseInt(attachmentId, 10) },
      });
    }

    // If not found, try to find by relativePath (Facebook attachment ID)
    if (!uploadFile) {
      uploadFile = await this.uploadFileRepo.findOne({
        where: { relativePath: `facebook/attachments/${attachmentId}` },
      });
    }

    if (!uploadFile) {
      this.logger.warn(`Attachment not found: ${attachmentId}`);
      return null;
    }

    // Check if it's a Facebook attachment (virtual bucket)
    if (uploadFile.bucket === "facebook") {
      throw new NotFoundException(
        `Cannot stream Facebook attachment. Facebook does not provide download URLs for reusable attachments. Use attachment_id to send messages instead.`,
      );
    }

    // Stream from MinIO for real bucket
    try {
      const stream = await this.minioClient.getObject(
        uploadFile.bucket,
        uploadFile.relativePath,
      );

      return {
        stream,
        filename: uploadFile.filename,
        mimeType: uploadFile.mimeType,
        size: uploadFile.size,
      };
    } catch (error) {
      this.logger.error(
        `Failed to stream file from MinIO: ${uploadFile.relativePath}`,
        error.stack,
      );
      throw new NotFoundException(
        `File not found in storage: ${uploadFile.filename}`,
      );
    }
  }

  /**
   * Get multiple attachments metadata
   * 
   * @param attachmentIds - Array of DB IDs or Facebook attachment IDs
   * @returns Array of attachment metadata
   */
  async getAttachmentsMetadata(attachmentIds: string[]): Promise<UploadFile[]> {
    if (attachmentIds.length === 0) {
      return [];
    }

    // Separate numeric IDs and Facebook attachment IDs
    const numericIds: number[] = [];
    const facebookAttachmentIds: string[] = [];

    attachmentIds.forEach((id) => {
      if (/^\d+$/.test(id)) {
        numericIds.push(parseInt(id, 10));
      } else {
        facebookAttachmentIds.push(id);
      }
    });

    const results: UploadFile[] = [];

    // Query by numeric IDs
    if (numericIds.length > 0) {
      const byIds = await this.uploadFileRepo.find({
        where: { id: In(numericIds) },
      });
      results.push(...byIds);
    }

    // Query by Facebook attachment IDs (relativePath)
    if (facebookAttachmentIds.length > 0) {
      const relativePaths = facebookAttachmentIds.map(
        (id) => `facebook/attachments/${id}`,
      );
      const byPaths = await this.uploadFileRepo.find({
        where: { relativePath: In(relativePaths) },
      });
      results.push(...byPaths);
    }

    return results;
  }

  /**
   * Get Facebook profile picture
   * 
   * Flow:
   * 1. Check cache first (key: `fb-profile-pic:${psid}`)
   * 2. If cached → return cached URL
   * 3. If not cached → call Facebook API
   * 4. Cache result for 1 hour (3600 seconds)
   * 5. Return profile picture URL
   * 
   * @param psid - Page-Scoped ID (PSID) của user
   * @param accessToken - Page Access Token
   * @returns Profile picture URL hoặc null
   */
  async getProfilePicture(
    psid: string,
    accessToken: string,
  ): Promise<string | null> {
    const cacheKey = `facebook:profile-pic:${psid}`;

    // Check cache first
    const cachedUrl = await this.cacheManager.get<string>(cacheKey);
    if (cachedUrl) {
      return cachedUrl;
    }

    // Call Facebook API
    try {
      const url = `${FACEBOOK_GRAPH_API_URL}/${psid}`;
      const response = await firstValueFrom(
        this.httpService.get(url, {
          params: {
            fields: "profile_pic",
            access_token: accessToken,
          },
        }),
      );

      const profilePicUrl = response.data?.profile_pic || null;

      if (profilePicUrl) {
        // Cache for 1 hour (3600 seconds)
        await this.cacheManager.set(cacheKey, profilePicUrl, 3600000);
        this.logger.log(`Cached profile picture for PSID: ${psid}`);
      }

      return profilePicUrl;
    } catch (error) {
      this.logger.error(
        `Failed to fetch profile picture for PSID: ${psid}`,
        error.stack,
      );
      return null;
    }
  }
}

