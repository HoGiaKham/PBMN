"use client"

import { memo, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { LuChevronRight as ChevronRight } from "react-icons/lu"
import clsx from "clsx"
import type { Route } from "next"
import Button from "./button/Button" 
import LinkButton from "./button/LinkButton"

export interface HeaderAction {
  label?: string
  onClick?: () => void | Promise<void>
  icon?: ReactNode
  href?: Route
  variant?: "primary" | "secondary" | "danger" | "success" | "outline"
  disabled?: boolean
  type?: "button" | "submit" | "reset"
}

export interface PageHeaderProps {
  icon?: ReactNode
  title: string
  subTitle?: string
  showBackButton?: boolean
  labels?: string[]
  actions?: HeaderAction[]
}

const HeaderIcon = memo(({ icon }: { icon?: ReactNode }) => {
  if (!icon) return null
  return (
    <div className="w-[45px] h-[45px] flex items-center justify-center bg-white rounded-df border border-line">
      {icon}
    </div>
  )
})

const HeaderTitle = memo(({ title }: { title?: string }) => {
  if (!title) return null
  return <h1 className="text-[1rem] font-semibold leading-none mt-1 mb-1 text-primary">{title}</h1>
})

const HeaderBreadcrumbs = memo(({ subTitle, labels, showBackButton }: any) => {
  const router = useRouter()
  return (
    <div className="flex items-center gap-2">
      {showBackButton ? (
        <button onClick={() => router.back()} className="hover:text-primary transition-colors font-semibold text-slate-600">
          {subTitle}
        </button>
      ) : (
        <p className="text-[0.8rem] text-slate-600 font-semibold">{subTitle}</p>
      )}
      {labels?.map((label: string, index: number) => (
        <div key={index} className="flex items-center gap-2">
          <ChevronRight className="w-[19px] text-gray-500" />
          <p className="text-gray-500 font-medium">{label}</p>
        </div>
      ))}
    </div>
  )
})

const HeaderActions = memo(({ actions }: { actions?: HeaderAction[] }) => {
  if (!actions?.length) return null
  return (
    <div className="flex items-center gap-2 justify-end">
      {actions.map((action, index) =>
        action.href ? (
          <LinkButton key={index} href={action.href} variant={action.variant || "primary"} className={clsx(action.icon ? "btn-icon" : "")}>
            {action.icon} <span>{action.label}</span>
          </LinkButton>
        ) : (
          <Button key={index} onClick={action.onClick} variant={action.variant || "primary"} disabled={action.disabled} className={clsx(action.icon ? "btn-icon" : "")}>
            {action.icon} {action.label && <span>{action.label}</span>}
          </Button>
        )
      )}
    </div>
  )
})

function PageHeader({ icon, title, subTitle, showBackButton, labels, actions }: PageHeaderProps) {
  return (
    <div className="h-[var(--header-section-height)] bg-slate-50 px-content py-2 flex flex-wrap gap-4 max-w-full justify-between items-center border-b border-line mb-4">
      <div className="flex-1 min-w-max flex items-center space-x-3">
        <HeaderIcon icon={icon} />
        <div>
          <HeaderTitle title={title} />
          <HeaderBreadcrumbs subTitle={subTitle} labels={labels} showBackButton={showBackButton} />
        </div>
      </div>
      <HeaderActions actions={actions} />
    </div>
  )
}

export default memo(PageHeader)