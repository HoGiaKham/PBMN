import { FacebookBusiness } from "src/domains/facebook-domain/facebook/types";

export interface FacebookPage {
  id: string;
  name: string;
  access_token: string;
  category: string;
  is_owned: boolean;
  tasks: string[];
  business?: FacebookBusiness;
}
