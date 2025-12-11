"use client"

interface SystemLink {
  name: string
  url: string
  description?: string
}

interface SystemLinkGroup {
  title: string
  links: SystemLink[]
}

const systemLinkGroups: SystemLinkGroup[] = [
  {
    title: "Giám sát & Quan sát",
    links: [
      { name: "Grafana", url: "http://localhost:3000", description: "Dashboard trực quan" },
      {
        name: "Prometheus",
        url: "http://localhost:9090",
        description: "Thu thập metrics hệ thống",
      },
      { name: "Loki", url: "http://localhost:3100", description: "Lưu trữ & tìm kiếm log" },
      { name: "Jaeger", url: "http://localhost:16686", description: "Theo dõi trace phân tán" },
    ],
  },
  {
    title: "Lưu trữ & Cơ sở dữ liệu",
    links: [
      { name: "MinIO", url: "http://localhost:9000", description: "Object storage" },
      { name: "pgAdmin", url: "http://localhost:5050", description: "Quản lý PostgreSQL" },
      { name: "RedisInsight", url: "http://localhost:8001", description: "Quản lý Redis" },
      { name: "Mongo Express", url: "http://localhost:8081", description: "Quản lý MongoDB" },
      { name: "ClickHouse UI", url: "http://localhost:8123", description: "Phân tích dữ liệu" },
    ],
  },
  {
    title: "Message Queue & Streaming",
    links: [
      { name: "Kafka UI", url: "http://localhost:8080", description: "Quản lý Kafka topics" },
      { name: "RabbitMQ", url: "http://localhost:15672", description: "Quản lý RabbitMQ" },
      { name: "NATS", url: "http://localhost:8222", description: "Quản lý NATS" },
    ],
  },
  {
    title: "Bảo mật & Quản trị",
    links: [
      {
        name: "Keycloak",
        url: "http://localhost:8080/auth",
        description: "Quản lý người dùng & quyền",
      },
      { name: "Vault", url: "http://localhost:8200", description: "Quản lý secrets & keys" },
      { name: "Sentry", url: "http://localhost:9000", description: "Giám sát lỗi ứng dụng" },
    ],
  },
  {
    title: "CI/CD & Quản lý hạ tầng",
    links: [
      { name: "Jenkins", url: "http://localhost:8080", description: "CI/CD pipelines" },
      { name: "GitLab CI", url: "http://localhost:8929", description: "Tích hợp CI/CD với GitLab" },
      {
        name: "ArgoCD",
        url: "http://localhost:8081",
        description: "Triển khai ứng dụng Kubernetes",
      },
      {
        name: "Kubernetes Dashboard",
        url: "http://localhost:8000",
        description: "Quản lý cluster",
      },
      {
        name: "Portainer",
        url: "http://localhost:9443",
        description: "Quản lý Docker & container",
      },
    ],
  },
]

export default function SystemLinks() {
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-8">
      {systemLinkGroups.map((group) => (
        <div key={group.title}>
          <h2 className="text-base font-semibold mb-2 ml-0.5">{group.title}</h2>
          <div className="grid grid-cols-3 gap-2.5">
            {group.links.map((link) => (
              <a
                key={link.name}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-3 py-2.5 border border-line rounded-df hover:border-primary bg-white transition"
              >
                <h3 className="text-[0.9rem] font-extrabold text-primary">{link.name}</h3>
                <p className="text-[0.8rem] text-slate-700 mt-1.5">{link.description}</p>
                <p className="text-[0.8rem] text-slate-700 mt-1.5">{link.url}</p>
              </a>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
