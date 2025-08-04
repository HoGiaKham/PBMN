'use client'

import { signIn, signOut, useSession } from "next-auth/react";

export default function AccountPage() {
	const { data: session } = useSession();
	const fetchPages = async () => {
		if (!session?.accessToken) {
			alert("Bạn chưa đăng nhập hoặc không có access token.");
			return;
		}

		try {
			const res = await fetch(
				`https://graph.facebook.com/v19.0/me/accounts?access_token=${session.accessToken}`
			);
			const data = await res.json();
			console.log("Danh sách page:", data);

			if (data?.data?.length > 0) {
				data.data.forEach((page: any) => {
					console.log(`📄 Page name: ${page.name}`);
					console.log(`🆔 Page ID: ${page.id}`);
					console.log(`🔑 Page token: ${page.access_token}`);
				});
			} else {
				alert("Không tìm thấy page nào hoặc chưa cấp quyền.");
			}
		} catch (err) {
			console.error("Lỗi khi gọi Facebook API:", err);
		}
	};

	return (
		<div className="p-6">
			<div className="text-center">
				<span className="inline-block px-8 py-2 text-md font-semibold bg-yellow-100 text-yellow-800 rounded-md border border-yellow-900">
					Tính năng đang phát triển
				</span>
			</div>

			<div>
				{session ? (
					<>
						<p>Welcome, {session.user?.name}</p>
						<p>Welcome, {session.accessToken}</p>

						<button
							onClick={fetchPages}
							className="px-4 py-2 bg-green-600 text-white rounded-md"
						>
							🧾 Lấy danh sách Fanpage
						</button>
						<button onClick={() => signOut()}>Sign out</button>
					</>
				) : (
					<button onClick={() => signIn("facebook")}>Sign in with Facebook</button>
				)}
			</div>
		</div>
	)
}
