import { Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { DataPanel } from "../components/data-panel";
import { api, unwrap } from "../api/client";
import { fetchAllEmployees } from "../api/employees";
import { useEnumLabel } from "../i18n/translation";

export function EmployeesPage() {
  const { t } = useTranslation();
  const enumLabel = useEnumLabel();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<any | null>(null);
  const query = useQuery({ queryKey: ["employees", search], queryFn: () => fetchAllEmployees(search) });
  const departments = useQuery({ queryKey: ["departments"], queryFn: async () => unwrap<any[]>(await api.get("/company/departments")) });
  const branches = useQuery({ queryKey: ["branches"], queryFn: async () => unwrap<any[]>(await api.get("/company/branches")) });
  const save = useMutation({
    mutationFn: async ({ id, form }: { id?: string; form: Record<string, FormDataEntryValue> }) => {
      const { agreedDailyHours, ...rest } = form;
      const body = {
        ...rest,
        agreedDailyMinutes: Math.round(Number(agreedDailyHours || 8) * 60),
        // null clears the link when "none" is chosen; leaving the field out would keep the old one.
        departmentId: form.departmentId || null,
        managerId: form.managerId || null,
        branchId: form.branchId || null
      };
      return id ? unwrap(await api.patch(`/employees/${id}`, body)) : unwrap(await api.post("/employees", body));
    },
    onSuccess: () => { setEditing(null); qc.invalidateQueries(); }
  });
  const deactivate = useMutation({ mutationFn: async (id: string) => unwrap(await api.patch(`/employees/${id}/deactivate`)), onSuccess: () => qc.invalidateQueries() });
  const invite = useMutation({ mutationFn: async (id: string) => unwrap(await api.post(`/employees/${id}/invite`, { role: "EMPLOYEE" })), onSuccess: () => qc.invalidateQueries() });
  const rows = query.data ?? [];

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    save.mutate({ id: editing?.id, form });
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("employeesPage.title")}</Typography>
      <DataPanel title={t("employeesPage.directory")} action={<Button variant="contained" onClick={() => setEditing({})}>{t("employeesPage.addEmployee")}</Button>}>
        <TextField size="small" label={t("common.search")} value={search} onChange={(event) => setSearch(event.target.value)} sx={{ mb: 2, maxWidth: 320 }} />
        <Table size="small">
          <TableHead><TableRow><TableCell>{t("common.name")}</TableCell><TableCell>{t("common.job")}</TableCell><TableCell>{t("common.department")}</TableCell><TableCell>{t("common.branch")}</TableCell><TableCell>{t("employeesPage.hoursPerDay")}</TableCell><TableCell>{t("common.status")}</TableCell><TableCell /></TableRow></TableHead>
          <TableBody>
            {rows.map((row: any) => (
              <TableRow key={row.id}>
                <TableCell>{row.name}</TableCell>
                <TableCell>{row.jobTitle}</TableCell>
                <TableCell>{row.department?.name ?? "-"}</TableCell>
                <TableCell>{row.branch?.name ?? "-"}</TableCell>
                <TableCell>{((row.agreedDailyMinutes ?? 480) / 60).toFixed(1)}</TableCell>
                <TableCell><Chip size="small" label={enumLabel(row.status)} /></TableCell>
                <TableCell>
                  <Button size="small" onClick={() => setEditing(row)}>{t("common.edit")}</Button>
                  {row.status === "ACTIVE" && <Button size="small" onClick={() => deactivate.mutate(row.id)}>{t("employeesPage.deactivate")}</Button>}
                  {!row.account && <Button size="small" onClick={() => invite.mutate(row.id)}>{t("employeesPage.invite")}</Button>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>
      <Dialog open={!!editing} onClose={() => setEditing(null)} fullWidth maxWidth="sm">
        <DialogTitle>{editing?.id ? t("employeesPage.editEmployee") : t("employeesPage.addEmployee")}</DialogTitle>
        <DialogContent>
          <Stack component="form" id="employee-form" spacing={2} onSubmit={onSubmit} sx={{ mt: 1 }}>
            <TextField name="name" label={t("common.name")} defaultValue={editing?.name ?? ""} required />
            <TextField name="email" label={t("common.email")} type="email" defaultValue={editing?.email ?? ""} required />
            <TextField name="phone" label={t("common.phone")} defaultValue={editing?.phone ?? ""} />
            <TextField name="jobTitle" label={t("employeesPage.jobTitle")} defaultValue={editing?.jobTitle ?? ""} required />
            <TextField name="startDate" label={t("employeesPage.startDate")} type="date" defaultValue={editing?.startDate ? String(editing.startDate).slice(0, 10) : new Date().toISOString().slice(0, 10)} InputLabelProps={{ shrink: true }} required />
            <TextField name="agreedDailyHours" label={t("employeesPage.agreedDailyHours")} type="number" inputProps={{ min: 0.25, max: 24, step: 0.25 }} defaultValue={((editing?.agreedDailyMinutes ?? 480) / 60).toFixed(2)} required />
            <TextField name="departmentId" label={t("common.department")} select defaultValue={editing?.departmentId ?? ""}>
              <MenuItem value="">{t("employeesPage.noDepartment")}</MenuItem>
              {(departments.data ?? []).filter((item) => item.status === "ACTIVE").map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
            </TextField>
            <TextField name="branchId" label={t("common.branch")} select defaultValue={editing?.branchId ?? ""}>
              <MenuItem value="">{t("employeesPage.noBranch")}</MenuItem>
              {(branches.data ?? []).filter((item) => item.status === "ACTIVE").map((item) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
            </TextField>
            <TextField name="managerId" label={t("common.manager")} select defaultValue={editing?.managerId ?? ""}>
              <MenuItem value="">{t("employeesPage.noManager")}</MenuItem>
              {rows.filter((item: any) => item.id !== editing?.id).map((item: any) => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
            </TextField>
            <TextField name="emergencyName" label={t("employeesPage.emergencyContact")} defaultValue={editing?.emergencyName ?? ""} />
            <TextField name="emergencyPhone" label={t("employeesPage.emergencyPhone")} defaultValue={editing?.emergencyPhone ?? ""} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)}>{t("common.cancel")}</Button>
          <Button type="submit" form="employee-form" variant="contained">{t("common.save")}</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
