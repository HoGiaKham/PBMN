import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CreateProductDto } from "../../application/dto/create-product.dto";
import { UpdateProductDto } from "../../application/dto/update-product.dto";
import { GetProductDto } from "../../application/dto/get-product.dto";
import { CreateProductCategoryDto } from "../../application/dto/create-product-category.dto";
import { UpdateProductCategoryDto } from "../../application/dto/update-product-category.dto";
import { GetProductCategoryDto } from "../../application/dto/get-product-category.dto";
import { ImportProductsDto } from "../../application/dto/import-products.dto";
import { DeductProductsQuantityDto } from "../../application/dto/deduct-product-quantity.dto";
import { CheckProductsStockDto } from "../../application/dto/check-products-stock.dto";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { FindAllProductsUseCase } from "../../application/use-cases/find-all-products.usecase";
import { FindProductByIdUseCase } from "../../application/use-cases/find-product-by-id.usecase";
import { CreateProductUseCase } from "../../application/use-cases/create-product.usecase";
import { UpdateProductUseCase } from "../../application/use-cases/update-product.usecase";
import { DeleteProductUseCase } from "../../application/use-cases/delete-product.usecase";
import { FindAllCategoriesUseCase } from "../../application/use-cases/find-all-categories.usecase";
import { FindCategoryByIdUseCase } from "../../application/use-cases/find-category-by-id.usecase";
import { CreateCategoryUseCase } from "../../application/use-cases/create-category.usecase";
import { UpdateCategoryUseCase } from "../../application/use-cases/update-category.usecase";
import { DeleteCategoryUseCase } from "../../application/use-cases/delete-category.usecase";
import { ImportProductsUseCase } from "../../application/use-cases/import-products.usecase";
import { DeductProductsQuantityUseCase } from "../../application/use-cases/deduct-products-quantity.usecase";
import { CheckProductsStockUseCase } from "../../application/use-cases/check-products-stock.usecase";
import { CreateProductVariantsDto } from "../../application/dto/create-product-variants.dto";
import { CreateProductVariantsUseCase } from "../../application/use-cases/create-product-variants.usecase";
import { FindProductVariantsUseCase } from "../../application/use-cases/find-product-variants.usecase";

@Controller("products")
@UseGuards(JwtAuthGuard)
export class ProductsController {
  constructor(
    private readonly findAllProductsUseCase: FindAllProductsUseCase,
    private readonly findProductByIdUseCase: FindProductByIdUseCase,
    private readonly createProductUseCase: CreateProductUseCase,
    private readonly updateProductUseCase: UpdateProductUseCase,
    private readonly deleteProductUseCase: DeleteProductUseCase,
    private readonly findAllCategoriesUseCase: FindAllCategoriesUseCase,
    private readonly findCategoryByIdUseCase: FindCategoryByIdUseCase,
    private readonly createCategoryUseCase: CreateCategoryUseCase,
    private readonly updateCategoryUseCase: UpdateCategoryUseCase,
    private readonly deleteCategoryUseCase: DeleteCategoryUseCase,
    private readonly importProductsUseCase: ImportProductsUseCase,
    private readonly deductProductsQuantityUseCase: DeductProductsQuantityUseCase,
    private readonly checkProductsStockUseCase: CheckProductsStockUseCase,
    private readonly createProductVariantsUseCase: CreateProductVariantsUseCase,
    private readonly findProductVariantsUseCase: FindProductVariantsUseCase,
  ) {}

  // ============ PRODUCT ENDPOINTS ============

  /**
   * Lấy danh sách products với phân trang và filter
   *
   * @route GET /products
   * @query GetProductDto - Các tham số filter và phân trang
   * @query categoryId - ID của danh mục sản phẩm (optional)
   * @query search - Từ khóa tìm kiếm (tên sản phẩm, tên thuế) (optional)
   * @query page - Số trang (mặc định: 1)
   * @query limit - Số lượng items mỗi trang (mặc định: 20)
   * @returns Danh sách products với phân trang (PaginatedResult<ProductEntity>)
   *
   * @example
   * GET /products?categoryId=xxx&page=1&limit=20
   * GET /products?search=phân bón&page=1&limit=10
   */
  @Get()
  async findAllProducts(@Query() dto: GetProductDto) {
    return this.findAllProductsUseCase.execute(dto);
  }

