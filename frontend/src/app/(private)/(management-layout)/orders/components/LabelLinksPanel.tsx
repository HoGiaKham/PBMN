"use client"

import type { LabelLinkInfo } from "@/hooks/usePrintShipmentLabel"
import { ShippingProvider, ShippingProviderNameMap } from "@/lib/shared/enums/order.enums"
import { memo } from "react"
import { IoClose, IoOpenOutline } from "react-icons/io5"

interface LabelLinksPanelProps {
  links: LabelLinkInfo[]
  onClose: () => void
  onOpenLink: (link: LabelLinkInfo) => void
}

/**
 * Panel hiển thị danh sách links in mã vận đơn
 * Fixed ở bottom right
 */
export const LabelLinksPanel = memo(({ links, onClose, onOpenLink }: LabelLinksPanelProps) => {
  if (links.length === 0) {
    return null
  }

  const getProviderName = (provider: string) => {
    return ShippingProviderNameMap[provider as ShippingProvider] || provider
  }

  const handleOpenLink = (link: LabelLinkInfo, windowName?: string) => {
    // Xử lý mở link theo provider
    if (link.url.startsWith("data:")) {
      // Data URL (GHTK PDF): Convert thành blob URL
      try {
        const base64Data = link.url.split(",")[1]
        if (!base64Data) {
          window.open(link.url, windowName || "_blank")
          return
        }

        const byteCharacters = atob(base64Data)
        const byteNumbers = new Array(byteCharacters.length)
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i)
        }
        const byteArray = new Uint8Array(byteNumbers)
        const pdfBlob = new Blob([byteArray], { type: "application/pdf" })
        const blobUrl = URL.createObjectURL(pdfBlob)

        // Sử dụng unique window name để tránh browser đóng window cũ
        const finalWindowName = windowName || `label_${link.id}_${Date.now()}`
        const newWindow = window.open(blobUrl, finalWindowName)
        if (newWindow) {
          // Giữ focus ở window hiện tại
          window.focus()
          newWindow.addEventListener("beforeunload", () => {
            URL.revokeObjectURL(blobUrl)
          })
          setTimeout(() => {
            URL.revokeObjectURL(blobUrl)
          }, 60000)
        }
      } catch {
        window.open(link.url, windowName || "_blank")
      }
    } else {
      // Regular URL - sử dụng unique window name
      const finalWindowName = windowName || `label_${link.id}_${Date.now()}`
      const newWindow = window.open(link.url, finalWindowName)
      // Giữ focus ở window hiện tại
      if (newWindow) {
        window.focus()
      }
    }
    onOpenLink(link)
  }

  const handleOpenAll = async () => {
    // Mở tất cả links với delay để tránh browser chặn popup
    // Tăng delay và sử dụng unique window name cho mỗi window
    for (let i = 0; i < links.length; i++) {
      const link = links[i]
      // Delay 300ms giữa các lần mở (tăng từ 200ms)
      // Delay ngay cả lần đầu để đảm bảo user interaction context vẫn còn
      await new Promise((resolve) => setTimeout(resolve, i === 0 ? 100 : 300))

      // Tạo unique window name cho mỗi link
      const windowName = `label_${link.id}_${Date.now()}_${i}`
      handleOpenLink(link, windowName)
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-[104] w-[320px] max-h-[400px] bg-white rounded-lg shadow-xl border border-gray-200 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-gray-900">Danh sách mã vận đơn</h3>
          <span className="px-2 py-0.5 bg-primary/10 text-primary text-xs font-medium rounded">
            {links.length}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 hover:bg-gray-100 rounded transition-colors"
          aria-label="Đóng"
        >
          <IoClose size={18} className="text-gray-500" />
        </button>
      </div>

      {/* Links List */}
      <div className="flex-1 overflow-y-auto">
        {links.map((link) => (
          <div
            key={link.id}
            className="px-4 py-3 border-b border-gray-100 last:border-b-0 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <div className="text-xs font-medium text-gray-900 truncate">{link.title}</div>
                <div className="text-xs text-gray-500 mt-0.5">{getProviderName(link.provider)}</div>
              </div>
              <button
                type="button"
                onClick={() => handleOpenLink(link)}
                className="p-1.5 hover:bg-primary/10 rounded transition-colors text-primary"
                title="Mở link"
              >
                <IoOpenOutline size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 border-t border-gray-200 bg-gray-50 flex gap-2">
        <button
          type="button"
          onClick={handleOpenAll}
          className="flex-1 px-3 py-1.5 text-xs font-medium bg-primary text-white hover:bg-primary-dark rounded transition-colors"
        >
          Mở tất cả ({links.length})
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100 rounded transition-colors"
        >
          Đóng
        </button>
      </div>
    </div>
  )
})

LabelLinksPanel.displayName = "LabelLinksPanel"
