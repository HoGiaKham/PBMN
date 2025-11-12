import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Entity({ name: "upload_files" })
@Index("IDX_upload_files_destination", ["destination"])
@Index("IDX_upload_files_user_created", ["userId", "createdAt"])
@Index("IDX_upload_files_user_destination", ["userId", "destination"])
@Index("IDX_upload_files_hash", ["hash"])
export class UploadFile extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100, name: "bucket" })
  bucket: string;

  @Column({ type: "varchar", length: 64, nullable: true, name: "destination" })
  destination?: string | null;

  @Column({ length: 255, name: "filename" })
  filename: string;

  @Column({ length: 255, name: "original_name" })
  originalName: string;

  @Column({ length: 150, name: "mime_type" })
  mimeType: string;

  @Column({ type: "bigint", name: "size" })
  size: number;

  @Column({ length: 10, name: "extension" })
  extension: string;

  @Column({ length: 500, name: "relative_path" })
  relativePath: string;

  @Column({ type: "int", nullable: true, name: "user_id" })
  userId?: number | null;

  @Column({ type: "varchar", length: 64, nullable: true, name: "hash" })
  hash?: string | null;
}
