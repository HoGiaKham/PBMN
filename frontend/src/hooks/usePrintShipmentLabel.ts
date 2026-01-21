"use client"

import { useCallback, useState } from "react"
import {
  printShipmentLabel,
  type PrintLabelResult,
  type PrintShipmentLabelDto,
} from "@/features/orders"
import { ShippingProvider, ShippingProviderNameMap } from "@/lib/shared/enums/order.enums"
import { LOCALE } from "@/lib/constants"
import { showToast } from "@/components/common/ToastMessage"

/**
 * Label link info để hiển thị trong list
 */
export interface LabelLinkInfo {
  id: string
  url: string
  provider: string
  trackingCode?: string
  title: string
  subtitle?: string // Subtitle cho ViettelPost
}

/**
 * Lấy URL từ PrintLabelResult để hiển thị trong list
 */
function getLabelUrl(result: PrintLabelResult): string | null {
  if (result.provider === ShippingProvider.GHTK) {
    // GHTK: Ưu tiên labelUrl (data URL), fallback labelData (base64)
    if (result.labelUrl && result.labelUrl.startsWith("data:")) {
      return result.labelUrl
    }
    if (result.labelData) {
      return `data:application/pdf;base64,${result.labelData}`
    }
    return null
  }

  if (result.provider === ShippingProvider.VIETTEL_POST) {
    // ViettelPost: Tạo URL từ labelData (code)
    if (result.labelData) {
      const code = result.labelData.trim()
      return `https://digitalize.viettelpost.vn/DigitalizePrint/report.do?type=100&bill=${code}&showPostage=1`
    }
    if (result.labelUrl) {
      return result.labelUrl
    }
    return null
  }

  // GHN và các provider khác: dùng labelUrl
  return result.labelUrl || null
}

/**
 * Xử lý GHTK print label - PDF từ base64 hoặc data URL
 */
function handleGHTKLabel(result: PrintLabelResult): boolean {
  try {
    // Ưu tiên: Nếu có labelUrl là data URL
    if (result.labelUrl && result.labelUrl.startsWith("data:")) {
      try {
        // Browser không cho phép navigate top frame đến data URL
        // Convert data URL thành Blob, sau đó tạo blob URL
        const base64Data = result.labelUrl.split(",")[1] // Lấy phần base64 sau dấu phẩy
        if (!base64Data) {
          return false
        }

        // Convert base64 thành Blob
        const byteCharacters = atob(base64Data)
        const byteNumbers = new Array(byteCharacters.length)
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i)
        }
        const byteArray = new Uint8Array(byteNumbers)
        const pdfBlob = new Blob([byteArray], { type: "application/pdf" })

        // Tạo blob URL từ PDF Blob
        const pdfBlobUrl = URL.createObjectURL(pdfBlob)

        // Mở trực tiếp blob URL - browser sẽ tự động hiển thị PDF
        const newWindow = window.open(pdfBlobUrl, "_blank")

        if (newWindow) {
          // Cleanup blob URL sau khi window đóng hoặc sau 1 phút
          newWindow.addEventListener("beforeunload", () => {
            URL.revokeObjectURL(pdfBlobUrl)
          })
          setTimeout(() => {
            URL.revokeObjectURL(pdfBlobUrl)
          }, 60000)
          return true
        }

        URL.revokeObjectURL(pdfBlobUrl)
        return false
      } catch {
        return false
      }
    }

    // Fallback: Nếu có labelData (base64 PDF)
    if (result.labelData) {
      try {
        // Convert base64 thành Blob
        const byteCharacters = atob(result.labelData)
        const byteNumbers = new Array(byteCharacters.length)
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i)
        }
        const byteArray = new Uint8Array(byteNumbers)
        const pdfBlob = new Blob([byteArray], { type: "application/pdf" })

        // Tạo blob URL và mở trực tiếp - browser sẽ tự động hiển thị PDF
        const blobUrl = URL.createObjectURL(pdfBlob)

        const newWindow = window.open(blobUrl, "_blank")

        if (newWindow) {
          // Cleanup blob URL sau khi window đóng hoặc sau 1 phút
          newWindow.addEventListener("beforeunload", () => {
            URL.revokeObjectURL(blobUrl)
          })
          setTimeout(() => {
            URL.revokeObjectURL(blobUrl)
          }, 60000)
          return true
        }

        URL.revokeObjectURL(blobUrl)
        return false
      } catch {
        return false
      }
    }

    return false
  } catch {
    return false
  }
}

