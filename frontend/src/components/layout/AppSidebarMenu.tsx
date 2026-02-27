"use client"

import { useTheme } from "@/context/ThemeContext"
import { useAuthStore } from "@/features/auth/stores/useAuthStore"
import { PERMISSIONS } from "@/lib/shared/permission.constants"
import clsx from "clsx"
import type { Route } from "next"
import Link from "next/link"
import { usePathname } from "next/navigation"
import type { ReactNode } from "react"
import { useEffect, useMemo, useRef, useState } from "react"
import { GrLineChart } from "react-icons/gr"
import {
  LuBell as Bell,
  LuBot as Bot,
  LuBriefcaseBusiness as BriefcaseBusiness,
  LuChevronDown as ChevronDown,
  LuDatabase as Database,
  LuFileStack as FileStack,
  LuFolderCog as FolderCog,
  LuHistory as History,
  LuHouse as House,
  LuListChecks as ListChecks,
  LuClipboardList,
  LuHeadphones,
  LuWarehouse,
  LuWorkflow,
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
  LuUndo2,
  LuFileInput,
  LuFileOutput,
} from "react-icons/lu"

const sizeIcon = 16

export type MenuItem = {
  label: string
  href?: Route
  icon?: ReactNode
  permission?: string
  children?: MenuItem[]
}

