import { Module } from "@nestjs/common";
import { MinioProvider } from "./minio.provider";

@Module({
  providers: [MinioProvider],
  exports: [MinioProvider],
})
export class StorageModule {}
