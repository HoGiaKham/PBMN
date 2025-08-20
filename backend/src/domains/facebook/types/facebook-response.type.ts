export interface FacebookPaging {
  next?: string;
  cursors: {
    before: string;
    after: string;
  };
}

export interface FacebookResponse<T> {
  data: T[];
  paging?: FacebookPaging;
}
