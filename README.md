# StayVibe – Sàn & Quản lý Chuỗi Khách sạn đa chi nhánh

Đồ án tốt nghiệp. Monorepo gồm:

| Thư mục     | Công nghệ                                                                 |
|-------------|---------------------------------------------------------------------------|
| `backend/`  | Java 21, Spring Boot 3.3, Spring Data JPA / Hibernate, PostgreSQL          |
| `frontend/` | Next.js 15 (App Router), TypeScript, Tailwind CSS v4, Shadcn UI, Lucide, NextAuth.js |
| `infra/`    | Docker Compose: PostgreSQL 16, Keycloak 26, RabbitMQ 3.13 (+ Delayed Message Exchange), Mailpit |

## Phase 1 – Phạm vi đã hoàn thành

- Entity JPA: `users` (CUSTOMER / VENDOR / STAFF / ADMIN), `hotels`, `room_types`, `rooms`, `amenities`
  cùng các bảng phụ `hotel_images`, `hotel_amenities`, `room_type_images`, `room_type_amenities`.
- REST API tìm kiếm khách sạn với lọc theo điểm đến, số khách, giá, điểm đánh giá, hạng sao, loại hình, tiện ích; sắp xếp và phân trang.
- Trang chủ (Hero + thanh tìm kiếm nổi, loại hình lưu trú, khách sạn nổi bật), trang kết quả tìm kiếm với bộ lọc nâng cao, trang chi tiết rút gọn.

## Phase 2 – Chi tiết khách sạn, Đặt phòng & Chống overbooking

- Trang chi tiết: lưới ảnh masonry + lightbox, chọn ngày/số khách (sticky), danh sách loại phòng kèm kho phòng trống
  và tổng giá theo khoảng ngày, chính sách, đánh giá (điểm theo hạng mục, phân bố điểm, tải thêm).
- Checkout: form thông tin khách + 4 phương thức thanh toán, card tổng kết giá cố định bên phải,
  Server Action gọi `POST /api/v1/bookings`, trang xác nhận kèm mã đặt phòng `SV-XXXXXXXX`.
- Chống overbooking (`BookingService`):
  1. `SELECT … FOR UPDATE` trên dòng `room_types` (khóa bi quan) – mọi giao dịch đặt cùng loại phòng xếp hàng tuần tự.
  2. Isolation `READ_COMMITTED` – truy vấn phòng trống chạy sau khi giành khóa luôn thấy dữ liệu mới nhất.
  3. Gán phòng vật lý cụ thể vào `booking_rooms`; kho phòng trống được suy ra từ chính bảng này.
  4. Ràng buộc PostgreSQL `EXCLUDE USING gist` (`db/postgresql-booking-constraints.sql`) chặn hai booking chồng ngày
     trên cùng một phòng ở tầng database.
  5. Idempotency key chống gửi trùng khi người dùng bấm thanh toán nhiều lần.
- Thẻ thử nghiệm (cổng thanh toán giả lập): `4242 4242 4242 4242` thành công, `4000 0000 0000 0002` bị từ chối.

> Database đã seed từ Phase 1 sẽ tự nhận thêm dữ liệu đánh giá; để có đủ 6 ảnh/khách sạn cho thư viện ảnh,
> hãy tạo lại database (`dropdb stayvibe && createdb stayvibe`).

## Phase 3 – Keycloak (SSO/RBAC) & RabbitMQ (Event-Driven)

### Kiến trúc

