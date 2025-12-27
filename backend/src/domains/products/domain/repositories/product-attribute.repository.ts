import { Injectable } from "@nestjs/common";
import { EntityManager, Repository } from "typeorm";
import { ProductAttributeEntity } from "../entities/product-attribute.entity";
import { ProductAttributeValueEntity } from "../entities/product-attribute-value.entity";
import {
  AttributeWithValues,
  IProductAttributeRepository,
} from "./product-attribute.repository.interface";
import { InjectRepository } from "@nestjs/typeorm";

@Injectable()
export class ProductAttributeRepository implements IProductAttributeRepository {
  constructor(
    @InjectRepository(ProductAttributeEntity)
    private readonly repository: Repository<ProductAttributeEntity>,
  ) { }

  async findByProductId(productId: string): Promise<ProductAttributeEntity[]> {
    return this.repository.find({
      where: { productId, isArchived: false },
      relations: ["values"],
    });
  }

  async createTree(
    productId: string,
    attributes: Array<{
      code: string;
      name: string;
      sortOrder?: number;
      values: Array<{ value: string; sortOrder?: number }>;
    }>,
    manager: EntityManager,
  ): Promise<AttributeWithValues[]> {
    return this.upsertTree(
      productId,
      attributes.map((attr) => ({
        code: attr.code,
        name: attr.name,
        sortOrder: attr.sortOrder,
        values: attr.values.map((val) => ({
          value: val.value,
          sortOrder: val.sortOrder,
        })),
      })),
      manager,
    );
  }

  async upsertTree(
    productId: string,
    attributes: Array<{
      id?: string;
      code: string;
      name: string;
      sortOrder?: number;
      values: Array<{ id?: string; value: string; sortOrder?: number }>;
    }>,
    manager: EntityManager,
  ): Promise<AttributeWithValues[]> {
    const attributeRepository = manager.getRepository(ProductAttributeEntity);
    const valueRepository = manager.getRepository(ProductAttributeValueEntity);

    // Get all existing attribute IDs that are being updated
    const existingAttributeIds = attributes
      .map((attr) => attr.id)
      .filter((id): id is string => !!id);

    // Get all existing attributes for this product
    const existingAttributes = existingAttributeIds.length > 0
      ? await attributeRepository.find({
          where: { productId, isArchived: false },
          relations: ["values"],
        })
      : [];

    // Process each attribute: update if has id, create if not
    const processedAttributes: ProductAttributeEntity[] = [];
    
    for (let index = 0; index < attributes.length; index++) {
      const attrDto = attributes[index];
      let attribute: ProductAttributeEntity;

      if (attrDto.id) {
        // Update existing attribute
        const existing = existingAttributes.find((a) => a.id === attrDto.id);
        if (existing) {
          existing.code = attrDto.code;
          existing.name = attrDto.name;
          existing.sortOrder = attrDto.sortOrder ?? index;
          existing.isArchived = false;
          attribute = existing;
        } else {
          // ID provided but not found, create new
          attribute = attributeRepository.create({
            productId,
            code: attrDto.code,
            name: attrDto.name,
            sortOrder: attrDto.sortOrder ?? index,
            isArchived: false,
            version: 1,
          });
        }
      } else {
        // Create new attribute
        attribute = attributeRepository.create({
          productId,
          code: attrDto.code,
          name: attrDto.name,
          sortOrder: attrDto.sortOrder ?? index,
          isArchived: false,
          version: 1,
        });
      }

      processedAttributes.push(attribute);
    }

    // Save all attributes
    const savedAttributes = await attributeRepository.save(processedAttributes, {
      chunk: 50,
    });

    // Process values for each attribute
    const allSavedValues: ProductAttributeValueEntity[] = [];

    for (let attrIndex = 0; attrIndex < savedAttributes.length; attrIndex++) {
      const attribute = savedAttributes[attrIndex];
      const attrDto = attributes[attrIndex];
      const valuesDto = attrDto.values ?? [];

      // Get existing values for this attribute
      const existingValues = attribute.values?.filter((v) => !v.isArchived) ?? [];

      // Get IDs of values that should be kept
      const valueIdsToKeep = valuesDto
        .map((val) => val.id)
        .filter((id): id is string => !!id);

      // Archive values that are not in the new list
      const valuesToArchive = existingValues.filter(
        (v) => !valueIdsToKeep.includes(v.id),
      );
      if (valuesToArchive.length > 0) {
        valuesToArchive.forEach((v) => {
          v.isArchived = true;
        });
        await valueRepository.save(valuesToArchive);
      }

      // Process each value: update if has id, create if not
      const processedValues: ProductAttributeValueEntity[] = [];

      for (let valIndex = 0; valIndex < valuesDto.length; valIndex++) {
        const valDto = valuesDto[valIndex];
        let value: ProductAttributeValueEntity;

        if (valDto.id) {
          // Update existing value
          const existing = existingValues.find((v) => v.id === valDto.id);
          if (existing) {
            existing.value = valDto.value;
            existing.sortOrder = valDto.sortOrder ?? valIndex;
            existing.isArchived = false;
            value = existing;
          } else {
            // ID provided but not found, create new
            value = valueRepository.create({
              attributeId: attribute.id,
              value: valDto.value,
              sortOrder: valDto.sortOrder ?? valIndex,
              isArchived: false,
              version: 1,
            });
          }
        } else {
          // Create new value
          value = valueRepository.create({
            attributeId: attribute.id,
            value: valDto.value,
            sortOrder: valDto.sortOrder ?? valIndex,
            isArchived: false,
            version: 1,
          });
        }

        processedValues.push(value);
      }

      // Save values for this attribute
      const savedValues = await valueRepository.save(processedValues, {
        chunk: 200,
      });
      allSavedValues.push(...savedValues);
    }

    // Group attributes with their values
    const grouped: AttributeWithValues[] = savedAttributes.map((attr) => ({
      attribute: attr,
      values: allSavedValues.filter((v) => v.attributeId === attr.id && !v.isArchived),
    }));

    return grouped;
  }
}

