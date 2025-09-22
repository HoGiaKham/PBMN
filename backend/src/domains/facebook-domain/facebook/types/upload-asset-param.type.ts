export type UploadAssetParams = {
  accountId: number;
  providerAdChannelId: string; // act_...
  url: string; // URL public của file
  kind?: "image" | "video"; // nếu không truyền sẽ cố gắng đoán theo URL
  title?: string; // optional (video)
  description?: string; // optional (video)
};
