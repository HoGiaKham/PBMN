import {
	Inject,
	Injectable,
	NotFoundException,
	BadRequestException,
} from "@nestjs/common";
import { ProductAccessoryEntity } from "../../../domain/entities/product-accessory.entity";
import { IProductAccessoryRepository } from "../../../domain/repositories/product-accessory.repository.interface";
import { IProductRepository } from "../../../domain/repositories/product.repository.interface";
import {
	ProductAccessoryRepositoryToken,
	ProductRepositoryToken,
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

		// Kiểm tra trùng lặp trong danh sách
		if (accessoryProductIds.length !== uniqueAccessoryIds.length) {
			throw new BadRequestException(
				"Duplicate accessory products are not allowed",
			);
		}

		// Xóa tất cả sản phẩm đi kèm hiện tại
		await this.productAccessoryRepository.deleteByMainProductId(
			dto.mainProductId,
		);

		// Tạo mới danh sách sản phẩm đi kèm
		const createdAccessories: ProductAccessoryEntity[] = [];
		for (const accessory of dto.accessories) {
			const created = await this.productAccessoryRepository.create({
				mainProductId: dto.mainProductId,
				accessoryProductId: accessory.accessoryProductId,
				quantity: accessory.quantity ?? 1,
				note: accessory.note ?? null,
			});
			createdAccessories.push(created);
		}

		// Lấy lại danh sách với relations
		return this.productAccessoryRepository.findByMainProductId(
			dto.mainProductId,
		);
	}
}
