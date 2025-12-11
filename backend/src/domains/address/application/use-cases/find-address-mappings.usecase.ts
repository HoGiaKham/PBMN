import { Injectable, Inject } from "@nestjs/common";
import { AddressMappingRepositoryToken } from "src/shared/tokens/di.tokens";
import { IAddressMappingRepository } from "../../domain/repositories/address-mapping.repository.interface";
import {
  AddressMappingEntity,
  AddressType,
} from "../../domain/entities/address-mapping.entity";
import { FindMappingsQueryDto } from "../dto/find-mappings-query.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

@Injectable()
export class FindAddressMappingsUseCase {
  constructor(
    @Inject(AddressMappingRepositoryToken)
    private readonly repository: IAddressMappingRepository,
  ) {}

  async execute(
    dto: FindMappingsQueryDto,
  ): Promise<PaginatedResult<AddressMappingEntity>> {
    const {
      provider,
      addressType,
      provinceId,
      districtId,
      wardId,
      search,
      page = 1,
      limit = 20,
    } = dto;
    const skip = (page - 1) * limit;

    // Build base query với select rõ ràng
    const queryBuilder = this.repository.createQueryBuilder("mapping");

    // Apply filters
    if (provider) {
      queryBuilder.andWhere("mapping.provider = :provider", { provider });
    }

    if (addressType) {
      queryBuilder.andWhere("mapping.address_type = :addressType", {
        addressType,
      });
    }

    // Filter by specific address IDs
    if (provinceId) {
      queryBuilder.andWhere("mapping.address_type = :provinceType", {
        provinceType: AddressType.PROVINCE,
      });
      queryBuilder.andWhere("mapping.internal_id = :provinceId", {
        provinceId,
      });
    } else if (districtId) {
      queryBuilder.andWhere("mapping.address_type = :districtType", {
        districtType: AddressType.DISTRICT,
      });
      queryBuilder.andWhere("mapping.internal_id = :districtId", {
        districtId,
      });
    } else if (wardId) {
      queryBuilder.andWhere("mapping.address_type = :wardType", {
        wardType: AddressType.WARD,
      });
      queryBuilder.andWhere("mapping.internal_id = :wardId", { wardId });
    }

    // LEFT JOIN với các bảng address để lấy name và code
    queryBuilder
      .leftJoin(
        "address_provinces",
        "province",
        `mapping.address_type = '${AddressType.PROVINCE}' AND mapping.internal_id = province.id`,
      )
      .leftJoin(
        "address_districts",
        "district",
        `mapping.address_type = '${AddressType.DISTRICT}' AND mapping.internal_id = district.id`,
      )
      .leftJoin(
        "address_wards",
        "ward",
        `mapping.address_type = '${AddressType.WARD}' AND mapping.internal_id = ward.id`,
      );

    if (search) {
      // Search trong provider address và internal address name/code
      queryBuilder.andWhere(
        `(mapping.provider_address_name ILIKE :search 
          OR mapping.provider_address_id ILIKE :search
          OR province.name ILIKE :search
          OR province.code ILIKE :search
          OR district.name ILIKE :search
          OR district.code ILIKE :search
          OR ward.name ILIKE :search
          OR ward.code ILIKE :search)`,
        { search: `%${search}%` },
      );
    }

    // Select tất cả các cột từ mapping và thêm computed columns
    queryBuilder
      .select("mapping.id", "mapping_id")
      .addSelect("mapping.address_type", "mapping_address_type")
      .addSelect("mapping.internal_id", "mapping_internal_id")
      .addSelect("mapping.provider", "mapping_provider")
      .addSelect("mapping.provider_address_id", "mapping_provider_address_id")
      .addSelect(
        "mapping.provider_address_name",
        "mapping_provider_address_name",
      )
      .addSelect("mapping.metadata", "mapping_metadata")
      .addSelect("mapping.created_at", "mapping_created_at")
      .addSelect("mapping.updated_at", "mapping_updated_at")
      .addSelect(
        `CASE 
          WHEN mapping.address_type = '${AddressType.PROVINCE}' THEN province.name
          WHEN mapping.address_type = '${AddressType.DISTRICT}' THEN district.name
          WHEN mapping.address_type = '${AddressType.WARD}' THEN ward.name
          ELSE NULL
        END`,
        "internalAddressName",
      )
      .addSelect(
        `CASE 
          WHEN mapping.address_type = '${AddressType.PROVINCE}' THEN province.code
          WHEN mapping.address_type = '${AddressType.DISTRICT}' THEN district.code
          WHEN mapping.address_type = '${AddressType.WARD}' THEN ward.code
          ELSE NULL
        END`,
        "internalAddressCode",
      );

    // Count query - cần join tương tự để search chính xác
    const countQueryBuilder = this.repository.createQueryBuilder("mapping");
    if (provider) {
      countQueryBuilder.andWhere("mapping.provider = :provider", { provider });
    }
    if (addressType) {
      countQueryBuilder.andWhere("mapping.address_type = :addressType", {
        addressType,
      });
    }
    if (provinceId) {
      countQueryBuilder.andWhere("mapping.address_type = :provinceType", {
        provinceType: AddressType.PROVINCE,
      });
      countQueryBuilder.andWhere("mapping.internal_id = :provinceId", {
        provinceId,
      });
    } else if (districtId) {
      countQueryBuilder.andWhere("mapping.address_type = :districtType", {
        districtType: AddressType.DISTRICT,
      });
      countQueryBuilder.andWhere("mapping.internal_id = :districtId", {
        districtId,
      });
    } else if (wardId) {
      countQueryBuilder.andWhere("mapping.address_type = :wardType", {
        wardType: AddressType.WARD,
      });
      countQueryBuilder.andWhere("mapping.internal_id = :wardId", { wardId });
    }
    if (search) {
      // Join với các bảng address để search trong name/code
      countQueryBuilder
        .leftJoin(
          "address_provinces",
          "province_count",
          `mapping.address_type = '${AddressType.PROVINCE}' AND mapping.internal_id = province_count.id`,
        )
        .leftJoin(
          "address_districts",
          "district_count",
          `mapping.address_type = '${AddressType.DISTRICT}' AND mapping.internal_id = district_count.id`,
        )
        .leftJoin(
          "address_wards",
          "ward_count",
          `mapping.address_type = '${AddressType.WARD}' AND mapping.internal_id = ward_count.id`,
        );

      countQueryBuilder.andWhere(
        `(mapping.provider_address_name ILIKE :search 
          OR mapping.provider_address_id ILIKE :search
          OR province_count.name ILIKE :search
          OR province_count.code ILIKE :search
          OR district_count.name ILIKE :search
          OR district_count.code ILIKE :search
          OR ward_count.name ILIKE :search
          OR ward_count.code ILIKE :search)`,
        { search: `%${search}%` },
      );
    }
    const total = await countQueryBuilder.getCount();

    // Get raw results với các fields bổ sung
    const rawData = await queryBuilder
      .orderBy("mapping.address_type", "ASC")
      .addOrderBy("mapping.created_at", "ASC")
      .skip(skip)
      .take(limit)
      .getRawMany();

    // Map raw data vào entities
    const data = rawData.map((row) => {
      const entity = new AddressMappingEntity();
      entity.id = row.mapping_id;
      entity.addressType = row.mapping_address_type;
      entity.internalId = row.mapping_internal_id;
      entity.provider = row.mapping_provider;
      entity.providerAddressId = row.mapping_provider_address_id;
      entity.providerAddressName =
        row.mapping_provider_address_name || undefined;
      // Parse metadata nếu là string (JSON)
      entity.metadata =
        typeof row.mapping_metadata === "string"
          ? row.mapping_metadata
            ? JSON.parse(row.mapping_metadata)
            : undefined
          : row.mapping_metadata || undefined;
      entity.createdAt = row.mapping_created_at;
      entity.updatedAt = row.mapping_updated_at;

      // Thêm các fields bổ sung từ join
      (entity as any).internalAddressName = row.internalAddressName;
      (entity as any).internalAddressCode = row.internalAddressCode;

      return entity;
    });

    return new PaginatedResult(data, total, page, limit);
  }
}
