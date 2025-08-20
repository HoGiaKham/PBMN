import { buildQueryParams, httpRequest } from '@/lib/server'
import { Account, AccountWithAdChannels } from '../types'

/**
 * Lấy toàn bộ account đã kết nối
 */
export async function getAllAccounts(): Promise<Account[]> {
  return httpRequest('/accounts', { method: 'GET' })
}

/**
 * Lấy toàn bộ account kèm với thông tin ad channel
 */
export async function getAllAccountsWithAdChannels(
  isActive?: boolean,
): Promise<AccountWithAdChannels[]> {
  const query = buildQueryParams({ isActive })
  return httpRequest('/accounts/ad-channels', { method: 'GET', query })
}
