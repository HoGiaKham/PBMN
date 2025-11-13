export type ListFacebookCreativesParams = {
  internalAccountId: string;
  accountId: string;
  fields?: string[] | string;
  limit?: number;
  after?: string;
  before?: string;
  search?: string; // filter client-side theo name
};
