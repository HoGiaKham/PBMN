import { useCallback, useState } from "react"
import { printShipmentLabel, PrintLabelResult, PrintShipmentLabelDto } from "@/features/orders"
import { ShippingProvider } from "@/lib/shared/enums/order.enums"
import { showToast } from "@/components/common/ToastMessage"

/**
 * Xử lý GHTK print label - PDF từ base64 hoặc data URL
 */
function handleGHTKLabel(result: PrintLabelResult): boolean {
	try {
		console.log("=== GHTK Print Label Handler ===")
		console.log("Result:", {
			hasLabelUrl: !!result.labelUrl,
			hasLabelData: !!result.labelData,
			labelUrlPreview: result.labelUrl?.substring(0, 50),
			labelDataLength: result.labelData?.length,
			raw: result.raw,
		})

		// Ưu tiên: Nếu có labelUrl là data URL
		if (result.labelUrl && result.labelUrl.startsWith("data:")) {
			console.log("Using data URL from labelUrl")
			try {
				// Browser không cho phép navigate top frame đến data URL
				// Convert data URL thành Blob, sau đó tạo blob URL
				const base64Data = result.labelUrl.split(",")[1] // Lấy phần base64 sau dấu phẩy
				if (!base64Data) {
					console.error("Invalid data URL format")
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
				console.log("Created PDF blob URL from data URL")
				
				// Mở trực tiếp blob URL - browser sẽ tự động hiển thị PDF
				const newWindow = window.open(pdfBlobUrl, "_blank")
				
				if (newWindow) {
					console.log("Opened window with PDF blob URL")
					// Cleanup blob URL sau khi window đóng hoặc sau 1 phút
					newWindow.addEventListener("beforeunload", () => {
						URL.revokeObjectURL(pdfBlobUrl)
					})
					setTimeout(() => {
						URL.revokeObjectURL(pdfBlobUrl)
					}, 60000)
					return true
				}
				
				console.error("Failed to open window")
				URL.revokeObjectURL(pdfBlobUrl)
				return false
			} catch (error) {
				console.error("Error processing data URL:", error)
				return false
			}
		}

		// Fallback: Nếu có labelData (base64 PDF)
		if (result.labelData) {
			console.log("Using labelData (base64), length:", result.labelData.length)
			try {
				// Convert base64 thành Blob
				const byteCharacters = atob(result.labelData)
				const byteNumbers = new Array(byteCharacters.length)
				for (let i = 0; i < byteCharacters.length; i++) {
					byteNumbers[i] = byteCharacters.charCodeAt(i)
				}
				const byteArray = new Uint8Array(byteNumbers)
				const pdfBlob = new Blob([byteArray], { type: "application/pdf" })
				
				console.log("PDF Blob created:", {
					size: pdfBlob.size,
					type: pdfBlob.type,
				})
				
				// Tạo blob URL và mở trực tiếp - browser sẽ tự động hiển thị PDF
				const blobUrl = URL.createObjectURL(pdfBlob)
				console.log("Blob URL created:", blobUrl.substring(0, 50))
				
				const newWindow = window.open(blobUrl, "_blank")
				
				if (newWindow) {
					console.log("Opened window with blob URL")
					// Cleanup blob URL sau khi window đóng hoặc sau 1 phút
					newWindow.addEventListener("beforeunload", () => {
						URL.revokeObjectURL(blobUrl)
					})
					setTimeout(() => {
						URL.revokeObjectURL(blobUrl)
					}, 60000)
					return true
				}
				
				console.error("Failed to open window with blob URL")
				URL.revokeObjectURL(blobUrl)
				return false
			} catch (error) {
				console.error("Error converting base64 to Blob:", error)
				return false
			}
		}

		console.error("GHTK: No valid label data found")
		return false
	} catch (error) {
		console.error("GHTK label handler error:", error)
		return false
	}
}

/**
 * Xử lý GHN print label - URL từ API
 */
function handleGHNLabel(result: PrintLabelResult): boolean {
	try {
		console.log("=== GHN Print Label Handler ===")
		console.log("Label URL:", result.labelUrl)
		
		if (result.labelUrl) {
			window.open(result.labelUrl, "_blank")
			return true
		}
		
		return false
	} catch (error) {
		console.error("GHN label handler error:", error)
		return false
	}
}

/**
 * Xử lý các provider khác - mở URL trực tiếp
 */
function handleOtherLabel(result: PrintLabelResult): boolean {
	try {
		console.log("=== Other Provider Label Handler ===")
		console.log("Label URL:", result.labelUrl)
		
		if (result.labelUrl) {
			window.open(result.labelUrl, "_blank")
			return true
		}
		
		return false
	} catch (error) {
		console.error("Other label handler error:", error)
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
		console.log("=== Open Print Label ===", {
			provider: result.provider,
			hasLabelUrl: !!result.labelUrl,
			hasLabelData: !!result.labelData,
		})

		// Xử lý theo provider
		if (result.provider === ShippingProvider.GHTK) {
			return handleGHTKLabel(result)
		}

		if (result.provider === ShippingProvider.GHN) {
			return handleGHNLabel(result)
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
			console.error("Print labels error:", error)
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

