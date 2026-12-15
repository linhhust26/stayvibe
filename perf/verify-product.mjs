import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

const config = JSON.parse(readFileSync(0, "utf8"));
assert.equal(config.isolated, true, "Use an isolated database and realm");
const publicOrigin = config.origin;
const apiA = config.apiA ?? publicOrigin;
const apiB = config.apiB ?? publicOrigin;
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(base, path, { token, method = "GET", body, expected = 200 } = {}) {
  const res = await fetch(new URL(path, base), {
    method, headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(15000),
  });
  const result = await res.json().catch(() => null);
  if (expected !== null) {
    assert.equal(res.status, expected, method + " " + path + ": " + (result?.errorCode ?? ""));
  }
  return { result, status: res.status, instance: res.headers.get("x-stayvibe-instance") };
}

async function login(role, index = 0) {
  const account = config.accounts.filter((user) => user.realmRoles.includes(role))[index];
  const form = new URLSearchParams({
    grant_type: "password", client_id: "stayvibe-dev-cli",
    username: account.username, password: account.credentials[0].value,
  });
  const response = await fetch(new URL("/realms/stayvibe/protocol/openid-connect/token", config.identity), {
    method: "POST", body: form, signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, 200, "Keycloak token for " + role);
  const oauth = await response.json();
  const profile = (await request(apiA, "/api/v1/me", { token: oauth.access_token })).result;
  return { token: oauth.access_token, profile };
}

function stomp(base, token, id) {
  const url = new URL("/ws", base);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  const socket = new WebSocket(url.href, ["v12.stomp"]);
  const frames = [];
  socket.addEventListener("open", () => socket.send(
    "CONNECT\naccept-version:1.2\nheart-beat:0,0\nAuthorization:Bearer " + token + "\n\n\0"
  ));
  socket.addEventListener("message", async (event) => {
    const payload = typeof event.data === "string" ? event.data : await event.data.text();
    for (const frame of payload.split("\0").map((value) => value.trim()).filter(Boolean)) {
      frames.push(frame);
      if (frame.startsWith("CONNECTED")) socket.send(
        "SUBSCRIBE\nid:test\nreceipt:subscribed\ndestination:/topic/hotels." + id + ".bookings\n\n\0"
      );
    }
  });
  return {
    close: () => socket.close(),
    async wait(predicate) {
      for (let attempt = 0; attempt < 425; attempt++) {
        const frame = frames.find(predicate);
        if (frame) return frame;
        await delay(200);
      }
      assert.fail("Expected STOMP frame not observed for " + url.host + ". Received: " + frames.map((frame) => frame.split("\n")[0]));
    },
  };
}

function format(offset) {
  const local = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
  const date = new Date(local + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}
const bookingForm = (type, arrive, departure, method = "PAY_AT_HOTEL") => ({
  idempotencyKey: randomUUID(), roomTypeId: type, checkInDate: format(arrive), checkOutDate: format(departure),
  numberOfRooms: 1, adults: 2, children: 0, paymentMethod: method,
  guest: { fullName: "Khách kiểm thử tích hợp", email: "stayvibe-integration@example.invalid", phoneNumber: "0900000000" },
});

const buyer = await login("CUSTOMER");
const another = await login("CUSTOMER", 1);
const frontDesk = await login("STAFF");
const vendor = await login("VENDOR");
const admin = await login("ADMIN");
const branch = frontDesk.profile.operableHotels[0];
const property = (await request(apiA, "/api/v1/hotels/" + branch.slug)).result;
const other = (await request(apiA, "/api/v1/hotels/featured")).result.find((hotel) => hotel.id !== branch.id);
const type = property.roomTypes.find((item) => item.maxAdults >= 2).id;
const testOffset = config.testOffset ?? 24;

const instances = new Set();
for (let n = 0; n < 8; n++) {
  const result = await request(publicOrigin, "/api/v1/hotels/featured?limit=1");
  instances.add(result.instance);
}
console.log("Nginx instances", [...instances].sort().join(", "));
if (config.apiA && config.apiB) assert.deepEqual([...instances].sort(), ["backend-a", "backend-b"]);

await request(apiB, "/api/v1/staff/hotels/" + other.id + "/bookings/search", { token: frontDesk.token, expected: 403 });
const rejected = stomp(apiB, frontDesk.token, other.id);
try { await rejected.wait((frame) => frame.startsWith("ERROR")); } finally { rejected.close(); }
console.log("Staff denied in unrelated branch over REST and STOMP");

const subscription = stomp(apiA, frontDesk.token, branch.id);
try {
  await subscription.wait((frame) => frame.startsWith("RECEIPT"));
  const create = (body, token = buyer.token, base = apiA, expected = 201) =>
    request(base, "/api/v1/bookings", { method: "POST", token, body, expected });
  const hold = bookingForm(type, testOffset, testOffset + 1, "BANK_TRANSFER");
  const initial = await create(hold, buyer.token, apiB);
  const code = initial.result.bookingCode;
  assert.equal(initial.result.status, "PENDING_PAYMENT");
  const holdMs = Date.parse(initial.result.holdExpiresAt) - Date.parse(initial.result.createdAt);
  assert.ok(Math.abs(holdMs - 60000) < 2000, "Expected demo hold duration of one minute");
  await subscription.wait((frame) => frame.startsWith("MESSAGE") && frame.includes(code));
  console.log("Pending booking", code, "published from", initial.instance, "and received on WebSocket", new URL(apiA).host, "with hold", holdMs, "ms");
  const transferable = (await create(bookingForm(type, testOffset + 2, testOffset + 3, "BANK_TRANSFER"), buyer.token, apiB)).result;
  await subscription.wait((frame) => frame.startsWith("MESSAGE") && frame.includes(transferable.bookingCode));
  const payment = await request(apiA, "/api/v1/staff/bookings/" + transferable.bookingCode + "/confirm-payment",
    { method: "POST", token: frontDesk.token });
  assert.equal(payment.result.paymentStatus, "PAID");
  assert.equal(payment.result.status, "CONFIRMED");
  await subscription.wait((frame) => frame.includes("BOOKING_PAYMENT_CONFIRMED") && frame.includes(transferable.bookingCode));
  if (config.apiA && config.apiB) {
    let messageId;
    for (let attempt = 0; attempt < 25 && !messageId; attempt++) {
      const mailbox = await (await fetch("http://mailpit:8025/api/v1/messages")).json();
      messageId = mailbox.messages?.find((message) => message.Subject.includes(code))?.ID;
      if (!messageId) await delay(500);
    }
    assert.ok(messageId, "Confirmation mail reached Mailpit");
    const email = await (await fetch("http://mailpit:8025/api/v1/message/" + messageId)).json();
    assert.ok(JSON.stringify(email).includes("cid:booking-qr"), "Message embeds booking QR");
    console.log("Mailpit received confirmation with inline QR");
  }

  const same = await create(hold, buyer.token, apiB);
  assert.equal(same.result.bookingCode, code);
  const list = (await request(apiB, "/api/v1/bookings?status=PENDING_PAYMENT", { token: buyer.token })).result;
  assert.ok(list.content.some((item) => item.bookingCode === code));
  const hidden = (await request(apiB, "/api/v1/bookings", { token: another.token })).result;
  assert.ok(!hidden.content.some((item) => item.bookingCode === code));
  await request(apiB, "/api/v1/bookings/" + code + "/cancel", { method: "POST", token: another.token, expected: 404 });
  await subscription.wait((frame) => frame.includes("BOOKING_EXPIRED") && frame.includes(code));
  assert.equal((await request(apiB, "/api/v1/bookings/" + code, { token: buyer.token })).result.status, "EXPIRED");
  const latePayment = await request(apiA, "/api/v1/staff/bookings/" + code + "/confirm-payment",
    { method: "POST", token: frontDesk.token, expected: 400 });
  assert.equal(latePayment.result.errorCode, "BOOKING_NOT_PENDING_PAYMENT");
  const quote = "/api/v1/bookings/quote?roomTypeId=" + type + "&checkInDate=" + hold.checkInDate + "&checkOutDate=" + hold.checkOutDate;
  const available = (await request(apiB, quote)).result.availableRooms;
  assert.ok(available > 0);
  const rebooked = (await create({ ...hold, idempotencyKey: randomUUID(), paymentMethod: "PAY_AT_HOTEL" })).result;
  await delay(Math.max(0, Date.parse(transferable.holdExpiresAt) - Date.now() + 4000));
  assert.equal((await request(apiB, "/api/v1/bookings/" + transferable.bookingCode, { token: buyer.token })).result.status, "CONFIRMED");
  console.log("Expired", code, "late payment HTTP 400, same dates rebooked as", rebooked.bookingCode);
  console.log("Confirmed", transferable.bookingCode, "remained CONFIRMED after its hold deadline; owner-only history and idempotency verified");

  const cancellable = (await create(bookingForm(type, testOffset + 1, testOffset + 2))).result;
  const cancellation = (await request(apiB, "/api/v1/bookings/" + cancellable.bookingCode + "/cancel",
    { method: "POST", token: buyer.token })).result;
  assert.equal(cancellation.status, "CANCELLED");

  const stay = (await create(bookingForm(type, 0, 1))).result;
  const operation = "/api/v1/staff/bookings/" + stay.bookingCode + "/stay-status?status=";
  for (const status of ["CHECKED_IN", "CHECKED_OUT"]) {
    assert.equal((await request(apiB, operation + status, { method: "POST", token: frontDesk.token })).result.status, status);
  }
  const review = { overallRating: 9, cleanlinessRating: 9, locationRating: 9, serviceRating: 9,
    valueRating: 8, travelerType: "FAMILY", title: "Kiểm thử tích hợp", content: "Xác minh lưu đánh giá từ đơn đã trả phòng." };
  const reviewPath = "/api/v1/bookings/" + stay.bookingCode + "/review";
  await request(apiB, reviewPath, { method: "POST", token: another.token, body: review, expected: 404 });
  await request(apiB, reviewPath, { method: "POST", token: buyer.token, body: review, expected: 201 });
  await request(apiB, reviewPath, { method: "POST", token: buyer.token, body: review, expected: 400 });
  console.log("Customer cancellation, Staff check-in/out and one review per stay verified");

  const before = (await request(apiB, quote)).result.availableRooms;
  const attempts = await Promise.all(Array.from({ length: before + 3 }, (_, i) =>
    create(bookingForm(type, testOffset, testOffset + 1), i % 2 ? buyer.token : another.token, i % 2 ? apiA : apiB, null)));
  assert.equal(attempts.filter((attempt) => attempt.status === 201).length, before);
  assert.equal(attempts.filter((attempt) => attempt.status === 409 && attempt.result.errorCode === "ROOM_UNAVAILABLE").length, 3);
  console.log("Cross-instance inventory race: allocated " + before + " available rooms and rejected 3 excess requests");

  await request(apiA, "/api/v1/vendor/dashboard", { token: vendor.token });
  await request(apiA, "/api/v1/admin/dashboard", { token: admin.token });
  await request(apiB, "/api/v1/admin/users", { token: vendor.token, expected: 403 });
  const form = { name: "Cơ sở kiểm thử " + randomUUID().slice(0, 8), propertyType: "HOTEL", starRating: 3,
    addressLine: "Địa chỉ kiểm thử", city: "Hà Nội", imageUrls: [], amenityCodes: [] };
  const newHotel = (await request(apiA, "/api/v1/vendor/hotels", { method: "POST", token: vendor.token, body: form, expected: 201 })).result;
  await request(apiA, "/api/v1/hotels/" + newHotel.slug, { expected: 404 });
  const vendorHotel = "/api/v1/vendor/hotels/" + newHotel.id;
  const newType = (await request(apiA, vendorHotel + "/room-types", {
    method: "POST", token: vendor.token, expected: 201,
    body: { name: "Tiêu chuẩn", basePrice: 460000, maxAdults: 2, maxChildren: 0, bedType: "DOUBLE",
      bedCount: 1, imageUrls: [], amenityCodes: [], active: true },
  })).result;
  await request(apiA, vendorHotel + "/room-types/" + newType.id + "/rooms", {
    method: "POST", token: vendor.token, expected: 201, body: { roomNumber: "A01", status: "AVAILABLE" },
  });
  await request(apiB, vendorHotel + "/submit", { method: "POST", token: vendor.token });
  const moderate = "/api/v1/admin/hotels/" + newHotel.id + "/moderation";
  await request(apiB, moderate, { method: "POST", token: admin.token, body: { status: "REJECTED", reason: "Bổ sung mô tả" } });
  await request(apiA, vendorHotel, { method: "POST", token: vendor.token, body: { ...form, description: "Hồ sơ kiểm thử" } });
  await request(apiB, vendorHotel + "/submit", { method: "POST", token: vendor.token });
  await request(apiB, moderate, { method: "POST", token: admin.token, body: { status: "ACTIVE" } });
  await request(apiA, "/api/v1/hotels/" + newHotel.slug);
  console.log("Vendor creates inventory, Admin rejects and approves, public listing follows moderation");
  const race = await Promise.all([
    create(bookingForm(newType.id, testOffset, testOffset + 1), buyer.token, apiA, null),
    create(bookingForm(newType.id, testOffset, testOffset + 1), another.token, apiB, null),
  ]);
  const winner = race.find((response) => response.status === 201);
  const loser = race.find((response) => response.status === 409);
  assert.ok(winner, "One booking must succeed on the one-room fixture");
  assert.equal(loser?.result.errorCode, "ROOM_UNAVAILABLE");
  assert.deepEqual(race.map((response) => response.instance), ["backend-a", "backend-b"]);
  console.log("One-room race: HTTP 201 on", winner.instance, "for", winner.result.bookingCode,
    "and HTTP 409 ROOM_UNAVAILABLE on", loser.instance);

  const userPath = "/api/v1/admin/users/" + another.profile.id;
  const selfPath = "/api/v1/admin/users/" + admin.profile.id;
  const guard = await request(apiB, selfPath + "/status", {
    method: "POST", token: admin.token, body: { enabled: false }, expected: 400,
  });
  assert.equal(guard.result.errorCode, "SELF_ADMIN_CHANGE");
  await request(apiB, userPath + "/role", { method: "POST", token: admin.token, body: { role: "STAFF" } });
  await request(apiB, userPath + "/assignment", { method: "POST", token: admin.token, body: { hotelId: branch.id } });
  await request(apiA, "/api/v1/me", { token: another.token, expected: 401 });
  await delay(1200);
  const promoted = await login("CUSTOMER", 1);
  assert.ok(promoted.profile.roles.includes("STAFF"));
  await request(apiB, userPath + "/status", { method: "POST", token: admin.token, body: { enabled: false } });
  await request(apiA, "/api/v1/me", { token: promoted.token, expected: 401 });
  await request(apiB, userPath + "/status", { method: "POST", token: admin.token, body: { enabled: true } });
  await request(apiB, userPath + "/role", { method: "POST", token: admin.token, body: { role: "CUSTOMER" } });
  console.log("Admin changed a fixture role, assigned branch, invalidated tokens and restored the fixture account");
} finally {
  subscription.close();
}
