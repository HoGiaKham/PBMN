import { Injectable } from "@nestjs/common";
import { GetAccessTokenByIdUseCase } from "./application/use-cases/get-access-token-by-id.usecase";

@Injectable()
export class FacebookAdAccountsService {
  constructor(
    private readonly getAccessTokenByIdUseCase: GetAccessTokenByIdUseCase,
  ) {}

  /**
   * Lấy accessToken của user + accountId từ bảng account_ad_channel.
   * Giữ lại method này để tránh phải sửa đổi các reference đang sử dụng.
   *
   * @param userId - ID người dùng
   * @param accountId - ID tài khoản nội bộ
   * @param adChannelId - ID ad channel (optional)
   * @returns accessToken (string) hoặc undefined nếu không tìm thấy
   */
  async getAccessTokenById(
    userId: string,
    accountId: string,
    adChannelId?: string,
  ): Promise<string | undefined> {
    return this.getAccessTokenByIdUseCase.execute(
      userId,
      accountId,
      adChannelId,
    );
  }
}
