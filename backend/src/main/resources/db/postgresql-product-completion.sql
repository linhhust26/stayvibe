-- Columns are also mapped by Hibernate for local development.
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS checked_in_at timestamp with time zone
@@
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS checked_out_at timestamp with time zone
@@
ALTER TABLE hotels ADD COLUMN IF NOT EXISTS moderation_reason varchar(500)
@@
ALTER TABLE users ADD COLUMN IF NOT EXISTS staff_operations_enabled boolean NOT NULL DEFAULT true
@@
ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_revoked_at timestamp with time zone
@@
CREATE TABLE IF NOT EXISTS operations_locks (name varchar(64) PRIMARY KEY)
@@
INSERT INTO operations_locks (name) VALUES ('identity-admin') ON CONFLICT DO NOTHING
@@
CREATE INDEX IF NOT EXISTS index_bookings_hotel_created
    ON bookings (hotel_id, created_at DESC, id DESC)
@@
