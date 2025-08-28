/** Liệt kê các nền tảng publisher mà quảng cáo có thể hiển thị */
export enum PublisherPlatform {
  FACEBOOK = 'facebook',
  INSTAGRAM = 'instagram',
  MESSENGER = 'messenger',
  AUDIENCE_NETWORK = 'audience_network',
  THREADS = 'threads', // mới thêm Threads
}

/** Liệt kê loại thiết bị */
export enum DevicePlatform {
  MOBILE = 'mobile',
  DESKTOP = 'desktop',
}

/** Vị trí quảng cáo trên Facebook */
export enum FacebookPosition {
  FEED = 'feed',
  RIGHT_HAND_COLUMN = 'right_hand_column',
  MARKETPLACE = 'marketplace',
  VIDEO_FEEDS = 'video_feeds',
  STORY = 'story',
  SEARCH = 'search',
  INSTREAM_VIDEO = 'instream_video',
  FACEBOOK_REELS = 'facebook_reels',
  FACEBOOK_REELS_OVERLAY = 'facebook_reels_overlay',
  PROFILE_FEED = 'profile_feed',
  NOTIFICATION = 'notification',
}

/** Vị trí quảng cáo trên Instagram */
export enum InstagramPosition {
  STREAM = 'stream',
  STORY = 'story',
  EXPLORE = 'explore',
  EXPLORE_HOME = 'explore_home',
  REELS = 'reels',
  PROFILE_FEED = 'profile_feed',
  IG_SEARCH = 'ig_search',
  PROFILE_REELS = 'profile_reels',
}

/** Vị trí quảng cáo trên Messenger */
export enum MessengerPosition {
  HOME = 'messenger_home',
  SPONSORED_MESSAGES = 'sponsored_messages',
  STORY = 'story',
}

/** Vị trí quảng cáo trên Audience Network */
export enum AudienceNetworkPosition {
  CLASSIC = 'classic',
  REWARDED_VIDEO = 'rewarded_video',
}

/** Vị trí quảng cáo trên Threads */
export enum ThreadsPosition {
  STREAM = 'threads_stream',
}

/** Nhãn hiển thị cho từng nền tảng (dùng để render giao diện) */
export const PUBLISHER_PLATFORMS_LABELS: Record<PublisherPlatform, string> = {
  [PublisherPlatform.FACEBOOK]: 'Facebook',
  [PublisherPlatform.INSTAGRAM]: 'Instagram',
  [PublisherPlatform.MESSENGER]: 'Messenger',
  [PublisherPlatform.AUDIENCE_NETWORK]: 'Audience Network',
  [PublisherPlatform.THREADS]: 'Threads',
}

/** Nhãn hiển thị cho từng vị trí Facebook */
export const FACEBOOK_POSITION_LABELS: Record<FacebookPosition, string> = {
  [FacebookPosition.FEED]: 'Bảng feed Facebook',
  [FacebookPosition.RIGHT_HAND_COLUMN]: 'Cột bên phải Facebook',
  [FacebookPosition.MARKETPLACE]: 'Facebook Marketplace',
  [FacebookPosition.VIDEO_FEEDS]: 'Bảng feed video Facebook',
  [FacebookPosition.STORY]: 'Facebook Stories',
  [FacebookPosition.SEARCH]: 'Kết quả tìm kiếm Facebook',
  [FacebookPosition.INSTREAM_VIDEO]: 'In-stream video Facebook',
  [FacebookPosition.FACEBOOK_REELS]: 'Facebook Reels',
  [FacebookPosition.FACEBOOK_REELS_OVERLAY]: 'Facebook Reels Overlay',
  [FacebookPosition.PROFILE_FEED]: 'Feed trang cá nhân Facebook',
  [FacebookPosition.NOTIFICATION]: 'Thông báo Facebook',
}

/** Nhãn hiển thị cho từng vị trí Instagram */
export const INSTAGRAM_POSITION_LABELS: Record<InstagramPosition, string> = {
  [InstagramPosition.STREAM]: 'Bảng feed Instagram',
  [InstagramPosition.STORY]: 'Instagram Stories',
  [InstagramPosition.EXPLORE]: 'Khám phá Instagram',
  [InstagramPosition.EXPLORE_HOME]: 'Trang chủ Khám phá Instagram',
  [InstagramPosition.REELS]: 'Instagram Reels',
  [InstagramPosition.PROFILE_FEED]: 'Feed trang cá nhân Instagram',
  [InstagramPosition.IG_SEARCH]: 'Kết quả tìm kiếm Instagram',
  [InstagramPosition.PROFILE_REELS]: 'Reels trang cá nhân Instagram',
}

/** Nhãn hiển thị cho từng vị trí Messenger */
export const MESSENGER_POSITION_LABELS: Record<MessengerPosition, string> = {
  [MessengerPosition.HOME]: 'Trang chủ Messenger',
  [MessengerPosition.SPONSORED_MESSAGES]: 'Tin nhắn tài trợ',
  [MessengerPosition.STORY]: 'Messenger Stories',
}

/** Nhãn hiển thị cho từng vị trí Audience Network */
export const AN_POSITION_LABELS: Record<AudienceNetworkPosition, string> = {
  [AudienceNetworkPosition.CLASSIC]:
    'Quảng cáo tự nhiên, biểu ngữ và chèn giữa trên Audience Network',
  [AudienceNetworkPosition.REWARDED_VIDEO]: 'Video kèm phần thưởng trên Audience Network',
}

