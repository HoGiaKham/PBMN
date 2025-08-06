export interface FacebookPaging {
	next?: string;
	cursors: {
		before: string;
		after: string;
	};
}

export interface FacebookPagedResponse<T> {
	data: T[];
	paging?: FacebookPaging;
}
