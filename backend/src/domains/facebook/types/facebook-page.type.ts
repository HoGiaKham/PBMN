import { FacebookBusiness, FacebookPicture } from 'src/domains/facebook/types';

export interface FacebookPage {
  id: string;
  name: string;
  access_token: string;
  category: string;
  is_owned: boolean;
  picture: FacebookPicture;
  tasks: string[];
  business?: FacebookBusiness;
}
