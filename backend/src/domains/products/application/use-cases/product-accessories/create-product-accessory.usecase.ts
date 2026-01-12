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

		// Kiểm tra xem đã tồn tại chưa
		const exists = await this.productAccessoryRepository.exists(
			dto.mainProductId,
			dto.accessoryProductId,
		);
		if (exists) {
			throw new BadRequestException(
				"This accessory product is already associated with the main product",
			);
		}

		return this.productAccessoryRepository.create({
			mainProductId: dto.mainProductId,
			accessoryProductId: dto.accessoryProductId,
			quantity: dto.quantity ?? 1,
			note: dto.note ?? null,
		});
	}
}
