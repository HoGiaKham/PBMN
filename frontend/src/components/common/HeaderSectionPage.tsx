import clsx from "clsx"
import { LuChevronRight as ChevronRight } from "react-icons/lu"
import { useRouter } from "next/navigation"
import type { Route } from "next"
import { type JSX, memo, type ReactNode } from "react"
import Button from "./button/Button"
import LinkButton from "./button/LinkButton"

// ==================== Interface Definitions ====================
export interface HeaderAction {
  label?: string
  onClick?: () => void | Promise<void>
  icon?: ReactNode
  href?: Route
  variant?: "primary" | "secondary" | "danger" | "success" | "outline"
  disabled?: boolean
  type?: "button" | "submit" | "reset"
}

export interface HeaderSectionPageProps {
  icon?: ReactNode
  title?: string
  subTitle?: string
  children?: ReactNode
  showBackButton?: boolean
  labels?: string[]
  actions?: HeaderAction[]
}

// ==================== HeaderIcon ====================
const HeaderIcon = memo(({ icon }: { icon?: ReactNode }) => {
  if (!icon) return null
  return (
    <div className="w-[45px] h-[45px] flex items-center justify-center bg-white rounded-df border border-line">
      {icon}
    </div>
  )
})
HeaderIcon.displayName = "HeaderIcon"

// ==================== HeaderTitle ====================
const HeaderTitle = memo(({ title }: { title?: string }) => {
  if (!title) return null
  return <h1 className="text-[1rem] font-semibold leading-none mt-1 mb-1 text-primary">{title}</h1>
})
HeaderTitle.displayName = "HeaderTitle"

// ==================== HeaderBreadcrumbs ====================
const HeaderBreadcrumbs = memo(
  ({
    subTitle,
    labels,
    showBackButton,
  }: Pick<HeaderSectionPageProps, "subTitle" | "labels" | "showBackButton">) => {
    const router = useRouter()

    return (
      <div className="flex items-center gap-2">
        {showBackButton ? (
          <button
            onClick={() => router.back()}
            className="hover:text-primary transition-colors font-semibold text-slate-600"
          >
            {subTitle}
          </button>
        ) : (
          <p className="text-[0.8rem] text-slate-600 font-semibold">{subTitle}</p>
        )}
        {labels?.map((label, index) => (
          <div key={index} className="flex items-center gap-2">
            <ChevronRight className="w-[19px] text-gray-500" />
            <p className="text-gray-500 font-medium">{label}</p>
          </div>
        ))}
      </div>
    )
  },
)
HeaderBreadcrumbs.displayName = "HeaderBreadcrumbs"

// ==================== HeaderActions ====================
const HeaderActions = memo(({ actions }: { actions?: HeaderAction[] }) => {
  if (!actions?.length) return null

  return (
    <div className="flex items-center gap-2 justify-end">
      {actions.map((action, index) =>
        action.href ? (
          <LinkButton
            key={index}
            href={action.href as Route}
            variant={action.variant || "primary"}
            type={action.type || "button"}
            className={clsx(action?.icon ? "btn-icon" : "")}
          >
            {action.icon}
            <span>{action.label}</span>
          </LinkButton>
        ) : action.type === "reset" ? (
          <button
            key={index}
            tabIndex={-1}
            type={action.type || "button"}
            className={`
              w-[36px] h-[36px] flex items-center justify-center rounded-sm
              bg-white border border-slate-300
              hover:bg-slate-100
              disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed
              transition-colors
            `}
            disabled={action.disabled}
            onClick={action.onClick}
          >
            <span className="transition-transform group-hover:scale-110">{action.icon}</span>
          </button>
        ) : (
          <Button
            key={index}
            onClick={action.onClick}
            disabled={action.disabled}
            variant={action.variant || "primary"}
            type={action.type || "button"}
            className={clsx(action?.icon ? "btn-icon" : "")}
          >
            {action.icon}
            <span>{action.label}</span>
          </Button>
        ),
      )}
    </div>
  )
})
HeaderActions.displayName = "HeaderActions"

// ==================== Main Component ====================
function HeaderSectionPageInner({
  icon,
  title,
  subTitle,
  showBackButton,
  labels,
  actions,
}: HeaderSectionPageProps): JSX.Element {
  return (
    <div className="h-[var(--header-section-height)] bg-slate-50 px-content py-2 flex flex-wrap gap-4 max-w-full justify-between items-center">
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

const HeaderSectionPage = memo(HeaderSectionPageInner)
HeaderSectionPage.displayName = "HeaderSectionPage"

export default HeaderSectionPage
