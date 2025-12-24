import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ProductsController } from "./interface/controllers/products.controller";
import { ProductEntity } from "./domain/entities/product.entity";
import { ProductCategoryEntity } from "./domain/entities/product-category.entity";
import { ProductAttributeEntity } from "./domain/entities/product-attribute.entity";
import { ProductAttributeValueEntity } from "./domain/entities/product-attribute-value.entity";
import { ProductVariantEntity } from "./domain/entities/product-variant.entity";
import { ProductVariantOptionEntity } from "./domain/entities/product-variant-option.entity";
import { ProductRepository } from "./domain/repositories/product.repository";
import { ProductCategoryRepository } from "./domain/repositories/product-category.repository";
import { ProductAttributeRepository } from "./domain/repositories/product-attribute.repository";
import { ProductVariantRepository } from "./domain/repositories/product-variant.repository";
import {
  ProductRepositoryToken,
  ProductCategoryRepositoryToken,
  ProductAttributeRepositoryToken,
  ProductVariantRepositoryToken,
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
import { CreateProductVariantsUseCase } from "./application/use-cases/create-product-variants.usecase";
import { FindProductVariantsUseCase } from "./application/use-cases/find-product-variants.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProductEntity,
      ProductCategoryEntity,
      ProductAttributeEntity,
      ProductAttributeValueEntity,
      ProductVariantEntity,
      ProductVariantOptionEntity,
    ]),
  ],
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
    {
      provide: ProductAttributeRepositoryToken,
      useClass: ProductAttributeRepository,
    },
    {
      provide: ProductVariantRepositoryToken,
      useClass: ProductVariantRepository,
    },
    // Product use cases
    FindAllProductsUseCase,
    FindProductByIdUseCase,
    CreateProductUseCase,
    UpdateProductUseCase,
    DeleteProductUseCase,
    CreateProductVariantsUseCase,
    FindProductVariantsUseCase,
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
    CreateProductVariantsUseCase,
    FindProductVariantsUseCase,
  ],
})
export class ProductsModule {}
