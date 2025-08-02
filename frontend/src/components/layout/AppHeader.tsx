'use client'
import { useUserStore } from '@/features/user/stores/useUserStore'
import { LogOut, Search } from 'lucide-react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

export default function AppHeader() {

	return (
		<header className="fixed left-[250px] h-[72px] right-0 flex px-6 border-b border-line bg-white z-[999]">

			<div className="flex items-center">
				<UserDropdown />
				<div>
					<button
					>
						
					</button>
				</div>
			</div>

			<div className="flex items-center space-x-4 ml-auto">
				<div className="flex items-center w-[400px] border border-line rounded-md px-4 py-2 bg-white">
					<Search className="w-5 h-5 text-gray-400 mr-2" />
					<input
						type="text"
						placeholder="Search keyword..."
						className="flex-1 border-none outline-none text-gray-700 placeholder-gray-400 text-sm leading-[1.5rem] placeholder:leading-[1.5rem] bg-transparent"
					/>
				</div>

			</div>
		</header>
	)
}


function UserDropdown() {
	const user = useUserStore((state) => state.user)
	const router = useRouter()
	const [open, setOpen] = useState(false)
	const dropdownRef = useRef<HTMLDivElement>(null)

	// Click outside to close dropdown
	useEffect(() => {
		function handleClickOutside(event: MouseEvent) {
			if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
				setOpen(false)
			}
		}
		document.addEventListener('mousedown', handleClickOutside)
		return () => {
			document.removeEventListener('mousedown', handleClickOutside)
		}
	}, [])

	const handleLogout = () => {
		localStorage.removeItem('token')
		router.push('/login')
	}

	return (
		<div className="relative" ref={dropdownRef}>
			<div className='flex items-center gap-2'>
				<button
					onClick={() => setOpen(!open)}
					className="w-12 h-12 rounded-full overflow-hidden border-2 border-gray-300 hover:border-primary transition-all"
				>
					<Image
						src="/images/avatar-default.png"
						alt="User Avatar"
						width={40}
						height={40}
						className="w-full h-full object-cover"
					/>
				</button>
				<div>
					<p className="text-[16px] font-semibold text-gray-900">{user?.fullName || 'Nguyễn Văn A'}</p>
					<p className="text-xs text-gray-500">{user?.username || 'admin'}</p>
				</div>
			</div>

			{open && (
				<div className="absolute left-0 mt-2 w-48 bg-white border border-gray-200 rounded-md shadow-md z-50">
					<ul className="py-1">
						<li>
							<button
								onClick={handleLogout}
								className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
							>
								<LogOut className="w-4 h-4 mr-2" />
								Đăng xuất
							</button>
						</li>
					</ul>
				</div>
			)}
		</div>
	)
}
