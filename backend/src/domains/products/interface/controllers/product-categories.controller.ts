import {
	Body,
	Controller,
	Delete,
	Get,
	Param,
	Post,
	Put,
	Query,
	UseGuards
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CreateProductCategoryDto } from "../../application/dto/create-product-category.dto";
import { GetProductCategoryDto } from "../../application/dto/get-product-category.dto";
import { UpdateProductCategoryDto } from "../../application/dto/update-product-category.dto";
import { CreateCategoryUseCase } from "../../application/use-cases/product-categories/create-category.usecase";
import { DeleteCategoryUseCase } from "../../application/use-cases/product-categories/delete-category.usecase";
import { FindAllCategoriesUseCase } from "../../application/use-cases/product-categories/find-all-categories.usecase";
import { FindCategoryByIdUseCase } from "../../application/use-cases/product-categories/find-category-by-id.usecase";
import { UpdateCategoryUseCase } from "../../application/use-cases/product-categories/update-category.usecase";

@Controller("products/categories")
@UseGuards(JwtAuthGuard)
export class ProductCategoriesController {
	constructor(
		private readonly findAllCategoriesUseCase: FindAllCategoriesUseCase,
		private readonly findCategoryByIdUseCase: FindCategoryByIdUseCase,
		private readonly createCategoryUseCase: CreateCategoryUseCase,
		private readonly updateCategoryUseCase: UpdateCategoryUseCase,
		private readonly deleteCategoryUseCase: DeleteCategoryUseCase,
	) { }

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
	@Get("all")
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
	@Get(":id")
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
	@Post()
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
	@Put(":id")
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
	@Delete(":id")
	async deleteCategory(@Param("id") id: string) {
		await this.deleteCategoryUseCase.execute(id);
		return { success: true };
	}

}