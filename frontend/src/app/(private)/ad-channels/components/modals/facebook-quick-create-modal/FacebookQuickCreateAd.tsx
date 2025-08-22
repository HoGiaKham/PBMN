import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto";
import { Field } from "./FacebookQuickCreateForm";
import UploadPage from "./UploadPage";
import { AllowedChannelDto } from "@/features/channel/dto/allowed-channel.dto";
import { useMemo } from "react";

type Props = {
  selectedPage: AllowedChannelDto | null;
  value: QuickAdsDto['ad']
  onChange: (patch: Partial<QuickAdsDto['ad']>) => void
};

export default function FacebookQuickCreateAd({
  selectedPage,
  value,
  onChange,
}: Props) {

  const hasPostPermission = useMemo<boolean>(() => {
    const tasks = selectedPage?.accountChannel.tasks
    if (!tasks || tasks?.length <= 0) return false
    return tasks.includes('CREATE_CONTENT');
  }, [selectedPage])

  return (
    <section className="space-y-5">
      <Field label="Tên quảng cáo" required>
        <input
          required
          value={value.name}
          onChange={(e) => onChange({ name: e.target.value })}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2"
        />
      </Field>
      {hasPostPermission && <UploadPage />}
    </section>
  )
}
