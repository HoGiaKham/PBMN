import { Transform } from "class-transformer";
import { IsNumber } from "class-validator";

export class GetConversationsByIdsDto {
	@Transform(({ value }) => {
		try {
			const arr = JSON.parse(value);
			return Array.isArray(arr) ? arr.map(Number) : [];
		} catch {
			return [];
		}
	})
	@IsNumber({}, { each: true })
	groupIds: number[];
}