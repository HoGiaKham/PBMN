import {
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from "typeorm";

@Entity({ name: "upload_files" })
@Index("IDX_upload_files_destination", ["destination"])
@Index("IDX_upload_files_user_created", ["userId", "createdAt"])
@Index("IDX_upload_files_user_destination", ["userId", "destination"])
@Index("IDX_upload_files_hash", ["hash"])
export class UploadFile {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  bucket: string;

  @Column({ type: "varchar", length: 64, nullable: true })
  destination?: string | null;

  @Column({ length: 255 })
  filename: string;

  @Column({ length: 255 })
  originalName: string;

  @Column({ length: 150 })
  mimeType: string;

  @Column({ type: "bigint" })
  size: number;

  @Column({ length: 10 })
  extension: string;

  @Column({ length: 500 })
  relativePath: string;

  @Column({ type: "int", nullable: true })
  userId?: number | null;

  @Column({ type: "varchar", length: 64, nullable: true })
  hash?: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
