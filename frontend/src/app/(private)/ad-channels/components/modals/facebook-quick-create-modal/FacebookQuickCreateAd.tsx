import { QuickAdsDto } from "@/features/marketing/facebook-ad/dto";
import { Field } from "./FacebookQuickCreateForm";
import UploadPage from "./UploadPage";


export default function FacebookQuickCreateAd({
  value,
  onChange,
}: {
  value: QuickAdsDto['ad']
  onChange: (patch: Partial<QuickAdsDto['ad']>) => void
}) {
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

      <UploadPage />
    </section>
  )
}
