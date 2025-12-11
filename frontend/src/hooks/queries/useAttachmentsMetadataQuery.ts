import { useQuery } from "@tanstack/react-query"
import { getAttachmentsMetadata } from "@/features/facebook/services/facebook-attachments.service"
import type { NormalizedAttachment } from "@/features/conversation/dtos"

export const ATTACHMENTS_METADATA_KEY = "attachments-metadata"

/**
 * Hook để lấy metadata của attachments theo message ID với cache
 *
 * @param messageId - Facebook message ID (string)
 * @param accessToken - Page Access Token
 * @returns Query result với metadata của attachments
 */
export function useAttachmentsMetadataQuery(messageId: string | undefined, accessToken?: string) {
  return useQuery<NormalizedAttachment[]>({
    queryKey: [ATTACHMENTS_METADATA_KEY, messageId, accessToken],
    queryFn: () => {
      if (!messageId) {
        throw new Error("messageId is required")
      }
      if (!accessToken) {
        throw new Error("accessToken is required")
      }
      return getAttachmentsMetadata(messageId, accessToken)
    },
    enabled: !!messageId && !!accessToken,
    staleTime: 5 * 60 * 1000, // Cache 5 phút
    gcTime: 10 * 60 * 1000, // Giữ trong cache 10 phút
  })
}
