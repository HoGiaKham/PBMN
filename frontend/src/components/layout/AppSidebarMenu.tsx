"use client"

import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import clsx from "clsx"
import {
  BriefcaseBusiness,
  ChevronDown,
  Folder,
  House,
  Mail,
  MonitorCog,
  Shield,
  UsersRound,
  Wallet,
} from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import React, { ReactNode, useEffect, useMemo, useRef, useState } from "react"

const sizeIcon = 15

export type MenuItem = {
  label: string
  href?: string
  icon?: ReactNode
  permission: string
  children?: MenuItem[]
}

/* === DATA (giữ nguyên) === */
const menuItems: MenuItem[] = [
  { label: "Trang chủ", href: "/home", icon: <House size={sizeIcon} />, permission: "main.user" },
  {
    label: "Tài khoản và quyền",
    icon: <MonitorCog size={sizeIcon} />,
    permission: "main.user",
    children: [
      {
        label: "Trung tâm thông báo",
        href: "/notification",
        icon: <House size={sizeIcon} />,
        permission: "main.user",
      },
      {
        label: "Cấu hình hệ thống",
        href: "/system",
        icon: <MonitorCog size={sizeIcon} />,
        permission: "admin.system",
      },
      {
        label: "Vai trò và quyền",
        href: "/roles",
        icon: <Shield size={sizeIcon} />,
        permission: "main.role",
      },
      {
        label: "Danh sách người dùng",
        href: "/users",
        icon: <UsersRound size={sizeIcon} />,
        permission: "main.user",
      },
    ],
  },
  {
    label: "Thiết lập danh mục",
    icon: <Folder size={sizeIcon} />,
    permission: "main.user",
    children: [
      { label: "Thông số quảng cáo", href: "/table-config", permission: "main.user" },
      { label: "Mẫu tin nhắn", href: "/categories/a3d", permission: "main.user" },
      { label: "Tệp của tôi", href: "/categories/1ad", permission: "main.user" },
      { label: "Danh mục quảng cáo", href: "/categories/2ad", permission: "main.user" },
    ],
  },
  {
    label: "Trung tâm tiếp thị",
    icon: <BriefcaseBusiness size={sizeIcon} />,
    permission: "main.marketing",
    children: [
      {
        label: "Quản lý tài khoản",
        href: "/accounts",
        icon: <Wallet size={sizeIcon} />,
        permission: "main.account",
      },
      {
        label: "Quản lý chiến dịch",
        href: "/ad-channels",
        icon: <BriefcaseBusiness size={sizeIcon} />,
        permission: "main.channel",
      },
      {
        label: "Tự động hoá",
        href: "/automation",
        icon: <MonitorCog size={sizeIcon} />,
        permission: "main.automation",
      },
      {
        label: "Tài nguyên",
        icon: <Folder size={sizeIcon} />,
        permission: "main.user",
      },
    ],
  },
  {
    label: "Liên lạc đa kênh",
    icon: <Folder size={sizeIcon} />,
    permission: "main.channel-chat",
    children: [
      {
        label: "Quản lý kênh chat",
        href: "/channels",
        icon: <Folder size={sizeIcon} />,
        permission: "main.channel-chat",
      },
      {
        label: "Tin nhắn trực tuyến",
        href: "/chat",
        icon: <Mail size={sizeIcon} />,
        permission: "main.channel-chat",
      },
    ],
  },
]

/* === UTILS === */
const styles = {
  baseLink:
    "font-semibold text-[14px] tracking-tight flex items-center gap-3 p-1.5 rounded-sm transition-all",
  activeLink: "bg-primary-bg text-primary hover:bg-primary-bg hover:text-primary",
  inactiveLink: "text-gray-700 hover:text-primary hover:bg-slate-50",
  iconBase: "w-[28px] h-[28px] rounded-sm flex items-center justify-center transition-all",
  iconActive: "bg-primary text-white",
  iconInactive: "bg-slate-100 text-slate-800",
}
const itemKey = (p: MenuItem) => p.href ?? `group:${p.label}`

function isPathActive(pathname: string, href?: string) {
  if (!href) return false
  return pathname === href || pathname.startsWith(href + "/")
}
function isTreeActive(pathname: string, node: MenuItem): boolean {
  if (node.href && isPathActive(pathname, node.href)) return true
  return node.children?.some((c) => isTreeActive(pathname, c)) ?? false
}
function filterByPermissions(items: MenuItem[], permissions: string[]): MenuItem[] {
  return items
    .map((item) => {
      const allowed = permissions.includes(item.permission)
      const filteredChildren = item.children
        ? filterByPermissions(item.children, permissions)
        : undefined
      if (allowed || (filteredChildren && filteredChildren.length > 0)) {
        return { ...item, children: filteredChildren }
      }
      return null
    })
    .filter(Boolean) as MenuItem[]
}

