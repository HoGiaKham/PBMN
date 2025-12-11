import type { CustomerActionValue } from "./type"
import { defaultCustomerActionValue, PageWelcomeMessageMode } from "./type"

export function parseWelcomeMessageToState(json?: string) {
  if (!json) return null
  let parsed: any
  try {
    parsed = JSON.parse(json)
  } catch {
    return null
  }

  // init state defaults
  const greetings: Record<PageWelcomeMessageMode, string> = {
    [PageWelcomeMessageMode.TEXT]: "",
    [PageWelcomeMessageMode.TEXT_AND_IMAGE]: "",
    [PageWelcomeMessageMode.TEXT_AND_VIDEO]: "",
  }

  const actions: Record<PageWelcomeMessageMode, CustomerActionValue> = {
    [PageWelcomeMessageMode.TEXT]: { ...defaultCustomerActionValue },
    [PageWelcomeMessageMode.TEXT_AND_IMAGE]: { ...defaultCustomerActionValue },
    [PageWelcomeMessageMode.TEXT_AND_VIDEO]: { ...defaultCustomerActionValue },
  }

  let selectedImage: { hash?: string } | null = null
  let imageTitle = ""
  let imageCaption = ""
  let reengagementText = ""
  let autoFollowUpText = ""

  // ---- TEXT FORMAT ----
  if (parsed.text_format) {
    greetings[PageWelcomeMessageMode.TEXT] =
      parsed.text_format.message?.text ?? parsed.text_format.text ?? ""

    actions[PageWelcomeMessageMode.TEXT] = {
      ...defaultCustomerActionValue,
      iceBreakers: parsed.text_format.message?.ice_breakers ?? [],
      quickReplies: parsed.text_format.message?.quick_replies ?? [],
      buttons: parsed.text_format.message?.buttons ?? [],
    }
  }

  // ---- IMAGE FORMAT ----
  if (parsed.image_format) {
    greetings[PageWelcomeMessageMode.TEXT_AND_IMAGE] = parsed.image_format.message?.text ?? ""

    actions[PageWelcomeMessageMode.TEXT_AND_IMAGE] = {
      ...defaultCustomerActionValue,
      iceBreakers: parsed.image_format.message?.ice_breakers ?? [],
      quickReplies: parsed.image_format.message?.quick_replies ?? [],
      buttons: parsed.image_format.message?.buttons ?? [],
    }

    selectedImage = parsed.image_format.message?.attachment?.payload?.elements?.[0]?.image_hash
      ? { hash: parsed.image_format.message.attachment.payload.elements[0].image_hash }
      : null

    imageTitle = parsed.image_format.message?.attachment?.payload?.elements?.[0]?.title ?? ""
    imageCaption = parsed.image_format.message?.attachment?.payload?.elements?.[0]?.subtitle ?? ""
  }

  // ---- VIDEO FORMAT ----
  if (parsed.video_format) {
    greetings[PageWelcomeMessageMode.TEXT_AND_VIDEO] =
      parsed.video_format.message?.text ?? parsed.video_format.text ?? ""

    actions[PageWelcomeMessageMode.TEXT_AND_VIDEO] = {
      ...defaultCustomerActionValue,
      iceBreakers:
        parsed.video_format.message?.ice_breakers?.map((i: any) => ({
          question: i.title,
          answer: "",
        })) ?? [],
      quickReplies: parsed.video_format.message?.quick_replies ?? [],
      buttons: parsed.video_format.message?.buttons ?? [],
    }
  }

  // ---- ADVANCED ----
  reengagementText = parsed.reengagement?.text ?? ""
  autoFollowUpText = parsed.auto_follow_up?.text ?? ""

  // ---- MAP media_type -> enum ----
  let mode: PageWelcomeMessageMode = PageWelcomeMessageMode.TEXT_AND_IMAGE
  switch (parsed.media_type) {
    case "text":
      mode = PageWelcomeMessageMode.TEXT
      break
    case "image":
      mode = PageWelcomeMessageMode.TEXT_AND_IMAGE
      break
    case "video":
      mode = PageWelcomeMessageMode.TEXT_AND_VIDEO
      break
  }

  return {
    mode,
    greetings,
    actions,
    selectedImage,
    imageTitle,
    imageCaption,
    reengagementText,
    autoFollowUpText,
  }
}
