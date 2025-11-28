import { Injectable, Inject, ConflictException } from "@nestjs/common";
import { AddressMappingRepositoryToken } from "src/shared/tokens/di.tokens";
import { IAddressMappingRepository } from "../../domain/repositories/address-mapping.repository.interface";
import { CreateAddressMappingDto } from "../dto/create-address-mapping.dto";
import { AddressMappingEntity } from "../../domain/entities/address-mapping.entity";
import { AddressCacheService } from "../../domain/services/address-cache.service";

@Injectable()
export class CreateAddressMappingUseCase {
  constructor(
    @Inject(AddressMappingRepositoryToken)
    private readonly repository: IAddressMappingRepository,
    private readonly addressCacheService: AddressCacheService,
  ) {}

  async execute(dto: CreateAddressMappingDto): Promise<AddressMappingEntity> {
    // Check if mapping already exists
    const existing = await this.repository.findByInternalId(
      dto.addressType,
      dto.internalId,
      dto.provider,
    );
    if (existing) {
      throw new ConflictException(
        `Address mapping already exists for addressType: ${dto.addressType}, internalId: ${dto.internalId}, provider: ${dto.provider}`,
      );
    }

    const result = await this.repository.create(dto);

    // Update cache after creation
    await this.addressCacheService.setMapping(
      dto.provider,
      dto.addressType,
      dto.internalId,
      dto.providerAddressId,
      dto.providerAddressName,
      dto.metadata,
    );

    return result;
  }
}

