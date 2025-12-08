import { HttpService } from "@nestjs/axios";
import { Inject, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectRepository } from "@nestjs/typeorm";
import FormData from "form-data";
import { Client } from "minio";
import { extname } from "path";
import { firstValueFrom } from "rxjs";
import { FacebookAttachmentUploadFailedException } from "src/common/exceptions";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import {
  normalizeFacebookAttachments,
  normalizeStickerAttachment,
} from "src/common/helper/extract-message-webhook.helper";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { AttachmentType } from "src/shared/enums/attachment.enums";
import { MINIO_CLIENT } from "src/shared/tokens/di.tokens";
import { BUCKET_FACEBOOK_ATTACHMENTS } from "src/shared/value-objects/bucket.constants";
import { TTL_DEFAULT } from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_MESSAGE_ATTACHMENTS_ENDPOINT,
} from "src/shared/value-objects/facebook.constants";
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
  private readonly minioPublicUrl: string;

  constructor(
    private readonly httpService: HttpService,
    @InjectRepository(UploadFile)
    private readonly uploadFileRepo: Repository<UploadFile>,
    @Inject(MINIO_CLIENT)
    private readonly minioClient: Client,
    private readonly configService: ConfigService,
    private readonly cacheService: CacheService,
  ) {
    this.minioPublicUrl =
      this.configService.getOrThrow<string>("MINIO_PUBLIC_URL");
  }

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
    userId?: string,
  ): Promise<{
    id?: string;
    attachmentId?: string;
    type: AttachmentType;
    url?: string;
    name?: string;
    mimeType?: string;
    size?: number;
  }> {
    // Xác định type dựa vào mime type
    let attachmentType: AttachmentType = AttachmentType.FILE;
    if (file.mimetype.startsWith("image/")) {
      attachmentType = AttachmentType.IMAGE;
    } else if (file.mimetype.startsWith("video/")) {
      attachmentType = AttachmentType.VIDEO;
    } else if (file.mimetype.startsWith("audio/")) {
      attachmentType = AttachmentType.AUDIO;
    }

    // ============================================================
    // STEP 1: Upload lên MinIO local để lưu trữ và preview
    // ============================================================
    let minioKey: string;
    const minioBucket = BUCKET_FACEBOOK_ATTACHMENTS; // Bucket riêng cho Facebook attachments

    try {
      // Đảm bảo bucket tồn tại
      const bucketExists = await this.minioClient.bucketExists(minioBucket);
      if (!bucketExists) {
        await this.minioClient.makeBucket(minioBucket, "us-east-1");
      }

      // Generate key: pageId/year/month/day/timestamp-uuid.ext
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const day = String(now.getDate()).padStart(2, "0");
      const ext = extname(file.originalname);
      const safeName = `${Date.now()}-${Math.random().toString(36).substring(7)}${ext}`;
      minioKey = `${pageId}/${year}/${month}/${day}/${safeName}`;

      // Upload to MinIO
      await this.minioClient.putObject(
        minioBucket,
        minioKey,
        file.buffer,
        file.size,
        { "Content-Type": file.mimetype },
      );

      this.logger.log(
        `Uploaded to MinIO: ${file.originalname} → ${minioBucket}/${minioKey}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to upload to MinIO: ${file.originalname}`,
        error.stack,
      );
      throw new FacebookAttachmentUploadFailedException(
        `Failed to upload to local storage: ${error.message}`,
        file.originalname,
        error,
      );
    }

    // ============================================================
    // STEP 2: Upload lên Facebook để lấy attachment_id (image)
    // + Đối với các file khác không thể reusable giống image nên không thể đẩy lên facebook rồi tái sử dụng
    // + Do đó bỏ qua file video hoặc audio, khi gửi message sẽ upload tại thời điểm gửi (sẽ cache lại theo pageId)
    // ============================================================
    let attachmentId: string | null = null;

    if (attachmentType === AttachmentType.IMAGE) {
      const form = new FormData();
      form.append(
        "message",
        JSON.stringify({
          attachment: {
            type: attachmentType,
            payload: {
              is_reusable: true,
            },
          },
        }),
      );
      form.append("filedata", file.buffer, {
        filename: file.originalname,
        contentType: file.mimetype,
      });
      try {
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

        attachmentId = response.data.attachment_id;

        this.logger.log(
          `Uploaded to Facebook: ${file.originalname} → attachment_id: ${attachmentId}`,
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
    }

    // ============================================================
    // STEP 3: Lưu metadata vào DB
    // ============================================================
    try {
      const uploadEntity = this.uploadFileRepo.create({
        bucket: minioBucket, // Real MinIO bucket (không phải "facebook" virtual)
        filename: file.originalname,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        relativePath: minioKey, // MinIO key để stream/preview
        userId: userId ?? null,
        extension: extname(file.originalname).replace(".", ""),
        destination: `facebook-page-${pageId}`, // Lưu pageId để filter
        hash: attachmentId, // Lưu Facebook attachment ID vào hash field
      } as Partial<UploadFile>);

      const savedEntity = await this.uploadFileRepo.save(uploadEntity);

      this.logger.log(
        `Saved metadata: ${file.originalname} (DB: ${savedEntity.id}, FB: ${attachmentId})`,
      );

      // Return metadata - frontend sẽ construct URL từ bucket + relativePath
      return {
        id: savedEntity.id,
        attachmentId: attachmentId ?? undefined, // Facebook attachment ID (để gửi message)
        type: attachmentType,
        name: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
      };
    } catch (error) {
      this.logger.error(
        `Failed to save attachment metadata to DB: ${file.originalname}`,
        error.stack,
      );

      // Không throw error ở đây vì upload đã thành công
      // Chỉ return basic info
      return {
        id: undefined,
        attachmentId: attachmentId ?? undefined,
        type: attachmentType,
        name: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
      };
    }
  }

  /**
   * Get danh sách attachments của một Facebook page
   * Lọc theo destination = facebook-page-{pageId}
   * Sắp xếp theo createdAt DESC (mới nhất trước)
   *
   * @param pageId - Facebook Page ID
   * @returns Danh sách attachments của page (không bao gồm URL - frontend sẽ construct)
   */
  async getPageAttachments(pageId: string): Promise<UploadFile[]> {
    const destination = `facebook-page-${pageId}`;

    return this.uploadFileRepo.find({
      where: { destination },
      order: { createdAt: "DESC" }, // Mới nhất trước
      take: 100, // Limit 100 files gần nhất
    });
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
    // Try to find by ID first (Snowflake string ID)
    let uploadFile: UploadFile | null = null;

    if (/^\d+$/.test(attachmentId)) {
      uploadFile = await this.uploadFileRepo.findOne({
        where: { id: attachmentId },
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
    const snowflakeIds: string[] = [];
    const facebookAttachmentIds: string[] = [];

    attachmentIds.forEach((id) => {
      if (/^\d+$/.test(id)) {
        snowflakeIds.push(id);
      } else {
        facebookAttachmentIds.push(id);
      }
    });

    const results: UploadFile[] = [];

    // Query by numeric IDs
    if (snowflakeIds.length > 0) {
      const byIds = await this.uploadFileRepo.find({
        where: { id: In(snowflakeIds) },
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
   * Get attachments metadata by message ID từ Facebook API
   *
   * Flow:
   * 1. Check cache trước
   * 2. Nếu có cache thì return ngay
   * 3. Nếu không có cache thì call Facebook API với fields: "id,sticker,attachments"
   * 4. Normalize attachments và sticker
   * 5. Lưu vào cache
   * 6. Trả về normalized attachments
   *
   * @param messageId - Facebook message ID (messageId field)
   * @param accessToken - Page Access Token (frontend truyền lên)
   * @returns Normalized attachments array
   */
  async getAttachmentsMetadataByMessageId(
    messageId: string,
    accessToken: string,
  ): Promise<{ count: number; attachments: any[] }> {
    // Build cache key
    const cacheKey = buildCacheKey("facebook:attachments:metadata", {
      messageId,
    });

    // Check cache
    const cached = await this.cacheService.get<{
      count: number;
      attachments: any[];
    }>(cacheKey);
    if (cached) {
      this.logger.debug(
        `Get attachments metadata from cache for messageId: ${messageId}`,
      );
      return cached;
    }

    // 1. Call Facebook API với chỉ 2 fields: id, sticker, attachments
    const { data: fbMessage } = await this.httpService.axiosRef.get<any>(
      `${FACEBOOK_GRAPH_API_URL}/${messageId}`,
      {
        params: {
          access_token: accessToken,
          fields: "id,sticker,attachments", // Chỉ lấy 2 fields như yêu cầu
        },
        headers: { "Cache-Control": "no-store" },
      },
    );

    // 2. Normalize attachments
    let normalizedAttachments: any = null;

    // Normalize attachments nếu có
    if (fbMessage.attachments) {
      normalizedAttachments = normalizeFacebookAttachments(
        fbMessage.attachments,
      );
    }

    // Normalize sticker nếu có (sticker được gửi riêng, không trong attachments)
    if (fbMessage.sticker) {
      normalizedAttachments = normalizeStickerAttachment(
        fbMessage.sticker,
        messageId,
        normalizedAttachments || undefined,
      );
    }

    // 3. Prepare result
    const result = {
      count: normalizedAttachments?.data?.length || 0,
      attachments: normalizedAttachments?.data || [],
    };

    // 4. Save to cache
    await this.cacheService.set(cacheKey, result, {
      ttlSeconds: TTL_DEFAULT,
      tags: ["facebook:attachments"],
    });

    return result;
  }
}