  /**
   * Sinh toàn bộ variants dựa trên cây attributes
   *
   * @route POST /products/:id/variants/build
   * @param id - ID của product
   * @body CreateProductVariantsDto - attributes + price gốc
   * @returns Danh sách variants vừa tạo
   *
   * @example
   * POST /products/:id/variants/build
   * {
   *   "attributes": [
   *     { "code": "color", "name": "Color", "values": [{"value": "red"}, {"value": "blue"}]},
   *     { "code": "size", "name": "Size", "values": [{"value": "S"}, {"value": "M"}]}
   *   ],
   *   "price": 100000,
   *   "stock": 10
   * }
   */
  @Post(":id/variants/build")
  async buildProductVariants(
    @Param("id") productId: string,
    @Body() dto: CreateProductVariantsDto,
  ) {
    return this.createProductVariantsUseCase.execute({
      ...dto,
      productId,
    });
  }

  /**
   * Lấy danh sách variants của product (bao gồm mapping attribute/value)
   *
   * @route GET /products/:id/variants
   * @param id - ID của product
   * @returns Danh sách variants để client render matrix chọn biến thể
   */
  @Get(":id/variants")
  async findProductVariants(@Param("id") productId: string) {
    return this.findProductVariantsUseCase.execute(productId);
  }

  /**
   * Lấy thông tin chi tiết product theo ID
   *
   * @route GET /products/:id
   * @param id - ID của product (UUID)
   * @returns Product với đầy đủ thông tin bao gồm category
   * @throws NotFoundException nếu product không tồn tại
   *
   * @example
   * GET /products/123e4567-e89b-12d3-a456-426614174000
   */
  @Get(":id")
  async findProductById(@Param("id") id: string) {
    return this.findProductByIdUseCase.execute(id);
  }

  /**
   * Tạo product mới
   *
   * @route POST /products
   * @body CreateProductDto - Thông tin product cần tạo
   * @body name - Tên sản phẩm (required)
   * @body price - Giá sản phẩm (required, phải > 0)
   * @body quantity - Số lượng tồn kho (optional, mặc định: 0)
   * @body categoryId - ID danh mục sản phẩm (optional)
   * @body taxName - Tên sản phẩm theo thuế (optional)
   * @body unit - Đơn vị tính (optional)
   * @body weight - Khối lượng (gram) (optional)
   * @body length - Chiều dài (cm) (optional)
   * @body width - Chiều rộng (cm) (optional)
   * @body height - Chiều cao (cm) (optional)
   * @body isActive - Trạng thái hoạt động (optional, mặc định: true)
   * @returns Product đã được tạo
   * @throws NotFoundException nếu categoryId không tồn tại
   *
   * @example
   * POST /products
   * {
   *   "name": "Phân bón NPK",
   *   "price": 150000,
   *   "quantity": 100,
   *   "categoryId": "xxx",
   *   "unit": "kg"
   * }
   */
  @Post()
  async createProduct(@Body() dto: CreateProductDto) {
    return this.createProductUseCase.execute(dto);
  }

  /**
   * Cập nhật thông tin product
   *
   * @route PUT /products/:id
   * @param id - ID của product cần cập nhật (UUID)
   * @body UpdateProductDto - Thông tin product cần cập nhật (tất cả fields đều optional)
   * @returns Product đã được cập nhật
   * @throws NotFoundException nếu product hoặc categoryId không tồn tại
   *
   * @example
   * PUT /products/123e4567-e89b-12d3-a456-426614174000
   * {
   *   "price": 160000,
   *   "quantity": 150
   * }
   */
  @Put(":id")
  async updateProduct(@Param("id") id: string, @Body() dto: UpdateProductDto) {
    return this.updateProductUseCase.execute(id, dto);
  }