/**
 * Xử lý GHN print label - URL từ API
 */
function handleGHNLabel(result: PrintLabelResult): boolean {
  try {
    if (result.labelUrl) {
      window.open(result.labelUrl, "_blank")
      return true
    }

    return false
  } catch {
    return false
  }
}

/**
 * Xử lý ViettelPost print label - Sử dụng labelData (code) để tạo URL
 */
function handleViettelPostLabel(result: PrintLabelResult): boolean {
  try {
    console.log("result", result.labelData)
    // ViettelPost trả về code trong labelData
    if (result.labelData) {
      const code = result.labelData.trim()
      const printUrl = `https://digitalize.viettelpost.vn/DigitalizePrint/report.do?type=100&bill=${code}&showPostage=1`
      window.open(printUrl, "_blank")
      return true
    }

    // Fallback: Nếu có labelUrl thì dùng
    if (result.labelUrl) {
      window.open(result.labelUrl, "_blank")
      return true
    }

    return false
  } catch {
    return false
  }
}

/**
 * Xử lý các provider khác - mở URL trực tiếp
 */
function handleOtherLabel(result: PrintLabelResult): boolean {
  try {
    if (result.labelUrl) {
      window.open(result.labelUrl, "_blank")
      return true
    }

    return false
  } catch {
    return false
  }
}

/**
 * Hook để xử lý in mã vận đơn
 * Tách biệt logic xử lý để component chỉ cần gọi và nhấn nút
 */
