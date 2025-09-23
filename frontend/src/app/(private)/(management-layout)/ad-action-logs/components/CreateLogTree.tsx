"use client"

/** Node hiển thị Ad */
function AdNode({ ad }: { ad: any }) {
  return (
    <li>
      📝 {ad.payload?.name}{" "}
      <span className="text-sm text-gray-500">(creative: {ad.payload?.creative?.creative_id})</span>
      {ad.result?.status === "SUCCESS" && (
        <span className="ml-2 text-green-600 text-xs">✔ ID: {ad.result.id}</span>
      )}
      {ad.result?.status === "FAILED" && (
        <span className="ml-2 text-red-600 text-xs">✘ Lỗi: {JSON.stringify(ad.result.error)}</span>
      )}
    </li>
  )
}

/** Node hiển thị Adset */
function AdsetNode({ adset }: { adset: any }) {
  return (
    <li className="mb-1">
      <div>
        <span className="font-medium text-green-700">📂 {adset.payload?.name}</span>
        <span className="ml-2 text-sm text-gray-500">[budget: {adset.payload?.daily_budget}]</span>
        {adset.result?.status === "SUCCESS" && (
          <span className="ml-2 text-green-600 text-xs">✔ ID: {adset.result.id}</span>
        )}
        {adset.result?.status === "FAILED" && (
          <span className="ml-2 text-red-600 text-xs">
            ✘ Lỗi: {JSON.stringify(adset.result.error)}
          </span>
        )}
      </div>
      <ul className="ml-6 list-disc">
        {adset.ads?.map((a: any, i: number) => (
          <AdNode key={i} ad={a} />
        ))}
      </ul>
    </li>
  )
}

/** Node hiển thị Campaign */
function CampaignNode({ campaign }: { campaign: any }) {
  return (
    <li className="mb-2">
      <div>
        <span className="font-semibold text-blue-700">📦 {campaign.payload?.name}</span>
        <span className="ml-2 text-sm text-gray-500">({campaign.payload?.objective})</span>
        {campaign.result?.status === "SUCCESS" && (
          <span className="ml-2 text-green-600 text-xs">✔ ID: {campaign.result.id}</span>
        )}
        {campaign.result?.status === "FAILED" && (
          <span className="ml-2 text-red-600 text-xs">
            ✘ Lỗi: {JSON.stringify(campaign.result.error)}
          </span>
        )}
      </div>
      <ul className="ml-6 list-disc">
        {campaign.adsets?.map((as: any, i: number) => (
          <AdsetNode key={i} adset={as} />
        ))}
      </ul>
    </li>
  )
}

/** Cây tổng hợp cho action CREATE */
export default function CreateLogTree({ payload }: { payload: any }) {
  if (!payload?.campaigns?.length) return <p>Không có dữ liệu</p>
  return (
    <ul className="ml-4 list-disc">
      {payload.campaigns.map((c: any, i: number) => (
        <CampaignNode key={i} campaign={c} />
      ))}
    </ul>
  )
}
