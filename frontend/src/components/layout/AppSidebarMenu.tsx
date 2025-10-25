"use client"

import { useTheme } from "@/context/ThemeContext"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import clsx from "clsx"
import {
  LuBell as Bell,
  LuBot as Bot,
  LuBriefcaseBusiness as BriefcaseBusiness,
  LuChevronDown as ChevronDown,
  LuFileStack as FileStack,
  LuFolderCog as FolderCog,
  LuHistory as History,
  LuHouse as House,
  LuListChecks as ListChecks,
  LuMail as Mail,
  LuMegaphone as Megaphone,
  LuMessageCircle as MessageCircle,
  LuMonitorCog as MonitorCog,
  LuNetwork as Network,
  LuSend as Send,
  LuSettings as Settings,
  LuShieldCheck as ShieldCheck,
  LuTable as Table,
  LuUserCog as UserCog,
  LuUsers as Users,
  LuWorkflow as Workflow,
} from "react-icons/lu"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ReactNode, useEffect, useMemo, useRef, useState } from "react"

const sizeIcon = 15

export type MenuItem = {
  label: string
  href?: string
  icon?: ReactNode
  permission?: string
  children?: MenuItem[]
}

export const menuItems: MenuItem[] = [
  {
    label: "Trang chủ",
    href: "/home",
    icon: <House size={sizeIcon} />,
    permission: "main.dashboard",
  },
  {
    label: "Trung tâm thông báo",
    href: "/notification",
    icon: <Bell size={sizeIcon} />,
    permission: "main.notification",
  },
  {
    label: "Quản trị hệ thống",
    icon: <MonitorCog size={sizeIcon} />,
    children: [
      {
        label: "Cấu hình hệ thống",
        href: "/system",
        icon: <Settings size={sizeIcon} />,
        permission: "admin.system",
      },
      {
        label: "Quản lý vai trò & quyền",
        href: "/roles",
        icon: <ShieldCheck size={sizeIcon} />,
        permission: "main.role",
      },
      {
        label: "Quản lý người dùng",
        href: "/users",
        icon: <Users size={sizeIcon} />,
        permission: "main.user",
      },
    ],
  },
  {
    label: "Thiết lập danh mục",
    icon: <FolderCog size={sizeIcon} />,
    children: [
      {
        label: "Cài đặt tự động hóa",
        href: "/automation",
        icon: <Bot size={sizeIcon} />,
        permission: "main.automation",
      },
      {
        label: "Thông số quảng cáo",
        href: "/table-config",
        icon: <Table size={sizeIcon} />,
        permission: "main.ads-metric",
      },
      {
        label: "Cài đặt tin nhắn nhanh",
        href: "/quick-reply-template",
        icon: <Table size={sizeIcon} />,
        permission: "main.ads-metric",
      },
      {
        label: "Cài đặt tin nhắn mẫu",
        href: "/page-welcome-message",
        icon: <MessageCircle size={sizeIcon} />,
        permission: "main.page-welcome-message",
      },
      {
        label: "Cài đặt mẫu chiến dịch",
        href: "/template-campaign",
        icon: <FileStack size={sizeIcon} />,
        permission: "main.template-campaign",
      },
      {
        label: "Quản lý file phương tiện",
        href: "/my-collection",
        icon: <FolderCog size={sizeIcon} />,
        permission: "main.media",
      },
    ],
  },
  {
    label: "Trung tâm tiếp thị",
    icon: <BriefcaseBusiness size={sizeIcon} />,
    children: [
      {
        label: "Quản lý tài khoản",
        href: "/accounts",
        icon: <UserCog size={sizeIcon} />,
        permission: "main.account",
      },
      {
        label: "Quản lý chiến dịch",
        href: "/ad-channels",
        icon: <ListChecks size={sizeIcon} />,
        permission: "main.ad-channels",
      },
      {
        label: "Tạo quảng cáo",
        href: "/ads-creator",
        icon: <Megaphone size={sizeIcon} />,
        permission: "main.ads-creator",
      },
    ],
  },
  {
    label: "Liên lạc đa kênh",
    icon: <Mail size={sizeIcon} />,
    children: [
      {
        label: "Quản lý kênh chat",
        href: "/channels",
        icon: <Network size={sizeIcon} />,
        permission: "main.channels",
      },
      {
        label: "Tin nhắn trực tuyến",
        href: "/chat",
        icon: <MessageCircle size={sizeIcon} />,
        permission: "main.chat",
      },
      {
        label: "Nhóm chat đa kênh",
        href: "/multi-chat",
        icon: <Send size={sizeIcon} />,
        permission: "main.multi-chat",
      },
    ],
  },
  {
    label: "Theo dõi hoạt động",
    icon: <FolderCog size={sizeIcon} />,
    children: [
      {
        label: "Lịch sử thao tác quảng cáo",
        href: "/ad-action-logs",
        icon: <History size={sizeIcon} />,
        permission: "admin.ad-action-logs",
      },
      {
        label: "Lịch sử tạo quảng cáo",
        href: "/ads-creator-batch",
        icon: <History size={sizeIcon} />,
        permission: "admin.ads-creator-batch",
      },
      {
        label: "Lịch sử xử lý",
        href: "/workflow-logs",
        icon: <Workflow size={sizeIcon} />,
        permission: "admin.workflow-logs",
      },
    ],
  },
]

