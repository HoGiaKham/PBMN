/** Giới tính */
export const GENDER_VALUES = [1, 2] as const;
export type Gender = (typeof GENDER_VALUES)[number];

/** Loại vị trí địa lý */
export enum LocationType {
  HOME = "home",
  RECENT = "recent",
  TRAVEL_IN = "travel_in",
}

/** Nền tảng hiển thị quảng cáo */
export enum PublisherPlatform {
  FACEBOOK = "facebook",
  INSTAGRAM = "instagram",
  MESSENGER = "messenger",
  AUDIENCE_NETWORK = "audience_network",
  THREADS = "threads", // thêm Threads
}

/** Thiết bị */
export enum DevicePlatform {
  MOBILE = "mobile",
  DESKTOP = "desktop",
}

/** Vị trí quảng cáo trên Facebook */
export enum FacebookPosition {
  FEED = "feed",
  RIGHT_HAND_COLUMN = "right_hand_column",
  MARKETPLACE = "marketplace",
  VIDEO_FEEDS = "video_feeds",
  STORY = "story",
  SEARCH = "search",
  INSTREAM_VIDEO = "instream_video",
  FACEBOOK_REELS = "facebook_reels",
  FACEBOOK_REELS_OVERLAY = "facebook_reels_overlay",
  PROFILE_FEED = "profile_feed",
  NOTIFICATION = "notification",
}

/** Vị trí quảng cáo trên Instagram */
export enum InstagramPosition {
  STREAM = "stream",
  STORY = "story",
  EXPLORE = "explore",
  EXPLORE_HOME = "explore_home",
  REELS = "reels",
  PROFILE_FEED = "profile_feed",
  IG_SEARCH = "ig_search",
  PROFILE_REELS = "profile_reels",
}

/** Vị trí quảng cáo trên Messenger */
export enum MessengerPosition {
  HOME = "messenger_home",
  // SPONSORED_MESSAGES = "sponsored_messages",
  STORY = "story",
}

/** Vị trí quảng cáo trên Audience Network */
export enum AudienceNetworkPosition {
  CLASSIC = "classic",
  REWARDED_VIDEO = "rewarded_video",
}

/** Vị trí quảng cáo trên Threads */
export enum ThreadsPosition {
  STREAM = "threads_stream",
}
