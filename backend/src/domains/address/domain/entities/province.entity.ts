import { Column, Entity, Index, OneToMany } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { DistrictEntity } from "./district.entity";

/**
 * Entity cho Province (Tỉnh/Thành phố)
 */
@Entity("address_provinces")
@Index("idx_provinces_code_unique", ["code"], { unique: true })
export class ProvinceEntity extends BaseSnowflakeEntity {
  /**
   * Tên tỉnh/thành phố
   */
  @Column({ type: "varchar", length: 255, name: "name" })
  name: string;

  /**
   * Mã tỉnh/thành phố (ví dụ: "01", "79" cho HCM)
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
   * Quan hệ với districts
   */
  @OneToMany(() => DistrictEntity, (district) => district.province)
  districts?: DistrictEntity[];
}
