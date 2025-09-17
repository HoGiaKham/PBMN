import { ChevronRight } from "lucide-react"
import { useRouter } from "next/navigation"
import { JSX, memo, ReactNode } from "react"
import Button from "./button/Button"
import LinkButton from "./button/LinkButton"
import clsx from "clsx"

// ==================== Interface Definitions ====================
export interface HeaderAction {
  label: string
  onClick?: () => void | Promise<void>
  icon?: ReactNode
  href?: string
  // className?: string
  variant?: "primary" | "secondary"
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
            href={action.href}
            variant={action.variant || "primary"}
            type={action.type || "button"}
            className={clsx(action?.icon ? "flex pl-2.5 pr-4 gap-2" : "")}
          >
            {action.icon}
            <span>{action.label}</span>
          </LinkButton>
        ) : (
          <Button
            key={index}
            onClick={action.onClick}
            disabled={action.disabled}
            variant={action.variant || "primary"}
            type={action.type || "button"}
            className={clsx(action?.icon ? "pl-2.5 pr-4 gap-2" : "")}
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
    <div className="h-[70px] bg-slate-50 px-content py-2 flex flex-wrap gap-4 max-w-full justify-between items-center">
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
