import { expect, Page, test } from "@playwright/test";

const user = { id: "user-1", companyId: "company-1", name: "Maya Saleh", email: "owner@example.com", role: "OWNER" };
const stamps = { companyId: "company-1", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" };
const branch = { ...stamps, id: "branch-1", name: "Ramallah HQ", city: "Ramallah", address: null, isPhysicalOffice: true, latitude: "31.9", longitude: "35.2", allowedRadiusMeters: 150, allowedIpCidrs: [], wifiHints: [], attendanceValidationEnabled: false, status: "ACTIVE" };
const holiday = { ...stamps, id: "holiday-1", date: "2026-05-01", year: 2026, nameEn: "Labour Day", nameAr: "عيد العمال", type: "PUBLIC", observed: true, optional: false, active: true, sourceNotes: null };
const employee = { ...stamps, id: "emp-1", name: "Lina Odeh", email: "lina@example.com", phone: null, jobTitle: "Designer", startDate: "2024-02-01T00:00:00.000Z", agreedDailyMinutes: 480, status: "ACTIVE", departmentId: null, managerId: null, branchId: "branch-1", branch, department: null, manager: null, account: null, emergencyName: null, emergencyPhone: null };

// Collects what each edit form sends; the API rejects any field it does not know.
async function mockApi(page: Page) {
  const patches: Record<string, any> = {};
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname.replace("/api/v1", "");
    if (route.request().method() === "PATCH") patches[path] = route.request().postDataJSON();
    let body: unknown = { data: [] };
    if (path === "/auth/me") body = { data: user };
    else if (path === "/company") body = { data: { id: "company-1", name: "Summit Labs", language: "en" } };
    else if (path === "/notifications") body = { data: { unreadCount: 0, items: [] } };
    else if (path === "/policies/labor") body = { data: {} };
    else if (path === "/policies/holidays") body = { data: [holiday] };
    else if (path === "/company/branches") body = { data: [branch] };
    else if (path === "/employees") body = { data: [employee], meta: { page: 1, limit: 100, total: 1, totalPages: 1 } };
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  });
  return patches;
}

test("holiday edit sends only the form fields and keeps the date", async ({ page }) => {
  const patches = await mockApi(page);
  await page.goto("/admin/settings");
  await page.locator("tr", { hasText: "Labour Day" }).getByRole("button", { name: "Edit" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(patches["/policies/holidays/holiday-1"]).toEqual({ date: "2026-05-01", nameEn: "Labour Day", nameAr: "عيد العمال", type: "PUBLIC", observed: true, optional: false, active: true, sourceNotes: "" });
});

test("branch edit sends only the form fields and can clear the location", async ({ page }) => {
  const patches = await mockApi(page);
  await page.goto("/admin/settings");
  await page.locator("tr", { hasText: "Ramallah HQ" }).getByRole("button", { name: "Edit" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("[name=latitude]").fill("");
  await dialog.locator("[name=longitude]").fill("");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toHaveCount(0);
  expect(patches["/company/branches/branch-1"]).toEqual({ name: "Ramallah HQ", city: "Ramallah", address: "", isPhysicalOffice: true, latitude: null, longitude: null, allowedRadiusMeters: 150, allowedIpCidrs: [], wifiHints: [], attendanceValidationEnabled: false });
});

test("employee edit sends only the form fields and can clear the branch", async ({ page }) => {
  const patches = await mockApi(page);
  await page.goto("/admin/employees");
  await page.locator("tr", { hasText: "Lina Odeh" }).getByRole("button", { name: "Edit" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("combobox", { name: "Branch" }).click();
  await page.getByRole("option", { name: "No branch" }).click();
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toHaveCount(0);
  expect(patches["/employees/emp-1"]).toEqual({ name: "Lina Odeh", email: "lina@example.com", phone: "", jobTitle: "Designer", startDate: "2024-02-01", agreedDailyMinutes: 480, departmentId: null, managerId: null, branchId: null, emergencyName: "", emergencyPhone: "" });
});

test("holiday year selector loads and seeds the chosen year", async ({ page }) => {
  await mockApi(page);
  await page.goto("/admin/settings");
  await page.getByRole("combobox", { name: "Year" }).click();
  const loaded = page.waitForRequest((request) => request.url().includes("/policies/holidays?year=2027"));
  await page.getByRole("option", { name: "2027" }).click();
  await loaded;
  const seeded = page.waitForRequest((request) => request.url().includes("/seed-palestinian"));
  await page.getByRole("button", { name: "Seed Palestinian 2027 holidays" }).click();
  expect((await seeded).postDataJSON()).toEqual({ year: 2027, reset: false });
});
