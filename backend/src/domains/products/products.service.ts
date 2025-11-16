import {
  Injectable,
  NotFoundException,
  Inject,
  ConflictException,
} from "@nestjs/common";
import { ProductEntity } from "./entities/product.entity";
import { ProductCategoryEntity } from "./entities/product-category.entity";
import { IProductRepository } from "./repositories/product.repository.interface";
import { IProductCategoryRepository } from "./repositories/product-category.repository.interface";
import {
  ProductRepositoryToken,
  ProductCategoryRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { CreateProductDto } from "./dto/create-product.dto";
import { UpdateProductDto } from "./dto/update-product.dto";
import { GetProductDto } from "./dto/get-product.dto";
import { CreateProductCategoryDto } from "./dto/create-product-category.dto";
import { UpdateProductCategoryDto } from "./dto/update-product-category.dto";
import { GetProductCategoryDto } from "./dto/get-product-category.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

@Injectable()
export class ProductsService {
  constructor(
    @Inject(ProductRepositoryToken)
    private readonly productRepository: IProductRepository,
    @Inject(ProductCategoryRepositoryToken)
    private readonly productCategoryRepository: IProductCategoryRepository,
  ) {}

  // ============ PRODUCT METHODS ============

  /**
   * Lấy danh sách products với phân trang và filter
   */
  async findAllProducts(
    dto: GetProductDto,
  ): Promise<PaginatedResult<ProductEntity>> {
    const result = await this.productRepository.findAll({
      categoryId: dto.categoryId,
      search: dto.search,
      page: dto.page,
      limit: dto.limit,
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }

  /**
   * Lấy product theo ID
   */
  async findProductById(id: string): Promise<ProductEntity> {
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new NotFoundException(`Product with id ${id} not found`);
    }
    return product;
  }

  /**
   * Tạo product mới
   */
  async createProduct(dto: CreateProductDto): Promise<ProductEntity> {
    // Validate category nếu có
    if (dto.categoryId) {
      const category = await this.productCategoryRepository.findById(
        dto.categoryId,
      );
      if (!category) {
        throw new NotFoundException(
          `ProductCategory with id ${dto.categoryId} not found`,
        );
      }
    }

    return this.productRepository.create(dto);
  }

  /**
   * Cập nhật product
   */
  async updateProduct(
    id: string,
    dto: UpdateProductDto,
  ): Promise<ProductEntity> {
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new NotFoundException(`Product with id ${id} not found`);
    }

    // Validate category nếu có
    if (dto.categoryId) {
      const category = await this.productCategoryRepository.findById(
        dto.categoryId,
      );
      if (!category) {
        throw new NotFoundException(
          `ProductCategory with id ${dto.categoryId} not found`,
        );
      }
    }

    return this.productRepository.update(id, dto);
  }

  /**
   * Xóa product
   */
  async deleteProduct(id: string): Promise<void> {
    const product = await this.productRepository.findById(id);
    if (!product) {
      throw new NotFoundException(`Product with id ${id} not found`);
    }
    await this.productRepository.delete(id);
  }

  // ============ PRODUCT CATEGORY METHODS ============

  /**
   * Lấy danh sách product categories với phân trang và filter
   */
  async findAllCategories(
    dto: GetProductCategoryDto,
  ): Promise<PaginatedResult<ProductCategoryEntity>> {
    const result = await this.productCategoryRepository.findAll({
      search: dto.search,
      page: dto.page,
      limit: dto.limit,
    });

    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }

  /**
   * Lấy product category theo ID
   */
  async findCategoryById(id: string): Promise<ProductCategoryEntity> {
    const category = await this.productCategoryRepository.findById(id);
    if (!category) {
      throw new NotFoundException(`ProductCategory with id ${id} not found`);
    }
    return category;
  }

  /**
   * Tạo product category mới
   */
  async createCategory(
    dto: CreateProductCategoryDto,
  ): Promise<ProductCategoryEntity> {
    // Check if category name already exists
    const existingCategory = await this.productCategoryRepository.findByName(
      dto.name,
    );
    if (existingCategory) {
      throw new ConflictException(
        `ProductCategory with name ${dto.name} already exists`,
      );
    }

    return this.productCategoryRepository.create(dto);
  }

  /**
   * Cập nhật product category
   */
  async updateCategory(
    id: string,
    dto: UpdateProductCategoryDto,
  ): Promise<ProductCategoryEntity> {
    const category = await this.productCategoryRepository.findById(id);
    if (!category) {
      throw new NotFoundException(`ProductCategory with id ${id} not found`);
    }

    // Check if new name conflicts with existing category
    if (dto.name && dto.name !== category.name) {
      const existingCategory = await this.productCategoryRepository.findByName(
        dto.name,
      );
      if (existingCategory) {
        throw new ConflictException(
          `ProductCategory with name ${dto.name} already exists`,
        );
      }
    }

    return this.productCategoryRepository.update(id, dto);
  }

  /**
   * Xóa product category
   */
  async deleteCategory(id: string): Promise<void> {
    const category = await this.productCategoryRepository.findById(id);
    if (!category) {
      throw new NotFoundException(`ProductCategory with id ${id} not found`);
    }
    await this.productCategoryRepository.delete(id);
  }
}
