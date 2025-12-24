import { ArrayMinSize, IsArray } from "class-validator";
import { IsUUID7 } from "src/common/validators/is-uuid7.validator";

export class DeleteTelesalesTasksDto {
	@IsArray()
	@ArrayMinSize(1, { message: "Phải có ít nhất một task để xóa" })
	@IsUUID7({ each: true, message: "Mỗi taskId phải là UUID hợp lệ" })
	taskIds: string[];
}

