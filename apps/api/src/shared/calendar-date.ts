// Day-only dates are stored as the server's local midnight, so read them back in the same zone.
// Serialising them as UTC would show the previous day anywhere east of Greenwich.
export function calendarDate(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
