// page-welcome.types.ts
import type { Option } from "@/components/common/input"

/* =========================
 * Enums & Select options
 * =======================*/
export enum PageWelcomeMessageMode {
  TEXT = "text",
  TEXT_AND_IMAGE = "image",
  TEXT_AND_VIDEO = "video",
}

export const creationOptions: Option<PageWelcomeMessageMode>[] = [
  { value: PageWelcomeMessageMode.TEXT, label: "Chỉ văn bản" },
  { value: PageWelcomeMessageMode.TEXT_AND_IMAGE, label: "Văn bản và hình ảnh" },
  { value: PageWelcomeMessageMode.TEXT_AND_VIDEO, label: "Văn bản và video" },
]

export enum CustomerAction {
  ICE_BREAKERS = "ice_breakers",
  QUICK_REPLIES = "quick_replies",
  BUTTONS = "buttons",
}

export const customerActionOptions: Option<CustomerAction>[] = [
  { value: CustomerAction.ICE_BREAKERS, label: "Câu hỏi thường gặp" },
  { value: CustomerAction.QUICK_REPLIES, label: "Câu trả lời nhanh" },
  { value: CustomerAction.BUTTONS, label: "Nút" },
]

/* =========================
 * UI state types
 * =======================*/
export type FAQItem = { question: string; answer: string }
export type QuickReplyItem = { title: string }
export type ButtonItem = {
  title: string
  type: "postback" | "web_url"
  payload?: string
  url?: string
}

export interface CustomerActionValue {
  customerAction: CustomerAction
  iceBreakers: FAQItem[]
  quickReplies: QuickReplyItem[]
  buttons: ButtonItem[]
}

export type SelectedImage = { hash?: string; url?: string; filename?: string } | null

/* =========================
 * Visual editor schema atoms
 * =======================*/
export type IceBreaker = { question: string; answer: string }
export type QuickReply = { title: string; content_type?: "text" }

/* =========================
 * Builder: args & payload
 * =======================*/
export interface BuildArgs {
  // chung
  greeting: string
  mediaType: PageWelcomeMessageMode
  action: CustomerAction

  // TEXT
  textIceBreakers?: IceBreaker[]
  textQuickReplies?: QuickReply[]
  textButtons?: ButtonItem[]

  // IMAGE
  imageHash?: string
  imageTitle?: string
  imageCaption?: string
  imageIceBreakers?: IceBreaker[]
  imageQuickReplies?: QuickReply[]
  imageButtons?: ButtonItem[]

  // VIDEO
  videoAttachmentId?: string
  videoIceBreakers?: IceBreaker[]
  videoQuickReplies?: QuickReply[]

  // nâng cao
  reengagementText?: string
  includeProductsInReengagement?: boolean // default true
  autoFollowUpText?: string

  // cờ meta
  aiGeneratedIcebreakerToggleEnabled?: boolean // default false
  performanceBoosterEnabled?: boolean // default false
}

export type PageWelcomeMessagePayload = Record<string, any>

/* =========================
 * Builder
 * =======================*/
