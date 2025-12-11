import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ProductsController } from "./interface/controllers/products.controller";
import { ProductEntity } from "./domain/entities/product.entity";
import { ProductCategoryEntity } from "./domain/entities/product-category.entity";
import { ProductRepository } from "./domain/repositories/product.repository";
import { ProductCategoryRepository } from "./domain/repositories/product-category.repository";
import {
  ProductRepositoryToken,
  ProductCategoryRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { FindAllProductsUseCase } from "./application/use-cases/find-all-products.usecase";
import { FindProductByIdUseCase } from "./application/use-cases/find-product-by-id.usecase";
import { CreateProductUseCase } from "./application/use-cases/create-product.usecase";
import { UpdateProductUseCase } from "./application/use-cases/update-product.usecase";
import { DeleteProductUseCase } from "./application/use-cases/delete-product.usecase";
import { FindAllCategoriesUseCase } from "./application/use-cases/find-all-categories.usecase";
import { FindCategoryByIdUseCase } from "./application/use-cases/find-category-by-id.usecase";
import { CreateCategoryUseCase } from "./application/use-cases/create-category.usecase";
import { UpdateCategoryUseCase } from "./application/use-cases/update-category.usecase";
import { DeleteCategoryUseCase } from "./application/use-cases/delete-category.usecase";
import { ImportProductsUseCase } from "./application/use-cases/import-products.usecase";
import { DeductProductsQuantityUseCase } from "./application/use-cases/deduct-products-quantity.usecase";
import { CheckProductsStockUseCase } from "./application/use-cases/check-products-stock.usecase";

@Module({
  imports: [TypeOrmModule.forFeature([ProductEntity, ProductCategoryEntity])],
  controllers: [ProductsController],
  providers: [
    {
      provide: ProductRepositoryToken,
      useClass: ProductRepository,
    },
    {
      provide: ProductCategoryRepositoryToken,
      useClass: ProductCategoryRepository,
    },
    // Product use cases
    FindAllProductsUseCase,
    FindProductByIdUseCase,
    CreateProductUseCase,
    UpdateProductUseCase,
    DeleteProductUseCase,
    // Product Category use cases
    FindAllCategoriesUseCase,
    FindCategoryByIdUseCase,
    CreateCategoryUseCase,
    UpdateCategoryUseCase,
    DeleteCategoryUseCase,
    // Import & Inventory use cases
    ImportProductsUseCase,
    DeductProductsQuantityUseCase,
    CheckProductsStockUseCase,
  ],
  exports: [
    // Export use cases that might be used by other modules
    FindProductByIdUseCase,
    FindAllProductsUseCase,
    CheckProductsStockUseCase,
    DeductProductsQuantityUseCase,
  ],
})
export class ProductsModule {}