  /**
   * Xóa product
   *
   * @route DELETE /products/:id
   * @param id - ID của product cần xóa (UUID)
   * @returns { success: true }
   * @throws NotFoundException nếu product không tồn tại
   *
   * @example
   * DELETE /products/123e4567-e89b-12d3-a456-426614174000
   */
  @Delete(":id")
  async deleteProduct(@Param("id") id: string) {
    await this.deleteProductUseCase.execute(id);
    return { success: true };
  }

  // ============ PRODUCT CATEGORY ENDPOINTS ============

  /**
   * Lấy danh sách product categories với phân trang và filter
   *
   * @route GET /products/categories/all
   * @query GetProductCategoryDto - Các tham số filter và phân trang
   * @query search - Từ khóa tìm kiếm (tên, mô tả category) (optional)
   * @query page - Số trang (mặc định: 1)
   * @query limit - Số lượng items mỗi trang (mặc định: 20)
   * @returns Danh sách categories với phân trang (PaginatedResult<ProductCategoryEntity>)
   *
   * @example
   * GET /products/categories/all?page=1&limit=20
   * GET /products/categories/all?search=phân bón
   */
  @Get("categories/all")
  async findAllCategories(@Query() dto: GetProductCategoryDto) {
    return this.findAllCategoriesUseCase.execute(dto);
  }

  /**
   * Lấy thông tin chi tiết product category theo ID
   *
   * @route GET /products/categories/:id
   * @param id - ID của category (UUID)
   * @returns ProductCategory với đầy đủ thông tin
   * @throws NotFoundException nếu category không tồn tại
   *
   * @example
   * GET /products/categories/123e4567-e89b-12d3-a456-426614174000
   */
  @Get("categories/:id")
  async findCategoryById(@Param("id") id: string) {
    return this.findCategoryByIdUseCase.execute(id);
  }

  /**
   * Tạo product category mới
   *
   * @route POST /products/categories
   * @body CreateProductCategoryDto - Thông tin category cần tạo
   * @body name - Tên danh mục (required, phải unique)
   * @body description - Mô tả danh mục (optional)
   * @returns ProductCategory đã được tạo
   * @throws ConflictException nếu tên category đã tồn tại
   *
   * @example
   * POST /products/categories
   * {
   *   "name": "Phân bón hữu cơ",
   *   "description": "Các loại phân bón hữu cơ"
   * }
   */
  @Post("categories")
  async createCategory(@Body() dto: CreateProductCategoryDto) {
    return this.createCategoryUseCase.execute(dto);
  }

  /**
   * Cập nhật thông tin product category
   *
   * @route PUT /products/categories/:id
   * @param id - ID của category cần cập nhật (UUID)
   * @body UpdateProductCategoryDto - Thông tin category cần cập nhật (tất cả fields đều optional)
   * @returns ProductCategory đã được cập nhật
   * @throws NotFoundException nếu category không tồn tại
   * @throws ConflictException nếu tên mới đã tồn tại
   *
   * @example
   * PUT /products/categories/123e4567-e89b-12d3-a456-426614174000
   * {
   *   "name": "Phân bón vô cơ",
   *   "description": "Các loại phân bón vô cơ"
   * }
   */
  @Put("categories/:id")
  async updateCategory(
    @Param("id") id: string,
    @Body() dto: UpdateProductCategoryDto,
  ) {
    return this.updateCategoryUseCase.execute(id, dto);
  }

  /**
   * Xóa product category
   *
   * @route DELETE /products/categories/:id
   * @param id - ID của category cần xóa (UUID)
   * @returns { success: true }
   * @throws NotFoundException nếu category không tồn tại
   *
   * @example
   * DELETE /products/categories/123e4567-e89b-12d3-a456-426614174000
   */
  @Delete("categories/:id")
  async deleteCategory(@Param("id") id: string) {
    await this.deleteCategoryUseCase.execute(id);
    return { success: true };
  }

