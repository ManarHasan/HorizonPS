import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { DataPanel } from "../components/data-panel";
import { StatGrid } from "../components/stat-grid";
import { api, unwrap } from "../api/client";
import { useEnumLabel } from "../i18n/translation";

const statuses = ["PRESENT", "LATE", "ABSENT", "ON_LEAVE", "HOLIDAY", "MISSING_CHECKOUT", "WEEKEND"];
const officeStatuses = ["NOT_REQUIRED", "VALID", "OUTSIDE_RADIUS", "NO_LOCATION", "NO_ASSIGNED_OFFICE", "IP_MISMATCH", "OFFICE_INACTIVE"];

function toInputDateTime(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function AttendancePage() {
  const { t } = useTranslation();
  const enumLabel = useEnumLabel();
  const qc = useQueryClient();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [officeValidationStatus, setOfficeValidationStatus] = useState("");
  const [correction, setCorrection] = useState<any | null>(null);
  const departments = useQuery({ queryKey: ["departments"], queryFn: async () => unwrap<any[]>(await api.get("/company/departments")) });
  const branches = useQuery({ queryKey: ["branches"], queryFn: async () => unwrap<any[]>(await api.get("/company/branches")) });
  const queryString = useMemo(() => new URLSearchParams({
    date,
    ...(status ? { status } : {}),
    ...(search ? { search } : {}),
    ...(departmentId ? { departmentId } : {}),
    ...(branchId ? { branchId } : {}),
    ...(officeValidationStatus ? { officeValidationStatus } : {})
  }).toString(), [date, status, search, departmentId, branchId, officeValidationStatus]);
  const attendance = useQuery({
    queryKey: ["attendance-dashboard", queryString],
    queryFn: async () => unwrap<any>(await api.get(`/attendance/dashboard?${queryString}`))
  });
  const correct = useMutation({
    mutationFn: async (payload: any) => unwrap(await api.patch("/attendance/corrections", payload)),
    onSuccess: () => {
      setCorrection(null);
      qc.invalidateQueries({ queryKey: ["attendance-dashboard"] });
    }
  });
  const rows = attendance.data?.rows ?? [];
  const summary = attendance.data?.summary ?? {};

  function submitCorrection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    correct.mutate({
      attendanceRecordId: correction.virtual ? undefined : correction.id,
      employeeId: correction.employeeId,
      date,
      checkIn: form.checkIn ? new Date(String(form.checkIn)).toISOString() : undefined,
      checkOut: form.checkOut ? new Date(String(form.checkOut)).toISOString() : undefined,
      reason: form.reason,
      officeExceptionReason: form.officeExceptionReason
    });
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("attendance.title")}</Typography>
      <StatGrid stats={statuses.map((item) => ({ label: enumLabel(item), value: summary[item] ?? 0 }))} />
      <DataPanel title={t("attendance.dailyDashboard")}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1} useFlexGap sx={{ mb: 2, flexWrap: { md: "wrap" } }}>
          <TextField size="small" type="date" label={t("common.date")} value={date} onChange={(event) => setDate(event.target.value)} InputLabelProps={{ shrink: true }} />
          <TextField size="small" label={t("common.status")} select value={status} onChange={(event) => setStatus(event.target.value)} sx={{ minWidth: 190 }}>
            <MenuItem value="">{t("attendance.allStatuses")}</MenuItem>
            {statuses.map((item) => <MenuItem key={item} value={item}>{enumLabel(item)}</MenuItem>)}
          </TextField>
          <TextField size="small" label={t("common.department")} select value={departmentId} onChange={(event) => setDepartmentId(event.target.value)} sx={{ minWidth: 190 }}>
            <MenuItem value="">{t("attendance.allDepartments")}</MenuItem>
            {(departments.data ?? []).map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
          </TextField>
          <TextField size="small" label={t("common.branch")} select value={branchId} onChange={(event) => setBranchId(event.target.value)} sx={{ minWidth: 170 }}>
            <MenuItem value="">{t("attendance.allBranches")}</MenuItem>
            {(branches.data ?? []).map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
          </TextField>
          <TextField size="small" label={t("attendance.officeValidation")} select value={officeValidationStatus} onChange={(event) => setOfficeValidationStatus(event.target.value)} sx={{ minWidth: 210 }}>
            <MenuItem value="">{t("attendance.allOfficeValidation")}</MenuItem>
            {officeStatuses.map((item) => <MenuItem key={item} value={item}>{enumLabel(item)}</MenuItem>)}
          </TextField>
          <TextField size="small" label={t("common.search")} value={search} onChange={(event) => setSearch(event.target.value)} />
        </Stack>
        <Table size="small">
          <TableHead><TableRow><TableCell>{t("common.employee")}</TableCell><TableCell>{t("common.department")}</TableCell><TableCell>{t("common.branch")}</TableCell><TableCell>{t("common.status")}</TableCell><TableCell>{t("attendance.officeValidation")}</TableCell><TableCell>{t("attendance.checkIn")}</TableCell><TableCell>{t("attendance.checkOut")}</TableCell><TableCell>{t("common.hours")}</TableCell><TableCell /></TableRow></TableHead>
          <TableBody>
            {rows.map((row: any) => (
              <TableRow key={row.id}>
                <TableCell>{row.employee.name}</TableCell>
                <TableCell>{row.employee.department?.name ?? "-"}</TableCell>
                <TableCell>{row.employee.branch?.name ?? "-"}</TableCell>
                <TableCell><Chip size="small" label={enumLabel(row.status)} color={row.hasCorrection ? "warning" : "default"} /></TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={enumLabel(row.officeValidationStatus)}
                    color={["VALID", "NOT_REQUIRED"].includes(row.officeValidationStatus) ? "default" : "warning"}
                  />
                </TableCell>
                <TableCell>{row.checkIn ? new Date(row.checkIn).toLocaleTimeString() : "-"}</TableCell>
                <TableCell>{row.checkOut ? new Date(row.checkOut).toLocaleTimeString() : "-"}</TableCell>
                <TableCell>{row.workedHours ?? "-"}</TableCell>
                <TableCell><Button size="small" onClick={() => setCorrection(row)}>{t("attendance.correct")}</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>
      <Dialog open={!!correction} onClose={() => setCorrection(null)} fullWidth maxWidth="sm">
        <DialogTitle>{t("attendance.correctAttendance")}</DialogTitle>
        <DialogContent>
          <Stack component="form" id="correction-form" spacing={2} onSubmit={submitCorrection} sx={{ mt: 1 }}>
            <Typography>{correction?.employee?.name}</Typography>
            <TextField name="checkIn" label={t("attendance.checkIn")} type="datetime-local" defaultValue={toInputDateTime(correction?.checkIn)} InputLabelProps={{ shrink: true }} />
            <TextField name="checkOut" label={t("attendance.checkOut")} type="datetime-local" defaultValue={toInputDateTime(correction?.checkOut)} InputLabelProps={{ shrink: true }} />
            <TextField name="reason" label={t("attendance.correctionReason")} required multiline minRows={2} />
            <TextField name="officeExceptionReason" label={t("attendance.officeExceptionReason")} defaultValue={correction?.officeExceptionReason ?? ""} multiline minRows={2} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCorrection(null)}>{t("common.cancel")}</Button>
          <Button type="submit" form="correction-form" variant="contained">{t("attendance.saveCorrection")}</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