/* === PARTS === */
const Bullet = ({ active }: { active: boolean }) => (
  <span className="relative w-[28px] h-[28px] rounded-sm flex items-center justify-center">
    <span
      className={clsx(
        "relative z-10 w-[7px] h-[7px] rounded-full",
        active ? "bg-primary" : "bg-gray-300",
      )}
    />
    <span
      className={clsx(
        "absolute left-1/2 top-[-2px] -translate-x-1/2 z-10 w-[2px] h-[9px] rounded-full",
        active ? "bg-primary" : "bg-gray-300",
      )}
    />
  </span>
)

/** Panel có animation height */
function AccordionPanel({
  open,
  panelId,
  children,
}: {
  open: boolean
  panelId: string
  children: ReactNode
}) {
  const contentRef = useRef<HTMLDivElement>(null)
  const [contentHeight, setContentHeight] = useState(0)

  useEffect(() => {
    const el = contentRef.current
    if (!el) return
    const measure = () => setContentHeight(el.scrollHeight)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div
      id={panelId}
      ref={contentRef}
      className="space-y-0.5"
      style={{
        overflow: "hidden",
        height: open ? contentHeight : 0,
        transition: "height 360ms cubic-bezier(0.22,1,0.36,1)",
        willChange: "height",
      }}
      aria-hidden={!open}
    >
      {children}
    </div>
  )
}

/* === RECURSIVE LIST (ACCORDION PER LEVEL) === */
function MenuList({ items, depth }: { items: MenuItem[]; depth: number }) {
  const pathname = usePathname()
  // 1 parent mở tại cùng level
  const [openKey, setOpenKey] = useState<string | null>(null)

  // Sync theo route: mở parent chứa route active
  useEffect(() => {
    const idx = items.findIndex((it) => it.children && isTreeActive(pathname, it))
    if (idx >= 0) {
      const k = itemKey(items[idx]!)
      setOpenKey((prev) => (prev === k ? prev : k))
    }
  }, [pathname, items])

  return (
    <div className="space-y-0.5">
      {items.map((it) => {
        const hasChildren = !!it.children?.length
        const isActive = isTreeActive(pathname, it)
        const linkClass = `${styles.baseLink} ${isActive ? styles.activeLink : styles.inactiveLink}`
        const iconClass = `${styles.iconBase} ${isActive ? styles.iconActive : styles.iconInactive}`
        const isChild = depth > 0

        if (!hasChildren) {
          return (
            <div key={itemKey(it)}>
              {it.href ? (
                <Link href={it.href} className={linkClass}>
                  {isChild ? (
                    <Bullet active={isActive} />
                  ) : (
                    <span className={iconClass}>{it.icon}</span>
                  )}
                  <span className="leading-none">{it.label}</span>
                </Link>
              ) : (
                <div className={clsx(linkClass, "cursor-default")}>
                  {isChild ? (
                    <Bullet active={isActive} />
                  ) : (
                    <span className={iconClass}>{it.icon}</span>
                  )}
                  <span className="leading-none">{it.label}</span>
                </div>
              )}
            </div>
          )
        }

        // parent (accordion per level)
        const k = itemKey(it)
        const open = openKey === k || isActive // giữ mở nếu route nằm trong nhóm
        const panelId = `panel-${k}`

        return (
          <div key={k} className="space-y-0.5">
            <button
              type="button"
              className={clsx(
                linkClass,
                open && !isActive && "bg-slate-100",
                "justify-between w-full text-left",
              )}
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpenKey((prev) => (prev === k ? null : k))}
            >
              <span className="flex items-center gap-3 min-w-0">
                {isChild ? (
                  <Bullet active={open || isActive} />
                ) : (
                  <span className={iconClass}>{it.icon}</span>
                )}
                <span className="leading-none truncate">{it.label}</span>
              </span>
              <span
                className={clsx(
                  "w-7 flex items-center justify-center rounded-sm transition-transform duration-300",
                  open ? "rotate-180" : "rotate-0",
                )}
              >
                <ChevronDown size={15} />
              </span>
            </button>

            <AccordionPanel open={open} panelId={panelId}>
              <MenuList items={it.children!} depth={depth + 1} />
            </AccordionPanel>
          </div>
        )
      })}
    </div>
  )
}

/* === ENTRY === */
export default function SidebarMenu() {
  const { currentUser } = useAuthStore()
  const filteredMenu = useMemo(() => {
    const permissions = currentUser?.permissions || []
    return filterByPermissions(menuItems, permissions)
  }, [currentUser?.permissions])

  return <MenuList items={filteredMenu} depth={0} />
}
