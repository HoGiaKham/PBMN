import { Snowflake } from "@theinternetfolks/snowflake";

const parseNumeric = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};

const shardId = parseNumeric(
  process.env.SNOWFLAKE_SHARD_ID ?? process.env.NODE_ID,
  1,
);
const epoch = parseNumeric(process.env.SNOWFLAKE_EPOCH, Date.UTC(2024, 0, 1));

Snowflake.SHARD_ID = shardId;
Snowflake.EPOCH = epoch;

export const generateSnowflakeId = (): string =>
  Snowflake.generate({ shard_id: shardId });

export interface ParsedSnowflake {
  timestamp: number;
  shard_id: number;
  sequence: number;
  binary: string;
}

export const parseSnowflake = (id: string): ParsedSnowflake =>
  Snowflake.parse(id) as ParsedSnowflake;