```
 Trình duyệt ──OIDC Code+PKCE──▶ Keycloak (realm stayvibe: CUSTOMER / VENDOR / STAFF / ADMIN)
     │                               │ access token (JWT, aud=stayvibe-api, realm_access.roles)
     ▼                               ▼
 Next.js (NextAuth) ──Bearer JWT──▶ Spring Boot (OAuth2 Resource Server)
     ▲                               │ POST /api/v1/bookings
     │ WebSocket STOMP               │  1. JWT hợp lệ + ROLE_CUSTOMER
     │ /topic/hotels/{id}/bookings   │  2. SELECT … FOR UPDATE room_types (chống overbooking)
     │                               │  3. COMMIT ─▶ @TransactionalEventListener(AFTER_COMMIT)
     │                               ▼
     │              RabbitMQ  stayvibe.booking.events (topic)
     │                ├─ booking.created ──▶ booking.created.queue    ─▶ Email xác nhận + QR (Mailpit)
     └────────────────┴─ booking.#       ──▶ hotel.notification.queue ─▶ WebSocket lễ tân
                      stayvibe.booking.delayed (x-delayed-message, x-delay = 15')
                         └─ booking.expiration ─▶ booking.expiration.queue ─▶ Worker hủy giữ chỗ, mở lại phòng
                      Lỗi sau 4 lần retry ─▶ stayvibe.dlx ─▶ *.dlq
```

| Thành phần | File chính |
|---|---|
| Hạ tầng | `docker-compose.yml`, `infra/keycloak/realm-stayvibe.json`, `infra/rabbitmq/Dockerfile` |
| Security | `security/SecurityConfiguration`, `KeycloakJwtAuthenticationConverter`, `HotelAccessPolicy`, `booking/service/BookingAccessPolicy` |
| Đồng bộ user | `user/service/UserProvisioningService` (JIT theo `sub`/email), `GET /api/v1/me` |
| RabbitMQ | `messaging/RabbitMqConfiguration`, `MessagingTopology`, `booking/event/*` (producer + relay sau commit), `booking/messaging/*` (3 consumer) |
| WebSocket | `websocket/WebSocketConfiguration`, `StompAuthenticationInterceptor` (xác thực JWT ở frame CONNECT, kiểm quyền chi nhánh khi SUBSCRIBE) |
| Frontend | `src/lib/auth/*`, `src/middleware.ts`, `src/components/auth/*`, `src/app/staff/bookings`, `src/components/booking/hold-countdown.tsx` |

### Luồng đặt phòng (Booking Flow – Phase 2 Advanced)

- Thẻ / ví điện tử / trả tại khách sạn → `CONFIRMED` ngay.
- Chuyển khoản → `PENDING_PAYMENT`, **giữ phòng 15 phút** (`application.booking.hold-duration`). Delayed message
  tới đúng hạn; nếu lễ tân chưa bấm "Đã nhận chuyển khoản" thì worker chuyển đơn sang `EXPIRED` và mở lại phòng.
- Event chỉ gửi **sau commit**: đơn bị rollback (hết phòng, thẻ bị từ chối) không sinh email / thông báo ma.
- Worker idempotent (khóa dòng `bookings` + kiểm tra trạng thái); `BookingHoldSweeper` quét định kỳ làm lưới an toàn
  khi broker mất message.

### Phân quyền

| Role | Quyền |
|---|---|
| (khách vãng lai) | Tìm kiếm, xem khách sạn, báo giá |
| `ROLE_CUSTOMER` | Đặt phòng; xem / hủy **đơn của mình** |
| `ROLE_STAFF` | Bảng đặt phòng trực tiếp + xác nhận chuyển khoản **tại chi nhánh được phân công** |
| `ROLE_VENDOR` | Như STAFF trên **các khách sạn mình sở hữu** |
| `ROLE_ADMIN` | Toàn bộ chi nhánh |

### Chạy toàn bộ hệ thống

```bash
docker compose up -d --build           # Postgres, Keycloak, RabbitMQ (+plugin delayed), Mailpit

cd backend && mvn spring-boot:run      # http://localhost:8080 (env mặc định khớp docker-compose)

cd frontend
cp .env.example .env.local             # đổi NEXTAUTH_SECRET: openssl rand -base64 32
npm install && npm run dev             # http://localhost:3000
```

| Dịch vụ | URL | Tài khoản |
|---|---|---|
| Keycloak admin | http://localhost:8180 | `admin` / `admin` |
| RabbitMQ UI | http://localhost:15672 | `stayvibe` / `stayvibe` |
| Mailpit (email) | http://localhost:8025 | – |

