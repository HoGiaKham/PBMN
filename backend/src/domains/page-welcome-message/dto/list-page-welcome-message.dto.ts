import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

export class ListPageWelcomeMessageQueryDto extends PaginatedQuery {
  constructor() {
    super();
    this.limit = 10;
  }
}


