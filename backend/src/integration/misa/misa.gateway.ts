import { Injectable } from "@nestjs/common";
import { MisaAccountingProvider } from "./misa.accounting-provider";

/**
 * Gateway cho Misa
 * Cung cấp các operations bổ sung như updateOrder, fetchConfig
 */
@Injectable()
export class MisaGateway {
  constructor(private readonly provider: MisaAccountingProvider) { }

}
