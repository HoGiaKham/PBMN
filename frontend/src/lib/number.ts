export function formatNumber(number: number | string) {
	return new Intl.NumberFormat("en-IN", { maximumSignificantDigits: 3 }).format(Number(number))
}