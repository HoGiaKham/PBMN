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
import { UpsertProductAttributeDto } from "../../application/dto/upsert-product-attribute.dto";
import { UpsertSingleAttributeDto } from "../../application/dto/upsert-single-attribute.dto";
import { DeleteAttributeUseCase } from "../../application/use-cases/product-attributes/delete-attribute.usecase";
import { DeleteAttributeValueUseCase } from "../../application/use-cases/product-attributes/delete-attribute-value.usecase";
import { FindByProductIdUseCase } from "../../application/use-cases/product-attributes/find-by-product-id.usecase";
import { UpsertProductAttributeUseCase } from "../../application/use-cases/product-attributes/upsert-product-attribute.usecase";
import { UpsertSingleAttributeUseCase } from "../../application/use-cases/product-attributes/upsert-single-attribute.usecase";

@Controller("products/:id/attributes")
@UseGuards(JwtAuthGuard)
export class ProductAttributesController {
	constructor(
		private readonly findByProductIdUseCase: FindByProductIdUseCase,
		private readonly upsertProductAttributeUseCase: UpsertProductAttributeUseCase,
		private readonly upsertSingleAttributeUseCase: UpsertSingleAttributeUseCase,
		private readonly deleteAttributeUseCase: DeleteAttributeUseCase,
		private readonly deleteAttributeValueUseCase: DeleteAttributeValueUseCase,
	) { }

	@Get()
	findAll(
		@Param("id") productId: string
	) {
		return this.findByProductIdUseCase.execute(productId);
	}

	@Post()
	create(
		@Body() dto: UpsertProductAttributeDto
	) {
		return this.upsertProductAttributeUseCase.execute(dto);
	}

	/**
	 * Create single attribute
	 * @route POST /products/:id/attributes/new
	 * Note: This route must be defined before the generic :attributeId route
	 */
	@Post("new")
	async createSingle(
		@Param("id") productId: string,
		@Body() dto: UpsertSingleAttributeDto,
	) {
		return this.upsertSingleAttributeUseCase.execute(productId, undefined, dto);
	}

	/**
	 * Upsert single attribute (create or update)
	 * @route PUT /products/:id/attributes/:attributeId
	 */
	@Put(":attributeId")
	async upsertSingle(
		@Param("id") productId: string,
		@Param("attributeId") attributeId: string,
		@Body() dto: UpsertSingleAttributeDto,
	) {
		return this.upsertSingleAttributeUseCase.execute(productId, attributeId, dto);
	}

	/**
	 * Delete attribute value (soft delete)
	 * @route DELETE /products/:id/attributes/:attributeId/values/:valueId
	 * Note: This route must be defined before the generic :attributeId route
	 */
	@Delete(":attributeId/values/:valueId")
	async deleteValue(
		@Param("id") productId: string,
		@Param("attributeId") attributeId: string,
		@Param("valueId") valueId: string,
	) {
		await this.deleteAttributeValueUseCase.execute(productId, attributeId, valueId);
		return { success: true };
	}

	/**
	 * Delete attribute (soft delete)
	 * @route DELETE /products/:id/attributes/:attributeId
	 */
	@Delete(":attributeId")
	async delete(
		@Param("id") productId: string,
		@Param("attributeId") attributeId: string,
	) {
		await this.deleteAttributeUseCase.execute(productId, attributeId);
		return { success: true };
	}
}
