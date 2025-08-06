'use client'
import { useSocket } from '@/context/SocketContext'
import { useAuthStore } from '@/features/auth/stores/useAuthStore'
import { Bell, Mail } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import SearchInput from '../ui/SearchInput'
import { ToastMessage } from '../ui/ToastMessage'

export default function AppHeader() {
	const { currentUser } = useAuthStore()
	const { socket, isConnected } = useSocket()
	const [showNotificationAlert, setShowNotificationAlert] = useState(false)

	useEffect(() => {
		if (socket && isConnected && currentUser) {
			socket.emit('join', String(currentUser.id)) // 👈 join vào room theo userId
		}
	}, [socket, isConnected, currentUser])

	useEffect(() => {
		if (!socket) return

		const handleMessage = (data: any) => {
			setShowNotificationAlert(true)
			toast.custom((id) => (<ToastMessage id={id} status={data.status} content={data.message} />), { id: data.id })
		}

		socket.on('notify', handleMessage)
		return () => {
			socket.off('notify', handleMessage)
		}
	}, [socket])

	return (
		<header className="fixed left-[250px] h-[72px] right-0 flex justify-between px-6 border-b border-line bg-white z-[999]">
			<div className="flex items-center space-x-4">
				<SearchInput className='w-[400px]' />
			</div>

			<div className='flex items-center gap-3'>
				<button
					type='button'
					className='rounded-df border border-line w-[40px] h-[40px] flex items-center justify-center shadow'
				>
					<Mail size={20} className='text-gray-700' />
				</button>

				<NotificationDropdown showAlert={showNotificationAlert} />
			</div>
		</header>
	)
}

interface NotificationDropdownProps {
	showAlert: boolean
}

function NotificationDropdown({ showAlert }: NotificationDropdownProps) {
	const [open, setOpen] = useState(false)

	return (
		<div className="relative">
			{/* Nút chuông */}
			<button
				onClick={() => setOpen((prev) => !prev)}
				className="relative rounded-df border border-line w-[40px] h-[40px] flex items-center justify-center shadow"
			>
				<Bell size={22} className="text-gray-700" />

				{/* Chấm đỏ */}
				{showAlert && (
					<span className="absolute -top-[5px] -right-[5px] w-[12px] h-[12px]">
						<span className="absolute left-1/2 top-1/2 -translate-1/2 inline-flex h-full w-full rounded-full bg-red-500 opacity-75 animate-ping"></span>
						<span className="absolute left-1/2 top-1/2 -translate-1/2 inline-flex rounded-full h-[10px] w-[10px] bg-red-600"></span>
					</span>
				)}
			</button>

			{/* Danh sách thông báo */}
			{open && (
				<div className="absolute top-[48px] right-0 w-[300px] bg-white shadow-lg rounded border border-line z-50">
					<div className="p-3 border-b border-line font-semibold">Thông báo</div>
					<ul className="max-h-[300px] overflow-y-auto">
						{/* Thay thế phần này bằng danh sách thực */}
						<li className="px-4 py-2 text-sm hover:bg-gray-50 cursor-pointer">
							Bạn có đơn hàng mới
						</li>
						<li className="px-4 py-2 text-sm hover:bg-gray-50 cursor-pointer">
							Hệ thống cập nhật dữ liệu
						</li>
					</ul>
				</div>
			)}
		</div>
	)
}
