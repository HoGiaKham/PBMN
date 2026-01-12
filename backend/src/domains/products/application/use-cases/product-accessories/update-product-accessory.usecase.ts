import {
	Inject,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import { ProductAccessoryEntity } from "../../../domain/entities/product-accessory.entity";
import { IProductAccessoryRepository } from "../../../domain/repositories/product-accessory.repository.interface";
import {
	ProductAccessoryRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { UpdateProductAccessoryDto } from "../../dto/update-product-accessory.dto";

/**
 * Use case: Cập nhật sản phẩm đi kèm
 */
@Injectable()
export class UpdateProductAccessoryUseCase {
	constructor(
		@Inject(ProductAccessoryRepositoryToken)
		private readonly productAccessoryRepository: IProductAccessoryRepository,
	) { }

	async execute(
		id: string,
		dto: UpdateProductAccessoryDto,
	): Promise<ProductAccessoryEntity> {
		const accessory = await this.productAccessoryRepository.findById(id);
		if (!accessory) {
			throw new NotFoundException(
				`ProductAccessory with id ${id} not found`,
			);
		}

		const updateData: Partial<ProductAccessoryEntity> = {};
		if (dto.quantity !== undefined) {
			updateData.quantity = dto.quantity;
		}
		if (dto.note !== undefined) {
			updateData.note = dto.note;
		}

		return this.productAccessoryRepository.update(id, updateData);
	}
}
