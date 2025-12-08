# eoffice-phanbonmiennam
Project CRM &amp; Omni Channel for PhanBonMienNam





CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION uuidv7()
RETURNS uuid
LANGUAGE plpgsql
AS $$
DECLARE
    unix_ts_ms BIGINT;
    time_hex   TEXT;
    rand_bits  BYTEA;
    uuid_bytes BYTEA;
BEGIN
    -- timestamp milliseconds
    unix_ts_ms := (EXTRACT(EPOCH FROM clock_timestamp()) * 1000)::BIGINT;

    -- 48-bit timestamp
    time_hex := lpad(to_hex(unix_ts_ms), 12, '0');

    -- 74-bit randomness (need 10 bytes → 80 bits)
    rand_bits := gen_random_bytes(10);

    -- Build UUIDv7:
    uuid_bytes :=
        decode(time_hex, 'hex') ||
        -- version = 0111
        set_byte(set_byte(substr(rand_bits, 1, 2), 0, get_byte(substr(rand_bits, 1, 2), 0) & 0x0F | 0x70), 1, get_byte(substr(rand_bits, 1, 2), 1));

    -- Combine remaining randomness (8 bytes)
    uuid_bytes := uuid_bytes || substr(rand_bits, 3);

    RETURN encode(uuid_bytes, 'hex')::uuid;
END;
$$;
 

mc alias set local http://minio:9000 ${MINIO_ROOT_USER} ${MINIO_ROOT_PASSWORD} &&
mc mb -p local/uploads || true &&
mc anonymous set download local/uploads &&