import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto";
import UploadPage from "./UploadPage";
import { AllowedChannelDto } from "@/features/channel/dto/allowed-channel.dto";
import { useMemo } from "react";
import { BaseTextInput } from "@/components/ui/inputs/BaseTextInput";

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
      <BaseTextInput
        label="Tên quảng cáo"
        placeholder="Nhập tên..."
        value={value.name}
        onChange={(value) => onChange({ name: value })}
      />
      {hasPostPermission && <UploadPage />}
    </section>
  )
}
