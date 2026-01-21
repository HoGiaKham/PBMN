import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  ProductAttributeRepositoryToken,
  ProductVariantRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { DataSource, EntityManager } from "typeorm";
import { ProductVariantOptionEntity } from "../../../domain/entities/product-variant-option.entity";
import { ProductVariantEntity } from "../../../domain/entities/product-variant.entity";
import { ProductEntity } from "../../../domain/entities/product.entity";
import {
  AttributeWithValues,
  IProductAttributeRepository,
} from "../../../domain/repositories/product-attribute.repository.interface";
import { IProductVariantRepository } from "../../../domain/repositories/product-variant.repository.interface";
import { CreateProductVariantsDto } from "../../dto/create-product-variants.dto";

/**
 * Use case: Tạo cây thuộc tính và sinh toàn bộ variants cho product
 */
@Injectable()
export class CreateProductVariantsUseCase {
  constructor(
    private readonly dataSource: DataSource,
    @Inject(ProductAttributeRepositoryToken)
    private readonly productAttributeRepository: IProductAttributeRepository,
    @Inject(ProductVariantRepositoryToken)
    private readonly productVariantRepository: IProductVariantRepository,
  ) { }

  async execute(dto: CreateProductVariantsDto): Promise<ProductVariantEntity[]> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction("READ COMMITTED");

