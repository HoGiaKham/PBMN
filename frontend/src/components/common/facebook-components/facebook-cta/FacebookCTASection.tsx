"use client"

import type { FacebookCallToAction } from "@/features/facebook/types"
import { FacebookCallToActionType } from "@/features/facebook/types"
import DefaultSelectDropdown from "../../form/dropdown/DefaultSelectDropdown"
import clsx from "clsx"
import { BASE_LABEL_CLASS } from "../../form"

const CTA_OPTIONS: {
  label: string
  type: FacebookCallToActionType
  value: Record<string, any>
}[] = [
  {
    label: "Gửi tin nhắn",
    type: FacebookCallToActionType.MESSAGE_PAGE,
    value: { app_destination: "MESSENGER" },
  },
  {
    label: "Đăng ký ngay",
    type: FacebookCallToActionType.SIGN_UP,
    value: { link: "https://yourdomain.com/signup" },
  },
  {
    label: "Đặt ngay",
    type: FacebookCallToActionType.BOOK_NOW,
    value: { link: "https://yourdomain.com/booking" },
  },
  {
    label: "Liên hệ với chúng tôi",
    type: FacebookCallToActionType.CONTACT_US,
    value: { link: "https://yourdomain.com/contact" },
  },
  {
    label: "Xem khuyến mãi",
    type: FacebookCallToActionType.GET_OFFER,
    value: { link: "https://yourdomain.com/promo" },
  },
  {
    label: "Tìm hiểu thêm",
    type: FacebookCallToActionType.LEARN_MORE,
    value: { link: "https://yourdomain.com" },
  },
  {
    label: "Mua ngay",
    type: FacebookCallToActionType.SHOP_NOW,
    value: { link: "https://yourdomain.com/shop" },
  },
  {
    label: "Tải ứng dụng",
    type: FacebookCallToActionType.INSTALL_MOBILE_APP,
    value: { link: "https://play.google.com/store/apps/details?id=yourapp" },
  },
  {
    label: "Xem thêm video",
    type: FacebookCallToActionType.WATCH_MORE,
    value: { link: "https://yourdomain.com/videos" },
  },
  {
    label: "Nhận báo giá",
    type: FacebookCallToActionType.GET_QUOTE,
    value: { link: "https://yourdomain.com/quote" },
  },
  {
    label: "Đăng ký nhận tin",
    type: FacebookCallToActionType.SUBSCRIBE,
    value: { link: "https://yourdomain.com/subscribe" },
  },
  {
    label: "Ủng hộ ngay",
    type: FacebookCallToActionType.DONATE_NOW,
    value: { link: "https://yourdomain.com/donate" },
  },
]

type Props = {
  value?: FacebookCallToAction
  onChange?: (next: FacebookCallToAction) => void
}

export default function FacebookCTASection({ value, onChange }: Props) {
  return (
    <div className="mb-4">
      <label className={clsx(BASE_LABEL_CLASS, "mb-1")}>Nút kêu gọi hành động</label>
      <DefaultSelectDropdown
        label="Hành động"
        value={value?.type}
        options={CTA_OPTIONS}
        getLabel={(opt) => opt.label}
        getValue={(opt) => opt.type}
        onChange={(selected) => {
          if (selected) {
            onChange?.({
              type: selected.type,
              value: selected.value,
            })
          }
        }}
      />
    </div>
  )
}
