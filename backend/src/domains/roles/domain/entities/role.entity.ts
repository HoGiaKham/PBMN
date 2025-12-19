import { Permission } from "src/domains/permissions/domain/entities/permission.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { Column, Entity, JoinTable, ManyToMany } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity("role")
export class Role extends BaseSnowflakeEntity {
  @Column({ unique: true })
  name: string;

  @Column({ type: "varchar", length: 1000, nullable: true })
  description: string;

  @ManyToMany(() => User, (user) => user.roles)
  users: User[];

  @ManyToMany(() => Permission, (permission) => permission.roles, {
    eager: true,
  })
  @JoinTable({
    name: "role_permissions",
    joinColumn: { name: "role_id" },
    inverseJoinColumn: { name: "permission_id" },
  })
  permissions: Permission[];
}