export const menuItems: MenuItem[] = [
  {
    label: "Trang chủ",
    href: "/home",
    icon: <House size={sizeIcon} />,
    permission: PERMISSIONS.MAIN_DASHBOARD,
  },
  {
    label: "Trung tâm thông báo",
    href: "/notification",
    icon: <Bell size={sizeIcon} />,
    permission: PERMISSIONS.MAIN_NOTIFICATION,
  },
  {
    label: "Báo cáo",
    icon: <GrLineChart size={sizeIcon} />,
    children: [
      {
        label: "Báo cáo chi phí quảng cáo",
        href: "/report/ad-spend",
        icon: <GrLineChart size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_REPORT_AD_SPEND,
      },
      {
        label: "Báo cáo đơn hàng",
        href: "/report/order",
        icon: <GrLineChart size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_REPORT_ORDER,
      },
      {
        label: "Báo cáo doanh số Sale",
        href: "/report/telesales-task/dashboard",
        icon: <GrLineChart size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_REPORT_TELESALES_TASK,
      },
      {
        label: "Báo cáo doanh số Digital",
        href: "/report/telesales-task/marketing",
        icon: <GrLineChart size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_REPORT_TELESALES_TASK_MARKETING,
      },
      {
        label: "Báo cáo tin nhắn",
        href: "/report/user-chat-statistic",
        icon: <GrLineChart size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_REPORT_USER_CHAT_STATISTIC,
      },
      {
        label: "Báo cáo tác nghiệp Sale",
        href: "/report/telesales-task/assignment",
        icon: <GrLineChart size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_REPORT_TELESALES_TASK_SALE,
      },
    ],
  },
  {
    label: "Quản trị hệ thống",
    icon: <MonitorCog size={sizeIcon} />,
    children: [
      {
        label: "Cấu hình hệ thống",
        href: "/system",
        icon: <Settings size={sizeIcon} />,
        permission: PERMISSIONS.ADMIN_SYSTEM,
      },
      {
        label: "Quản lý vai trò & quyền",
        href: "/roles",
        icon: <ShieldCheck size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_SYSTEM_ROLE,
      },
      {
        label: "Quản lý người dùng",
        href: "/users",
        icon: <Users size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_SYSTEM_USER,
      },
      {
        label: "Quản lý nhóm người dùng",
        href: "/user-groups",
        icon: <Users size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_SYSTEM_USER_GROUP,
      },
    ],
  },
  {
    label: "Thiết lập danh mục",
    icon: <FolderCog size={sizeIcon} />,
    children: [
      {
        label: "Quản lý nhân viên",
        href: "/employee",
        icon: <Users size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_AUTOMATION,
      },
      {
        label: "Quản lý cấu hình hoa hồng",
        href: "/employee-flow-commission",
        icon: <Users size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_AUTOMATION,
      },
      {
        label: "Quản lý địa chỉ",
        href: "/addresses",
        icon: <Bot size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_AUTOMATION,
      },
      {
        label: "Cài đặt tự động hóa",
        href: "/automation",
        icon: <Bot size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_AUTOMATION,
      },
      {
        label: "Thông số quảng cáo",
        href: "/table-config",
        icon: <Table size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_MARKETING_ADS_METRIC,
      },
      {
        label: "Cài đặt tin nhắn mẫu",
        href: "/page-welcome-message",
        icon: <MessageCircle size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_MARKETING_PAGE_WELCOME_MESSAGE,
      },
      {
        label: "Cài đặt mẫu chiến dịch",
        href: "/template-campaign",
        icon: <FileStack size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_MARKETING_TEMPLATE_CAMPAIGN,
      },
      {
        label: "Quản lý file phương tiện",
        href: "/my-collection",
        icon: <FolderCog size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_MEDIA,
      },
      {
        label: "Quản lý blacklist",
        href: "/blacklist",
        icon: <FolderCog size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_BLACKLIST,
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
        permission: PERMISSIONS.MAIN_ACCOUNT,
      },
      {
        label: "Quản lý nguồn dữ liệu",
        href: "/data-source",
        icon: <Database size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_TELESALE_FLOW_DATA,
      },
      {
        label: "Quản lý chiến dịch",
        href: "/ad-channels",
        icon: <ListChecks size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_MARKETING_AD_CHANNELS,
      },
      {
        label: "Tạo quảng cáo",
        href: "/ads-creator",
        icon: <Megaphone size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_MARKETING_ADS_CREATOR,
      },
    ],
  },
  {
    label: "Telesale",
    icon: <LuHeadphones size={sizeIcon} />,
    children: [
      {
        label: "Tác nghiệp Telesale",
        href: "/telesale",
        icon: <LuHeadphones size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_TELESALE_TASK,
      },
      {
        label: "Tác nghiệp Marketing",
        href: "/telesale-marketing",
        icon: <LuHeadphones size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_TELESALE_TASK_MARKETING,
      },
      {
        label: "Quy trình tác nghiệp",
        href: "/telesale-workflow",
        icon: <LuHeadphones size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_TELESALE_WORKFLOW,
      },
      {
        label: "Nhân viên Telesale",
        href: "/lead-flow-users",
        icon: <LuHeadphones size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_TELESALE_USER,
      },
    ],
  },
  {
    label: "Kế toán",
    icon: <LuClipboardList size={sizeIcon} />,
    children: [
      {
        label: "Cài đặt tài khoản",
        href: "/accounting-flow",
        icon: <LuWorkflow size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_ACCOUNTING,
      },
      {
        label: "Xuất hóa đơn VAT",
        href: "/accounting-orders",
        icon: <LuWorkflow size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_ACCOUNTING_ORDERS,
      },
      {
        label: "Báo cáo kế toán",
        href: "/accounting-report",
        icon: <LuWorkflow size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_ACCOUNTING_REPORT,
      },
    ],
  },
  {
    label: "Quản lý kho",
    icon: <LuWarehouse size={sizeIcon} />,
    children: [
      {
        label: "Quản lý đơn hàng",
        href: "/orders",
        icon: <History size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_ORDER_LIST,
      },
      {
        label: "Quản lý kho",
        href: "/inventory",
        icon: <LuWarehouse size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_PRODUCT_LIST,
      },
      {
        label: "Quản lý đơn hoàn",
        href: "/return-orders",
        icon: <LuUndo2 size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_RETURN_ORDER,
      },
      {
        label: "Danh mục loại sản phẩm",
        href: "/product-categories",
        icon: <LuWarehouse size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_PRODUCT_CATEGORY,
      },
      {
        label: "Danh mục sản phẩm",
        href: "/products",
        icon: <LuWarehouse size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_PRODUCT_LIST,
      },
      {
        label: "Quản lý khách hàng",
        href: "/customers",
        icon: <History size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_CUSTOMER_LIST,
      },
      {
      label: "Phiếu nhập kho",
      href: "/stock-entries",
      icon: <LuFileInput size={sizeIcon} />,
      permission: PERMISSIONS.MAIN_ORDER_LIST, 
      },
      {
        label: "Phiếu xuất kho",
        href: "/stock-issues",
        icon: <LuFileOutput size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_ORDER_LIST,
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
        permission: PERMISSIONS.MAIN_MESSAGING_CHANNELS,
      },
      {
        label: "Tin nhắn trực tuyến",
        href: "/chat",
        icon: <MessageCircle size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_MESSAGING_CHAT,
      },
      {
        label: "Nhóm chat đa kênh",
        href: "/multi-chat",
        icon: <Send size={sizeIcon} />,
        permission: PERMISSIONS.MAIN_MESSAGING_MULTI_CHAT,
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
        permission: PERMISSIONS.ADMIN_LOG_AD_ACTION,
      },
      {
        label: "Lịch sử tạo quảng cáo",
        href: "/ads-creator-batch",
        icon: <History size={sizeIcon} />,
        permission: PERMISSIONS.ADMIN_LOG_ADS_CREATOR_BATCH,
      },
      {
        label: "Lịch sử xử lý",
        href: "/workflow-logs",
        icon: <Workflow size={sizeIcon} />,
        permission: PERMISSIONS.ADMIN_LOG_WORKFLOW,
      },
    ],
  },
]

