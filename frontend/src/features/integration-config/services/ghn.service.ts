/**
 * GHN Direct API Service
 * Các service gọi trực tiếp GHN API từ frontend
 */

const GHN_BASE_URL = process.env.NEXT_PUBLIC_GHN_BASE_URL || "https://online-gateway.ghn.vn"

/**
 * Shop structure từ GHN
 */
export interface GHNShop {
  id: string
  name: string
  status: number
  phone?: string
  address?: string
  wardId?: string
  districtId?: string
}

/**
 * Service type từ GHN
 */
export interface GHNServiceType {
  service_id: number
  short_name: string
  service_type_id: number
}

/**
 * Lấy danh sách shops từ GHN
 */
export async function fetchGHNShops(token: string): Promise<GHNShop[]> {
  const response = await fetch(`${GHN_BASE_URL}/shiip/public-api/v2/shop/all`, {
    method: "GET",
    headers: {
      token: token,
      "Content-Type": "application/json",
    },
  })

  const data = await response.json()

  if (data.code === 200 && data.data) {
    return data.data.shops.filter((shop: GHNShop) => shop.status === 1)
  }

  throw new Error(data.message || "Failed to fetch GHN shops")
}

/**
 * Lấy available services từ GHN
 * Cần: shopId, from_district, to_district
 */
export async function fetchGHNServices(params: {
  token: string
  shopId: number
  fromDistrict: number
  toDistrict: number
}): Promise<GHNServiceType[]> {
  const response = await fetch(
    `${GHN_BASE_URL}/shiip/public-api/v2/shipping-order/available-services`,
    {
      method: "POST",
      headers: {
        token: params.token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        shop_id: params.shopId,
        from_district: params.fromDistrict,
        to_district: params.toDistrict,
      }),
    },
  )

  const data = await response.json()

  if (data.code === 200 && data.data) {
    return data.data
  }

  throw new Error(data.message || "Failed to fetch GHN services")
}