export function buildPageWelcomeMessage(args: BuildArgs): PageWelcomeMessagePayload {
  const {
    greeting,
    mediaType,
    action,

    // TEXT
    textIceBreakers = [],
    textQuickReplies = [],
    textButtons = [],

    // IMAGE
    imageHash,
    imageTitle,
    imageCaption,
    imageIceBreakers = [],
    imageQuickReplies = [],
    imageButtons = [],

    // VIDEO
    videoAttachmentId,
    videoIceBreakers = [],
    videoQuickReplies = [],

    // advanced
    reengagementText,
    autoFollowUpText,
  } = args

  const textFormat: any = {
    text: greeting,
    customer_action_type: action,
    ice_breakers: action === CustomerAction.ICE_BREAKERS ? textIceBreakers : [],
    quick_replies: action === CustomerAction.QUICK_REPLIES ? textQuickReplies : [],
  }

  const imageFormat = {
    customer_action_type: action,
    message: {
      text: greeting,
      attachment: {
        type: "template",
        payload: {
          template_type: "generic",
          elements: [
            {
              title: imageTitle,
              subtitle: imageCaption,
              image_hash: imageHash,
            },
          ],
        },
      },
      ice_breakers: action === CustomerAction.ICE_BREAKERS ? imageIceBreakers : [],
      quick_replies: action === CustomerAction.QUICK_REPLIES ? imageQuickReplies : [],
    },
  }

  // Ghi chú: Messenger không hỗ trợ "video + button template" trong 1 message.
  // Vẫn set customer_action_type theo dữ liệu, nhưng KHÔNG nhét buttons kèm video.
  const videoFormat = {
    customer_action_type: action,
    message: {
      text: greeting,
      attachment: { type: "video", payload: { attachment_id: videoAttachmentId } },
      ice_breakers: action === CustomerAction.ICE_BREAKERS ? videoIceBreakers : [],
      quick_replies: action === CustomerAction.QUICK_REPLIES ? videoQuickReplies : [],
    },
  }

  const payload: PageWelcomeMessagePayload = {
    type: "VISUAL_EDITOR",
    landing_screen_type: "welcome_message",
    media_type: mediaType,

    text_format: textFormat,
    image_format: imageFormat,
    video_format: videoFormat,

    reengagement: {
      text: reengagementText,
      include_products: true,
    },
    auto_follow_up: { text: autoFollowUpText },
    user_edit: true,
    surface: "visual_editor_new",
    ai_generated_icebreaker_toggle_enabled: false,
    is_eligible_for_customized_greeting: null,
    is_user_editing: false,
    is_eligible_for_leveraging_inbox_faqs: false,
    reengagement_disabled: true,
    welcome_message_edited: true,
    has_ai_generated_welcome_message: false,
    ice_breakers_edited: true,
    performance_booster_enabled: false,
  }

  return payload
}

export const defaultCustomerActionValue: CustomerActionValue = {
  customerAction: CustomerAction.ICE_BREAKERS,
  iceBreakers: [{ question: "", answer: "" }],
  quickReplies: [{ title: "" }],
  buttons: [{ title: "", type: "web_url" }],
}

export const mapIce = (faqs: FAQItem[]): IceBreaker[] =>
  (faqs || []).filter(Boolean).map((item) => ({ question: item.question, answer: item.answer }))

export const mapQR = (qrs: { title: string }[]): QuickReply[] =>
  (qrs || [])
    .map((q) => q.title?.trim())
    .filter(Boolean)
    .map((title) => ({ title, content_type: "text" as const }))

export const mapBtn = (btns: ButtonItem[]): ButtonItem[] =>
  (btns || []).map((b) => ({ ...b, title: (b.title || "").trim() })).filter((b) => b.title)

const pay = {
  type: "VISUAL_EDITOR",
  landing_screen_type: "welcome_message",
  media_type: "image",
  text_format: {
    text: "ád",
    customer_action_type: "ice_breakers",
    ice_breakers: [
      {
        question: "",
        answer: "",
      },
    ],
    quick_replies: [],
  },
  image_format: {
    customer_action_type: "ice_breakers",
    message: {
      text: "ád",
      attachment: {
        type: "template",
        payload: {
          template_type: "generic",
          elements: [
            {
              title: "",
              subtitle: "",
            },
          ],
        },
      },
      ice_breakers: [
        {
          title: "1231xxxczx",
          payload: "zxcxz",
        },
      ],
      quick_replies: [],
    },
  },
  video_format: {
    customer_action_type: "ice_breakers",
    message: {
      text: "ád",
      attachment: {
        type: "video",
        payload: {},
      },
      ice_breakers: [
        {
          question: "",
          answer: "",
        },
      ],
      quick_replies: [],
    },
  },
  reengagement: {
    text: "",
    include_products: true,
  },
  auto_follow_up: {
    text: "",
  },
  user_edit: true,
  surface: "visual_editor_new",
  ai_generated_icebreaker_toggle_enabled: true,
  is_eligible_for_customized_greeting: null,
  is_user_editing: false,
  is_eligible_for_leveraging_inbox_faqs: true,
  reengagement_disabled: true,
  welcome_message_edited: true,
  has_ai_generated_welcome_message: false,
  ice_breakers_edited: true,
  performance_booster_enabled: false,
}

