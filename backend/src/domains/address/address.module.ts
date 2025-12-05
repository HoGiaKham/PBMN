import { Module, OnModuleInit } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ProvinceEntity } from "./domain/entities/province.entity";
import { DistrictEntity } from "./domain/entities/district.entity";
import { WardEntity } from "./domain/entities/ward.entity";
import { AddressMappingEntity } from "./domain/entities/address-mapping.entity";
import { ProvinceRepository } from "./domain/repositories/province.repository";
import { DistrictRepository } from "./domain/repositories/district.repository";
import { WardRepository } from "./domain/repositories/ward.repository";
import { AddressMappingRepository } from "./domain/repositories/address-mapping.repository";
import {
  ProvinceRepositoryToken,
  DistrictRepositoryToken,
  WardRepositoryToken,
  AddressMappingRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { AddressController } from "./interface/controllers/address.controller";
import { CreateProvinceUseCase } from "./application/use-cases/create-province.usecase";
import { FindProvincesUseCase } from "./application/use-cases/find-provinces.usecase";
import { UpdateProvinceUseCase } from "./application/use-cases/update-province.usecase";
import { DeleteProvinceUseCase } from "./application/use-cases/delete-province.usecase";
import { CreateDistrictUseCase } from "./application/use-cases/create-district.usecase";
import { FindDistrictsUseCase } from "./application/use-cases/find-districts.usecase";
import { UpdateDistrictUseCase } from "./application/use-cases/update-district.usecase";
import { DeleteDistrictUseCase } from "./application/use-cases/delete-district.usecase";
import { CreateWardUseCase } from "./application/use-cases/create-ward.usecase";
import { FindWardsUseCase } from "./application/use-cases/find-wards.usecase";
import { UpdateWardUseCase } from "./application/use-cases/update-ward.usecase";
import { DeleteWardUseCase } from "./application/use-cases/delete-ward.usecase";
import { CreateAddressMappingUseCase } from "./application/use-cases/create-address-mapping.usecase";
import { FindAddressMappingsUseCase } from "./application/use-cases/find-address-mappings.usecase";
import { MapAddressUseCase } from "./application/use-cases/map-address.usecase";
import { GetFullAddressInfoUseCase } from "./application/use-cases/get-full-address-info.usecase";
import { WarmupAddressCacheUseCase } from "./application/use-cases/warmup-address-cache.usecase";
import { GetMappedProvincesUseCase } from "./application/use-cases/get-mapped-provinces.usecase";
import { GetMappedDistrictsUseCase } from "./application/use-cases/get-mapped-districts.usecase";
import { GetMappedWardsUseCase } from "./application/use-cases/get-mapped-wards.usecase";
import { CheckAddressMappingsUseCase } from "./application/use-cases/check-address-mappings.usecase";
import { AddressMapperService } from "./domain/services/address-mapper.service";
import { AddressCacheService } from "./domain/services/address-cache.service";
import { AddressMappingLoaderService } from "./domain/services/address-mapping-loader.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProvinceEntity,
      DistrictEntity,
      WardEntity,
      AddressMappingEntity,
    ]),
  ],
  controllers: [AddressController],
  providers: [
    // Repositories
    {
      provide: ProvinceRepositoryToken,
      useClass: ProvinceRepository,
    },
    {
      provide: DistrictRepositoryToken,
      useClass: DistrictRepository,
    },
    {
      provide: WardRepositoryToken,
      useClass: WardRepository,
    },
    {
      provide: AddressMappingRepositoryToken,
      useClass: AddressMappingRepository,
    },
    // Services
    AddressMapperService,
    AddressCacheService,
    AddressMappingLoaderService,
    // Province use cases
    CreateProvinceUseCase,
    FindProvincesUseCase,
    UpdateProvinceUseCase,
    DeleteProvinceUseCase,
    // District use cases
    CreateDistrictUseCase,
    FindDistrictsUseCase,
    UpdateDistrictUseCase,
    DeleteDistrictUseCase,
    // Ward use cases
    CreateWardUseCase,
    FindWardsUseCase,
    UpdateWardUseCase,
    DeleteWardUseCase,
    // Mapping use cases
    CreateAddressMappingUseCase,
    FindAddressMappingsUseCase,
    MapAddressUseCase,
    GetFullAddressInfoUseCase,
    WarmupAddressCacheUseCase,
    // Mapped addresses use cases
    GetMappedProvincesUseCase,
    GetMappedDistrictsUseCase,
    GetMappedWardsUseCase,
    CheckAddressMappingsUseCase,
  ],
  exports: [
    ProvinceRepositoryToken,
    DistrictRepositoryToken,
    WardRepositoryToken,
    AddressMappingRepositoryToken,
    AddressMapperService,
    AddressCacheService,
    MapAddressUseCase,
    GetFullAddressInfoUseCase,
  ],
})
export class AddressModule implements OnModuleInit {
  constructor(private readonly warmupUseCase: WarmupAddressCacheUseCase) {}

  async onModuleInit() {
    // Warmup cache khi module khởi tạo (chạy async, không block startup)
    this.warmupUseCase.execute().catch((err) => {
      console.error("Failed to warmup address cache on module init:", err);
    });
  }
}

