import { buildQueryParams, httpRequest } from "@/lib/server"
import type { Account, AccountWithAdChannels } from "../types"

/**
 * Lấy toàn bộ account đã kết nối
 */
export async function getAllAccounts(): Promise<Account[]> {
  return httpRequest("/accounts", { method: "GET" })
}

/**
 * Lấy toàn bộ account kèm với thông tin ad channel
 */
export async function getAllAccountsWithAdChannels(
  isActive?: boolean,
): Promise<AccountWithAdChannels[]> {
  const query = buildQueryParams({ isActive })
  return httpRequest("/accounts/ad-channels", { method: "GET", query })
}

/**
 * Đăng xuất một account cụ thể
 * @param accountId - Account ID cần đăng xuất
 */
export async function logoutAccount(accountId: string): Promise<{
  accountChannelsUpdated: number
  accountAdChannelsUpdated: number
  accountUsersUpdated: number
}> {
  const query = buildQueryParams({ accountId })
  const response = await httpRequest<{
    accountChannelsUpdated: number
    accountAdChannelsUpdated: number
    accountUsersUpdated: number
  }>("/accounts/logout", {
    method: "POST",
    query,
  })
  return response
}
