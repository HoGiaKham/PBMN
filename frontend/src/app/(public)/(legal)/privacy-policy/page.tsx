import Head from "next/head"
import { companyInfo } from "../terms-of-service/page"

export default function PrivacyPolicyPage() {
  const { name, website, rootWebsite, contactEmail, address, updatedAt } = companyInfo

  const canonical = `https://${rootWebsite}/`

  return (
    <main className="mx-auto max-w-3xl px-5 py-10 leading-relaxed text-zinc-800">
      <Head>
        <title>Chính sách Quyền riêng tư | {name}</title>
        <meta
          name="description"
          content={`Chính sách Quyền riêng tư của ${name}. Cách chúng tôi thu thập, sử dụng, lưu trữ và bảo vệ dữ liệu cá nhân khi bạn sử dụng website ${website}.`}
        />
        <link rel="canonical" href={canonical} />
        <meta name="robots" content="index,follow" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={`Chính sách Quyền riêng tư | ${name}`} />
        <meta
          property="og:description"
          content={`Chính sách Quyền riêng tư áp dụng cho website ${rootWebsite}.`}
        />
        <meta property="og:url" content={canonical} />
      </Head>

      <header className="mb-8">
        <h1 className="text-3xl font-semibold">Chính sách về Quyền riêng tư</h1>
        <p className="mt-2 text-sm text-zinc-500">Cập nhật lần cuối: {updatedAt}</p>
      </header>

      <section className="space-y-6">
        <p>
          Chúng tôi tôn trọng sự riêng tư của tất cả những người ghé thăm website này. Chính sách
          này giải thích cách chúng tôi thu thập, sử dụng, tiết lộ và bảo vệ dữ liệu cá nhân của
          bạn. Bằng việc gửi dữ liệu cá nhân cho chúng tôi, bạn được coi là đã đồng ý với các nội
          dung nêu tại đây (khi cần thiết và phù hợp theo luật định).
        </p>

        <h2 className="mt-8 text-xl font-semibold">Phạm vi áp dụng</h2>
        <p>
          Chính sách áp dụng cho thông tin cá nhân được thu thập trong quá trình bạn truy cập và sử
          dụng các website do {name} vận hành. Một số website/sản phẩm có thể áp dụng chính sách
          riêng; khi đó sẽ có thông báo rõ ràng.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Bên kiểm soát dữ liệu</h2>
        <p>
          Dữ liệu cá nhân của bạn được kiểm soát bởi {name}, trụ sở tại {address}. Mọi thắc mắc xin
          liên hệ:{" "}
          <a className="underline" href={`mailto:${contactEmail}`}>
            {contactEmail}
          </a>
          .
        </p>

        <h2 className="mt-8 text-xl font-semibold">Trẻ vị thành niên</h2>
        <p>
          Website này không hướng tới trẻ em dưới 13 tuổi. Chúng tôi không cố ý thu thập dữ liệu từ
          trẻ em dưới 13 tuổi. Nếu bạn dưới 13 tuổi, vui lòng không gửi thông tin cá nhân cho chúng
          tôi và hãy nhờ cha mẹ hoặc người giám hộ thực hiện thay.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Mục đích xử lý dữ liệu</h2>
        <ul className="list-disc pl-6 space-y-2">
          <li>Trả lời các yêu cầu/liên hệ do bạn gửi.</li>
          <li>Xử lý đơn hàng/đăng ký dịch vụ của bạn.</li>
          <li>Thực hiện các nghĩa vụ theo thỏa thuận giữa hai bên.</li>
          <li>Dự đoán, xử lý sự cố liên quan đến hàng hóa/dịch vụ cung cấp cho bạn.</li>
          <li>Phát triển sản phẩm/dịch vụ phù hợp hơn với nhu cầu của bạn.</li>
          <li>
            Tiếp thị trực tiếp khi phù hợp và theo quy định pháp luật; bạn có thể từ chối bất cứ lúc
            nào bằng cách liên hệ chúng tôi.
          </li>
        </ul>

        <h2 className="mt-8 text-xl font-semibold">Chia sẻ cho bên thứ ba</h2>
        <p>
          Chúng tôi có thể chia sẻ thông tin với các nhà cung cấp dịch vụ được ủy quyền để phục vụ
          các mục đích nêu trên. Các bên này bị ràng buộc bởi nghĩa vụ bảo mật và không được sử dụng
          dữ liệu cho mục đích khác. Chúng tôi có thể tiết lộ thông tin khi pháp luật yêu cầu hoặc
          để bảo vệ quyền, tài sản và an toàn của {name} và người dùng.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Thông tin không định danh</h2>
        <p>
          Chúng tôi có thể thu thập tự động một số thông tin không định danh (ví dụ: loại trình
          duyệt, trang giới thiệu), hoặc tổng hợp dữ liệu thống kê nhằm cải thiện dịch vụ. Thông tin
          này không cho phép nhận dạng cá nhân bạn.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Tính chính xác của dữ liệu</h2>
        <p>
          Bạn có quyền yêu cầu truy cập, chỉnh sửa hoặc xóa dữ liệu cá nhân. Hãy liên hệ chúng tôi
          qua địa chỉ
          <a className="underline ml-1" href={`mailto:${contactEmail}`}>
            {contactEmail}
          </a>{" "}
          để thực hiện.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Bảo mật</h2>
        <p>
          Chúng tôi áp dụng các biện pháp kỹ thuật và tổ chức phù hợp nhằm bảo vệ dữ liệu cá nhân
          trước truy cập trái phép, tiết lộ, thay đổi hoặc phá hủy. Các biện pháp có thể được cập
          nhật định kỳ theo sự phát triển của công nghệ và yêu cầu pháp lý.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Liên kết ngoài</h2>
        <p>
          Website có thể chứa liên kết đến website của bên thứ ba. Chúng tôi không chịu trách nhiệm
          về chính sách và thực tiễn bảo mật của các website đó. Vui lòng tham khảo chính sách riêng
          tư của từng website bạn truy cập.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Cookie</h2>
        <p>
          Chúng tôi sử dụng &quot;cookie&quot; và công nghệ tương tự để ghi nhớ tùy chọn, phân tích
          hiệu năng và cải thiện trải nghiệm. Bạn có thể cấu hình trình duyệt để từ chối hoặc xóa
          cookie; một số tính năng có thể hoạt động không tối ưu khi cookie bị vô hiệu hóa. Tìm hiểu
          thêm tại{" "}
          <a
            className="underline"
            href="https://www.allaboutcookies.org"
            target="_blank"
            rel="noreferrer"
          >
            allaboutcookies.org
          </a>
          .
        </p>

        <h2 className="mt-8 text-xl font-semibold">Thay đổi chính sách</h2>
        <p>
          Chúng tôi có thể cập nhật chính sách này theo thời gian. Mọi thay đổi quan trọng sẽ được
          đăng tải tại trang này. Vui lòng kiểm tra định kỳ để nắm bản mới nhất.
        </p>

        <h2 className="mt-8 text-xl font-semibold">Liên hệ</h2>
        <p>
          Nếu có câu hỏi về chính sách Quyền riêng tư, vui lòng liên hệ quản trị website qua email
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