// const page_welcome_message = {
//   "type": "VISUAL_EDITOR",
//   "version": 2,
//   "landing_screen_type": "welcome_message",
//   "media_type": "image",
//   "text_format": {
//     "customer_action_type": "ice_breakers",
//     "message": {
//       "ice_breakers": [
//         { "title": ">> Tôi muốn đùng thử " },
//         { "title": ">> Tôi muốn mua nhiều - Giá sỉ & Quà lớn" },
//         { "title": ">> Tôi cần tư vấn thêm" }
//       ],
//       "quick_replies": [],
//       "text": "Anh/chị {{user_first_name}} hãy nhắn SĐT để em báo giá ưu đãi GIẢM NGAY 40% và TẶNG CAN 5L qua Zalo cho mình ạ, chỉ còn 8 suất quà cuối cùng trong hôm nay 😍\n👇👇"
//     }
//   },
//   "image_format": {
//     "customer_action_type": "ice_breakers",
//     "message": {
//       "attachment": {
//         "type": "template",
//         "payload": {
//           "template_type": "generic",
//           "elements": [
//             {
//               "title": "",
//               "buttons": [],
//               "image_hash": "1054388020180170:6ea4a6370a585ad7e8b5ca34e42be790"
//             }
//           ]
//         }
//       },
//       "text": "Anh/chị {{user_first_name}} hãy nhắn SĐT để em báo giá ưu đãi GIẢM NGAY 40% và TẶNG CAN 5L qua Zalo cho mình ạ, chỉ còn 8 suất quà cuối cùng trong hôm nay 😍\n👇👇",
//       "ice_breakers": [
//         { "title": "> Nhận Ưu Đãi 40% + Mua 1 Tặng 1" },
//         { "title": "> Tư vấn kỹ thuật qua SĐT cho tôi" }
//       ]
//     }
//   },
//   "video_format": {
//     "customer_action_type": "quick_replies",
//     "message": {
//       "attachment": {
//         "type": "video",
//         "payload": { "attachment_id": "" }
//       },
//       "quick_replies": [
//         { "title": "Tôi muốn tìm hiểu thêm", "content_type": "text" }
//       ],
//       "text": "Anh/chị {{user_first_name}} hãy nhắn SĐT để em báo giá ưu đãi GIẢM NGAY 40% và TẶNG CAN 5L qua Zalo cho mình ạ, chỉ còn 8 suất quà cuối cùng trong hôm nay 😍\n👇👇"
//     }
//   },
//   "user_edit": true,
//   "surface": "visual_editor_new",
//   "ai_generated_icebreaker_toggle_enabled": false,
//   "is_eligible_for_customized_greeting": null,
//   "is_user_editing": false,
//   "is_eligible_for_leveraging_inbox_faqs": false,
//   "reengagement_disabled": true,
//   "reengagement": {
//     "text": "Xin chào {{user_first_name}}! Bạn có thắc mắc nào cần trao đổi thêm với chúng tôi không?",
//     "include_products": true
//   },
//   "welcome_message_edited": true,
//   "has_ai_generated_welcome_message": false,
//   "ice_breakers_edited": true,
//   "performance_booster_enabled": false,
//   "auto_follow_up": {
//     "text": "🥰 Dạ em là Thảo từ Công ty Phân Bón Miền Nam - em xin phép gửi bảng giá gốc qua Zalo hoặc SĐT cho mình nhé.\nAnh/chị {{user_full_name}} nhắn e SĐT em gửi báo giá liền cho mình qua Zalo/SĐT nhé ạ!\n\nLink shop chính hãng: https://shop.phanbonmiennam.net/npk-chinh-hang"
//   }
// }
