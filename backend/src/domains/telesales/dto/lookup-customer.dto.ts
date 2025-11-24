import { IsOptional, IsString } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";

export class LookupCustomerDto {
	@IsOptional()
	@IsUUID7()
	customerId?: string; // Nếu có customerId, tìm customer theo ID

	@IsOptional()
	@IsString()
	psid?: string; // Tìm customer theo psid

	@IsOptional()
	@IsString()
	conversationId?: string; // Tìm customer theo conversationId

	@IsOptional()
	@IsString()
	phone?: string; // Tìm customer theo số điện thoại (national hoặc international)
}

