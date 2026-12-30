import { expect, Page, test } from "@playwright/test";

const user = { id: "user-1", companyId: "company-1", name: "Maya Saleh", email: "owner@example.com", role: "OWNER" };

async function mockApp(page: Page, language: "en" | "ar" = "en") {
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname.replace("/api/v1", "");
    let data: unknown = {};
    let meta: unknown;
    if (path === "/auth/me") data = user;
    else if (path === "/company") data = { id: "company-1", name: "Summit Labs", language };
    else if (path === "/notifications") data = { unreadCount: 2, items: [{ id: "note-1", title: "Leave approved", body: "Your request was approved.", createdAt: "2026-06-19T09:00:00Z", readAt: null }] };
    else if (path.startsWith("/employees")) {
      data = [{ id: "emp-1", name: "Lina Haddad", email: "lina@example.com", jobTitle: "Designer", agreedDailyMinutes: 480, status: "ACTIVE" }];
      meta = { page: 1, limit: 20, total: 12, totalPages: 1 };
    }
    else if (path === "/jobs") data = [{ id: "job-1", title: "Product Designer", location: "Ramallah", status: "PUBLISHED", publicSlug: "product-designer", _count: { candidates: 4 } }];
    else if (path === "/candidates") data = [{ id: "candidate-1", name: "Omar", stage: "NEW" }];
    else if (path === "/company/departments" || path === "/company/branches") data = [];
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data, meta }) });
  });
}

// The header greeting and dialog dates follow the clock, so pin it for the screenshots.
test.use({ timezoneId: "Asia/Hebron" });
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-06-19T06:00:00Z"));
});

test("desktop shell uses the locked Mountain layout", async ({ page }) => {
  await mockApp(page);
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/admin");
  await expect(page.getByText("HorizonPS", { exact: true })).toBeVisible();
  await expect(page.getByText("Administration", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Company Admin" })).toBeVisible();
  await page.getByLabel(/notifications/i).click();
  await expect(page.getByText("Leave approved")).toBeVisible();
  await expect(page).toHaveScreenshot("desktop-admin.png", { fullPage: true });
});

test("mobile shell opens and closes the temporary drawer", async ({ page }) => {
  await mockApp(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin");
  await expect(page.getByText("HorizonPS", { exact: true })).toBeHidden();
  await page.getByLabel("Open navigation").click();
  await expect(page.getByText("HorizonPS", { exact: true })).toBeVisible();
  await expect(page).toHaveScreenshot("mobile-drawer.png", { fullPage: true, maxDiffPixels: 30 });
  await page.getByRole("button", { name: "People & Time" }).click();
  await page.getByRole("link", { name: /employees/i }).click();
  await expect(page.getByText("HorizonPS", { exact: true })).toBeHidden();
});

test("header greets the user by time of day", async ({ page }) => {
  await mockApp(page);
  for (const [time, greeting] of [["06:00", "Good morning"], ["10:00", "Good afternoon"], ["16:00", "Good evening"]]) {
    await page.clock.setFixedTime(new Date(`2026-06-19T${time}:00Z`));
    await page.goto("/admin");
    await expect(page.getByText(`${greeting}, Maya Saleh`)).toBeVisible();
  }
});

test("notification badge stays compact", async ({ page }) => {
  await mockApp(page);
  await page.goto("/admin");
  const badge = page.locator(".MuiBadge-badge");
  await expect(badge).toHaveText("2");
  expect((await badge.boundingBox())!.width).toBeLessThan(22);
});

test("dark mode button switches the theme and survives a refresh", async ({ page }) => {
  await mockApp(page);
  await page.goto("/admin/employees");
  await expect(page.getByText("Lina Haddad")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(20, 23, 29)");
  await page.reload();
  await expect(page.getByText("Lina Haddad")).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(20, 23, 29)");
  await page.mouse.move(0, 0);
  await expect(page).toHaveScreenshot("dark-employees.png", { fullPage: true });
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("the device setting applies until a mode is chosen", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await mockApp(page);
  await page.goto("/admin");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("sidebar groups stay open until a refresh", async ({ page }) => {
  await mockApp(page);
  await page.setViewportSize({ width: 1280, height: 640 });
  await page.goto("/admin/employees");
  const people = page.getByRole("button", { name: "People & Time" });
  const hiring = page.getByRole("button", { name: "Hiring" });
  await expect(people).toHaveAttribute("aria-expanded", "true");
  await expect(hiring).toHaveAttribute("aria-expanded", "false");
  await hiring.click();
  await page.getByRole("link", { name: "Candidates" }).click();
  await expect(page).toHaveURL(/\/admin\/candidates$/);
  await expect(people).toHaveAttribute("aria-expanded", "true");
  await expect(hiring).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("button", { name: "Logout" })).toBeInViewport();
  await page.reload();
  await expect(hiring).toHaveAttribute("aria-expanded", "true");
  await expect(people).toHaveAttribute("aria-expanded", "false");
  await expect.poll(() => page.locator("nav.slim-scroll").evaluate((nav) => nav.scrollHeight - nav.clientHeight)).toBeLessThanOrEqual(0);
});

test("filters above a table keep the card padding", async ({ page }) => {
  await mockApp(page);
  await page.goto("/admin/employees");
  await expect(page.getByText("Lina Haddad")).toBeVisible();
  const gap = await page.getByLabel("Search").evaluate((input) => {
    const field = input.closest(".MuiTextField-root")!;
    const outer = field.parentElement!.getBoundingClientRect();
    const inner = field.getBoundingClientRect();
    return { top: inner.top - outer.top, left: inner.left - outer.left };
  });
  expect(gap).toEqual({ top: 20, left: 20 });
});

test("Arabic switches the shell to RTL", async ({ page }) => {
  await mockApp(page, "ar");
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/admin");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("body")).toHaveCSS("font-family", /IBM Plex Sans Arabic/i);
  await expect(page).toHaveScreenshot("rtl-admin.png", { fullPage: true });
});

test("public and authentication surfaces use elevated cards", async ({ page }) => {
  await page.route("**/api/v1/jobs/public", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: [{ id: "job-1", title: "Product Designer", company: { name: "Summit Labs" }, location: "Ramallah", jobType: "Full-time", publicSlug: "product-designer" }] }) }));
  await page.route("**/api/v1/auth/me", (route) => route.fulfill({ status: 401, contentType: "application/json", body: "{}" }));
  await page.goto("/jobs");
  await expect(page.getByText("Product Designer")).toBeVisible();
  await expect(page).toHaveScreenshot("public-jobs.png", { fullPage: true });
  await page.goto("/login");
  await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
  await expect(page.locator("form")).toHaveCSS("border-radius", "16px");
});

test("table page and dialog inherit shared styling", async ({ page }) => {
  await mockApp(page);
  await page.goto("/admin/employees");
  await expect(page.getByText("Lina Haddad")).toBeVisible();
  await page.getByRole("button", { name: /add employee/i }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCSS("border-radius", "16px");
  await expect(page).toHaveScreenshot("employee-dialog.png", { fullPage: true });
});
