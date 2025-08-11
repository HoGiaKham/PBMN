'use client'

export default function FacebookConnectButton() {
	const baseUrl = process.env.NEXT_PUBLIC_BASE_URL
	return (
		<button
			onClick={() => { window.location.href = baseUrl + '/api/auth/facebook' }}
			className="px-4 py-2 bg-blue-600 text-white rounded-md"
		>
			Kết nối Facebook
		</button>
	)
}
