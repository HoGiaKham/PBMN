export function formatNumber(number: number | string) {
  return new Intl.NumberFormat('vi-VN', { maximumSignificantDigits: 3 }).format(Number(number))
}

export function formatCurrency(value?: string | null): string {
  const number = parseFloat(value || '0')
  return number.toLocaleString('vi-VN')
}

export function formatMoney(value?: string | null): string {
  const number = parseFloat(value || '0')
  return number.toLocaleString('vi-VN', {
    style: 'currency',
    currency: 'VND',
  })
}

export function formatPercent(
  value?: number | string | null,
  opts?: { fromFraction?: boolean; digits?: number },
): string {
  if (value === null || value === undefined || value === '') return '0%'

  const n = typeof value === 'string' ? parseFloat(value) : value
  if (!isFinite(n)) return '0%'

  const { fromFraction = false, digits = 2 } = opts ?? {}
  const v = fromFraction ? n : n / 100 // nếu value đã là %, chia 100 để dùng style 'percent'

  return new Intl.NumberFormat('vi-VN', {
    style: 'percent',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(v)
}
