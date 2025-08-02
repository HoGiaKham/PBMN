'use client'
import { Folder, House, Info, Shield, UsersRound, Wallet } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import SidebarMenu, { MenuItem } from "./AppSidebarMenu";

const menuItems: MenuItem[] = [
	{ label: "Trang chủ", href: "/home", icon: <House size={18} /> },
	{ label: "Quản lý người dùng", href: "/users", icon: <UsersRound size={18} /> },
	{ label: "Phân quyền", href: "/roles", icon: <Shield size={18} /> },
	{ label: "Quản lý tài khoản", href: "/accounts", icon: <Wallet size={18} /> },
	{ label: "Quản lý kênh", href: "/channels", icon: <Folder size={18} /> },
];

export default function AppSidebar() {

	return (
		<aside className="fixed left-0 w-[250px] top-0 bottom-0 bg-white border-r border-line flex flex-col justify-between">

			{/* Logo */}
			<div className="px-4 h-[72px] flex items-center space-x-2 border-b border-line">
				<Link href="/" className="w-10 h-10 flex items-center justify-center bg-[#DDEBE1] rounded-md">
					<Image
						src="/images/small-logo.png"
						alt="Company Logo"
						width={20}
						height={20}
						className="w-[25px] h-[25px] object-contain"
					/>
				</Link>
				<Link
					href="/"
					className="font-poppins font-semibold text-[#1F2937] text-[20px] tracking-tight leading-none"
				>
					SocialFlow
				</Link>
			</div>
			<div className="flex-1 h-full">
				<div className="px-4 mt-8 relative">
					<div className="absolute z-[-1] left-0 right-0 top-1/2 -translate-y-1/2 w-full border-t border-dashed border-line" />
					<div className="min-w-max w-max border border-dashed border-line px-2.5 py-1.5 leading-none text-sm font-semibold text-gray-500 bg-white rounded-md">
						<span className="relative top-[1px]">
							Main Menu
						</span>
					</div>
				</div>
				<div className="py-3 px-4">
					<SidebarMenu items={menuItems} />
				</div>
			</div>
			<div className="p-4">
				<Link
					href={'/'}
					className={`mb-4 font-semibold text-[0.9rem] flex items-center gap-3 px-2.5 py-3 rounded-md transition-all bg-gray-100 text-gray-700`}
				>
					<Info size={18} />
					<span className="leading-none relative top-[1px]">Get Help</span>
				</Link>
				<p className="text-xs font-semibold text-gray-500">
					© {new Date().getFullYear()} SocialFlow. All rights reserved.
				</p>
			</div>
		</aside>
	)
}



