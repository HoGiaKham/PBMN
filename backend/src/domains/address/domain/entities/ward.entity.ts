import { Column, Entity, Index, ManyToOne, JoinColumn } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { DistrictEntity } from "./district.entity";

/**
 * Entity cho Ward (Phường/Xã)
 */
@Entity("address_wards")
@Index("idx_wards_code_unique", ["code"], { unique: true })
@Index("idx_wards_district", ["districtId"])
export class WardEntity extends BaseSnowflakeEntity {
  /**
   * Tên phường/xã
   */
  @Column({ type: "varchar", length: 255, name: "name" })
  name: string;

  /**
   * Mã phường/xã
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
   * ID quận/huyện
   * Cho phép nullable để có thể bổ sung sau
   */
  @Column({ type: "uuid", name: "district_id", nullable: true })
  districtId: string | null;

  /**
   * Quan hệ với district
   */
  @ManyToOne(() => DistrictEntity, (district) => district.wards)
  @JoinColumn({ name: "district_id" })
  district?: DistrictEntity;
}
