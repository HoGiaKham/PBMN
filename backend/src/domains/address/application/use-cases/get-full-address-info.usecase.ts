import { Injectable } from "@nestjs/common";
import { AddressMapperService } from "../../domain/services/address-mapper.service";

@Injectable()
export class GetFullAddressInfoUseCase {
  constructor(private readonly addressMapperService: AddressMapperService) {}

  async execute(provinceId: string, districtId: string, wardId: string) {
    return this.addressMapperService.getFullAddressInfo(
      provinceId,
      districtId,
      wardId,
    );
  }
}
