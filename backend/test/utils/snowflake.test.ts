import { Snowflake } from "@theinternetfolks/snowflake";

// Parse env values
const parseNumeric = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
};

const shardId = parseNumeric(
  process.env.SNOWFLAKE_SHARD_ID ?? process.env.NODE_ID,
  1,
);
const epoch = parseNumeric(process.env.SNOWFLAKE_EPOCH, Date.UTC(2024, 0, 1));

// Set config
Snowflake.SHARD_ID = shardId;
Snowflake.EPOCH = epoch;

const generateSnowflakeId = (): string =>
  Snowflake.generate({ shard_id: shardId });

async function runTest() {
  const id = generateSnowflakeId();
  console.log("Generated Snowflake ID:", id);

  console.log(
    `\n→ Bạn có thể dùng ID này để INSERT thủ công trong DB:\nINSERT INTO your_table (id, ...) VALUES (${id}, ...);\n`
  );
}

runTest();