  // ============ IMPORT & INVENTORY ENDPOINTS ============

  /**
   * Nhập hàng vào kho (tăng số lượng sản phẩm)
   * Sử dụng transaction để đảm bảo tính nhất quán dữ liệu
   *
   * @route POST /products/import
   * @body ImportProductsDto - Danh sách sản phẩm cần nhập hàng
   * @body items - Mảng các sản phẩm cần nhập (required)
   * @body items[].productId - ID của sản phẩm (required)
   * @body items[].quantity - Số lượng nhập vào (required, phải > 0)
   * @body note - Ghi chú cho đơn nhập hàng (optional)
   * @returns Kết quả nhập hàng với danh sách sản phẩm đã cập nhật
   * @returns success - Trạng thái thành công
   * @returns updatedProducts - Danh sách sản phẩm đã được cập nhật số lượng
   * @returns totalImported - Tổng số lượng đã nhập
   * @throws NotFoundException nếu sản phẩm không tồn tại
   * @throws BadRequestException nếu sản phẩm không active hoặc danh sách rỗng
   *
   * @example
   * POST /products/import
   * {
   *   "items": [
   *     { "productId": "xxx", "quantity": 100 },
   *     { "productId": "yyy", "quantity": 50 }
   *   ],
   *   "note": "Nhập hàng từ nhà cung cấp A"
   * }
   */
  @Post("import")
  async importProducts(@Body() dto: ImportProductsDto) {
    return this.importProductsUseCase.execute(dto);
  }

  /**
   * Trừ số lượng của một list products (transaction)
   * Đảm bảo tính atomicity - nếu một sản phẩm không đủ số lượng, toàn bộ transaction sẽ rollback
   *
   * @route POST /products/deduct-quantity
   * @body DeductProductsQuantityDto - Danh sách sản phẩm cần trừ số lượng
   * @body items - Mảng các sản phẩm cần trừ số lượng (required)
   * @body items[].productId - ID của sản phẩm (required)
   * @body items[].quantity - Số lượng cần trừ (required, phải > 0)
   * @returns Kết quả trừ số lượng với danh sách sản phẩm đã cập nhật
   * @returns success - Trạng thái thành công
   * @returns updatedProducts - Danh sách sản phẩm đã được cập nhật số lượng
   * @returns totalDeducted - Tổng số lượng đã trừ
   * @throws NotFoundException nếu sản phẩm không tồn tại
   * @throws BadRequestException nếu sản phẩm không active, không đủ số lượng hoặc danh sách rỗng
   *
   * @example
   * POST /products/deduct-quantity
   * {
   *   "items": [
   *     { "productId": "xxx", "quantity": 10 },
   *     { "productId": "yyy", "quantity": 5 }
   *   ]
   * }
   */
  @Post("deduct-quantity")
  async deductProductsQuantity(@Body() dto: DeductProductsQuantityDto) {
    return this.deductProductsQuantityUseCase.execute(dto);
  }

  /**
   * Kiểm tra số lượng tồn kho của một list products
   *
   * @route POST /products/check-stock
   * @body CheckProductsStockDto - Danh sách ID sản phẩm cần kiểm tra
   * @body productIds - Mảng ID của các sản phẩm cần kiểm tra (required)
   * @returns Danh sách thông tin tồn kho của từng sản phẩm
   * @returns [].productId - ID của sản phẩm
   * @returns [].productName - Tên sản phẩm
   * @returns [].currentQuantity - Số lượng hiện có
   * @returns [].isAvailable - Trạng thái có sẵn (active và quantity > 0)
   * @throws NotFoundException nếu sản phẩm không tồn tại
   *
   * @example
   * POST /products/check-stock
   * {
   *   "productIds": ["xxx", "yyy", "zzz"]
   * }
   */
  @Post("check-stock")
  async checkProductsStock(@Body() dto: CheckProductsStockDto) {
    return this.checkProductsStockUseCase.execute(dto);
  }
}
