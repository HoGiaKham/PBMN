"use client"

import { memo, type ReactNode, type ComponentProps } from "react"
import { useRouter } from "next/navigation"
import { LuChevronRight as ChevronRight } from "react-icons/lu"
import clsx from "clsx"
import type { Route } from "next"
import Button from "./button/Button"
import LinkButton from "./button/LinkButton"
type ButtonVariant = ComponentProps<typeof Button>["variant"]
type ButtonType = ComponentProps<typeof Button>["type"]

export interface HeaderAction {
  label?: string
  onClick?: () => void | Promise<void>
  icon?: ReactNode
  href?: Route
  variant?: ButtonVariant
  disabled?: boolean
  type?: ButtonType
  className?: string 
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
    <div className="w-[45px] h-[45px] flex items-center justify-center bg-white rounded-df border border-line shadow-sm">
      {icon}
    </div>
  )
})
HeaderIcon.displayName = "HeaderIcon"

const HeaderTitle = memo(({ title }: { title?: string }) => {
  if (!title) return null
  return <h1 className="text-[1rem] font-bold leading-none mt-1 mb-1 text-primary tracking-tight">{title}</h1>
})
HeaderTitle.displayName = "HeaderTitle"

type HeaderBreadcrumbsProps = Pick<PageHeaderProps, "subTitle" | "labels" | "showBackButton">

const HeaderBreadcrumbs = memo(({ subTitle, labels, showBackButton }: HeaderBreadcrumbsProps) => {
  const router = useRouter()
  return (
    <div className="flex items-center gap-2 text-[0.8rem]">
      {showBackButton ? (
        <button 
          onClick={() => router.back()} 
          className="hover:text-primary hover:underline transition-all font-semibold text-slate-600 flex items-center"
        >
          {subTitle}
        </button>
      ) : (
        <p className="text-slate-600 font-semibold">{subTitle}</p>
      )}
      
      {labels?.map((label, index) => (
        <div key={index} className="flex items-center gap-2 animate-in fade-in slide-in-from-left-1 duration-300">
          <ChevronRight className="w-[14px] text-gray-400" />
          <p className="text-gray-500 font-medium">{label}</p>
        </div>
      ))}
    </div>
  )
})
HeaderBreadcrumbs.displayName = "HeaderBreadcrumbs"

const HeaderActions = memo(({ actions }: { actions?: HeaderAction[] }) => {
  if (!actions?.length) return null

  return (
    <div className="flex items-center gap-3 justify-end">
      {actions.map((action, index) => {
        const isLink = !!action.href
        const btnClass = clsx(action.icon && !action.label ? "btn-icon aspect-square px-0" : "", action.className)

        if (isLink && action.href) {
          return (
            <LinkButton
              key={index}
              href={action.href}
              variant={action.variant || "primary"}
              className={btnClass}
            >
              <div className="flex items-center gap-2">
                {action.icon} <span>{action.label}</span>
              </div>
            </LinkButton>
          )
        }

        return (
          <Button
            key={index}
            onClick={action.onClick}
            variant={action.variant || "primary"}
            disabled={action.disabled}
            type={action.type || "button"}
            className={btnClass}
          >
            <div className="flex items-center gap-2">
              {action.icon} {action.label && <span>{action.label}</span>}
            </div>
          </Button>
        )
      })}
    </div>
  )
})
HeaderActions.displayName = "HeaderActions"

function PageHeader(props: PageHeaderProps) {
  return (
    <div className="h-[var(--header-section-height)] bg-slate-50 px-content py-2 flex flex-wrap gap-4 max-w-full justify-between items-center border-b border-line mb-4 sticky top-0 z-20 backdrop-blur-sm bg-slate-50/90">
      <div className="flex-1 min-w-max flex items-center space-x-3">
        <HeaderIcon icon={props.icon} />
        <div>
          <HeaderTitle title={props.title} />
          <HeaderBreadcrumbs 
            subTitle={props.subTitle} 
            labels={props.labels} 
            showBackButton={props.showBackButton} 
          />
        </div>
      </div>
      <HeaderActions actions={props.actions} />
    </div>
  )
}

export default memo(PageHeader)
