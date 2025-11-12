import { DataSource } from "typeorm";
import { join } from "path";
import { SnakeNamingStrategy } from "./snake-naming.strategy";

const toBoolean = (value: string | undefined, fallback = false): boolean =>
  value !== undefined ? value.toLowerCase() === "true" : fallback;

const type = process.env.DB_TYPE as any;
const host = process.env.DB_HOST;
const port = parseInt(process.env.DB_PORT ?? "5432", 10);
const username = process.env.DB_USERNAME;
const password = process.env.DB_PASSWORD;
const database = process.env.DB_NAME;
const schema = process.env.DB_SCHEMA ?? undefined;
const logging = toBoolean(process.env.DB_LOGGING, false);
const synchronize = toBoolean(process.env.DB_SYNC, false);

const dataSource = new DataSource({
  type,
  host,
  port,
  username,
  password,
  database,
  schema,
  entities: [join(__dirname, "../**/*.entity.{ts,js}")],
  migrations: [join(__dirname, "./migrations/*.{ts,js}")],
  synchronize,
  logging,
  namingStrategy: new SnakeNamingStrategy(),
});

export default dataSource;
