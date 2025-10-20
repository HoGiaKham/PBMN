import { getMyQuickReplyTemplates, getQuickReplyTemplates } from "@/features/conversation-quick-reply-template";
import { queryClientParams } from "@/lib/server";
import { useQuery } from "@tanstack/react-query";

export const useQuickReplyTemplatesQuery = (page: number = 1, limit: number = 20) => {
  return useQuery({
    queryKey: ["quick-reply-templates", page, limit],
    queryFn: () => getQuickReplyTemplates(page, limit),
    ...queryClientParams,
  });
};

export const useMyQuickReplyTemplatesQuery = () => {
  return useQuery({
    queryKey: ["my-quick-reply-templates"],
    queryFn: getMyQuickReplyTemplates,
    ...queryClientParams
  });
};
