import { PrimaryColumn } from "typeorm";
import { BaseTimestampEntity } from "./base-timestamp.entity";

/**
 * Shared base entity for UUID v7-backed identifiers.
 * Provides a UUID primary column and auto-generation hook.
 * UUID v7 is time-ordered, making it suitable for database primary keys.
 * 
 * Note: Using @PrimaryColumn instead of @PrimaryGeneratedColumn to allow
 * custom UUID v7 generation via @BeforeInsert hook.
 * In the future, can use @PrimaryGeneratedColumn('uuid', { default: () => "uuidv7()" })
 * after creating uuidv7() function in PostgreSQL.
 */
export abstract class BaseSnowflakeEntity extends BaseTimestampEntity {
  @PrimaryColumn("uuid", { default: () => "uuidv7()" })
  id!: string;

  // @BeforeInsert()
  // assignUuidV7(): void {
  //   if (!this.id) {
  //     this.id = generateUuidV7();
  //   }
  // }
}
