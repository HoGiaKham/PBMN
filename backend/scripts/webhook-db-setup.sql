-- Script để setup webhook_log table trong webhook database
-- Chạy script này trên webhook database để tạo table với schema chuẩn

-- 1. Tạo extension pgcrypto nếu chưa có (cần cho uuidv7 function)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Tạo uuidv7() function nếu chưa có (copy từ migration CreateUuidv7Function)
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

-- 3. Tạo table webhook_log nếu chưa tồn tại
-- Trước tiên kiểm tra xem table có tồn tại không, nếu có thì xóa và tạo lại với schema mới
DO $$
BEGIN
  -- Kiểm tra và drop table cũ nếu có
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'webhook_log') THEN
    DROP TABLE IF EXISTS webhook_log;
  END IF;
  
  -- Tạo table mới với schema chuẩn
  CREATE TABLE webhook_log (
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    id uuid NOT NULL DEFAULT uuidv7(),
    source character varying(100) NOT NULL,
    event character varying(100),
    payload json NOT NULL,
    metadata json,
    CONSTRAINT PK_5164958b17361a85955a433d958 PRIMARY KEY (id)
  );
  
  -- Tạo index cho source để query nhanh hơn
  CREATE INDEX IF NOT EXISTS idx_webhook_log_source ON webhook_log(source);
  
  -- Tạo index cho created_at để sort nhanh hơn
  CREATE INDEX IF NOT EXISTS idx_webhook_log_created_at ON webhook_log(created_at DESC);
  
  -- Tạo index cho event nếu cần
  CREATE INDEX IF NOT EXISTS idx_webhook_log_event ON webhook_log(event) WHERE event IS NOT NULL;
END $$;

-- 4. Nếu table đã tồn tại và có cấu trúc khác, migrate data
-- Note: Script này sẽ xóa table cũ và tạo lại. Nếu cần giữ data, hãy backup trước khi chạy.