Tài khoản demo (mật khẩu `StayVibe@123`): `linhquang@stayvibe.vn` (CUSTOMER), `staff@stayvibe.vn` (STAFF – chi nhánh
đầu tiên), `vendor.lotus@stayvibe.vn` (VENDOR), `admin@stayvibe.vn` (ADMIN). Người dùng tự đăng ký nhận role CUSTOMER.

> Database từ Phase 2: khởi động lại backend là đủ – `db/postgresql-phase3-migration.sql` bỏ NOT NULL của
> `password_hash` và CHECK cũ của `bookings.status` để chấp nhận `PENDING_PAYMENT` / `EXPIRED`.

### Kịch bản demo báo cáo giữa kỳ

1. Cửa sổ ẩn danh: đăng nhập `staff@stayvibe.vn` → menu tài khoản → **Bảng đặt phòng trực tiếp** (badge "Trực tuyến").
2. Cửa sổ thường: đăng nhập `linhquang@stayvibe.vn` → đặt phòng tại chi nhánh đó, chọn **Chuyển khoản**.
   - Trang xác nhận hiện đồng hồ đếm ngược; màn hình lễ tân hiện đơn mới ngay lập tức (không reload).
   - Mailpit nhận email kèm mã QR; RabbitMQ UI thấy message qua `booking.created.queue` và `hotel.notification.queue`.
3. Chạy backend với `BOOKING_HOLD_DURATION=PT1M` để xem worker tự hủy giữ chỗ sau 1 phút (trạng thái `EXPIRED`,
   phòng trống tăng lại) – hoặc bấm **Đã nhận chuyển khoản** ở màn hình lễ tân trước khi hết giờ.
4. Gọi API không token → `401`; token của `staff` gọi `POST /api/v1/bookings` → `403`.

Lấy token bằng dòng lệnh (client `stayvibe-dev-cli` chỉ dành cho dev):

```bash
TOKEN=$(curl -s -d grant_type=password -d client_id=stayvibe-dev-cli \
  -d username=linhquang@stayvibe.vn -d password='StayVibe@123' \
  http://localhost:8180/realms/stayvibe/protocol/openid-connect/token | jq -r .access_token)
curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/v1/me
```

### Giới hạn đã biết / hướng mở rộng

- Event có thể mất nếu tiến trình chết đúng giữa commit và publish → production dùng **Transactional Outbox**.
  Riêng hết hạn giữ chỗ đã có sweeper bù.
- WebSocket dùng simple broker trong bộ nhớ (một instance). Scale ngang: `enableStompBrokerRelay` qua plugin `rabbitmq_stomp`.
- Plugin delayed exchange lưu message trên một node (không replicate) – chấp nhận được nhờ sweeper.

## Chạy Backend

```bash
createdb stayvibe                      # tạo database PostgreSQL
cd backend
DATABASE_USERNAME=postgres DATABASE_PASSWORD=postgres mvn spring-boot:run
```

Biến môi trường (mặc định trong `application.yml`): `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`,
`DATABASE_USERNAME`, `DATABASE_PASSWORD`, `CORS_ALLOWED_ORIGINS`, `SEED_ENABLED`, `SPRING_PROFILES_ACTIVE` (`dev` | `prod`),
`KEYCLOAK_ISSUER_URI`, `KEYCLOAK_JWK_SET_URI`, `KEYCLOAK_AUDIENCE`, `RABBITMQ_HOST`/`PORT`/`USERNAME`/`PASSWORD`/`VIRTUAL_HOST`,
`MAIL_HOST`, `MAIL_PORT`, `BOOKING_HOLD_DURATION`, `MESSAGING_ENABLED` (`false` = chạy không cần RabbitMQ).

Ở profile `dev`, Hibernate tự tạo bảng (`ddl-auto: update`) và `DevelopmentDataSeeder` nạp 16 khách sạn mẫu,
15 tiện ích và 6 tài khoản mẫu (mật khẩu tạm `StayVibe@123`) khi database còn trống.

