
export interface UpsertProductAttributeDto {
	productId: string;

	attributes: ProductAttributeDto[];
}

export interface ProductAttributeDto {
	id?: string;
	code: string;
	name: string;
	sortOrder?: number;
	values: ProductAttributeValueDto[];
}

export interface ProductAttributeValueDto {
	id?: string;
	value: string;
	sortOrder?: number;
}