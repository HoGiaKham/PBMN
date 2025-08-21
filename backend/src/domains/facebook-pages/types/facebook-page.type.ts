export interface FacebookPage {
  id: string;
  name: string;
  access_token: string;
  category: string;
  is_owned: boolean;
  picture: {
    data: {
      height: number;
      width: number;
      is_silhouette: boolean;
      url: string;
    };
  };
  tasks: string[];
  business?: {
    id: string;
    name: string;
  };
}
