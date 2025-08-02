'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createUser } from '@/features/user/services/userService'
import { useMessageToastStore } from '@/stores/useMessageToastStore'

export default function CreateUserPage() {
	const router = useRouter()
	const setMesage = useMessageToastStore((state) => state.setMessage)
	const [username, setUsername] = useState('')
	const [fullName, setFullName] = useState('')
	const [password, setPassword] = useState('')
	const [error, setError] = useState('')

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		setError('')

		try {
			const newUser = await createUser({ username, fullName, password })
			setMesage({
				messages: [
					{ content: `Người dùng ${newUser.fullName} đã được tạo thành công.`, type: 'success' }
				]
			})
			router.push(`/users/${newUser.id}`)
		} catch (err: any) {

			setError(err.message || 'Đã có lỗi xảy ra.')
		}
	}

	return (
		<div className="p-6 max-w-xl mx-auto">
			<h1 className="text-xl font-bold mb-4">Tạo người dùng mới</h1>

			<form onSubmit={handleSubmit} className="space-y-4">
				<div>
					<label className="block mb-1 font-medium">Tên đăng nhập</label>
					<input
						type="text"
						value={username}
						onChange={(e) => setUsername(e.target.value)}
						className="w-full px-3 py-2 border rounded"
						required
					/>
				</div>

				<div>
					<label className="block mb-1 font-medium">Họ và tên</label>
					<input
						type="text"
						value={fullName}
						onChange={(e) => setFullName(e.target.value)}
						className="w-full px-3 py-2 border rounded"
						required
					/>
				</div>

				<div>
					<label className="block mb-1 font-medium">Mật khẩu</label>
					<input
						type="password"
						value={password}
						onChange={(e) => setPassword(e.target.value)}
						className="w-full px-3 py-2 border rounded"
						required
					/>
				</div>

				{error && <p className="text-red-600 text-sm">{error}</p>}

				<button
					type="submit"
					className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
				>
					Tạo mới
				</button>
			</form>
		</div>
	)
}
