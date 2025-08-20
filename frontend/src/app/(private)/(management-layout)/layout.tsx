'use client'

import HeaderSectionPage from '@/components/common/HeaderSectionPage'
import MessageToast from '@/components/common/MessageToast'
import {
  ManagementLayoutProvider,
  useManagementLayoutState,
} from '@/context/ManagementLayoutContext'

export default function ManagementLayout({ children }: { children: React.ReactNode }) {
  return (
    <ManagementLayoutProvider>
      <Layout>{children}</Layout>
    </ManagementLayoutProvider>
  )
}

function Layout({ children }: { children: React.ReactNode }) {
  const { headerSectionPage } = useManagementLayoutState()

  return (
    <>
      <div className="border-b border-b-line fixed z-[50] left-[var(--sidebar-width)] right-0">
        <HeaderSectionPage {...headerSectionPage} />
      </div>
      <div className="lg:pt-[86px] pt-[140px] w-full">
        <MessageToast />
        {children}
      </div>
    </>
  )
}
