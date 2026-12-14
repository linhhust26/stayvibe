-- Phase 3 (Keycloak + RabbitMQ) – chạy SAU khi Hibernate cập nhật schema (defer-datasource-initialization).
-- Mỗi câu lệnh idempotent, phân tách bởi "@@" như file ràng buộc booking.

-- Mật khẩu do Keycloak quản lý: tài khoản đồng bộ từ Keycloak không có password_hash cục bộ.
ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL
@@

-- Hibernate 6 sinh CHECK (status IN (...)) cho cột enum khi TẠO bảng nhưng không cập nhật khi enum thêm giá trị
-- (ddl-auto=update). Bỏ ràng buộc cũ để chấp nhận PENDING_PAYMENT / EXPIRED trên database đã tạo từ Phase 2.
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check
@@

-- Worker quét giữ chỗ quá hạn: chỉ index các đơn đang chờ thanh toán.
CREATE INDEX IF NOT EXISTS index_bookings_pending_hold_expiry
    ON bookings (hold_expires_at)
    WHERE status = 'PENDING_PAYMENT'
@@
