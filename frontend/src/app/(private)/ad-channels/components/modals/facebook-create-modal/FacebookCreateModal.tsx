import { CreateFacebookCampaignDto } from '@/features/marketing/facebook-campaign/dto'
import { CampaignStatus } from '@/features/marketing/facebook-campaign/types'
import clsx from 'clsx'
import { HandCoins, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAdChannels } from '../../../provider.ad-channels'
import { CampaignObjective } from '@/features/facebook/types'

interface FacebookCreateModalProps {
  isOpen: boolean
  setIsOpen: (open: boolean) => void
}

export default function FacebookCreateModal({ isOpen, setIsOpen }: FacebookCreateModalProps) {
  const { selectedAccountId, accounts } = useAdChannels()
  const [selectedTab, setSelectedTab] = useState<'campaign' | 'adset' | 'ad'>('campaign')
  const [campaign, setCampaign] = useState<CreateFacebookCampaignDto | null>(
    useMemo(() => {
      const account = accounts?.find((acc) => acc.id === selectedAccountId)
      if (!account?.providerAccountId) return null
      return {
        internalAccountId: selectedAccountId,
        accountId: account?.providerAccountId,
        name: 'Campaign A',
        objective: CampaignObjective.OUTCOME_SALES,
        status: CampaignStatus.PAUSED,
      }
    }, [selectedAccountId, accounts]),
  )

  useEffect(() => {
    if (!isOpen) return
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = original
    }
  }, [isOpen])

  const handleClose = useCallback(() => {
    setIsOpen(false)
  }, [setIsOpen])

  return (
    <>
      <div
        className={clsx(
          'fixed inset-0 bg-black/60 transition-opacity duration-500 z-[1000]',
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none',
        )}
        onClick={handleClose}
      />
      <div
        className={clsx(
          'max-w-[1000px] min-w-[1000px] fixed top-0 right-0 flex gap-0 h-full z-[1001] transform transition-transform duration-700 ease-in-out',
          isOpen ? 'translate-x-0' : 'translate-x-full',
        )}
      >
        <div className="p-2 bg-[#1C2B33] border-r border-line flex flex-col gap-2">
          <button
            type="button"
            onClick={handleClose}
            className={clsx(
              'w-[42px] h-[38px] flex items-center justify-center rounded transition-all duration-300 bg-[#D10000] text-white hover:bg-[#B30000]',
            )}
          >
            <X size={21} />
          </button>
          <button
            type="button"
            className={clsx(
              'w-[42px] h-[38px] flex items-center justify-center rounded transition-all duration-300 bg-[#344854] text-white',
            )}
          >
            <HandCoins size={20} />
          </button>
        </div>
        <div className="flex-1 bg-white shadow-lg overflow-y-auto h-full overflow-x-hidden custom-scrollbar">
          {/* <div className="flex h-full">
						<aside className='w-[250px] border-r border-line h-full'>
							<div className="text-[0.9rem]">
								<button
									type='button'
									className='px-4 py-2 bg-primary-bg w-full text-left'
									onClick={() => setSelectedTab('campaign')}
								>
									Chiến dịch mới
								</button>
								<button
									type='button'
									className='px-4 py-2 bg-primary-bg w-full text-left'
									onClick={() => setSelectedTab('adset')}
								>
									<p className='ml-6'>
										Nhóm quảng cáo mới
									</p>
								</button>
								<button
									type='button'
									className='px-4 py-2 bg-primary-bg w-full text-left'
									onClick={() => setSelectedTab('ad')}
								>
									<p className='ml-12'>
										Quảng cáo mới
									</p>
								</button>
							</div>
						</aside>
						<div className="flex-1">
							{selectedTab === 'campaign' &&
								<FacebookCreateCampaign
									campaign={campaign}
									setCampaign={setCampaign}
								/>
							}
						</div>
					</div> */}
        </div>
      </div>
    </>
  )
}
