export function formatNumber(number: number | string) {
	return new Intl.NumberFormat("vi-VN", { maximumSignificantDigits: 3 }).format(Number(number))
}

export function formatCurrency(value?: string | null): string {
	const number = parseFloat(value || '0')
	return number.toLocaleString('vi-VN')
}

export function formatMoney(value?: string | null): string {
	const number = parseFloat(value || '0')
	return number.toLocaleString('vi-VN', {
		style: 'currency',
		currency: 'VND'
	})
}
