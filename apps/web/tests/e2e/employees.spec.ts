import { expect, Page, test } from "@playwright/test";

const user = { id: "user-1", companyId: "company-1", name: "Maya Saleh", email: "owner@example.com", role: "OWNER" };
const employees = Array.from({ length: 150 }, (_, index) => ({
  id: `emp-${index + 1}`,
  name: `Employee ${String(index + 1).padStart(3, "0")}`,
  jobTitle: "Designer",
  agreedDailyMinutes: 480,
  status: "ACTIVE"
}));

// Mirrors the API contract: `{ data, meta }` side by side, and HTTP 400 above 100 per page.
async function mockApi(page: Page) {
  await page.route("**/api/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const path = url.pathname.replace("/api/v1", "");
    if (path === "/employees") {
      const pageNumber = Number(url.searchParams.get("page") ?? 1);
      const limit = Number(url.searchParams.get("limit") ?? 20);
      if (limit > 100) return route.fulfill({ status: 400, contentType: "application/json", body: "{}" });
      const matches = employees.filter((employee) => employee.name.includes(url.searchParams.get("search") ?? ""));
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          data: matches.slice((pageNumber - 1) * limit, pageNumber * limit),
          meta: { page: pageNumber, limit, total: matches.length, totalPages: Math.ceil(matches.length / limit) }
        })
      });
    }
    let data: unknown = [];
    if (path === "/auth/me") data = user;
    else if (path === "/company") data = { id: "company-1", name: "Summit Labs", language: "en" };
    else if (path === "/notifications") data = { unreadCount: 0, items: [] };
    else if (path === "/policies/labor") data = {};
    else if (path === "/attendance/timesheet") data = { manualTimesheetEnabled: true, rows: [] };
    else if (path === "/payroll/runs") data = [{ id: "run-1", status: "DRAFT", currency: "ILS", totalGross: 0, totalTax: 0, totalNet: 0, period: { month: "2026-06" } }];
    else if (path === "/payroll/runs/run-1") data = { id: "run-1", period: { month: "2026-06" }, employeeSnapshots: [] };
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data }) });
  });
}

test.beforeEach(async ({ page }) => mockApi(page));

test("dashboard shows the total employee count", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByText("150", { exact: true })).toBeVisible();
});

test("directory lists every employee and still searches", async ({ page }) => {
  await page.goto("/admin/employees");
  await expect(page.locator("tbody tr")).toHaveCount(150);
  await page.getByLabel("Search").fill("Employee 14");
  await expect(page.locator("tbody tr")).toHaveCount(10);
});

test("payroll picker offers every employee", async ({ page }) => {
  await page.goto("/admin/payroll");
  await page.getByRole("button", { name: "Open", exact: true }).click();
  await page.getByRole("combobox", { name: "Employee" }).click();
  await expect(page.getByRole("option", { name: /^Employee \d+$/ })).toHaveCount(150);
});

test("settings manager picker offers every employee", async ({ page }) => {
  await page.goto("/admin/settings");
  await page.getByRole("combobox", { name: "Manager" }).click();
  await expect(page.getByRole("option", { name: /^Employee \d+$/ })).toHaveCount(150);
});

test("timesheet picker offers every employee", async ({ page }) => {
  await page.goto("/admin/timesheets");
  await page.getByRole("combobox", { name: "Employee" }).click();
  await expect(page.getByRole("option")).toHaveCount(150);
});