Chạy test tích hợp (dùng H2 chế độ PostgreSQL, không cần database, Keycloak hay RabbitMQ thật): `mvn test` – gồm
`BookingConcurrencyTest` mô phỏng 10 khách cùng tranh 4 phòng trong cùng một khoảnh khắc, kiểm tra 401/403 và quyền
theo chi nhánh (JWT giả lập bằng `spring-security-test`), và `BookingHoldExpirationTest` (giữ chỗ hết hạn mở lại phòng,
worker idempotent, đơn rollback không phát event).

### API

| Method | Endpoint                          | Mô tả                                   |
|--------|-----------------------------------|-----------------------------------------|
| GET    | `/api/v1/hotels/search`           | Tìm kiếm + lọc + sắp xếp + phân trang   |
| GET    | `/api/v1/hotels/featured?limit=8` | Khách sạn nổi bật                       |
| GET    | `/api/v1/hotels/{slug}`           | Chi tiết khách sạn và các loại phòng    |
| GET    | `/api/v1/catalog/property-types`  | Loại hình lưu trú kèm số lượng          |
| GET    | `/api/v1/catalog/amenities`       | Danh mục tiện ích                       |
| GET    | `/api/v1/hotels/{id}/availability?checkInDate&checkOutDate&adults&children` | Kho phòng trống theo khoảng ngày |
| GET    | `/api/v1/hotels/{id}/reviews?page&size` | Danh sách đánh giá                |
| GET    | `/api/v1/hotels/{id}/reviews/summary` | Điểm tổng hợp & phân bố             |
| GET    | `/api/v1/bookings/quote?roomTypeId&checkInDate&checkOutDate&numberOfRooms` | Báo giá chính thức |
| POST   | `/api/v1/bookings`                | 🔒 CUSTOMER – tạo đơn (409 hết phòng, 402 thẻ bị từ chối) |
| GET    | `/api/v1/bookings/{bookingCode}`  | 🔒 Chủ đơn hoặc nhân sự chi nhánh       |
| POST   | `/api/v1/bookings/{bookingCode}/cancel` | 🔒 Chủ đơn / nhân sự chi nhánh – hủy, trả phòng về kho |
| GET    | `/api/v1/me`                      | 🔒 Hồ sơ + chi nhánh được vận hành (đồng bộ tài khoản Keycloak) |
| GET    | `/api/v1/staff/hotels/{id}/bookings` | 🔒 STAFF/VENDOR/ADMIN của chi nhánh – 50 đơn gần nhất |
| POST   | `/api/v1/staff/bookings/{code}/confirm-payment` | 🔒 Xác nhận đã nhận chuyển khoản trong hạn giữ chỗ |
| WS     | `/ws` (STOMP)                     | 🔒 JWT ở frame CONNECT; subscribe `/topic/hotels/{id}/bookings` |

Tham số của `/search`: `destination`, `checkInDate`, `checkOutDate` (yyyy-MM-dd), `adults`, `children`,
`minimumPrice`, `maximumPrice`, `minimumRating` (thang 10), `starRatings`, `propertyTypes`, `amenityCodes`
(mảng: lặp key hoặc phân tách bằng dấu phẩy), `sortBy` (`RECOMMENDED`, `PRICE_ASCENDING`, `PRICE_DESCENDING`,
`RATING_DESCENDING`, `STAR_RATING_DESCENDING`), `page`, `size`.

## Chạy Frontend

```bash
cd frontend
npm install
cp .env.example .env.local   # đặt STAYVIBE_API_BASE_URL=http://localhost:8080 để dùng backend thật
npm run dev                  # http://localhost:3000
```

Nếu để trống `STAYVIBE_API_BASE_URL`, frontend tự dùng **Mock API** (`src/lib/mock`) với cùng dữ liệu và cùng
logic lọc như backend – tiện cho việc phát triển giao diện độc lập.
