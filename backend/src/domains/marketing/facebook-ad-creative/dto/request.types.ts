export type ListFacebookCreativesParams = {
  internalAccountId: number;
  accountId: string;
  fields?: string[] | string;
  limit?: number;
  after?: string;
  before?: string;
  search?: string; // filter client-side theo name
};
