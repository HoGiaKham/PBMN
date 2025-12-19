import { Role } from "src/domains/roles/domain/entities/role.entity";
import { Entity, Column, ManyToMany } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity("permission")
export class Permission extends BaseSnowflakeEntity {
  @Column({ unique: true })
  action: string;

  @Column({ nullable: true })
  description: string;

  @ManyToMany(() => Role, (role) => role.permissions)
  roles: Role[];
}