/* === UTILS === */
const styles = {
  baseLink:
    "font-semibold text-[0.85rem] tracking-[-0.01em] flex items-center gap-3 p-1.5 rounded-sm transition-all duration-300",
  activeLink: "bg-primary-bg text-primary hover:bg-primary-bg hover:text-primary",
  inactiveLink: "text-gray-700 hover:text-primary hover:bg-slate-50",
  iconBase:
    "w-[28px] h-[28px] min-w-[28px] min-h-[28px] rounded-sm flex items-center justify-center transition-all duration-300",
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
      const filteredChildren = item.children
        ? filterByPermissions(item.children, permissions)
        : undefined

      const allowed =
        (item.permission && item.href && permissions.includes(item.permission)) ||
        (!item.href && filteredChildren && filteredChildren.length > 0)

      if (allowed || (filteredChildren && filteredChildren.length > 0)) {
        return { ...item, children: filteredChildren }
      }
      return null
    })
    .filter(Boolean) as MenuItem[]
}

// Flatten menu items for collapsed sidebar - show only child items
function flattenMenuItems(items: MenuItem[]): MenuItem[] {
  const result: MenuItem[] = []

  for (const item of items) {
    if (item.children && item.children.length > 0) {
      // Add all children items
      result.push(...item.children)
    } else if (item.href) {
      // Add standalone items (like Trang chủ, Trung tâm thông báo)
      result.push(item)
    }
  }

  return result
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

// Tooltip component for collapsed icons
const Tooltip = ({ children, label }: { children: ReactNode; label: string }) => {
  const [show, setShow] = useState(false)
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const ref = useRef<HTMLDivElement>(null)

  const handleMouseEnter = () => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect()
      setPosition({
        top: rect.top + rect.height / 2,
        left: rect.right + 8,
      })
    }
    setShow(true)
  }

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => setShow(false)}
    >
      {children}
      {show && (
        <div
          className="fixed z-[9999] pointer-events-none"
          style={{
            top: `${position.top}px`,
            left: `${position.left}px`,
            transform: "translateY(-50%)",
          }}
        >
          <div className="bg-gray-900 text-white text-xs px-2 py-1 rounded shadow-lg whitespace-nowrap">
            {label}
          </div>
        </div>
      )}
    </div>
  )
}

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
        transition: "height 300ms cubic-bezier(0.22,1,0.36,1)",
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
  const { sidebarCollapsed } = useTheme()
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

  // If collapsed, show flattened items with tooltips
  if (sidebarCollapsed) {
    const flattenedItems = flattenMenuItems(items)

    return (
      <div className="space-y-1">
        {flattenedItems.map((it) => {
          const isActive = isPathActive(pathname, it.href || "")

          return (
            <Tooltip key={itemKey(it)} label={it.label}>
              {it.href ? (
                <Link
                  href={it.href}
                  className={clsx(
                    "w-[40px] h-[40px] rounded-md flex items-center justify-center transition-all duration-300",
                    isActive
                      ? "bg-primary text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200",
                  )}
                >
                  {it.icon}
                </Link>
              ) : (
                <div
                  className={clsx(
                    "w-[40px] h-[40px] rounded-md flex items-center justify-center transition-all duration-300 cursor-default",
                    isActive ? "bg-primary text-white" : "bg-gray-100 text-gray-700",
                  )}
                >
                  {it.icon}
                </div>
              )}
            </Tooltip>
          )
        })}
      </div>
    )
  }

  // Normal expanded mode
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
                  <span className="leading-none truncate">{it.label}</span>
                </Link>
              ) : (
                <div className={clsx(linkClass, "cursor-default")}>
                  {isChild ? (
                    <Bullet active={isActive} />
                  ) : (
                    <span className={iconClass}>{it.icon}</span>
                  )}
                  <span className="leading-none truncate">{it.label}</span>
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
