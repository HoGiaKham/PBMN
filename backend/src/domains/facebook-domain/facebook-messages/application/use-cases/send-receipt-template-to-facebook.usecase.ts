import { HttpService } from "@nestjs/axios";
import { Injectable } from "@nestjs/common";
import { FACEBOOK_SEND_MESSAGE_ENDPOINT } from "src/shared/value-objects/facebook.constants";

/**
 * Use case: Gửi receipt template tới Facebook
 * 
 * ⚠️ Method này CHỈ gửi lên Facebook, KHÔNG lưu vào database
 * Database sẽ được xử lý bởi MessageService/UseCase
 */
@Injectable()
export class SendReceiptTemplateToFacebookUseCase {
  constructor(private readonly httpService: HttpService) {}

  async execute(
    payload: any,
    accessToken: string,
  ): Promise<{ message_id: string }> {
    const response = await this.httpService.axiosRef.post(
      FACEBOOK_SEND_MESSAGE_ENDPOINT,
      payload,
      {
        params: { access_token: accessToken },
        headers: { "Content-Type": "application/json" },
      },
    );

    if (!response.data.message_id) {
      throw new Error("Facebook không trả về message_id");
    }

    return { message_id: response.data.message_id };
  }
}

