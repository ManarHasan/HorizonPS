import { Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Stack, Switch, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { DataPanel } from "../components/data-panel";
import { api, unwrap } from "../api/client";
import { fetchAllEmployees } from "../api/employees";
import { useEnumLabel } from "../i18n/translation";
import { languageLabels, supportedLanguages } from "../i18n/types";

// Years the API has a Palestinian holiday list for (palestinian-defaults.ts).
const seedableYears = [2026, 2027];

export function SettingsPage() {
  const { t } = useTranslation();
  const enumLabel = useEnumLabel();
  const qc = useQueryClient();
  const [editingHoliday, setEditingHoliday] = useState<any | null>(null);
  const [editingBranch, setEditingBranch] = useState<any | null>(null);
  const currentYear = new Date().getFullYear();
  const [holidayYear, setHolidayYear] = useState(currentYear);
  const holidayYears = [...new Set([2026, currentYear - 1, currentYear, currentYear + 1, currentYear + 2, holidayYear])].sort();
  const company = useQuery({ queryKey: ["company"], queryFn: async () => unwrap<any>(await api.get("/company")) });
  const employees = useQuery({ queryKey: ["employees", "all"], queryFn: () => fetchAllEmployees() });
  const departments = useQuery({ queryKey: ["departments"], queryFn: async () => unwrap<any[]>(await api.get("/company/departments")) });
  const branches = useQuery({ queryKey: ["branches"], queryFn: async () => unwrap<any[]>(await api.get("/company/branches")) });
  const laborPolicy = useQuery({ queryKey: ["labor-policy"], queryFn: async () => unwrap<any>(await api.get("/policies/labor")) });
  const holidays = useQuery({ queryKey: ["holidays", holidayYear], queryFn: async () => unwrap<any[]>(await api.get(`/policies/holidays?year=${holidayYear}`)) });
  const update = useMutation({ mutationFn: async (payload: any) => unwrap(await api.patch("/company", payload)), onSuccess: () => qc.invalidateQueries() });
  const updatePolicy = useMutation({ mutationFn: async (payload: any) => unwrap(await api.patch("/policies/labor", payload)), onSuccess: () => qc.invalidateQueries() });
  const createDepartment = useMutation({ mutationFn: async (payload: any) => unwrap(await api.post("/company/departments", payload)), onSuccess: () => qc.invalidateQueries() });
  const archiveDepartment = useMutation({ mutationFn: async (id: string) => unwrap(await api.patch(`/company/departments/${id}/archive`)), onSuccess: () => qc.invalidateQueries() });
  const createBranch = useMutation({ mutationFn: async (payload: any) => unwrap(await api.post("/company/branches", payload)), onSuccess: () => qc.invalidateQueries() });
  const updateBranch = useMutation({ mutationFn: async ({ id, payload }: { id: string; payload: any }) => unwrap(await api.patch(`/company/branches/${id}`, payload)), onSuccess: () => { setEditingBranch(null); qc.invalidateQueries(); } });
  const archiveBranch = useMutation({ mutationFn: async (id: string) => unwrap(await api.patch(`/company/branches/${id}/archive`)), onSuccess: () => qc.invalidateQueries() });
  const createHoliday = useMutation({ mutationFn: async (payload: any) => unwrap<any>(await api.post("/policies/holidays", payload)), onSuccess: (holiday) => { setHolidayYear(holiday.year); qc.invalidateQueries(); } });
  const updateHoliday = useMutation({ mutationFn: async ({ id, payload }: { id: string; payload: any }) => unwrap(await api.patch(`/policies/holidays/${id}`, payload)), onSuccess: () => { setEditingHoliday(null); qc.invalidateQueries(); } });
  const archiveHoliday = useMutation({ mutationFn: async (id: string) => unwrap(await api.patch(`/policies/holidays/${id}/archive`)), onSuccess: () => qc.invalidateQueries() });
  const seedHolidays = useMutation({ mutationFn: async (reset: boolean) => unwrap(await api.post("/policies/holidays/seed-palestinian", { year: holidayYear, reset })), onSuccess: () => qc.invalidateQueries() });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    update.mutate({
      name: form.name,
      language: form.language,
      timezone: form.timezone,
      startTime: form.startTime,
      endTime: form.endTime,
      gracePeriodMin: Number(form.gracePeriodMin),
      workingDays: String(form.workingDays).split(",").map(Number),
      weekendDays: String(form.weekendDays).split(",").map(Number),
      manualTimesheetEnabled: form.manualTimesheetEnabled === "on"
    });
  }

  function onDepartmentSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    createDepartment.mutate({ name: form.name, managerId: form.managerId || undefined });
    event.currentTarget.reset();
  }

  function onBranchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    createBranch.mutate(branchPayload(form));
    event.currentTarget.reset();
  }

  function branchPayload(form: Record<string, FormDataEntryValue>) {
    return {
      name: form.name,
      city: form.city,
      address: form.address,
      isPhysicalOffice: form.isPhysicalOffice === "on",
      latitude: form.latitude ? Number(form.latitude) : null,
      longitude: form.longitude ? Number(form.longitude) : null,
      allowedRadiusMeters: form.allowedRadiusMeters ? Number(form.allowedRadiusMeters) : 150,
      allowedIpCidrs: String(form.allowedIpCidrs ?? "").split(",").map((item) => item.trim()).filter(Boolean),
      wifiHints: String(form.wifiHints ?? "").split(",").map((item) => item.trim()).filter(Boolean),
      attendanceValidationEnabled: form.attendanceValidationEnabled === "on"
    };
  }

  function onBranchEditSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    updateBranch.mutate({ id: editingBranch.id, payload: branchPayload(form) });
  }

  function onPolicySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    updatePolicy.mutate({
      effectiveFrom: form.effectiveFrom,
      weeklyHours: Number(form.weeklyHours),
      defaultDailyMinutes: Number(form.defaultDailyMinutes),
      weekendDays: String(form.weekendDays).split(",").map(Number),
      annualLeaveDays: Number(form.annualLeaveDays),
      sickLeavePaidDays: Number(form.sickLeavePaidDays),
      sickLeaveHalfPaidDays: Number(form.sickLeaveHalfPaidDays),
      holidaysPaid: form.holidaysPaid === "on",
      excludeHolidaysFromLeave: form.excludeHolidaysFromLeave === "on",
      ramadanNotes: form.ramadanNotes,
      seasonalNotes: form.seasonalNotes,
      legalReviewStatus: form.legalReviewStatus,
      legalReviewNotes: form.legalReviewNotes
    });
  }

  function holidayPayload(form: Record<string, FormDataEntryValue>) {
    return {
      date: form.date,
      nameEn: form.nameEn,
      nameAr: form.nameAr,
      type: form.type,
      observed: form.observed === "on",
      optional: form.optional === "on",
      active: form.active === "on",
      sourceNotes: form.sourceNotes
    };
  }

  function onHolidaySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    createHoliday.mutate(holidayPayload(form));
    event.currentTarget.reset();
  }

  function onHolidayEditSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    updateHoliday.mutate({ id: editingHoliday.id, payload: holidayPayload(form) });
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("settings.title")}</Typography>
      <DataPanel title={t("settings.companyProfile")}>
        <Stack component="form" key={company.data?.updatedAt ?? "loading"} spacing={2} onSubmit={onSubmit} sx={{ maxWidth: 520 }}>
          <TextField name="name" label={t("settings.companyName")} defaultValue={company.data?.name ?? ""} />
          <TextField name="language" label={t("settings.mainLanguage")} select defaultValue={company.data?.language ?? "en"}>
            {supportedLanguages.map((language) => <MenuItem key={language} value={language}>{languageLabels[language]}</MenuItem>)}
          </TextField>
          <TextField name="timezone" label={t("settings.timezone")} defaultValue={company.data?.timezone ?? "Asia/Jerusalem"} />
          <TextField name="startTime" label={t("settings.startTime")} defaultValue={company.data?.startTime ?? "08:00"} />
          <TextField name="endTime" label={t("settings.endTime")} defaultValue={company.data?.endTime ?? "16:00"} />
          <TextField name="gracePeriodMin" label={t("settings.gracePeriodMinutes")} defaultValue={company.data?.gracePeriodMin ?? 10} />
          <TextField name="workingDays" label={t("settings.workingDays")} helperText={t("settings.daysHelper")} defaultValue={(company.data?.workingDays ?? [1,2,3,4,5]).join(",")} />
          <TextField name="weekendDays" label={t("settings.weekendDays")} helperText={t("settings.daysHelper")} defaultValue={(company.data?.weekendDays ?? [6,0]).join(",")} />
          <FormControlLabel
            control={<Switch name="manualTimesheetEnabled" defaultChecked={!!company.data?.manualTimesheetEnabled} />}
            label={t("settings.enableManualTimesheets")}
          />
          <Button type="submit" variant="contained">{t("settings.saveSettings")}</Button>
        </Stack>
      </DataPanel>
      <DataPanel title={t("settings.laborPolicy")}>
        <Stack component="form" key={laborPolicy.data?.updatedAt ?? "loading-policy"} spacing={2} onSubmit={onPolicySubmit} sx={{ maxWidth: 760 }}>
          <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
            <TextField name="effectiveFrom" label={t("settings.effectiveFrom")} type="date" defaultValue={laborPolicy.data?.effectiveFrom ? String(laborPolicy.data.effectiveFrom).slice(0, 10) : "2026-01-01"} InputLabelProps={{ shrink: true }} required />
            <TextField name="weeklyHours" label={t("settings.weeklyHours")} type="number" defaultValue={laborPolicy.data?.weeklyHours ?? 45} required />
            <TextField name="defaultDailyMinutes" label={t("settings.defaultDailyMinutes")} type="number" defaultValue={laborPolicy.data?.defaultDailyMinutes ?? 480} required />
          </Stack>
          <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
            <TextField name="weekendDays" label={t("settings.weekendDays")} helperText={t("settings.daysHelper")} defaultValue={(laborPolicy.data?.weekendDays ?? [6,0]).join(",")} />
            <TextField name="annualLeaveDays" label={t("settings.annualLeaveDays")} type="number" defaultValue={laborPolicy.data?.annualLeaveDays ?? 14} />
            <TextField name="sickLeavePaidDays" label={t("settings.sickLeavePaidDays")} type="number" defaultValue={laborPolicy.data?.sickLeavePaidDays ?? 14} />
            <TextField name="sickLeaveHalfPaidDays" label={t("settings.sickLeaveHalfPaidDays")} type="number" defaultValue={laborPolicy.data?.sickLeaveHalfPaidDays ?? 14} />
          </Stack>
          <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
            <FormControlLabel control={<Switch name="holidaysPaid" defaultChecked={laborPolicy.data?.holidaysPaid ?? true} />} label={t("settings.holidaysPaid")} />
            <FormControlLabel control={<Switch name="excludeHolidaysFromLeave" defaultChecked={laborPolicy.data?.excludeHolidaysFromLeave ?? true} />} label={t("settings.excludeHolidaysFromLeave")} />
          </Stack>
          <TextField name="ramadanNotes" label={t("settings.ramadanNotes")} multiline minRows={2} defaultValue={laborPolicy.data?.ramadanNotes ?? ""} />
          <TextField name="seasonalNotes" label={t("settings.seasonalNotes")} multiline minRows={2} defaultValue={laborPolicy.data?.seasonalNotes ?? ""} />
          <TextField name="legalReviewStatus" label={t("settings.legalReviewStatus")} select defaultValue={laborPolicy.data?.legalReviewStatus ?? "NEEDS_REVIEW"}>
            {["DRAFT", "NEEDS_REVIEW", "REVIEWED"].map((status) => <MenuItem key={status} value={status}>{enumLabel(status)}</MenuItem>)}
          </TextField>
          <TextField name="legalReviewNotes" label={t("settings.legalReviewNotes")} multiline minRows={2} defaultValue={laborPolicy.data?.legalReviewNotes ?? ""} />
          <Button type="submit" variant="contained">{t("settings.savePolicy")}</Button>
        </Stack>
      </DataPanel>
      <DataPanel title={t("settings.holidays")} action={
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
          <TextField select size="small" label={t("common.year")} value={holidayYear} onChange={(event) => setHolidayYear(Number(event.target.value))} sx={{ minWidth: 100 }}>
            {holidayYears.map((year) => <MenuItem key={year} value={year}>{year}</MenuItem>)}
          </TextField>
          {seedableYears.includes(holidayYear) && <>
            <Button size="small" variant="outlined" onClick={() => seedHolidays.mutate(false)}>{t("settings.seedHolidays", { year: holidayYear })}</Button>
            <Button size="small" color="warning" variant="outlined" onClick={() => seedHolidays.mutate(true)}>{t("settings.resetSeedHolidays", { year: holidayYear })}</Button>
          </>}
        </Stack>
      }>
        <Stack component="form" direction={{ xs: "column", lg: "row" }} spacing={1} useFlexGap onSubmit={onHolidaySubmit} sx={{ mb: 2, flexWrap: { lg: "wrap" }, alignItems: { lg: "center" } }}>
          <TextField name="date" label={t("settings.holidayDate")} type="date" size="small" InputLabelProps={{ shrink: true }} required />
          <TextField name="nameEn" label={t("settings.holidayNameEn")} size="small" required />
          <TextField name="nameAr" label={t("settings.holidayNameAr")} size="small" required />
          <TextField name="type" label={t("settings.holidayType")} select size="small" defaultValue="PUBLIC" sx={{ minWidth: 150 }}>
            {["PUBLIC", "RELIGIOUS", "COMPANY", "BANK"].map((type) => <MenuItem key={type} value={type}>{enumLabel(type)}</MenuItem>)}
          </TextField>
          <FormControlLabel control={<Switch name="observed" defaultChecked />} label={t("settings.observed")} />
          <FormControlLabel control={<Switch name="optional" />} label={t("settings.optional")} />
          <FormControlLabel control={<Switch name="active" defaultChecked />} label={t("settings.active")} />
          <Button type="submit" variant="contained">{t("settings.addHoliday")}</Button>
        </Stack>
        <Table size="small">
          <TableHead><TableRow><TableCell>{t("common.date")}</TableCell><TableCell>{t("settings.holidayNameEn")}</TableCell><TableCell>{t("settings.holidayNameAr")}</TableCell><TableCell>{t("settings.holidayType")}</TableCell><TableCell>{t("common.status")}</TableCell><TableCell /></TableRow></TableHead>
          <TableBody>
            {(holidays.data ?? []).map((row) => (
              <TableRow key={row.id}>
                <TableCell>{String(row.date).slice(0, 10)}</TableCell>
                <TableCell>{row.nameEn}</TableCell>
                <TableCell>{row.nameAr}</TableCell>
                <TableCell>{enumLabel(row.type)}</TableCell>
                <TableCell><Chip size="small" label={row.active ? enumLabel("ACTIVE") : enumLabel("INACTIVE")} color={row.observed ? "default" : "warning"} /></TableCell>
                <TableCell>
                  <Button size="small" onClick={() => setEditingHoliday(row)}>{t("common.edit")}</Button>
                  {row.active && <Button size="small" onClick={() => archiveHoliday.mutate(row.id)}>{t("settings.archive")}</Button>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>
      <DataPanel title={t("settings.departments")}>
        <Stack component="form" direction={{ xs: "column", md: "row" }} spacing={1} onSubmit={onDepartmentSubmit} sx={{ mb: 2 }}>
          <TextField name="name" label={t("settings.departmentName")} size="small" required />
          <TextField name="managerId" label={t("common.manager")} size="small" select sx={{ minWidth: 220 }} defaultValue="">
            <MenuItem value="">{t("settings.noManager")}</MenuItem>
            {(employees.data ?? []).map((employee: any) => <MenuItem key={employee.id} value={employee.id}>{employee.name}</MenuItem>)}
          </TextField>
          <Button type="submit" variant="contained">{t("settings.addDepartment")}</Button>
        </Stack>
        <Table size="small">
          <TableHead><TableRow><TableCell>{t("common.name")}</TableCell><TableCell>{t("common.manager")}</TableCell><TableCell>{t("common.status")}</TableCell><TableCell /></TableRow></TableHead>
          <TableBody>
            {(departments.data ?? []).map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.name}</TableCell>
                <TableCell>{row.manager?.name ?? "-"}</TableCell>
                <TableCell><Chip size="small" label={row.status} /></TableCell>
                <TableCell>{row.status === "ACTIVE" && <Button size="small" onClick={() => archiveDepartment.mutate(row.id)}>{t("settings.archive")}</Button>}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>
      <DataPanel title={t("settings.branches")}>
        <Stack component="form" direction={{ xs: "column", md: "row" }} spacing={1} useFlexGap onSubmit={onBranchSubmit} sx={{ mb: 2, flexWrap: "wrap", alignItems: { md: "center" } }}>
          <TextField name="name" label={t("settings.branchName")} size="small" required />
          <TextField name="city" label={t("settings.city")} size="small" />
          <TextField name="address" label={t("settings.address")} size="small" />
          <TextField name="latitude" label={t("settings.latitude")} size="small" type="number" inputProps={{ step: "any" }} />
          <TextField name="longitude" label={t("settings.longitude")} size="small" type="number" inputProps={{ step: "any" }} />
          <TextField name="allowedRadiusMeters" label={t("settings.allowedRadiusMeters")} size="small" type="number" defaultValue={150} />
          <TextField name="allowedIpCidrs" label={t("settings.allowedIpCidrs")} size="small" />
          <TextField name="wifiHints" label={t("settings.wifiHints")} size="small" />
          <FormControlLabel control={<Switch name="isPhysicalOffice" />} label={t("settings.physicalOffice")} />
          <FormControlLabel control={<Switch name="attendanceValidationEnabled" />} label={t("settings.attendanceValidation")} />
          <Button type="submit" variant="contained">{t("settings.addBranch")}</Button>
        </Stack>
        <Table size="small">
          <TableHead><TableRow><TableCell>{t("common.name")}</TableCell><TableCell>{t("settings.city")}</TableCell><TableCell>{t("settings.address")}</TableCell><TableCell>{t("settings.physicalOffice")}</TableCell><TableCell>{t("settings.attendanceValidation")}</TableCell><TableCell>{t("common.status")}</TableCell><TableCell /></TableRow></TableHead>
          <TableBody>
            {(branches.data ?? []).map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.name}</TableCell>
                <TableCell>{row.city ?? "-"}</TableCell>
                <TableCell>{row.address ?? "-"}</TableCell>
                <TableCell>{row.isPhysicalOffice ? t("common.yes") : "-"}</TableCell>
                <TableCell>{row.attendanceValidationEnabled ? t("common.yes") : "-"}</TableCell>
                <TableCell><Chip size="small" label={row.status} /></TableCell>
                <TableCell>
                  <Button size="small" onClick={() => setEditingBranch(row)}>{t("common.edit")}</Button>
                  {row.status === "ACTIVE" && <Button size="small" onClick={() => archiveBranch.mutate(row.id)}>{t("settings.archive")}</Button>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>
      <Dialog open={!!editingBranch} onClose={() => setEditingBranch(null)} fullWidth maxWidth="sm">
        <DialogTitle>{t("settings.editBranch")}</DialogTitle>
        <DialogContent>
          <Stack component="form" id="branch-edit-form" spacing={2} onSubmit={onBranchEditSubmit} sx={{ mt: 1 }}>
            <TextField name="name" label={t("settings.branchName")} defaultValue={editingBranch?.name ?? ""} required />
            <TextField name="city" label={t("settings.city")} defaultValue={editingBranch?.city ?? ""} />
            <TextField name="address" label={t("settings.address")} defaultValue={editingBranch?.address ?? ""} />
            <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
              <TextField name="latitude" label={t("settings.latitude")} type="number" inputProps={{ step: "any" }} defaultValue={editingBranch?.latitude ?? ""} />
              <TextField name="longitude" label={t("settings.longitude")} type="number" inputProps={{ step: "any" }} defaultValue={editingBranch?.longitude ?? ""} />
              <TextField name="allowedRadiusMeters" label={t("settings.allowedRadiusMeters")} type="number" defaultValue={editingBranch?.allowedRadiusMeters ?? 150} />
            </Stack>
            <TextField name="allowedIpCidrs" label={t("settings.allowedIpCidrs")} helperText={t("settings.commaSeparated")} defaultValue={(editingBranch?.allowedIpCidrs ?? []).join(", ")} />
            <TextField name="wifiHints" label={t("settings.wifiHints")} helperText={t("settings.wifiHintsHelper")} defaultValue={(editingBranch?.wifiHints ?? []).join(", ")} />
            <FormControlLabel control={<Switch name="isPhysicalOffice" defaultChecked={!!editingBranch?.isPhysicalOffice} />} label={t("settings.physicalOffice")} />
            <FormControlLabel control={<Switch name="attendanceValidationEnabled" defaultChecked={!!editingBranch?.attendanceValidationEnabled} />} label={t("settings.attendanceValidation")} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditingBranch(null)}>{t("common.cancel")}</Button>
          <Button type="submit" form="branch-edit-form" variant="contained">{t("common.save")}</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={!!editingHoliday} onClose={() => setEditingHoliday(null)} fullWidth maxWidth="sm">
        <DialogTitle>{t("settings.editHoliday")}</DialogTitle>
        <DialogContent>
          <Stack component="form" id="holiday-edit-form" spacing={2} onSubmit={onHolidayEditSubmit} sx={{ mt: 1 }}>
            <TextField name="date" label={t("settings.holidayDate")} type="date" defaultValue={editingHoliday?.date ? String(editingHoliday.date).slice(0, 10) : ""} InputLabelProps={{ shrink: true }} required />
            <TextField name="nameEn" label={t("settings.holidayNameEn")} defaultValue={editingHoliday?.nameEn ?? ""} required />
            <TextField name="nameAr" label={t("settings.holidayNameAr")} defaultValue={editingHoliday?.nameAr ?? ""} required />
            <TextField name="type" label={t("settings.holidayType")} select defaultValue={editingHoliday?.type ?? "PUBLIC"}>
              {["PUBLIC", "RELIGIOUS", "COMPANY", "BANK"].map((type) => <MenuItem key={type} value={type}>{enumLabel(type)}</MenuItem>)}
            </TextField>
            <FormControlLabel control={<Switch name="observed" defaultChecked={editingHoliday?.observed ?? true} />} label={t("settings.observed")} />
            <FormControlLabel control={<Switch name="optional" defaultChecked={editingHoliday?.optional ?? false} />} label={t("settings.optional")} />
            <FormControlLabel control={<Switch name="active" defaultChecked={editingHoliday?.active ?? true} />} label={t("settings.active")} />
            <TextField name="sourceNotes" label={t("settings.sourceNotes")} multiline minRows={2} defaultValue={editingHoliday?.sourceNotes ?? ""} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditingHoliday(null)}>{t("common.cancel")}</Button>
          <Button type="submit" form="holiday-edit-form" variant="contained">{t("common.save")}</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
