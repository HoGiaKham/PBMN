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
import { MapAddressUseCase } from "../../application/use-cases/map-address.usecase";
import { GetFullAddressInfoUseCase } from "../../application/use-cases/get-full-address-info.usecase";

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
    private readonly mapAddressUseCase: MapAddressUseCase,
    private readonly getFullAddressInfoUseCase: GetFullAddressInfoUseCase,
  ) {}

  // Province endpoints
  @Post("provinces")
  async createProvince(@Body() dto: CreateProvinceDto) {
    return this.createProvinceUseCase.execute(dto);
  }

  @Get("provinces")
  async findAllProvinces() {
    return this.findProvincesUseCase.execute();
  }

  @Put("provinces/:id")
  async updateProvince(@Param("id") id: string, @Body() dto: UpdateProvinceDto) {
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
  async findAllDistricts(@Query("provinceId") provinceId?: string) {
    return this.findDistrictsUseCase.execute(provinceId);
  }

  @Put("districts/:id")
  async updateDistrict(@Param("id") id: string, @Body() dto: UpdateDistrictDto) {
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
  async findAllWards(@Query("districtId") districtId?: string) {
    return this.findWardsUseCase.execute(districtId);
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
    return this.getFullAddressInfoUseCase.execute(provinceId, districtId, wardId);
  }
}

