import { FacebookPage } from 'src/domains/facebook/types/facebook-page.type';

export interface FacebookPageWithStatus extends FacebookPage {
  isConnected?: boolean;
  initialConnected?: boolean;
}
