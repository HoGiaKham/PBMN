import { Injectable } from "@nestjs/common";
import { EntityManager } from "typeorm";
import { ProductAttributeEntity } from "../entities/product-attribute.entity";
import { ProductAttributeValueEntity } from "../entities/product-attribute-value.entity";
import {
  AttributeWithValues,
  IProductAttributeRepository,
} from "./product-attribute.repository.interface";

@Injectable()
export class ProductAttributeRepository implements IProductAttributeRepository {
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
    const attributeRepository = manager.getRepository(ProductAttributeEntity);
    const valueRepository = manager.getRepository(ProductAttributeValueEntity);

    const createdAttributes = await attributeRepository.save(
      attributes.map((attr, index) =>
        attributeRepository.create({
          productId,
          code: attr.code,
          name: attr.name,
          sortOrder: attr.sortOrder ?? index,
          isArchived: false,
          version: 1,
        }),
      ),
      { chunk: 50 },
    );

    const attributeValues: ProductAttributeValueEntity[] = [];
    createdAttributes.forEach((attr, attrIndex) => {
      const valuesForAttr = attributes[attrIndex]?.values ?? [];
      valuesForAttr.forEach((val, valIndex) => {
        attributeValues.push(
          valueRepository.create({
            attributeId: attr.id,
            value: val.value,
            sortOrder: val.sortOrder ?? valIndex,
            isArchived: false,
            version: 1,
          }),
        );
      });
    });

    const savedValues = await valueRepository.save(attributeValues, {
      chunk: 200,
    });

    const grouped: AttributeWithValues[] = createdAttributes.map((attr) => ({
      attribute: attr,
      values: savedValues.filter((v) => v.attributeId === attr.id),
    }));

    return grouped;
  }
}

