'use client'
import { useAuthStore } from '@/features/auth/stores/useAuthStore'
import { useLogout } from '@/hooks/useLogout'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BriefcaseBusiness,
  ChevronsUpDown,
  Folder,
  House,
  Info,
  KeyRound,
  LogOut,
  Mail,
  MonitorCog,
  PanelLeft,
  Shield,
  UserRound,
  UsersRound,
  Wallet,
} from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import SidebarMenu, { MenuItem } from './AppSidebarMenu'

const menuItems: MenuItem[] = [
  {
    label: 'Trang chủ',
    href: '/home',
    icon: <House size={18} />,
    permission: 'main.user',
  },
  {
    label: 'Quản trị hệ thống',
    href: '/system',
    icon: <MonitorCog size={18} />,
    permission: 'admin.system',
  },
  {
    label: 'Quản lý vai trò',
    href: '/roles',
    icon: <Shield size={18} />,
    permission: 'main.role',
  },
  {
    label: 'Quản lý người dùng',
    href: '/users',
    icon: <UsersRound size={18} />,
    permission: 'main.user',
  },
  {
    label: 'Quản lý tài khoản',
    href: '/accounts',
    icon: <Wallet size={18} />,
    permission: 'main.account',
  },
  {
    label: 'Quản lý chiến dịch',
    href: '/ad-channels',
    icon: <BriefcaseBusiness size={18} />,
    permission: 'main.channel',
  },
  {
    label: 'Quản lý kênh',
    href: '/channels',
    icon: <Folder size={18} />,
    permission: 'main.channel-chat',
  },
  {
    label: 'Kênh chat',
    href: '/chat',
    icon: <Mail size={18} />,
    permission: 'main.channel-chat',
  },
]

export default function AppSidebar() {
  const { currentUser } = useAuthStore()

  const filteredMenu = useMemo(() => {
    const permissions = currentUser?.permissions || []
    return menuItems.filter((item) => permissions.includes(item.permission))
  }, [currentUser])

  return (
    <aside className="fixed left-0 w-[var(--sidebar-width)] top-0 bottom-0 bg-white border-r border-line flex flex-col justify-between">
      {/* Logo */}
      <div className="px-4 border-b border-line flex items-center justify-between">
        <div className="h-[var(--header-height)] flex items-center space-x-2">
          <Link
            href="/"
            className="w-10 h-10 flex items-center justify-center bg-[#DDEBE1] rounded-md"
          >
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
            className="relative font-poppins font-semibold text-primary text-[18px] tracking-tight leading-none"
          >
            SocialFlow
            <p className="absolute top-full left-0 w-[25px] h-[4px] rounded-full bg-primary mt-0.5"></p>
          </Link>
        </div>
        <button type="button" className="p-1.5 bg-primary text-white rounded-df ">
          <PanelLeft size={19} />
        </button>
      </div>
      <div className="flex-1 h-full overflow-y-auto custom-scrollbar">
        <div className="h-[84px] flex items-center px-4">
          <UserDropdown />
        </div>
        <div className="px-4 mt-4 relative">
          <div className="absolute z-[-1] left-0 right-0 top-1/2 -translate-y-1/2 w-full border-t border-dashed border-line" />
          <div className="min-w-max w-max border border-dashed border-line px-2.5 py-1.5 leading-none text-sm font-semibold text-gray-500 bg-white rounded-df">
            <span className="relative top-[1px]">Main Menu</span>
          </div>
        </div>
        <div className="py-3 px-4">
          <SidebarMenu items={filteredMenu} />
        </div>
      </div>
      <div className="p-4">
        <div className="flex flex-col gap-4 mb-4 px-2.5 py-3.5 rounded-df transition-all border border-line bg-slate-50 text-gray-700">
          <Link href={'/'} className={`font-semibold text-[0.9rem] flex items-center gap-3 `}>
            <Info size={18} />
            <span className="leading-none">Trung tâm hỗ trợ</span>
          </Link>
        </div>
        <p className="text-xs font-semibold text-gray-500 text-center">
          © {new Date().getFullYear()} SocialFlow. All rights reserved.
        </p>
      </div>
    </aside>
  )
}

function UserDropdown() {
  const { currentUser } = useAuthStore()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Sử dụng hook logout (mặc định redirect /login)
  const { logout } = useLogout({
    redirectTo: '/login',
    clearAllStorage: false,
  })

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

  const handleChangePassword = () => {
    setOpen(false)
    router.push('/change-password') // Trang đổi mật khẩu của bạn
  }

  const handleLogoutClick = async () => {
    setOpen(false)
    await logout()
  }

  return (
    <div
      className="relative bg-slate-50 w-full p-2 border border-line rounded-md"
      ref={dropdownRef}
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center text-left w-full justify-between gap-2.5"
      >
        <div className="flex-1 flex items-center gap-2.5">
          <p className="w-[38px] h-[38px] rounded-md overflow-hidden flex items-center justify-center bg-black text-white">
            <UserRound size={24} />
          </p>
          <div className="max-h-[40px] flex flex-col justify-between gap-1.5">
            <p
              className="text-[14px] font-bold text-gray-900 leading-none truncate max-w-[120px] pt-0.5"
              title={currentUser?.fullName}
            >
              {currentUser?.fullName}
            </p>
            <p className="text-[14px] text-gray-500 font-medium leading-none">
              {currentUser?.username}
            </p>
          </div>
        </div>
        <ChevronsUpDown size={19} className="text-gray-400" />
      </button>

      {open && (
        <AnimatePresence>
          <motion.div
            key="dropdown"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute left-0 right-0 mt-4 bg-white border border-line rounded-md shadow-md z-50"
          >
            <div className="flex items-center flex-wrap gap-1.5 px-4 border-b border-line py-4">
              {currentUser?.roles?.map((role) => (
                <p
                  key={role}
                  className="text-nowrap max-w-full text-ellipsis overflow-hidden cursor-default text-xs font-medium leading-none py-1.5 px-2.5 border-line border rounded"
                >
                  {role}
                </p>
              ))}
            </div>
            <ul className="py-1">
              <li>
                <button
                  onClick={handleChangePassword}
                  className="flex items-center w-full px-4 py-2 text-[15px] font-medium text-gray-900 hover:bg-gray-100"
                >
                  <KeyRound size={18} className="mr-3" />
                  Đổi mật khẩu
                </button>
              </li>
              <li>
                <button
                  onClick={handleLogoutClick}
                  className="flex items-center w-full px-4 py-2 text-[15px] font-medium text-gray-900 hover:bg-gray-100"
                >
                  <LogOut size={18} className="mr-3" />
                  Đăng xuất
                </button>
              </li>
            </ul>
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  )
}
