'use client'

import { useCallback, useState } from "react"
import { printShipmentLabel, PrintLabelResult, PrintShipmentLabelDto } from "@/features/orders"
import { ShippingProvider } from "@/lib/shared/enums/order.enums"
import { showToast } from "@/components/common/ToastMessage"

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
	 * In mã vận đơn từ DTO
	 */
	const printLabels = useCallback(async (dto: PrintShipmentLabelDto) => {
		setPrinting(true)
		try {
			const results = await printShipmentLabel(dto)

			if (!results || results.length === 0) {
				showToast({
					status: "failed",
					title: "In mã vận đơn thất bại",
					content: "Không có dữ liệu để in",
				})
				return { success: false, successCount: 0, failCount: 0 }
			}

			// Xử lý mảng results - mở từng tab cho mỗi result
			let successCount = 0
			let failCount = 0

			for (const result of results) {
				const opened = openPrintLabel(result)
				if (opened) {
					successCount++
				} else {
					failCount++
				}
			}

			// Show toast với kết quả
			if (successCount > 0) {
				showToast({
					status: "success",
					title: "In mã vận đơn thành công",
					content: `Đã mở ${successCount} trang in mã vận đơn${failCount > 0 ? `, ${failCount} đơn thất bại` : ""}`,
				})
			} else {
				showToast({
					status: "failed",
					title: "In mã vận đơn thất bại",
					content: "Không thể mở trang in mã vận đơn",
				})
			}

			return { success: successCount > 0, successCount, failCount }
		} catch (error: any) {
			showToast({
				status: "failed",
				title: "In mã vận đơn thất bại",
				content: error.message || "Đã có lỗi xảy ra",
			})
			return { success: false, successCount: 0, failCount: 0 }
		} finally {
			setPrinting(false)
		}
	}, [openPrintLabel])

	return {
		printing,
		printLabels,
		openPrintLabel,
	}
}

