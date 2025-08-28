import Link from "next/link"
import { usePathname } from "next/navigation"
import { ReactNode } from "react"

export type MenuItem = {
  label: string
  href: string
  icon?: ReactNode
  permission: string
}

type SidebarMenuProps = {
  items: MenuItem[]
}

const styles = {
  baseLink:
    "group font-semibold text-[0.925rem] flex items-center gap-3 px-1.5 py-1.5 rounded-df transition-all",
  activeLink: "bg-primary-bg text-primary",
  inactiveLink: "text-gray-700 hover:text-primary",
  iconBase: "w-[35px] h-[35px] flex items-center justify-center rounded-df transition-all",
  iconActive: "bg-primary text-white",
  iconInactive: "bg-gray-100 text-gray-600 group-hover:text-primary",
}

export default function SidebarMenu({ items }: SidebarMenuProps) {
  const pathname = usePathname()

  return (
    <nav className="space-y-1">
      {items.map((item) => {
        const isActive = pathname.startsWith(item.href)

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`${styles.baseLink} ${isActive ? styles.activeLink : styles.inactiveLink}`}
          >
            <span
              className={`${styles.iconBase} ${isActive ? styles.iconActive : styles.iconInactive}`}
            >
              {item.icon}
            </span>
            <span className="leading-none">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}
