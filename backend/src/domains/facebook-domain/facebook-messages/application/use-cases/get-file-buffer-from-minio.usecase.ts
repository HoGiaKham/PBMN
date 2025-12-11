import { Inject, Injectable, Logger } from "@nestjs/common";
import { Client } from "minio";
import { ResourceNotFoundException } from "src/common/exceptions";
import { MINIO_CLIENT } from "src/shared/tokens/di.tokens";

/**
 * Use case: Lấy file buffer từ MinIO
 */
@Injectable()
export class GetFileBufferFromMinIOUseCase {
  private readonly logger = new Logger(GetFileBufferFromMinIOUseCase.name);

  constructor(@Inject(MINIO_CLIENT) private readonly minioClient: Client) {}

  async execute(bucket: string, relativePath: string): Promise<Buffer> {
    try {
      const stream = await this.minioClient.getObject(bucket, relativePath);

      // Convert stream to buffer
      const chunks: Buffer[] = [];
      for await (const chunk of stream) {
        chunks.push(chunk);
      }

      return Buffer.concat(chunks);
    } catch (error) {
      this.logger.error(
        `Failed to get file from MinIO: ${bucket}/${relativePath}`,
        error.stack,
      );
      throw new ResourceNotFoundException(
        `File not found in MinIO: ${relativePath}`,
      );
    }
  }
}

