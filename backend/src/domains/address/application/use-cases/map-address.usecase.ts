import { Injectable } from "@nestjs/common";
import {
  AddressMapperService,
  MappedAddress,
} from "../../domain/services/address-mapper.service";
import { MapAddressDto } from "../dto/map-address.dto";

@Injectable()
export class MapAddressUseCase {
  constructor(private readonly addressMapperService: AddressMapperService) {}

  async execute(dto: MapAddressDto): Promise<MappedAddress> {
    return this.addressMapperService.mapToProvider(
      dto.provinceId,
      dto.districtId,
      dto.wardId,
      dto.provider,
    );
  }
}
