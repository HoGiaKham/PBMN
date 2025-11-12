import { BeforeInsert, PrimaryColumn } from "typeorm";
import { generateSnowflakeId } from "src/shared/utils/snowflake.util";
import { BaseTimestampEntity } from "./base-timestamp.entity";

/**
 * Shared base entity for Snowflake-backed identifiers.
 * Provides a bigint primary column and auto-generation hook.
 */
export abstract class BaseSnowflakeEntity extends BaseTimestampEntity {
  @PrimaryColumn("bigint")
  id!: string;

  @BeforeInsert()
  assignSnowflakeId(): void {
    if (!this.id) {
      this.id = generateSnowflakeId();
    }
  }
}
