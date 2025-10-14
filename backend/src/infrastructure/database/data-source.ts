import { DataSource } from "typeorm";
import { join } from "path";

const dataSource = new DataSource({
  type: "mysql",
  host: "localhost",
  port: 3306,
  username: "root",
  password: "admin",
  database: "socialflow",
  entities: [join(__dirname, "../**/*.entity.{ts,js}")],
  migrations: [join(__dirname, "./migrations/*.{ts,js}")],
  synchronize: false,
});

export default dataSource;
