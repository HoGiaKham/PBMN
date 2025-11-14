import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ProductsService } from "./products.service";
import { ProductsController } from "./products.controller";
import { ProductEntity } from "./entities/product.entity";
import { ProductCategoryEntity } from "./entities/product-category.entity";
import { ProductRepository } from "./repositories/product.repository";
import { ProductCategoryRepository } from "./repositories/product-category.repository";
import {
  ProductRepositoryToken,
  ProductCategoryRepositoryToken,
} from "src/shared/tokens/di.tokens";

@Module({
  imports: [TypeOrmModule.forFeature([ProductEntity, ProductCategoryEntity])],
  controllers: [ProductsController],
  providers: [
    ProductsService,
    {
      provide: ProductRepositoryToken,
      useClass: ProductRepository,
    },
    {
      provide: ProductCategoryRepositoryToken,
      useClass: ProductCategoryRepository,
    },
  ],
  exports: [ProductsService],
})
export class ProductsModule {}

