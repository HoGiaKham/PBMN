import { FacebookPage } from "src/domains/facebook-domain/facebook/types/facebook-page.type";

export interface FacebookPageWithStatus extends FacebookPage {
  isConnected?: boolean;
  initialConnected?: boolean;
}
