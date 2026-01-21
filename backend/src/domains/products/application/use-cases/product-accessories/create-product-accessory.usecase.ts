import {
	Inject,
	Injectable,
	NotFoundException,
	BadRequestException,
} from "@nestjs/common";
import { ProductAccessoryEntity } from "../../../domain/entities/product-accessory.entity";
import { IProductAccessoryRepository } from "../../../domain/repositories/product-accessory.repository.interface";
import { IProductRepository } from "../../../domain/repositories/product.repository.interface";
import { IProductVariantRepository } from "../../../domain/repositories/product-variant.repository.interface";
import {
	ProductAccessoryRepositoryToken,
	ProductRepositoryToken,
	ProductVariantRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { CreateProductAccessoryDto } from "../../dto/create-product-accessory.dto";

/**
 * Use case: Tạo sản phẩm đi kèm mới
 */
@Injectable()
export class CreateProductAccessoryUseCase {
	constructor(
		@Inject(ProductAccessoryRepositoryToken)
		private readonly productAccessoryRepository: IProductAccessoryRepository,
		@Inject(ProductRepositoryToken)
		private readonly productRepository: IProductRepository,
		@Inject(ProductVariantRepositoryToken)
		private readonly productVariantRepository: IProductVariantRepository,
	) { }

	async execute(
		dto: CreateProductAccessoryDto,
	): Promise<ProductAccessoryEntity> {
		// Validate main product exists
		const mainProduct = await this.productRepository.findById(
			dto.mainProductId,
		);
		if (!mainProduct) {
			throw new NotFoundException(
				`Product with id ${dto.mainProductId} not found`,
			);
		}

		// Validate main variant if provided
		if (dto.mainVariantId) {
			const mainVariant = await this.productVariantRepository.findById(
				dto.mainVariantId,
			);
			if (!mainVariant) {
				throw new NotFoundException(
					`Main ProductVariant with id ${dto.mainVariantId} not found`,
				);
			}
			// Kiểm tra variant thuộc về main product
			if (mainVariant.productId !== dto.mainProductId) {
				throw new BadRequestException(
					`Main Variant ${dto.mainVariantId} does not belong to Product ${dto.mainProductId}`,
				);
			}
		}

		// Validate accessory product exists
		const accessoryProduct = await this.productRepository.findById(
			dto.accessoryProductId,
		);
		if (!accessoryProduct) {
			throw new NotFoundException(
				`Product with id ${dto.accessoryProductId} not found`,
			);
		}

		// Không cho phép sản phẩm đi kèm với chính nó
		if (dto.mainProductId === dto.accessoryProductId) {
			throw new BadRequestException(
				"Product cannot be an accessory of itself",
			);
		}

		// Validate variant nếu có
		if (dto.accessoryVariantId) {
			const variant = await this.productVariantRepository.findById(
				dto.accessoryVariantId,
			);
			if (!variant) {
				throw new NotFoundException(
					`ProductVariant with id ${dto.accessoryVariantId} not found`,
				);
			}
			// Kiểm tra variant thuộc về accessory product
			if (variant.productId !== dto.accessoryProductId) {
				throw new BadRequestException(
					"Variant does not belong to the specified accessory product",
				);
			}
		}

		// Kiểm tra xem đã tồn tại chưa (cả product và variant nếu có)
		const exists = await this.productAccessoryRepository.exists(
			dto.mainProductId,
			dto.accessoryProductId,
			dto.mainVariantId,
			dto.accessoryVariantId,
		);
		if (exists) {
			throw new BadRequestException(
				"This accessory product/variant is already associated with the main product/variant",
			);
		}

		return this.productAccessoryRepository.create({
			mainProductId: dto.mainProductId,
			mainVariantId: dto.mainVariantId ?? null,
			accessoryProductId: dto.accessoryProductId,
			accessoryVariantId: dto.accessoryVariantId ?? null,
			quantity: dto.quantity ?? 1,
			note: dto.note ?? null,
		});
	}
}
