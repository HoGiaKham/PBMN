import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from "typeorm";

@Entity({ name: "upload_files" })
@Index("IDX_upload_files_destination", ["destination"])
export class UploadFile {
  @PrimaryGeneratedColumn()
  id: number;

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

  @Column({ length: 500 })
  relativePath: string;

  @Column({ type: "int", nullable: true })
  userId?: number | null;

  @CreateDateColumn()
  createdAt: Date;
}
