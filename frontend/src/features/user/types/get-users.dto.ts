export interface FilterUserRequestDto {
	page?: number;
	limit?: number;
	userName?: string | undefined;
	// fullName?: string;
	// isActive?: boolean;
	// createdAtFrom?: Date;
	// createdAtTo?: Date;
}