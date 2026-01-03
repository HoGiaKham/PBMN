export interface DetermineGroupDto {
	userId: string;
	groupIds: string[];
	flowId?: string | null;
}

export interface DetermineGroupResult {
	groupId: string | null;
}

