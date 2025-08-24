export type UploadAssetParams = {
  internalAccountId: number;
  accountId: string;       // act_...
  url: string;             // URL public của file
  kind?: 'image' | 'video';// nếu không truyền sẽ cố gắng đoán theo URL
  title?: string;          // optional (video)
  description?: string;    // optional (video)
};