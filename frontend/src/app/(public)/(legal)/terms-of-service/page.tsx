import Head from 'next/head'
import Link from 'next/link'

export const companyInfo = {
  name: 'CÔNG TY TNHH TMDV XNK PHÂN BÓN MIỀN NAM',
  rootWebsite: 'phanbonmiennam.net',
  website: 'ads.phanbonmiennam.net',
  contactEmail: 'user98.2018@gmail.com',
  address: '36 Song Hành, An Phú, TP. Hồ Chí Minh',
  updatedAt: '20/08/2025',
}

export default function TermsOfServicePage() {
  const { name, website, contactEmail, address, updatedAt } = companyInfo

  const canonical = `https://${website}/terms`

  return (
    <main className="mx-auto max-w-3xl px-5 py-10 leading-relaxed text-zinc-800">
      <Head>
        <title>Điều khoản dịch vụ | {name}</title>
        <meta
          name="description"
          content={`Điều khoản sử dụng dịch vụ của ${name}. Quyền và nghĩa vụ của người dùng khi sử dụng website/dịch vụ tại ${website}.`}
        />
        <link rel="canonical" href={canonical} />
        <meta name="robots" content="index,follow" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={`Điều khoản dịch vụ | ${name}`} />
        <meta
          property="og:description"
          content={`Điều khoản dịch vụ áp dụng cho website ${website}.`}
        />
        <meta property="og:url" content={canonical} />
      </Head>

      <header className="mb-8">
        <h1 className="text-3xl font-semibold">Điều khoản dịch vụ</h1>
        <p className="mt-2 text-sm text-zinc-500">Cập nhật lần cuối: {updatedAt}</p>
      </header>

      <section className="space-y-6">
        <p>
          Chào mừng bạn đến với website/dịch vụ do {name} (&quot;chúng tôi&quot;) vận hành. Bằng
          việc truy cập hoặc sử dụng dịch vụ, bạn đồng ý bị ràng buộc bởi các Điều khoản dưới đây.
          Nếu bạn không đồng ý, vui lòng ngừng sử dụng dịch vụ.
        </p>

        <h2 className="text-xl font-semibold">1) Phạm vi và áp dụng</h2>
        <p>
          Điều khoản này điều chỉnh việc bạn sử dụng website và các tính năng liên quan. Những chính
          sách chuyên biệt như
          <Link href="/privacy-policy" className="underline ml-1">
            Chính sách Quyền riêng tư
          </Link>{' '}
          và
          <Link href="/data-deletion" className="underline ml-1">
            Hướng dẫn Xoá dữ liệu
          </Link>{' '}
          là một phần của Điều khoản này.
        </p>

        <h2 className="text-xl font-semibold">2) Tài khoản và bảo mật</h2>
        <ul className="list-disc pl-6 space-y-2">
          <li>
            Bạn chịu trách nhiệm về tính chính xác của thông tin khi đăng ký, và cập nhật kịp thời
            khi có thay đổi.
          </li>
          <li>
            Bạn chịu trách nhiệm bảo mật thông tin đăng nhập và mọi hoạt động phát sinh từ tài khoản
            của bạn.
          </li>
          <li>
            Hãy thông báo ngay cho chúng tôi tại{' '}
            <a className="underline" href={`mailto:${contactEmail}`}>
              {contactEmail}
            </a>{' '}
            nếu phát hiện sử dụng trái phép.
          </li>
        </ul>

        <h2 className="text-xl font-semibold">3) Hành vi được phép</h2>
        <ul className="list-disc pl-6 space-y-2">
          <li>
            Không sử dụng dịch vụ cho các mục đích vi phạm pháp luật, xâm phạm quyền của bên thứ ba
            hoặc gây gián đoạn hệ thống.
          </li>
          <li>
            Không thu thập, trích xuất dữ liệu trái phép; không phát tán mã độc, spam hoặc cố gắng
            truy cập trái phép.
          </li>
          <li>
            Tuân thủ mọi chính sách kỹ thuật, hạn mức sử dụng (nếu có) do chúng tôi công bố theo
            từng thời kỳ.
          </li>
        </ul>

        <h2 className="text-xl font-semibold">4) Quyền sở hữu trí tuệ</h2>
        <p>
          Mọi nội dung, nhãn hiệu, logo, mã nguồn và tài liệu kèm theo thuộc sở hữu của {name} hoặc
          được cấp phép hợp pháp. Bạn không được sao chép, sửa đổi, phân phối hoặc tạo sản phẩm phái
          sinh nếu không có sự cho phép bằng văn bản.
        </p>

        <h2 className="text-xl font-semibold">5) Nội dung của bạn</h2>
        <p>
          Khi gửi nội dung lên dịch vụ, bạn đảm bảo có đầy đủ quyền và không vi phạm pháp luật. Bạn
          cấp cho {name}
          quyền không độc quyền để lưu trữ và xử lý nội dung nhằm vận hành dịch vụ theo Điều khoản
          này.
        </p>

        <h2 className="text-xl font-semibold">6) Quyền riêng tư và dữ liệu cá nhân</h2>
        <p>
          Việc thu thập và xử lý dữ liệu cá nhân tuân theo{' '}
          <Link href="/privacy-policy" className="underline">
            Chính sách Quyền riêng tư
          </Link>
          . Bạn có thể yêu cầu xoá dữ liệu cá nhân theo{' '}
          <Link href="/data-deletion" className="underline">
            Hướng dẫn Xoá dữ liệu
          </Link>
          . Câu hỏi khác xin liên hệ
          <a className="underline ml-1" href={`mailto:${contactEmail}`}>
            {contactEmail}
          </a>
          .
        </p>

        <h2 className="text-xl font-semibold">7) Tuyên bố miễn trừ và giới hạn trách nhiệm</h2>
        <ul className="list-disc pl-6 space-y-2">
          <li>
            Dịch vụ được cung cấp &quot;nguyên trạng&quot; và &quot;phụ thuộc vào khả dụng&quot;;
            chúng tôi không bảo đảm không lỗi hoặc không gián đoạn.
          </li>
          <li>
            Trong phạm vi pháp luật cho phép, {name} không chịu trách nhiệm với các thiệt hại gián
            tiếp, đặc biệt, ngẫu nhiên hoặc hệ quả.
          </li>
        </ul>

        <h2 className="text-xl font-semibold">8) Sửa đổi và chấm dứt</h2>
        <ul className="list-disc pl-6 space-y-2">
          <li>
            Chúng tôi có thể cập nhật Điều khoản bất kỳ lúc nào; phiên bản mới sẽ được đăng tại
            trang này kèm ngày hiệu lực.
          </li>
          <li>
            Chúng tôi có thể tạm ngưng hoặc chấm dứt cung cấp dịch vụ nếu bạn vi phạm Điều khoản
            hoặc vì lý do vận hành/an ninh.
          </li>
        </ul>

        <h2 className="text-xl font-semibold">9) Luật áp dụng và giải quyết tranh chấp</h2>
        <p>
          Điều khoản này được điều chỉnh bởi pháp luật Việt Nam. Mọi tranh chấp phát sinh sẽ ưu tiên
          giải quyết thông qua thương lượng; nếu không đạt được, sẽ đưa ra cơ quan có thẩm quyền
          theo quy định pháp luật.
        </p>

        <h2 className="text-xl font-semibold">10) Liên hệ</h2>
        <p>
          {name}, {address}. Mọi thắc mắc liên quan đến Điều khoản xin liên hệ
          <a className="underline ml-1" href={`mailto:${contactEmail}`}>
            {contactEmail}
          </a>
          .
        </p>
      </section>

      <footer className="mt-12 border-t pt-6 text-sm text-zinc-500">
        © {new Date().getFullYear()} {name}. Tất cả các quyền được bảo lưu.
      </footer>
    </main>
  )
}
