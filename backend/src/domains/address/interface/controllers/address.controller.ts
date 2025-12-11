import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CreateProvinceDto } from "../../application/dto/create-province.dto";
import { UpdateProvinceDto } from "../../application/dto/update-province.dto";
import { CreateDistrictDto } from "../../application/dto/create-district.dto";
import { UpdateDistrictDto } from "../../application/dto/update-district.dto";
import { CreateWardDto } from "../../application/dto/create-ward.dto";
import { UpdateWardDto } from "../../application/dto/update-ward.dto";
import { CreateAddressMappingDto } from "../../application/dto/create-address-mapping.dto";
import { MapAddressDto } from "../../application/dto/map-address.dto";
import { FindAddressQueryDto } from "../../application/dto/find-address-query.dto";
import { FindDistrictsQueryDto } from "../../application/dto/find-districts-query.dto";
import { FindWardsQueryDto } from "../../application/dto/find-wards-query.dto";
import { CreateProvinceUseCase } from "../../application/use-cases/create-province.usecase";
import { FindProvincesUseCase } from "../../application/use-cases/find-provinces.usecase";
import { UpdateProvinceUseCase } from "../../application/use-cases/update-province.usecase";
import { DeleteProvinceUseCase } from "../../application/use-cases/delete-province.usecase";
import { CreateDistrictUseCase } from "../../application/use-cases/create-district.usecase";
import { FindDistrictsUseCase } from "../../application/use-cases/find-districts.usecase";
import { UpdateDistrictUseCase } from "../../application/use-cases/update-district.usecase";
import { DeleteDistrictUseCase } from "../../application/use-cases/delete-district.usecase";
import { CreateWardUseCase } from "../../application/use-cases/create-ward.usecase";
import { FindWardsUseCase } from "../../application/use-cases/find-wards.usecase";
import { UpdateWardUseCase } from "../../application/use-cases/update-ward.usecase";
import { DeleteWardUseCase } from "../../application/use-cases/delete-ward.usecase";
import { CreateAddressMappingUseCase } from "../../application/use-cases/create-address-mapping.usecase";
import { FindAddressMappingsUseCase } from "../../application/use-cases/find-address-mappings.usecase";
import { MapAddressUseCase } from "../../application/use-cases/map-address.usecase";
import { GetFullAddressInfoUseCase } from "../../application/use-cases/get-full-address-info.usecase";
import { FindMappingsQueryDto } from "../../application/dto/find-mappings-query.dto";
import { GetMappedAddressesQueryDto } from "../../application/dto/get-mapped-addresses-query.dto";
import { GetMappedProvincesUseCase } from "../../application/use-cases/get-mapped-provinces.usecase";
import { GetMappedDistrictsUseCase } from "../../application/use-cases/get-mapped-districts.usecase";
import { GetMappedWardsUseCase } from "../../application/use-cases/get-mapped-wards.usecase";
import { CheckAddressMappingsUseCase } from "../../application/use-cases/check-address-mappings.usecase";
import { CheckAddressMappingsDto } from "../../application/dto/check-address-mappings.dto";

@Controller("addresses")
@UseGuards(JwtAuthGuard)
export class AddressController {
  constructor(
    // Province use cases
    private readonly createProvinceUseCase: CreateProvinceUseCase,
    private readonly findProvincesUseCase: FindProvincesUseCase,
    private readonly updateProvinceUseCase: UpdateProvinceUseCase,
    private readonly deleteProvinceUseCase: DeleteProvinceUseCase,
    // District use cases
    private readonly createDistrictUseCase: CreateDistrictUseCase,
    private readonly findDistrictsUseCase: FindDistrictsUseCase,
    private readonly updateDistrictUseCase: UpdateDistrictUseCase,
    private readonly deleteDistrictUseCase: DeleteDistrictUseCase,
    // Ward use cases
    private readonly createWardUseCase: CreateWardUseCase,
    private readonly findWardsUseCase: FindWardsUseCase,
    private readonly updateWardUseCase: UpdateWardUseCase,
    private readonly deleteWardUseCase: DeleteWardUseCase,
    // Mapping use cases
    private readonly createAddressMappingUseCase: CreateAddressMappingUseCase,
    private readonly findAddressMappingsUseCase: FindAddressMappingsUseCase,
    private readonly mapAddressUseCase: MapAddressUseCase,
    private readonly getFullAddressInfoUseCase: GetFullAddressInfoUseCase,
    // Mapped addresses from cache
    private readonly getMappedProvincesUseCase: GetMappedProvincesUseCase,
    private readonly getMappedDistrictsUseCase: GetMappedDistrictsUseCase,
    private readonly getMappedWardsUseCase: GetMappedWardsUseCase,
    private readonly checkAddressMappingsUseCase: CheckAddressMappingsUseCase,
  ) {}

