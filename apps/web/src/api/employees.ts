import { api, unwrapPage } from "./client";

// Highest page size the API accepts (PaginationQueryDto.limit).
const MAX_PAGE_SIZE = 100;

async function fetchEmployeePage(page: number, search: string) {
  return unwrapPage<any>(await api.get("/employees", { params: { page, limit: MAX_PAGE_SIZE, search: search || undefined } }));
}

export async function fetchAllEmployees(search = "") {
  const first = await fetchEmployeePage(1, search);
  const rest = await Promise.all(
    Array.from({ length: Math.max(first.meta.totalPages - 1, 0) }, (_, index) => fetchEmployeePage(index + 2, search))
  );
  return [first, ...rest].flatMap((page) => page.data);
}
