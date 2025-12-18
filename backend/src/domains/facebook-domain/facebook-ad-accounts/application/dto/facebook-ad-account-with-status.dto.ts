import { FacebookAdAccount } from "src/domains/facebook-domain/facebook/types";

export interface FacebookAdAccountWithStatus extends FacebookAdAccount {
  isConnected?: boolean;
  initialConnected?: boolean;
}