  // Province endpoints
  @Post("provinces")
  async createProvince(@Body() dto: CreateProvinceDto) {
    return this.createProvinceUseCase.execute(dto);
  }

  @Get("provinces")
  async findAllProvinces(@Query() query: FindAddressQueryDto) {
    return this.findProvincesUseCase.execute(query);
  }

  @Put("provinces/:id")
  async updateProvince(
    @Param("id") id: string,
    @Body() dto: UpdateProvinceDto,
  ) {
    return this.updateProvinceUseCase.execute(id, dto);
  }

  @Delete("provinces/:id")
  async deleteProvince(@Param("id") id: string) {
    await this.deleteProvinceUseCase.execute(id);
    return { success: true };
  }

  // District endpoints
  @Post("districts")
  async createDistrict(@Body() dto: CreateDistrictDto) {
    return this.createDistrictUseCase.execute(dto);
  }

  @Get("districts")
  async findAllDistricts(@Query() query: FindDistrictsQueryDto) {
    return this.findDistrictsUseCase.execute(query);
  }

  @Put("districts/:id")
  async updateDistrict(
    @Param("id") id: string,
    @Body() dto: UpdateDistrictDto,
  ) {
    return this.updateDistrictUseCase.execute(id, dto);
  }

  @Delete("districts/:id")
  async deleteDistrict(@Param("id") id: string) {
    await this.deleteDistrictUseCase.execute(id);
    return { success: true };
  }

  // Ward endpoints
  @Post("wards")
  async createWard(@Body() dto: CreateWardDto) {
    return this.createWardUseCase.execute(dto);
  }

  @Get("wards")
  async findAllWards(@Query() query: FindWardsQueryDto) {
    return this.findWardsUseCase.execute(query);
  }

  @Put("wards/:id")
  async updateWard(@Param("id") id: string, @Body() dto: UpdateWardDto) {
    return this.updateWardUseCase.execute(id, dto);
  }

  @Delete("wards/:id")
  async deleteWard(@Param("id") id: string) {
    await this.deleteWardUseCase.execute(id);
    return { success: true };
  }

  // Mapping endpoints
  @Get("mappings")
  async findMappings(@Query() query: FindMappingsQueryDto) {
    return this.findAddressMappingsUseCase.execute(query);
  }

  @Post("mappings")
  async createMapping(@Body() dto: CreateAddressMappingDto) {
    return this.createAddressMappingUseCase.execute(dto);
  }

  @Post("map")
  async mapAddress(@Body() dto: MapAddressDto) {
    return this.mapAddressUseCase.execute(dto);
  }

  @Get("info")
  async getFullAddressInfo(
    @Query("provinceId") provinceId: string,
    @Query("districtId") districtId: string,
    @Query("wardId") wardId: string,
  ) {
    return this.getFullAddressInfoUseCase.execute(
      provinceId,
      districtId,
      wardId,
    );
  }

  // Mapped addresses endpoints (from cache)
  @Get("mapped/provinces")
  async getMappedProvinces(@Query() query: GetMappedAddressesQueryDto) {
    return this.getMappedProvincesUseCase.execute(query.provider);
  }

  @Get("mapped/districts")
  async getMappedDistricts(@Query() query: GetMappedAddressesQueryDto) {
    if (!query.provinceId) {
      return {};
    }
    return this.getMappedDistrictsUseCase.execute(
      query.provider,
      query.provinceId,
    );
  }

  @Get("mapped/wards")
  async getMappedWards(@Query() query: GetMappedAddressesQueryDto) {
    if (!query.districtId) {
      return {};
    }
    return this.getMappedWardsUseCase.execute(query.provider, query.districtId);
  }

  /**
   * Kiểm tra mappings cho nhiều providers cùng lúc
   * Trả về map: key là provider, value là các mappings tìm được
   */
  @Post("mappings/check")
  async checkAddressMappings(@Body() dto: CheckAddressMappingsDto) {
    return this.checkAddressMappingsUseCase.execute(dto);
  }
}