/* === UTILS === */
const styles = {
  baseLink:
    "font-semibold text-[0.8rem] tracking-[-0.015em] flex items-center gap-3 p-1.5 rounded-sm transition-all duration-300",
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

// Collapsed menu dropdown component
function CollapsedMenuDropdown({ item, pathname }: { item: MenuItem; pathname: string }) {
  const [show, setShow] = useState(false)
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const ref = useRef<HTMLDivElement>(null)

  const handleMouseEnter = () => {
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect()
      setPosition({
        top: rect.top,
        left: rect.right,
      })
    }
    setShow(true)
  }

  const isActive = isTreeActive(pathname, item)

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => setShow(false)}
    >
      {/* Icon Button */}
      <div
        className={clsx(
          "w-[40px] h-[40px] rounded-md flex items-center justify-center transition-all duration-300 cursor-pointer",
          isActive ? "bg-primary text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200",
        )}
      >
        {item.icon}
      </div>

      {/* Dropdown Menu with padding to bridge the gap */}
      {show && item.children && (
        <div
          className="fixed z-[9999] pl-2"
          style={{
            top: `${position.top}px`,
            left: `${position.left}px`,
          }}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={() => setShow(false)}
        >
          <div className="min-w-[220px] bg-white border border-line rounded-md shadow-lg">
            {/* Header */}
            <div className="px-3 py-2.5 border-b border-line bg-slate-50">
              <p className="text-[0.775rem] font-semibold text-slate-900 truncate">{item.label}</p>
            </div>

            {/* Menu Items */}
            <div className="py-1 max-h-[400px] overflow-y-auto custom-scrollbar">
              {item.children.map((child) => {
                const childActive = isPathActive(pathname, child.href || "")
                return (
                  <div key={itemKey(child)}>
                    {child.href ? (
                      <Link
                        href={child.href as Route}
                        prefetch={false}
                        className={clsx(
                          "flex items-center gap-3 px-3 py-3 text-[0.8rem] font-semibold tracking-tight transition-colors duration-200",
                          childActive
                            ? "bg-primary-bg text-primary"
                            : "text-gray-700 hover:bg-slate-50 hover:text-primary",
                        )}
                      >
                        <span className="shrink-0">{child.icon}</span>
                        <span className="truncate">{child.label}</span>
                      </Link>
                    ) : (
                      <div
                        className={clsx(
                          "flex items-center gap-3 px-3 py-3 text-[0.8rem] font-semibold cursor-default",
                          childActive ? "bg-primary-bg text-primary" : "text-gray-700",
                        )}
                      >
                        <span className="shrink-0">{child.icon}</span>
                        <span className="truncate">{child.label}</span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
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
  const { sidebarCollapsed, sidebarMobileOpen, closeSidebar } = useTheme()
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

  // If collapsed, show parent icons with hover dropdown
  if (sidebarCollapsed) {
    return (
      <div className="space-y-1">
        {items.map((it) => {
          const hasChildren = !!it.children?.length

          // If parent has children, show dropdown on hover
          if (hasChildren) {
            return <CollapsedMenuDropdown key={itemKey(it)} item={it} pathname={pathname} />
          }

          // Standalone item (like Trang chủ, Trung tâm thông báo)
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
                  prefetch={false}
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
                <Link
                  href={it.href}
                  prefetch={false}
                  className={linkClass}
                  onClick={() => sidebarMobileOpen && closeSidebar()}
                >
                  {isChild ? (
                    <Bullet active={isActive} />
                  ) : (
                    <span className={iconClass}>{it.icon}</span>
                  )}
                  <span className="truncate">{it.label}</span>
                </Link>
              ) : (
                <div className={clsx(linkClass, "cursor-default")}>
                  {isChild ? (
                    <Bullet active={isActive} />
                  ) : (
                    <span className={iconClass}>{it.icon}</span>
                  )}
                  <span className="truncate">{it.label}</span>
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
                <span className="truncate">{it.label}</span>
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
