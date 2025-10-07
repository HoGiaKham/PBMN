import { HttpResult } from "src/shared/dtos/http-result.dto";

export interface IFacebookActionExecutor {
  readonly type: string;
  execute(payload: any): Promise<HttpResult>;
}