    try {
      const product = await queryRunner.manager.findOne(ProductEntity, {
        where: { id: dto.productId },
      });
      // isArchived có thể undefined nếu column chưa tồn tại (select: false)
      if (!product || product.isArchived === true) {
        throw new NotFoundException(
          `Product with id ${dto.productId} not found or archived`,
        );
      }

      if (!dto.attributes.length) {
        throw new BadRequestException("attributes must not be empty");
      }

      // Validate attributes exist in DB (không tạo/sửa attributes)
      const existingAttributes = await this.productAttributeRepository.findByProductId(product.id);

      // Validate attribute codes and values exist
      const attributeMap = new Map<string, { attribute: any; values: Map<string, any> }>();
      existingAttributes.forEach((attr) => {
        const valueMap = new Map<string, any>();
        (attr.values || []).forEach((val) => {
          valueMap.set(val.value.toLowerCase(), val);
        });
        attributeMap.set(attr.code.toLowerCase(), {
          attribute: attr,
          values: valueMap,
        });
      });

      // Validate all attributes in DTO exist in DB
      for (const dtoAttr of dto.attributes) {
        const existingAttr = attributeMap.get(dtoAttr.code.toLowerCase());
        if (!existingAttr) {
          throw new BadRequestException(
            `Attribute with code "${dtoAttr.code}" not found for this product`,
          );
        }

        // Validate all values exist
        for (const dtoValue of dtoAttr.values) {
          const existingValue = existingAttr.values.get(dtoValue.value.toLowerCase());
          if (!existingValue) {
            throw new BadRequestException(
              `Attribute value "${dtoValue.value}" not found for attribute "${dtoAttr.code}"`,
            );
          }
        }
      }

      // Build attribute tree from existing attributes (chỉ select, không tạo/sửa)
      const attributeTree: AttributeWithValues[] = dto.attributes.map((dtoAttr) => {
        const existingAttr = attributeMap.get(dtoAttr.code.toLowerCase())!;
        const selectedValues = dtoAttr.values
          .map((dtoValue) => existingAttr.values.get(dtoValue.value.toLowerCase()))
          .filter((v): v is any => !!v);

        return {
          attribute: existingAttr.attribute,
          values: selectedValues,
        };
      });

      const sequenceOffset = await queryRunner.manager.count(
        ProductVariantEntity,
        { where: { productId: product.id } },
      );

      const combinations = this.buildCombinations(attributeTree);
      if (!combinations.length) {
        throw new BadRequestException(
          "No variant combination created from attributes",
        );
      }

      const variants = combinations.map((combo, index) =>
        this.createVariantEntity(
          queryRunner.manager,
          product.id,
          dto,
          combo,
          sequenceOffset + index + 1,
          attributeTree,
          product,
        ),
      );

      const existingHashes =
        await this.productVariantRepository.getExistingHashes(
          product.id,
          variants.map((v) => v.attributeValueHash),
          queryRunner.manager,
        );

      const newVariants = variants.filter(
        (variant) => !existingHashes.includes(variant.attributeValueHash),
      );

      if (!newVariants.length) {
        throw new BadRequestException("All variants already exist");
      }

      const savedVariants = await this.productVariantRepository.saveVariants(
        newVariants,
        queryRunner.manager,
      );
      const options = this.buildOptions(
        product.id,
        savedVariants,
        attributeTree,
        queryRunner.manager,
      );
      await this.productVariantRepository.saveOptions(
        options,
        queryRunner.manager,
      );

      await queryRunner.commitTransaction();
      return this.productVariantRepository.findByProductId(
        product.id,
        this.dataSource.manager,
      );
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private buildCombinations(
    attributeTree: AttributeWithValues[],
  ): string[][] {
    const valueMatrix = attributeTree.map((item) =>
      (item.values ?? []).map((v) => v.id),
    );

    if (valueMatrix.some((values) => values.length === 0)) {
      return [];
    }

    return valueMatrix.reduce<string[][]>(
      (acc, current) => {
        const combos: string[][] = [];
        acc.forEach((prev) => {
          current.forEach((valueId) => {
            combos.push([...prev, valueId]);
          });
        });
        return combos;
      },
      [[]],
    );
  }

  private buildHash(valueIds: string[]): string {
    return [...valueIds].sort().join("|");
  }

  private buildOptions(
    productId: string,
    variants: ProductVariantEntity[],
    attributeTree: AttributeWithValues[],
    manager: EntityManager,
  ): ProductVariantOptionEntity[] {
    const valueToAttributeMap = new Map<string, string>();
    attributeTree.forEach((item) => {
      item.values.forEach((val) =>
        valueToAttributeMap.set(val.id, item.attribute.id),
      );
    });

    const options: ProductVariantOptionEntity[] = [];
    variants.forEach((variant) => {
      variant.attributeValueIds.forEach((valueId) => {
        const attributeId = valueToAttributeMap.get(valueId);
        if (!attributeId) return;
        options.push(
          manager.getRepository(ProductVariantOptionEntity).create({
            productId,
            variantId: variant.id,
            attributeId,
            attributeValueId: valueId,
          }),
        );
      });
    });
    return options;
  }

  private createVariantEntity(
    manager: EntityManager,
    productId: string,
    dto: CreateProductVariantsDto,
    valueIds: string[],
    sequenceNumber: number,
    attributeTree: AttributeWithValues[],
    product: ProductEntity,
  ): ProductVariantEntity {
    // Build variant name from attribute values
    const variantName = dto.name || this.buildVariantName(valueIds, attributeTree);

    return manager.getRepository(ProductVariantEntity).create({
      productId,
      sku: dto.sku || null,
      name: variantName,
      price: dto.price,
      taxName: dto.taxName,
      unit: dto.unit,
      weight: dto.weight,
      length: product.length,
      width: product.width,
      height: product.height,
      stock: dto.stock ?? 0,
      isActive: dto.isActive ?? true,
      isArchived: false,
      version: 1,
      attributeValueIds: valueIds,
      attributeValueHash: this.buildHash(valueIds),
    });
  }

  private buildVariantName(
    valueIds: string[],
    attributeTree: AttributeWithValues[],
  ): string | null {
    // Create a map of valueId -> value string
    const valueMap = new Map<string, string>();
    attributeTree.forEach((attr) => {
      attr.values.forEach((val) => {
        valueMap.set(val.id, val.value);
      });
    });

    // Build name by joining values with " - "
    const nameParts = valueIds
      .map((id) => valueMap.get(id))
      .filter((val): val is string => !!val);

    return nameParts.length > 0 ? nameParts.join(" - ") : null;
  }

}

