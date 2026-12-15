const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { execFileSync } = require("node:child_process");
const { chromium } = require("playwright");

async function main() {
  const config = JSON.parse(readFileSync(0, "utf8"));
  assert.equal(config.isolated, true, "Browser failover requires an isolated stack.");
  assert.match(config.project, /^stayvibe-product-[a-z0-9-]+$/);
  const compose = ["compose", "--env-file", config.envFile, "-p", config.project,
    "-f", "docker-compose.yml", "-f", "compose.app.yml", "-f", "compose.scale.yml"];
  const runCompose = (...args) => execFileSync("docker", [...compose, ...args], { stdio: "inherit" });
  const startBackend = (name) =>
    runCompose("up", "-d", "--no-build", "--no-deps", "--wait", "--wait-timeout", "150", name);
  const staff = config.staff;
  const browser = await chromium.launch({ executablePath: config.browser, headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    runCompose("stop", "-t", "8", "backend-b");
    await page.addInitScript(() => {
      window.stayvibeSocketCount = 0;
      const BrowserWebSocket = window.WebSocket;
      window.WebSocket = class extends BrowserWebSocket {
        constructor(...args) {
          super(...args);
          if (new URL(args[0], location.origin).pathname === "/ws") {
            this.addEventListener("open", () => window.stayvibeSocketCount++);
          }
        }
      };
    });
    await page.goto(config.origin + "/login?callbackUrl=/staff/bookings", { waitUntil: "domcontentloaded" });
    await page.locator("#username").fill(staff.username);
    await page.locator("#password").fill(staff.password);
    await page.locator("#kc-login").click();
    await page.getByText("Trực tuyến", { exact: true }).waitFor({ timeout: 25000 });
    const initial = await page.evaluate(() => window.stayvibeSocketCount);
    assert.ok(initial >= 1);
    const url = config.origin + "/api/v1/hotels/featured?limit=1";
    const initialRead = await page.request.get(url);
    assert.equal(initialRead.headers()["x-stayvibe-instance"], "backend-a");
    startBackend("backend-b");
    runCompose("stop", "-t", "8", "backend-a");
    await page.waitForFunction((count) => window.stayvibeSocketCount > count, initial, { timeout: 30000 });
    await page.getByText("Trực tuyến", { exact: true }).waitFor({ timeout: 25000 });
    for (let attempt = 0; attempt < 10; attempt++) {
      const result = await page.request.get(url);
      assert.equal(result.status(), 200);
      assert.equal(result.headers()["x-stayvibe-instance"], "backend-b");
    }
    const input = page.getByLabel("Mã đơn hoặc tên khách");
    await input.fill("stayvibe-reconnect-fixture-unmatched");
    await page.getByRole("button", { name: "Tìm đơn" }).click();
    await page.getByText("Không có đơn phù hợp.", { exact: true }).waitFor();
    console.log("Staff STOMP switched from A to B automatically after A stopped; 10/10 reads returned HTTP 200 from B.");
  } finally {
    await browser.close();
    startBackend("backend-a");
    startBackend("backend-b");
  }
}

main().catch((error) => {
  console.error(error.message.split("\n")[0]);
  process.exitCode = 1;
});
