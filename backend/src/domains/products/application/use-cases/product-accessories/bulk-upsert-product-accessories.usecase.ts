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
import {
	BulkUpsertProductAccessoriesDto,
} from "../../dto/bulk-upsert-product-accessories.dto";

/**
 * Use case: Bulk upsert sản phẩm đi kèm
 * Xóa tất cả sản phẩm đi kèm hiện tại và tạo mới danh sách
 */
@Injectable()
export class BulkUpsertProductAccessoriesUseCase {
	constructor(
		@Inject(ProductAccessoryRepositoryToken)
		private readonly productAccessoryRepository: IProductAccessoryRepository,
		@Inject(ProductRepositoryToken)
		private readonly productRepository: IProductRepository,
		@Inject(ProductVariantRepositoryToken)
		private readonly productVariantRepository: IProductVariantRepository,
	) { }

	async execute(
		dto: BulkUpsertProductAccessoriesDto,
	): Promise<ProductAccessoryEntity[]> {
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

		// Validate all accessory products exist
		const accessoryProductIds = dto.accessories.map((a) => a.accessoryProductId);
		const uniqueAccessoryIds = [...new Set(accessoryProductIds)];

		// Kiểm tra không cho phép sản phẩm đi kèm với chính nó
		if (uniqueAccessoryIds.includes(dto.mainProductId)) {
			throw new BadRequestException(
				"Product cannot be an accessory of itself",
			);
		}

		// Validate tất cả sản phẩm đi kèm tồn tại
		for (const accessoryId of uniqueAccessoryIds) {
			const product = await this.productRepository.findById(accessoryId);
			if (!product) {
				throw new NotFoundException(
					`Product with id ${accessoryId} not found`,
				);
			}
		}

		// Validate variants nếu có
		for (const accessory of dto.accessories) {
			if (accessory.accessoryVariantId) {
				const variants = await this.productVariantRepository.findByProductId(
					accessory.accessoryProductId,
				);
				const variant = variants.find(
					(v) => v.id === accessory.accessoryVariantId,
				);
				if (!variant) {
					throw new NotFoundException(
						`ProductVariant with id ${accessory.accessoryVariantId} not found or does not belong to product ${accessory.accessoryProductId}`,
					);
				}
			}
		}

		// Kiểm tra trùng lặp trong danh sách (cả product và variant)
		const accessoryKeys = dto.accessories.map(
			(a) => `${a.accessoryProductId}-${a.accessoryVariantId || ""}`,
		);
		const uniqueKeys = [...new Set(accessoryKeys)];
		if (accessoryKeys.length !== uniqueKeys.length) {
			throw new BadRequestException(
				"Duplicate accessory products/variants are not allowed",
			);
		}

		// Xóa tất cả sản phẩm đi kèm hiện tại (theo mainVariantId nếu có, nếu không thì theo mainProductId)
		if (dto.mainVariantId) {
			await this.productAccessoryRepository.deleteByMainVariantId(
				dto.mainVariantId,
			);
		} else {
			await this.productAccessoryRepository.deleteByMainProductId(
				dto.mainProductId,
			);
		}

		// Tạo mới danh sách sản phẩm đi kèm
		const createdAccessories: ProductAccessoryEntity[] = [];
		for (const accessory of dto.accessories) {
			const created = await this.productAccessoryRepository.create({
				mainProductId: dto.mainProductId,
				mainVariantId: dto.mainVariantId ?? null,
				accessoryProductId: accessory.accessoryProductId,
				accessoryVariantId: accessory.accessoryVariantId ?? null,
				quantity: accessory.quantity ?? 1,
				note: accessory.note ?? null,
			});
			createdAccessories.push(created);
		}

		// Lấy lại danh sách với relations
		if (dto.mainVariantId) {
			return this.productAccessoryRepository.findByMainVariantId(
				dto.mainVariantId,
			);
		}
		return this.productAccessoryRepository.findByMainProductId(
			dto.mainProductId,
		);
	}
}
