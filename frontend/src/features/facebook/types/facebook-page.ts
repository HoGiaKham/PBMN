export interface FacebookPagePicture {
	data: {
		height: number;
		is_silhouette: boolean;
		url: string;
		width: number;
	};
}

export interface FacebookPage {
	id: string;
	name: string;
	access_token: string;
	category: string;
	is_owned: boolean;
	picture: FacebookPagePicture;
}

export interface FacebookPagesResponse {
	data: FacebookPage[];
	paging?: {
		cursors: {
			before: string;
			after: string;
		};
	};
}
