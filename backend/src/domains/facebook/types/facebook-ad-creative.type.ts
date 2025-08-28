import { FacebookObjectStorySpec } from './facebook-object-story-spec.type';

export interface FacebookAdCreative {
  id?: string;
  name?: string;
  object_story_id?: string;
  object_story_spec?: FacebookObjectStorySpec;
  thumbnail_url?: string;
  asset_feed_spec?: any;
  effective_status?: string;
  status?: string;
  url_tags?: string;
}
