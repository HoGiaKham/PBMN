import { FacebookActionResult } from "./facebook-action-result.type";

export interface IFacebookActionExecutor {
  readonly type: string;
  execute(payload: any): Promise<FacebookActionResult>;
}


