import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { SendConversionPurchaseUseCase } from "./application/use-cases/send-conversion-purchase.usecase";

@Module({
  imports: [HttpModule],
  controllers: [],
  providers: [SendConversionPurchaseUseCase],
  exports: [SendConversionPurchaseUseCase],
})
export class FacebookConversionModule { }