/** Nhãn hiển thị cho từng vị trí Threads */
export const THREADS_POSITION_LABELS: Record<ThreadsPosition, string> = {
  [ThreadsPosition.STREAM]: 'Bảng feed Threads',
}

/** Mapping type-safe: Nền tảng -> Kiểu vị trí của nền tảng đó */
type PositionByPlatform = {
  [PublisherPlatform.FACEBOOK]: FacebookPosition
  [PublisherPlatform.INSTAGRAM]: InstagramPosition
  [PublisherPlatform.MESSENGER]: MessengerPosition
  [PublisherPlatform.AUDIENCE_NETWORK]: AudienceNetworkPosition
  [PublisherPlatform.THREADS]: ThreadsPosition
}

/**
 * Tập hợp danh sách vị trí quảng cáo cho từng nền tảng.
 * Dùng để hiển thị trong giao diện (checkbox list).
 */
export const COMBINE_POSITION_OPTIONS = {
  [PublisherPlatform.FACEBOOK]: [
    { value: FacebookPosition.FEED, label: FACEBOOK_POSITION_LABELS[FacebookPosition.FEED] },
    {
      value: FacebookPosition.VIDEO_FEEDS,
      label: FACEBOOK_POSITION_LABELS[FacebookPosition.VIDEO_FEEDS],
    },
    {
      value: FacebookPosition.MARKETPLACE,
      label: FACEBOOK_POSITION_LABELS[FacebookPosition.MARKETPLACE],
    },
    {
      value: FacebookPosition.RIGHT_HAND_COLUMN,
      label: FACEBOOK_POSITION_LABELS[FacebookPosition.RIGHT_HAND_COLUMN],
    },
    { value: FacebookPosition.SEARCH, label: FACEBOOK_POSITION_LABELS[FacebookPosition.SEARCH] },
    { value: FacebookPosition.STORY, label: FACEBOOK_POSITION_LABELS[FacebookPosition.STORY] },
    {
      value: FacebookPosition.FACEBOOK_REELS,
      label: FACEBOOK_POSITION_LABELS[FacebookPosition.FACEBOOK_REELS],
    },
    {
      value: FacebookPosition.FACEBOOK_REELS_OVERLAY,
      label: FACEBOOK_POSITION_LABELS[FacebookPosition.FACEBOOK_REELS_OVERLAY],
    },
    {
      value: FacebookPosition.INSTREAM_VIDEO,
      label: FACEBOOK_POSITION_LABELS[FacebookPosition.INSTREAM_VIDEO],
    },
    {
      value: FacebookPosition.PROFILE_FEED,
      label: FACEBOOK_POSITION_LABELS[FacebookPosition.PROFILE_FEED],
    },
    {
      value: FacebookPosition.NOTIFICATION,
      label: FACEBOOK_POSITION_LABELS[FacebookPosition.NOTIFICATION],
    },
  ],
  [PublisherPlatform.INSTAGRAM]: [
    { value: InstagramPosition.STREAM, label: INSTAGRAM_POSITION_LABELS[InstagramPosition.STREAM] },
    { value: InstagramPosition.STORY, label: INSTAGRAM_POSITION_LABELS[InstagramPosition.STORY] },
    {
      value: InstagramPosition.EXPLORE,
      label: INSTAGRAM_POSITION_LABELS[InstagramPosition.EXPLORE],
    },
    {
      value: InstagramPosition.EXPLORE_HOME,
      label: INSTAGRAM_POSITION_LABELS[InstagramPosition.EXPLORE_HOME],
    },
    { value: InstagramPosition.REELS, label: INSTAGRAM_POSITION_LABELS[InstagramPosition.REELS] },
    {
      value: InstagramPosition.PROFILE_FEED,
      label: INSTAGRAM_POSITION_LABELS[InstagramPosition.PROFILE_FEED],
    },
    {
      value: InstagramPosition.IG_SEARCH,
      label: INSTAGRAM_POSITION_LABELS[InstagramPosition.IG_SEARCH],
    },
    {
      value: InstagramPosition.PROFILE_REELS,
      label: INSTAGRAM_POSITION_LABELS[InstagramPosition.PROFILE_REELS],
    },
  ],
  [PublisherPlatform.MESSENGER]: [
    { value: MessengerPosition.HOME, label: MESSENGER_POSITION_LABELS[MessengerPosition.HOME] },
    {
      value: MessengerPosition.SPONSORED_MESSAGES,
      label: MESSENGER_POSITION_LABELS[MessengerPosition.SPONSORED_MESSAGES],
    },
    { value: MessengerPosition.STORY, label: MESSENGER_POSITION_LABELS[MessengerPosition.STORY] },
  ],
  [PublisherPlatform.AUDIENCE_NETWORK]: [
    {
      value: AudienceNetworkPosition.CLASSIC,
      label: AN_POSITION_LABELS[AudienceNetworkPosition.CLASSIC],
    },
    {
      value: AudienceNetworkPosition.REWARDED_VIDEO,
      label: AN_POSITION_LABELS[AudienceNetworkPosition.REWARDED_VIDEO],
    },
  ],
  [PublisherPlatform.THREADS]: [
    { value: ThreadsPosition.STREAM, label: THREADS_POSITION_LABELS[ThreadsPosition.STREAM] },
  ],
} as const satisfies {
  [P in PublisherPlatform]: { value: PositionByPlatform[P]; label: string }[]
}
