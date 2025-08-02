'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { getUserById } from '@/features/user/services/userService'
import { User } from '@/features/user/types'

export default function UserDetailPage() {
	const { id } = useParams() as { id: string }
	const [user, setUser] = useState<User | null>(null)
	const [loading, setLoading] = useState(true)

	useEffect(() => {
		const fetchUser = async () => {
			try {
				const data = await getUserById(id)
				setUser(data)
			} catch (error) {
				console.error('Failed to fetch user:', error)
			} finally {
				setLoading(false)
			}
		}

		if (id) fetchUser()
	}, [id])

	if (loading) {
		return <div className="p-6">Đang tải thông tin người dùng...</div>
	}

	if (!user) {
		return <div className="p-6 text-red-600">Không tìm thấy người dùng.</div>
	}

	return (
		<div className="p-6">
			<h1 className="text-xl font-bold mb-4">Chi tiết người dùng</h1>
			<p><strong>Tên đăng nhập:</strong> {user.username}</p>
			<p><strong>Họ và tên:</strong> {user.fullName}</p>
			<p><strong>Ngày tạo:</strong> {new Date(user.createdAt).toLocaleString()}</p>
		</div>
	)
}