export function usePrintShipmentLabel() {
  const [printing, setPrinting] = useState(false)
  const [labelLinks, setLabelLinks] = useState<LabelLinkInfo[]>([])

  /**
   * Xử lý mở tab in mã vận đơn từ result
   * Chia tách logic theo từng provider
   */
  const openPrintLabel = useCallback((result: PrintLabelResult) => {
    // Xử lý theo provider
    if (result.provider === ShippingProvider.GHTK) {
      return handleGHTKLabel(result)
    }

    if (result.provider === ShippingProvider.GHN) {
      return handleGHNLabel(result)
    }

    if (result.provider === ShippingProvider.VIETTEL_POST) {
      return handleViettelPostLabel(result)
    }

    // Các provider khác
    return handleOtherLabel(result)
  }, [])

  /**
   * Lấy tên provider
   */
  const getProviderName = useCallback((provider: string | ShippingProvider): string => {
    return ShippingProviderNameMap[provider as ShippingProvider] || provider
  }, [])

  /**
   * In mã vận đơn từ DTO
   * @param dto - DTO chứa danh sách orders cần in
   * @param autoOpen - Tự động mở window (mặc định: false, hiển thị list)
   */
  const printLabels = useCallback(
    async (dto: PrintShipmentLabelDto, autoOpen: boolean = false) => {
      setPrinting(true)
      setLabelLinks([]) // Clear previous links
      try {
        const results = await printShipmentLabel(dto)

        if (!results || results.length === 0) {
          showToast({
            status: "failed",
            title: "In mã vận đơn thất bại",
            content: "Không có dữ liệu để in",
          })
          return { success: false, successCount: 0, failCount: 0, labelLinks: [] }
        }

        // Tạo timestamp chung cho tất cả links trong cùng 1 request (format hh:mm:ss)
        const now = new Date()
        const timeStr = now.toLocaleTimeString(LOCALE, {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })

        // Xử lý results - GHTK đã được merge thành 1 PDF tại backend
        const links: LabelLinkInfo[] = []

        for (let i = 0; i < results.length; i++) {
          const result = results[i]
          const provider = result.provider || ShippingProvider.GHTK
          const providerName = getProviderName(provider)

          // Tạo link thông thường (GHTK đã được merge tại backend nếu có nhiều orders)
          let trackingCode: string | undefined
          let orderCodes: string[] = []

          if (result.raw?.orderCode) {
            trackingCode = result.raw.orderCode
            orderCodes = [result.raw.orderCode]
          } else if (result.raw?.orderCodes && Array.isArray(result.raw.orderCodes)) {
            // Nếu có orderCodes array (đã merge), hiển thị tất cả
            orderCodes = result.raw.orderCodes as string[]
            trackingCode = orderCodes.join(", ")
          } else if (i < dto.orders.length) {
            trackingCode = dto.orders[i]?.trackingCode
            if (trackingCode) {
              orderCodes = [trackingCode]
            }
          }

          const url = getLabelUrl(result)
          if (!url) continue

          // Format title: "Provider - số lượng code - hh:mm:ss" (viết tắt provider)
          const codeCount = orderCodes.length
          // Viết tắt provider: GHTK, GHN, ViettelPost
          const providerShort =
            provider === ShippingProvider.GHTK
              ? "GHTK"
              : provider === ShippingProvider.GHN
                ? "GHN"
                : provider === ShippingProvider.VIETTEL_POST
                  ? "ViettelPost"
                  : provider
          const title = `${providerShort} - ${codeCount} - ${timeStr}`

          const linkInfo: LabelLinkInfo = {
            id: `label_${Date.now()}_${i}_${Math.random().toString(36).substr(2, 9)}`,
            url,
            provider,
            trackingCode,
            title,
          }

          // ViettelPost: thêm subtitle
          if (provider === ShippingProvider.VIETTEL_POST) {
            if (orderCodes.length === 1) {
              // Nếu có 1 orderCode, hiển thị orderCode
              linkInfo.subtitle = orderCodes[0]
            } else {
              // Nếu không có hoặc nhiều hơn 1, hiển thị fullname provider
              linkInfo.subtitle = providerName
            }
          }

          links.push(linkInfo)
        }

        if (links.length === 0) {
          showToast({
            status: "failed",
            title: "In mã vận đơn thất bại",
            content: "Không có dữ liệu để in",
          })
          return { success: false, successCount: 0, failCount: 0, labelLinks: [] }
        }

        // Nếu autoOpen, mở tất cả windows
        if (autoOpen) {
          let successCount = 0
          let failCount = 0

          // Xử lý từng link (PDF đã được merge tại backend nếu có nhiều orders)
          for (const link of links) {
            const tempResult: PrintLabelResult = {
              labelUrl: link.url,
              provider: link.provider as ShippingProvider,
            }
            const opened = openPrintLabel(tempResult)
            if (opened) {
              successCount++
            } else {
              failCount++
            }
          }

          // Show toast chỉ khi thất bại
          if (successCount === 0) {
            showToast({
              status: "failed",
              title: "In mã vận đơn thất bại",
              content: "Không thể mở trang in mã vận đơn",
            })
          }

          return { success: successCount > 0, successCount, failCount, labelLinks: [] }
        } else {
          // Không autoOpen: lưu links để hiển thị trong panel
          setLabelLinks(links)
          // Không show toast khi thành công
          return { success: true, successCount: links.length, failCount: 0, labelLinks: links }
        }
      } catch (error: any) {
        showToast({
          status: "failed",
          title: "In mã vận đơn thất bại",
          content: error.message || "Đã có lỗi xảy ra",
        })
        return { success: false, successCount: 0, failCount: 0, labelLinks: [] }
      } finally {
        setPrinting(false)
      }
    },
    [openPrintLabel, getProviderName],
  )

  /**
   * Xóa tất cả links
   */
  const clearLabelLinks = useCallback(() => {
    setLabelLinks([])
  }, [])

  return {
    printing,
    printLabels,
    openPrintLabel,
    labelLinks,
    clearLabelLinks,
  }
}
