import { Download } from "@mui/icons-material";
import { Button, Chip, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { DataPanel } from "../components/data-panel";
import { api, unwrap } from "../api/client";
import { useEnumLabel } from "../i18n/translation";

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const templates = ["ATTENDANCE", "LATENESS_ABSENCE", "LEAVE_BALANCE", "PAYROLL_SUMMARY", "EMPLOYEE_DIRECTORY", "HOLIDAY_IMPACT"];
const attendanceStatuses = ["PRESENT", "LATE", "ABSENT", "ON_LEAVE", "HOLIDAY", "MISSING_CHECKOUT", "WEEKEND"];
const officeStatuses = ["VALID", "OUTSIDE_RADIUS", "NO_LOCATION", "NO_ASSIGNED_OFFICE", "IP_MISMATCH", "OFFICE_INACTIVE"];

export function ReportsPage() {
  const { t } = useTranslation();
  const enumLabel = useEnumLabel();
  const qc = useQueryClient();
  const [month, setMonth] = useState(currentMonth());
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState("ATTENDANCE");
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);
  const [runResult, setRunResult] = useState<any | null>(null);
  const attendance = useQuery({ queryKey: ["monthly-attendance", month], queryFn: async () => unwrap<any>(await api.get(`/reports/monthly-attendance?month=${month}`)) });
  const leave = useQuery({ queryKey: ["leave-report", year], queryFn: async () => unwrap<any>(await api.get(`/reports/leave?year=${year}`)) });
  const metadata = useQuery({ queryKey: ["report-templates"], queryFn: async () => unwrap<any[]>(await api.get("/reports/templates")) });
  const definitions = useQuery({ queryKey: ["report-definitions"], queryFn: async () => unwrap<any[]>(await api.get("/reports/definitions")) });
  const templateMeta = useMemo(() => metadata.data?.find((item) => item.template === selectedTemplate), [metadata.data, selectedTemplate]);
  const activeColumns = selectedColumns.length ? selectedColumns : (templateMeta?.defaultColumns ?? []);
  const invalidate = () => qc.invalidateQueries({ queryKey: ["report-definitions"] });
  const saveDefinition = useMutation({
    mutationFn: async (payload: any) => unwrap<any>(editingId ? await api.patch(`/reports/definitions/${editingId}`, payload) : await api.post("/reports/definitions", payload)),
    onSuccess: (definition) => { setEditingId(definition.id); invalidate(); }
  });
  const runDefinition = useMutation({
    mutationFn: async (id: string) => unwrap<any>(await api.post(`/reports/definitions/${id}/run`)),
    onSuccess: setRunResult
  });
  const archiveDefinition = useMutation({ mutationFn: async (id: string) => unwrap(await api.patch(`/reports/definitions/${id}/archive`)), onSuccess: invalidate });

  async function downloadAttendance() {
    const response = await api.get(`/reports/monthly-attendance/export?month=${month}`, { responseType: "blob" });
    downloadBlob(response.data, `monthly-attendance-${month}.xlsx`);
  }

  async function downloadLeave() {
    const response = await api.get(`/reports/leave/export?year=${year}`, { responseType: "blob" });
    downloadBlob(response.data, `leave-usage-${year}.xlsx`);
  }

  async function downloadDefinition(definition: any) {
    const response = await api.get(`/reports/definitions/${definition.id}/export`, { responseType: "blob" });
    downloadBlob(response.data, `${definition.name}.xlsx`);
  }

  function onTemplateChange(template: string) {
    setSelectedTemplate(template);
    const next = metadata.data?.find((item) => item.template === template);
    setSelectedColumns(next?.defaultColumns ?? []);
  }

  function loadDefinition(definition: any) {
    setEditingId(definition.id);
    setSelectedTemplate(definition.template);
    setSelectedColumns(definition.columns ?? []);
    const form = document.getElementById("report-builder-form") as HTMLFormElement | null;
    if (form) {
      (form.elements.namedItem("name") as HTMLInputElement).value = definition.name;
      (form.elements.namedItem("description") as HTMLInputElement).value = definition.description ?? "";
      (form.elements.namedItem("language") as HTMLInputElement).value = definition.language ?? "en";
      (form.elements.namedItem("month") as HTMLInputElement).value = definition.filters?.month ?? currentMonth();
      (form.elements.namedItem("year") as HTMLInputElement).value = definition.filters?.year ?? String(new Date().getFullYear());
      (form.elements.namedItem("from") as HTMLInputElement).value = definition.filters?.from ?? "";
      (form.elements.namedItem("to") as HTMLInputElement).value = definition.filters?.to ?? "";
    }
  }

  function submitBuilder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const filters: any = {
      month: form.month || undefined,
      year: form.year ? Number(form.year) : undefined,
      from: form.from || undefined,
      to: form.to || undefined,
      statuses: String(form.statuses ?? "").split(",").map((item) => item.trim()).filter(Boolean),
      officeValidationStatuses: String(form.officeValidationStatuses ?? "").split(",").map((item) => item.trim()).filter(Boolean)
    };
    saveDefinition.mutate({
      name: form.name,
      description: form.description,
      template: selectedTemplate,
      language: form.language || "en",
      filters,
      columns: activeColumns
    });
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("reports.title")}</Typography>

      <DataPanel title={t("reports.quickReports")}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ mb: 2 }}>
          <TextField label={t("common.month")} type="month" size="small" value={month} onChange={(event) => setMonth(event.target.value)} InputLabelProps={{ shrink: true }} />
          <Button variant="outlined" startIcon={<Download />} onClick={downloadAttendance}>{t("reports.exportAttendance")}</Button>
          <TextField label={t("common.year")} type="number" size="small" value={year} onChange={(event) => setYear(event.target.value)} inputProps={{ min: 2020, max: 2100 }} />
          <Button variant="outlined" startIcon={<Download />} onClick={downloadLeave}>{t("reports.exportLeave")}</Button>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
          {Object.entries(attendance.data?.summary ?? {}).map(([status, count]) => <Chip key={status} size="small" label={`${enumLabel(status)}: ${count}`} />)}
          <Chip size="small" label={t("reports.requests", { count: leave.data?.totals?.requests ?? 0 })} />
        </Stack>
      </DataPanel>

      <DataPanel title={t("reports.savedReports")}>
        <Table size="small">
          <TableHead><TableRow><TableCell>{t("common.name")}</TableCell><TableCell>{t("reports.template")}</TableCell><TableCell>{t("common.language")}</TableCell><TableCell /></TableRow></TableHead>
          <TableBody>
            {(definitions.data ?? []).map((definition) => (
              <TableRow key={definition.id}>
                <TableCell>{definition.name}</TableCell>
                <TableCell>{enumLabel(definition.template)}</TableCell>
                <TableCell>{definition.language}</TableCell>
                <TableCell>
                  <Button size="small" onClick={() => loadDefinition(definition)}>{t("common.edit")}</Button>
                  <Button size="small" onClick={() => runDefinition.mutate(definition.id)}>{t("reports.run")}</Button>
                  <Button size="small" startIcon={<Download />} onClick={() => downloadDefinition(definition)}>{t("common.exportXlsx")}</Button>
                  <Button size="small" onClick={() => archiveDefinition.mutate(definition.id)}>{t("settings.archive")}</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>

      <DataPanel title={editingId ? t("reports.editReport") : t("reports.reportBuilder")}>
        <Stack component="form" id="report-builder-form" spacing={2} onSubmit={submitBuilder}>
          <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
            <TextField name="name" label={t("common.name")} size="small" required />
            <TextField name="description" label={t("reports.description")} size="small" />
            <TextField label={t("reports.template")} select size="small" value={selectedTemplate} onChange={(event) => onTemplateChange(event.target.value)} sx={{ minWidth: 220 }}>
              {templates.map((template) => <MenuItem key={template} value={template}>{enumLabel(template)}</MenuItem>)}
            </TextField>
            <TextField name="language" label={t("common.language")} select size="small" defaultValue="en">
              <MenuItem value="en">English</MenuItem>
              <MenuItem value="ar">العربية</MenuItem>
            </TextField>
          </Stack>
          <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
            <TextField name="month" label={t("common.month")} type="month" size="small" defaultValue={currentMonth()} InputLabelProps={{ shrink: true }} />
            <TextField name="year" label={t("common.year")} type="number" size="small" defaultValue={new Date().getFullYear()} />
            <TextField name="from" label={t("reports.from")} type="date" size="small" InputLabelProps={{ shrink: true }} />
            <TextField name="to" label={t("reports.to")} type="date" size="small" InputLabelProps={{ shrink: true }} />
          </Stack>
          <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
            <TextField name="statuses" label={t("reports.statuses")} size="small" helperText={attendanceStatuses.join(", ")} />
            <TextField name="officeValidationStatuses" label={t("attendance.officeValidation")} size="small" helperText={officeStatuses.join(", ")} />
          </Stack>
          <TextField
            label={t("reports.columns")}
            select
            size="small"
            SelectProps={{ multiple: true }}
            value={activeColumns}
            onChange={(event) => setSelectedColumns(typeof event.target.value === "string" ? event.target.value.split(",") : event.target.value)}
          >
            {(templateMeta?.columns ?? []).map((column: any) => <MenuItem key={column.key} value={column.key}>{column.labelEn}</MenuItem>)}
          </TextField>
          <Stack direction="row" spacing={1}>
            <Button type="submit" variant="contained">{editingId ? t("common.save") : t("reports.saveReport")}</Button>
            {editingId && <Button variant="outlined" onClick={() => { setEditingId(null); setSelectedColumns(templateMeta?.defaultColumns ?? []); }}>{t("reports.newReport")}</Button>}
          </Stack>
        </Stack>
      </DataPanel>

      {runResult && (
        <DataPanel title={t("reports.results", { count: runResult.totals?.rows ?? 0 })}>
          <Table size="small">
            <TableHead><TableRow>{runResult.columns.map((column: any) => <TableCell key={column.key}>{column.labelEn}</TableCell>)}</TableRow></TableHead>
            <TableBody>
              {(runResult.rows ?? []).slice(0, 50).map((row: any, index: number) => (
                <TableRow key={row.id ?? index}>{runResult.columns.map((column: any) => <TableCell key={column.key}>{String(row[column.key] ?? "-")}</TableCell>)}</TableRow>
              ))}
            </TableBody>
          </Table>
        </DataPanel>
      )}
    </Stack>
  );
}
