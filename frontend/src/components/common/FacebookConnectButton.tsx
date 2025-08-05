// /app/settings/page.tsx
'use client'

import { BASE_URL } from "@/lib/constants"

export default function FacebookConnectButton() {
	return (
		<button
			onClick={() => { window.location.href = BASE_URL + '/api/auth/facebook' }}
			className="px-4 py-2 bg-blue-600 text-white rounded-md"
		>
			Kết nối Facebook
		</button>
	)
}
