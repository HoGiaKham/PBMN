import { httpRequest } from "@/lib";
import { Account } from "../types";

/**
 * Lấy toàn bộ account đã kết nối
 */
export async function getAllAccounts(): Promise<Account[]> {
  return httpRequest('/accounts', { method: 'GET' });
}