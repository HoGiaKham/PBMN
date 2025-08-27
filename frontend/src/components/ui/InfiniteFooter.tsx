'use client'

import React from 'react'

const nf = new Intl.NumberFormat()

type Props = {
  isFetchingNextPage: boolean
  hasNextPage: boolean
  canFetchNextPage: boolean
  total: number
}

function InfiniteFooterBase({ isFetchingNextPage, hasNextPage, canFetchNextPage, total }: Props) {
  const text = isFetchingNextPage
    ? 'Loading more...'
    : hasNextPage && canFetchNextPage
      ? 'Scroll to load more'
      : `Total ${nf.format(total)} rows`

  return (
    <div className="border-t border-line bg-slate-100 px-3 py-2 text-left text-xs rounded-b text-gray-500 font-medium">
      {text}
    </div>
  )
}

export default React.memo(
  InfiniteFooterBase,
  (a, b) =>
    a.isFetchingNextPage === b.isFetchingNextPage &&
    a.hasNextPage === b.hasNextPage &&
    a.canFetchNextPage === b.canFetchNextPage &&
    a.total === b.total,
)
