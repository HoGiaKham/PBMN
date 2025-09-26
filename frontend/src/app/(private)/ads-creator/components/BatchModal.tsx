"use client"

import Modal from "@/components/common/modal/Modal"
import React from "react"
import BatchDetail from "../../(management-layout)/ads-creator-batch/components/BatchDetail"
import { useAdBatchQuery } from "@/hooks/queries/useAdsCreatorQuery"

type BatchToastProps = {
  batchId?: number
  onClose: () => void
}

export const BatchModal: React.FC<BatchToastProps> = ({ batchId, onClose }) => {
  const {
    data: batchDetail,
    isLoading: loadingDetail,
    refetch: refetchDetail,
    isRefetching: isRefetchingDetail,
  } = useAdBatchQuery(batchId)

  return (
    <Modal isOpen={!!batchId} onClose={onClose} title={`Phiên tạo quảng cáo #${batchDetail?.id}`}>
      <BatchDetail
        batch={batchDetail}
        refetch={refetchDetail}
        loading={loadingDetail || isRefetchingDetail}
      />
    </Modal>
  )
}
