import { Add, Delete, Save } from "@mui/icons-material";
import { Alert, Box, Button, Chip, IconButton, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import { api, unwrap } from "../api/client";
import { fetchAllEmployees } from "../api/employees";
import { DataPanel } from "../components/data-panel";
import { useEnumLabel } from "../i18n/translation";
import { useAuth } from "../state/auth";

type DraftEntry = {
  workStart: string;
  workEnd: string;
  breakStart?: string | null;
  breakEnd?: string | null;
  comment?: string | null;
};

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

function formatMinutes(value: number) {
  const sign = value < 0 ? "-" : value > 0 ? "+" : "";
  const absolute = Math.abs(value);
  const hours = Math.floor(absolute / 60);
  const minutes = absolute % 60;
  return `${sign}${hours}:${String(minutes).padStart(2, "0")}`;
}

function blankEntry(): DraftEntry {
  return { workStart: "09:00", workEnd: "17:00", breakStart: "", breakEnd: "", comment: "" };
}

export function TimesheetPage() {
  const { t } = useTranslation();
  const enumLabel = useEnumLabel();
  const { user, hasRole } = useAuth();
  const location = useLocation();
  const qc = useQueryClient();
  const adminMode = location.pathname.startsWith("/admin");
  const canSelectEmployee = adminMode && hasRole("OWNER", "HR_ADMIN", "MANAGER");
  const canEdit = hasRole("OWNER", "HR_ADMIN") || (!adminMode && !!user?.employeeId);
  const [month, setMonth] = useState(currentMonth());
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [drafts, setDrafts] = useState<Record<string, DraftEntry[]>>({});

  const employees = useQuery({
    queryKey: ["employees", "timesheet-picker"],
    queryFn: () => fetchAllEmployees(),
    enabled: canSelectEmployee
  });
  const employeeRows = employees.data ?? [];

  useEffect(() => {
    if (canSelectEmployee && !selectedEmployeeId && employeeRows.length) {
      setSelectedEmployeeId(employeeRows[0].id);
    }
  }, [canSelectEmployee, employeeRows, selectedEmployeeId]);

  const queryString = useMemo(() => {
    const params = new URLSearchParams({ month });
    if (adminMode && selectedEmployeeId) params.set("employeeId", selectedEmployeeId);
    return params.toString();
  }, [adminMode, month, selectedEmployeeId]);

  const timesheet = useQuery({
    queryKey: ["timesheet", queryString],
    queryFn: async () => unwrap<any>(await api.get(`/attendance/timesheet?${queryString}`)),
    enabled: !adminMode || !!selectedEmployeeId
  });

  useEffect(() => {
    if (!timesheet.data?.rows) return;
    const nextDrafts: Record<string, DraftEntry[]> = {};
    for (const row of timesheet.data.rows) {
      nextDrafts[row.date] = row.entries.map((entry: any) => ({
        workStart: entry.workStart ?? "",
        workEnd: entry.workEnd ?? "",
        breakStart: entry.breakStart ?? "",
        breakEnd: entry.breakEnd ?? "",
        comment: entry.comment ?? ""
      }));
    }
    setDrafts(nextDrafts);
  }, [timesheet.data]);

  const saveDay = useMutation({
    mutationFn: async (date: string) => {
      const entries = (drafts[date] ?? []).map((entry) => ({
        workStart: entry.workStart,
        workEnd: entry.workEnd,
        breakStart: entry.breakStart || undefined,
        breakEnd: entry.breakEnd || undefined,
        comment: entry.comment || undefined
      }));
      return unwrap(await api.patch(`/attendance/timesheet/days/${date}`, {
        employeeId: adminMode ? selectedEmployeeId : undefined,
        entries
      }));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["timesheet"] })
  });

  function updateEntry(date: string, index: number, patch: Partial<DraftEntry>) {
    setDrafts((current) => {
      const entries = [...(current[date] ?? [])];
      entries[index] = { ...entries[index], ...patch };
      return { ...current, [date]: entries };
    });
  }

  function addEntry(date: string) {
    setDrafts((current) => ({ ...current, [date]: [...(current[date] ?? []), blankEntry()] }));
  }

  function removeEntry(date: string, index: number) {
    setDrafts((current) => ({ ...current, [date]: (current[date] ?? []).filter((_, itemIndex) => itemIndex !== index) }));
  }

  const rows = timesheet.data?.rows ?? [];

  return (
    <Stack spacing={2}>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("timesheet.title")}</Typography>
      <DataPanel title={t("timesheet.controls")}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ alignItems: { md: "center" } }}>
          <TextField label={t("common.month")} type="month" size="small" value={month} onChange={(event) => setMonth(event.target.value)} InputLabelProps={{ shrink: true }} />
          {canSelectEmployee && (
            <TextField label={t("common.employee")} select size="small" value={selectedEmployeeId} onChange={(event) => setSelectedEmployeeId(event.target.value)} sx={{ minWidth: 260 }}>
              {employeeRows.map((employee: any) => <MenuItem key={employee.id} value={employee.id}>{employee.name}</MenuItem>)}
            </TextField>
          )}
          <Typography color="text.secondary">
            {t("timesheet.targetPerDay", { target: formatMinutes(timesheet.data?.employee?.agreedDailyMinutes ?? 480) })}
          </Typography>
        </Stack>
      </DataPanel>
      {timesheet.data && !timesheet.data.manualTimesheetEnabled && (
        <Alert
          severity="info"
          action={hasRole("OWNER", "HR_ADMIN") ? <Button component={Link} to="/admin/settings" size="small">{t("timesheet.openSettings")}</Button> : undefined}
        >
          {t("timesheet.disabled")}
        </Alert>
      )}
      <DataPanel title={`${timesheet.data?.employee?.name ?? "Employee"} - ${timesheet.data?.month ?? month}`}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ width: 112 }}>{t("common.date")}</TableCell>
              <TableCell sx={{ width: 96 }}>{t("common.status")}</TableCell>
              <TableCell sx={{ width: 86 }}>{t("timesheet.target")}</TableCell>
              <TableCell sx={{ width: 86 }}>{t("timesheet.logged")}</TableCell>
              <TableCell sx={{ width: 86 }}>{t("timesheet.balance")}</TableCell>
              <TableCell>{t("timesheet.entries")}</TableCell>
              <TableCell sx={{ width: 112 }} />
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row: any) => {
              const dayDrafts = drafts[row.date] ?? [];
              return (
                <TableRow key={row.date} hover>
                  <TableCell>
                    <Typography sx={{ fontWeight: 800 }}>{row.date}</Typography>
                    <Typography variant="caption" color="text.secondary">{row.dayName}</Typography>
                  </TableCell>
                  <TableCell><Chip size="small" label={enumLabel(row.status)} /></TableCell>
                  <TableCell>{formatMinutes(row.targetMinutes)}</TableCell>
                  <TableCell>{formatMinutes(row.loggedMinutes)}</TableCell>
                  <TableCell>
                    <Typography color={row.balanceMinutes < 0 ? "error.main" : row.balanceMinutes > 0 ? "success.main" : "text.primary"}>
                      {formatMinutes(row.balanceMinutes)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Stack spacing={1}>
                      {dayDrafts.map((entry, index) => (
                        <Box key={`${row.date}-${index}`} sx={{ display: "grid", gap: 1, gridTemplateColumns: { xs: "1fr", lg: "92px 92px 92px 92px 1fr 36px" } }}>
                          <TextField size="small" type="time" label={t("timesheet.workFrom")} value={entry.workStart} onChange={(event) => updateEntry(row.date, index, { workStart: event.target.value })} InputLabelProps={{ shrink: true }} disabled={!canEdit} />
                          <TextField size="small" type="time" label={t("timesheet.workTo")} value={entry.workEnd} onChange={(event) => updateEntry(row.date, index, { workEnd: event.target.value })} InputLabelProps={{ shrink: true }} disabled={!canEdit} />
                          <TextField size="small" type="time" label={t("timesheet.breakFrom")} value={entry.breakStart ?? ""} onChange={(event) => updateEntry(row.date, index, { breakStart: event.target.value })} InputLabelProps={{ shrink: true }} disabled={!canEdit} />
                          <TextField size="small" type="time" label={t("timesheet.breakTo")} value={entry.breakEnd ?? ""} onChange={(event) => updateEntry(row.date, index, { breakEnd: event.target.value })} InputLabelProps={{ shrink: true }} disabled={!canEdit} />
                          <TextField size="small" label={t("timesheet.comment")} value={entry.comment ?? ""} onChange={(event) => updateEntry(row.date, index, { comment: event.target.value })} disabled={!canEdit} />
                          <Tooltip title={t("timesheet.removeEntry")}>
                            <span>
                              <IconButton aria-label={t("timesheet.removeEntry")} size="small" disabled={!canEdit} onClick={() => removeEntry(row.date, index)}>
                                <Delete fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </Box>
                      ))}
                      {canEdit && (
                        <Button size="small" startIcon={<Add />} onClick={() => addEntry(row.date)} sx={{ alignSelf: "flex-start" }}>
                          {t("timesheet.addEntry")}
                        </Button>
                      )}
                    </Stack>
                  </TableCell>
                  <TableCell>
                    {canEdit && (
                      <Tooltip title={timesheet.data?.manualTimesheetEnabled ? t("timesheet.saveDay") : t("timesheet.enableManual")}>
                        <span>
                          <IconButton aria-label={t("timesheet.saveDay")} disabled={!timesheet.data?.manualTimesheetEnabled || saveDay.isPending} onClick={() => saveDay.mutate(row.date)}>
                            <Save />
                          </IconButton>
                        </span>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </DataPanel>
    </Stack>
  );
}
