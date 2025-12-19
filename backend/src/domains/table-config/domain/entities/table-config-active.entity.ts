import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { TableConfigSource } from "../../application/enums/table-config-context.enum";
import { TableConfig } from "./table-config.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity("table_config_active")
@Index(["userId", "source"], { unique: true })
export class TableConfigActive extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "user_id" })
  userId: string;

  @Column({ type: "enum", enum: TableConfigSource, name: "source" })
  source: TableConfigSource;

  @Column({ type: "uuid", name: "config_id" })
  configId: string;

  @ManyToOne(() => TableConfig, { onDelete: "CASCADE" })
  @JoinColumn({ name: "config_id" })
  config: TableConfig;
}
