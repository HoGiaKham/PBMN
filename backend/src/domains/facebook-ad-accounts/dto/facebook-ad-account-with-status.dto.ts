import { FacebookAdAccount } from 'src/domains/facebook/types';

export interface FacebookAdAccountWithStatus extends FacebookAdAccount {
  isConnected?: boolean;
  initialConnected?: boolean;
}
