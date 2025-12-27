import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import {
  ProductAttributeRepositoryToken,
  ProductCategoryRepositoryToken,
  ProductRepositoryToken,
  ProductVariantRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { CheckProductsStockUseCase } from "./application/use-cases/products/check-products-stock.usecase";
import { CreateCategoryUseCase } from "./application/use-cases/product-categories/create-category.usecase";
import { CreateProductVariantsUseCase } from "./application/use-cases/product-variants/create-product-variants.usecase";
import { CreateProductUseCase } from "./application/use-cases/products/create-product.usecase";
import { DeductProductsQuantityUseCase } from "./application/use-cases/products/deduct-products-quantity.usecase";
import { DeleteCategoryUseCase } from "./application/use-cases/product-categories/delete-category.usecase";
import { DeleteProductUseCase } from "./application/use-cases/products/delete-product.usecase";
import { FindAllCategoriesUseCase } from "./application/use-cases/product-categories/find-all-categories.usecase";
import { FindAllProductsUseCase } from "./application/use-cases/products/find-all-products.usecase";
import { FindCategoryByIdUseCase } from "./application/use-cases/product-categories/find-category-by-id.usecase";
import { FindProductByIdUseCase } from "./application/use-cases/products/find-product-by-id.usecase";
import { FindProductVariantsUseCase } from "./application/use-cases/product-variants/find-product-variants.usecase";
import { DeleteProductVariantUseCase } from "./application/use-cases/product-variants/delete-product-variant.usecase";
import { UpdateProductVariantUseCase } from "./application/use-cases/product-variants/update-product-variant.usecase";
import { ImportProductsUseCase } from "./application/use-cases/products/import-products.usecase";
import { DeleteAttributeUseCase } from "./application/use-cases/product-attributes/delete-attribute.usecase";
import { DeleteAttributeValueUseCase } from "./application/use-cases/product-attributes/delete-attribute-value.usecase";
import { FindByProductIdUseCase } from "./application/use-cases/product-attributes/find-by-product-id.usecase";
import { UpsertProductAttributeUseCase } from "./application/use-cases/product-attributes/upsert-product-attribute.usecase";
import { UpsertSingleAttributeUseCase } from "./application/use-cases/product-attributes/upsert-single-attribute.usecase";
import { UpdateCategoryUseCase } from "./application/use-cases/product-categories/update-category.usecase";
import { UpdateProductUseCase } from "./application/use-cases/products/update-product.usecase";
import { ProductAttributeValueEntity } from "./domain/entities/product-attribute-value.entity";
import { ProductAttributeEntity } from "./domain/entities/product-attribute.entity";
import { ProductCategoryEntity } from "./domain/entities/product-category.entity";
import { ProductVariantOptionEntity } from "./domain/entities/product-variant-option.entity";
import { ProductVariantEntity } from "./domain/entities/product-variant.entity";
import { ProductEntity } from "./domain/entities/product.entity";
import { ProductAttributeRepository } from "./domain/repositories/product-attribute.repository";
import { ProductCategoryRepository } from "./domain/repositories/product-category.repository";
import { ProductVariantRepository } from "./domain/repositories/product-variant.repository";
import { ProductRepository } from "./domain/repositories/product.repository";
import { ProductAttributesController } from "./interface/controllers/product-attributes.controller";
import { ProductCategoriesController } from "./interface/controllers/product-categories.controller";
import { ProductVariantsController } from "./interface/controllers/product-variants.controller";
import { ProductsController } from "./interface/controllers/products.controller";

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
  controllers: [
    ProductAttributesController,
    ProductVariantsController,
    ProductCategoriesController,
    ProductsController,
  ],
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
    // Product Variant use cases
    CreateProductVariantsUseCase,
    FindProductVariantsUseCase,
    UpdateProductVariantUseCase,
    DeleteProductVariantUseCase,
    // Product Category use cases
    FindAllCategoriesUseCase,
    FindCategoryByIdUseCase,
    CreateCategoryUseCase,
    UpdateCategoryUseCase,
    DeleteCategoryUseCase,
    // Product Attribute use cases
    FindByProductIdUseCase,
    UpsertProductAttributeUseCase,
    UpsertSingleAttributeUseCase,
    DeleteAttributeUseCase,
    DeleteAttributeValueUseCase,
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
    // Export repositories for other modules
    ProductAttributeRepositoryToken,
    ProductVariantRepositoryToken,
  ],
})
export class ProductsModule { }
