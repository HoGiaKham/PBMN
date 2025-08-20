import Head from 'next/head'
import { companyInfo } from '../terms-of-service/page'

export default function DataDeletionPage() {
  const { name, rootWebsite, contactEmail, updatedAt } = companyInfo
  const canonical = `https://${rootWebsite}`

  return (
    <main className="mx-auto max-w-3xl px-5 py-10 leading-relaxed text-zinc-800">
      <Head>
        <title>Hướng dẫn xoá dữ liệu cá nhân | {name}</title>
        <meta
          name="description"
          content={`Cách yêu cầu xoá dữ liệu cá nhân tại ${name}. Liên hệ ${contactEmail} để gửi yêu cầu xoá dữ liệu.`}
        />
        <link rel="canonical" href={canonical} />
        <meta name="robots" content="index,follow" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={`Hướng dẫn xoá dữ liệu cá nhân | ${name}`} />
        <meta
          property="og:description"
          content={`Hướng dẫn xoá dữ liệu cá nhân cho người dùng của ${name}.`}
        />
        <meta property="og:url" content={canonical} />
      </Head>

      <header className="mb-8">
        <h1 className="text-3xl font-semibold">Cách yêu cầu xoá dữ liệu cá nhân của bạn</h1>
        <p className="mt-2 text-sm text-zinc-500">Cập nhật lần cuối: {updatedAt}</p>
      </header>

      <section className="space-y-6">
        <p>
          Chúng tôi cam kết tôn trọng quyền riêng tư của bạn và cung cấp cho bạn quyền kiểm soát
          thông tin cá nhân của mình. Nếu bạn muốn yêu cầu xoá dữ liệu khỏi hệ thống của chúng tôi,
          vui lòng thực hiện theo các bước bên dưới.
        </p>

        <h2 className="mt-8 text-xl font-semibold">1. Liên hệ với chúng tôi</h2>
        <p>
          Gửi email đến{' '}
          <a className="underline" href={`mailto:${contactEmail}`}>
            {contactEmail}
          </a>{' '}
          với tiêu đề
          <strong className="ml-1">“Yêu cầu xoá dữ liệu”</strong>. Vui lòng sử dụng địa chỉ email
          đang liên kết với tài khoản của bạn (nếu có), hoặc cung cấp đủ thông tin để chúng tôi có
          thể xác định dữ liệu của bạn.
        </p>

        <h2 className="mt-8 text-xl font-semibold">2. Thông tin cần có trong email</h2>
        <ul className="list-disc pl-6 space-y-2">
          <li>Khẳng định rõ bạn đang yêu cầu xoá dữ liệu cá nhân.</li>
          <li>Họ và tên; tên người dùng/tài khoản (nếu có).</li>
          <li>Thông tin bổ sung giúp xác minh danh tính (ví dụ: số điện thoại, ID giao dịch…).</li>
        </ul>

        <h2 className="mt-8 text-xl font-semibold">3. Quy trình xác minh</h2>
        <p>
          Để bảo vệ quyền riêng tư, chúng tôi có thể yêu cầu bạn cung cấp thêm thông tin hoặc xác
          nhận một số chi tiết trước khi xử lý yêu cầu xoá dữ liệu.
        </p>

        <h2 className="mt-8 text-xl font-semibold">4. Xác nhận việc xoá</h2>
        <p>
          Sau khi xác minh thành công, chúng tôi sẽ xoá dữ liệu của bạn khỏi hồ sơ và gửi email xác
          nhận khi hoàn tất quá trình.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Ngoại lệ</h2>
        <p>
          Một số dữ liệu có thể được giữ lại trong thời hạn cần thiết nhằm tuân thủ pháp luật, phát
          hiện và ngăn ngừa gian lận, đảm bảo an ninh, hoặc cho các mục đích kinh doanh hợp pháp
          khác theo quy định.
        </p>
      </section>

      <footer className="mt-12 border-t pt-6 text-sm text-zinc-500">
        © {new Date().getFullYear()} {name}. Tất cả các quyền được bảo lưu.
      </footer>
    </main>
  )
}
