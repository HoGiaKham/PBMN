import { httpRequest } from '@/lib';
import { HttpResult } from '@/types';
import { FacebookPagesResponse } from '../types';
import { ConnectFacebookPageDto } from '../types/connect-facebook-page.dto';

/**
 * Kết nối tài khoản bên ngoài mới (facebook, zalo, google)
 */
export async function connectAccount(data: { code: string; }): Promise<HttpResult> {
  return httpRequest('/facebook/connect-account', { method: 'POST', body: data });
}

/**
 * Lấy danh sách kênh theo tài khoản hiện tại
 */
export async function getFacebookPages(accessToken: string): Promise<FacebookPagesResponse> {
  return httpRequest(`/facebook/pages?accessToken=${accessToken}`, {
    method: 'GET',
  });
}

/**
 * Lưu các trang facebook
 */
export const connectFacebookPages = async (pages: ConnectFacebookPageDto[]): Promise<HttpResult> => {
  return await httpRequest('/facebook/connect-pages', {
    method: 'POST',
    body: pages,
  });
};
