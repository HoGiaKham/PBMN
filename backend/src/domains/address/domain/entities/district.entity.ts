import {
  Column,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { ProvinceEntity } from "./province.entity";
import { WardEntity } from "./ward.entity";

/**
 * Entity cho District (Quận/Huyện)
 */
@Entity("address_districts")
@Index("idx_districts_code_unique", ["code"], { unique: true })
@Index("idx_districts_province", ["provinceId"])
export class DistrictEntity extends BaseSnowflakeEntity {
  /**
   * Tên quận/huyện
   */
  @Column({ type: "varchar", length: 255, name: "name" })
  name: string;

  /**
   * Mã quận/huyện
   * Cho phép nullable để có thể bổ sung sau
   */
  @Column({
    type: "varchar",
    length: 10,
    name: "code",
    unique: true,
    nullable: true,
  })
  code: string | null;

  /**
   * ID tỉnh/thành phố
   * Cho phép nullable để có thể bổ sung sau
   */
  @Column({ type: "uuid", name: "province_id", nullable: true })
  provinceId: string | null;

  /**
   * Quan hệ với province
   */
  @ManyToOne(() => ProvinceEntity, (province) => province.districts)
  @JoinColumn({ name: "province_id" })
  province?: ProvinceEntity;

  /**
   * Quan hệ với wards
   */
  @OneToMany(() => WardEntity, (ward) => ward.district)
  wards?: WardEntity[];
}
