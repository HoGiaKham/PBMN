import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AccountingVatInvoiceHistoryEntity } from "src/domains/accounting/domain/entities/accounting-vat-invoice-history.entity";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { Repository } from "typeorm";

@Injectable()
export class GetInvoiceHistoryByOrderIdUseCase {
  constructor(
    @InjectRepository(AccountingVatInvoiceHistoryEntity)
    private readonly historyRepository: Repository<AccountingVatInvoiceHistoryEntity>,
  ) {}

  async execute(orderId: string): Promise<HttpResult<AccountingVatInvoiceHistoryEntity[]>> {
    const history = await this.historyRepository.find({
      where: { orderId },
      relations: ["creator"],
      order: {
        createdAt: "DESC",
      },
    });

    return {
      success: true,
      data: history,
    };
  }
}
