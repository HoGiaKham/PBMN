import { Inject, Injectable } from "@nestjs/common";
import { PhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";
import { TelesalesTaskRepositoryToken } from "src/shared/tokens/di.tokens";
import { TelesalesTaskEntity } from "../../domain/entities/telesales-task.entity";
import { ITelesalesTaskRepository } from "../../domain/repositories/telesales-task.repository.interface";

@Injectable()
export class FindTelesalesTaskByConversationIdOrPsidOrPhonesUseCase {
	constructor(
		@Inject(TelesalesTaskRepositoryToken)
		private readonly taskRepository: ITelesalesTaskRepository,
	) { }

	/**
	 * Execute use case: Tìm task theo conversationId, psid, hoặc phones (bao gồm cả task đã complete)
	 */
	async execute(
		conversationId?: string,
		psid?: string,
		phones?: PhoneNumberVariants,
	): Promise<TelesalesTaskEntity | null> {
		const phoneArray = phones?.map((p) => ({
			international: p.international,
			national: p.national,
			raw: p.raw,
		}));
		return this.taskRepository.findByConversationIdOrPsidOrPhonesIncludeComplete(
			conversationId,
			psid,
			phoneArray,
		);
	}
}

