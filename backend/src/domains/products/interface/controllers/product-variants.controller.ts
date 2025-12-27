import {
	Body,
	Controller,
	Delete,
	Get,
	Param,
	Post,
	Put,
	UseGuards
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CreateProductVariantsDto } from "../../application/dto/create-product-variants.dto";
import { UpdateProductVariantDto } from "../../application/dto/update-product-variant.dto";
import { CreateProductVariantsUseCase } from "../../application/use-cases/product-variants/create-product-variants.usecase";
import { DeleteProductVariantUseCase } from "../../application/use-cases/product-variants/delete-product-variant.usecase";
import { FindProductVariantsUseCase } from "../../application/use-cases/product-variants/find-product-variants.usecase";
import { UpdateProductVariantUseCase } from "../../application/use-cases/product-variants/update-product-variant.usecase";

@Controller("products/:id/variants")
@UseGuards(JwtAuthGuard)
export class ProductVariantsController {
	constructor(
		private readonly createProductVariantsUseCase: CreateProductVariantsUseCase,
		private readonly findProductVariantsUseCase: FindProductVariantsUseCase,
		private readonly updateProductVariantUseCase: UpdateProductVariantUseCase,
		private readonly deleteProductVariantUseCase: DeleteProductVariantUseCase,
	) { }


	/**
	 * Lấy danh sách variants của product (bao gồm mapping attribute/value)
	 *
	 * @route GET /products/:id/variants
	 * @param id - ID của product
	 * @returns Danh sách variants để client render matrix chọn biến thể
	 */
	@Get()
	async findProductVariants(@Param("id") productId: string) {
		return this.findProductVariantsUseCase.execute(productId);
	}

	/**
	 * Tạo product variants từ attributes
	 *
	 * @route POST /products/:id/variants
	 * @param id - ID của product
	 * @body CreateProductVariantsDto - attributes + price gốc
	 * @returns Danh sách variants vừa tạo
	 *
	 * @example
	 * POST /products/:id/variants
	 * {
	 *   "attributes": [
	 *     { "code": "color", "name": "Color", "values": [{"value": "red"}, {"value": "blue"}]},
	 *     { "code": "size", "name": "Size", "values": [{"value": "S"}, {"value": "M"}]}
	 *   ],
	 *   "price": 100000,
	 *   "stock": 10
	 * }
	 */
	@Post()
	async createProductVariants(
		@Param("id") productId: string,
		@Body() dto: CreateProductVariantsDto,
	) {
		return this.createProductVariantsUseCase.execute({
			...dto,
			productId,
		});
	}

	/**
	 * Cập nhật variant
	 *
	 * @route PUT /products/:id/variants/:variantId
	 * @param id - ID của product
	 * @param variantId - ID của variant
	 * @body UpdateProductVariantDto - Thông tin variant cần cập nhật
	 * @returns Variant đã được cập nhật
	 */
	@Put(":variantId")
	async updateProductVariant(
		@Param("id") productId: string,
		@Param("variantId") variantId: string,
		@Body() dto: UpdateProductVariantDto,
	) {
		return this.updateProductVariantUseCase.execute(productId, variantId, dto);
	}

	/**
	 * Xóa variant (soft delete)
	 *
	 * @route DELETE /products/:id/variants/:variantId
	 * @param id - ID của product
	 * @param variantId - ID của variant
	 * @returns { success: true }
	 */
	@Delete(":variantId")
	async deleteProductVariant(
		@Param("id") productId: string,
		@Param("variantId") variantId: string,
	) {
		await this.deleteProductVariantUseCase.execute(productId, variantId);
		return { success: true };
	}

}
