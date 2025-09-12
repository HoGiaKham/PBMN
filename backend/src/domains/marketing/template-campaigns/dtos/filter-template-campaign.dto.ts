import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";

export default class FilterTemplateCampaignDto extends PaginatedQuery {
  name?: string;
}
