'use client'

import { useEffect, useState } from 'react'

import { FacebookAdImage, FacebookResponse, FacebookVideo } from '@/features/facebook/types'
import {
  getImages,
  getVideos,
  uploadAsset,
} from '@/features/marketing/facebook-asset/services/facebook-asset.service'
import { FacebookImagesList } from './FacebookImagesList'
import { FacebookVideosList } from './FacebookVideosList'
import { useAdChannels } from '@/app/(private)/ad-channels/provider.ad-channels'
import LocalFileUploader from './LocalFileUploader'
import { useQuickAds } from '../quick-ads.context' // ⚠️ điều chỉnh path nếu khác
import { QuickAdsDto } from '@/features/marketing/facebook-ad/dto'

type SelectedAsset =
  | { kind: 'image'; url: string; id?: string; filename?: string }
  | { kind: 'video'; url: string; id?: string; filename?: string }

// URL test local — thay bằng link của bạn, hoặc set env NEXT_PUBLIC_LOCAL_TEST_ASSET_URL
const LOCAL_TEST_ASSET_URL =
  'https://ads.phanbonmiennam.net/api/api/files/1755853555754-278636107.pdf'

export default function FacebookCreateContent() {
  const ctx = useQuickAds()

  if (!ctx.form) return null

  return <FacebookCreateContentInner form={ctx.form} />
}

type InnerProps = {
  form: QuickAdsDto
}

function FacebookCreateContentInner({ form }: InnerProps) {
  const { patch, selectedPage } = useQuickAds()
  const { selectedAccountId: internalAccountId, selectedProviderChannelId: accountId } =
    useAdChannels()

  const [message, setMessage] = useState('')
  const [fbImages, setFbImages] = useState<FacebookAdImage[]>([])
  const [fbVideos, setFbVideos] = useState<FacebookVideo[]>([])
  const [loadingFb, setLoadingFb] = useState(false)
  const [selected, setSelected] = useState<SelectedAsset | null>(null)

  // Load từ Facebook
  const handleLoadFromFacebook = async () => {
    if (!internalAccountId || !accountId) {
      setMessage('Thiếu internalAccountId/accountId.')
      return
    }
    setLoadingFb(true)
    setMessage('')
    setFbImages([])
    setFbVideos([])
    setSelected(null)

    try {
      const [imgRes, vidRes]: [FacebookResponse<FacebookAdImage>, FacebookResponse<FacebookVideo>] =
        await Promise.all([
          getImages({
            internalAccountId,
            accountId,
            fields: ['hash', 'url', 'url_128', 'width', 'height', 'created_time'],
            limit: 50,
          }),
          getVideos({
            internalAccountId,
            accountId,
            fields: ['id', 'title', 'picture', 'source', 'created_time', 'length'],
            limit: 50,
          }),
        ])

      setFbImages(imgRes?.data ?? [])
      setFbVideos(vidRes?.data ?? [])
      if ((imgRes?.data?.length ?? 0) === 0 && (vidRes?.data?.length ?? 0) === 0) {
        setMessage('Không có asset nào từ Facebook hoặc thiếu quyền truy cập.')
      }
    } catch (err: any) {
      setMessage(err?.message || 'Không thể tải tài nguyên từ Facebook.')
    } finally {
      setLoadingFb(false)
    }
  }

  useEffect(() => {
    if (internalAccountId && accountId) handleLoadFromFacebook()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [internalAccountId, accountId])

  const handleUploadAsset = async (res: any) => {
    // 1) kiểm tra payload upload nội bộ
    if (!res?.url) throw new Error('Thiếu URL từ upload nội bộ')
    if (!internalAccountId || !accountId)
      throw new Error('Thiếu internalAccountId/accountId để upload Facebook')

    const kind: 'image' | 'video' = res.mimeType?.startsWith('video/')
      ? 'video'
      : res.mimeType?.startsWith('image/')
        ? 'image'
        : 'image'

    // 2) Đẩy lên Facebook bằng URL vừa upload -> thêm asset
    await uploadAsset({
      internalAccountId,
      accountId,
      url: LOCAL_TEST_ASSET_URL || res.url,
      kind,
    })

    // 3) Reload lại danh sách để phản ánh asset mới
    await handleLoadFromFacebook()
  }

  // Khi người dùng chọn item từ list (image/video) -> gán vào objectStorySpec (ghi đè URL test nếu cần)
  useEffect(() => {
    if (!selected) return
    patch({
      adCreativeObjectStorySpec: {
        asset_url: selected.url,
        asset_id: selected.id,
        kind: selected.kind,
      } as any,
    })
  }, [selected, patch])

  const onSelectImage = (url?: string, id?: string, filename?: string) => {
    setSelected(url ? { kind: 'image', url, id, filename } : null)
    if (!url) return

    const pageId =
      selectedPage?.channel.providerId ??
      form?.adsetPromotedObject?.page_id ??
      form?.adCreativeObjectStorySpec?.page_id

    patch({
      adCreativeObjectStorySpec: {
        page_id: pageId,
        // Giữ nguyên video_data hiện có (nếu trước đó đã chọn video_id),
        // rồi gắn thumbnail từ ảnh vừa chọn
        video_data: {
          ...(form?.adCreativeObjectStorySpec as any)?.video_data,
          ...(id ? { image_hash: id } : { image_url: url }),
        } as any, // dùng any để không bị TS bắt buộc video_id ngay tại đây
      },
    })
  }
  const onSelectVideo = (url?: string, id?: string, filename?: string) => {
    setSelected(url ? { kind: 'video', url, id, filename } : null)
    if (!id) return

    const pageId =
      selectedPage?.channel.providerId ??
      form?.adsetPromotedObject?.page_id ??
      form?.adCreativeObjectStorySpec?.page_id

    patch({
      adCreativeObjectStorySpec: {
        page_id: pageId,
        video_data: {
          video_id: id, // ID video FB
          title: filename || form?.adName,
          message: form?.adMessage,
          // giữ thumbnail đang có (nếu trước đó đã chọn từ Images List)
          image_url: (form?.adCreativeObjectStorySpec as any)?.video_data?.image_url,
          image_hash: (form?.adCreativeObjectStorySpec as any)?.video_data?.image_hash,
        },
      },
    })
  }

  return (
    <div className="space-y-4">
      <LocalFileUploader
        uploadUrl="/upload"
        accept="image/*,video/*"
        onUploaded={handleUploadAsset}
      />

      {/* Message & Loading */}
      {message && <div className="text-sm text-gray-600">{message}</div>}
      {loadingFb && <div className="text-sm text-gray-600">Đang tải asset từ Facebook...</div>}

      {/* Images List */}
      <FacebookImagesList
        images={fbImages}
        selectedUrl={selected?.kind === 'image' ? selected.url : undefined}
        onSelect={onSelectImage}
      />

      {/* Videos List */}
      <FacebookVideosList
        videos={fbVideos}
        selectedUrl={selected?.kind === 'video' ? selected.url : undefined}
        onSelect={onSelectVideo}
      />
    </div>
  )
}
