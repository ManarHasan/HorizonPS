import { Add, Check, Close, Tune } from "@mui/icons-material";
import { Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { DataPanel } from "../components/data-panel";
import { api, unwrap } from "../api/client";
import { useEnumLabel } from "../i18n/translation";
import { useAuth } from "../state/auth";

function toDate(value: string) {
  return new Date(value).toLocaleDateString();
}

export function LeavePage() {
  const { t } = useTranslation();
  const enumLabel = useEnumLabel();
  const qc = useQueryClient();
  const { hasRole } = useAuth();
  const canAdmin = hasRole("OWNER", "HR_ADMIN");
  const canApprove = hasRole("OWNER", "HR_ADMIN", "MANAGER");
  const [rejecting, setRejecting] = useState<any | null>(null);
  const [adjusting, setAdjusting] = useState<any | null>(null);

  const requests = useQuery({ queryKey: ["leave-requests"], queryFn: async () => unwrap<any[]>(await api.get("/leave/requests")) });
  const types = useQuery({ queryKey: ["leave-types"], queryFn: async () => unwrap<any[]>(await api.get("/leave/types")) });
  const balances = useQuery({ queryKey: ["leave-balances"], queryFn: async () => unwrap<any[]>(await api.get("/leave/balances")), enabled: canApprove });

  const createType = useMutation({ mutationFn: async (payload: any) => unwrap(await api.post("/leave/types", payload)), onSuccess: () => qc.invalidateQueries() });
  const requestLeave = useMutation({ mutationFn: async (payload: any) => unwrap(await api.post("/leave/requests", payload)), onSuccess: () => qc.invalidateQueries() });
  const approve = useMutation({ mutationFn: async (id: string) => unwrap(await api.patch(`/leave/requests/${id}/approve`)), onSuccess: () => qc.invalidateQueries() });
  const reject = useMutation({ mutationFn: async (payload: any) => unwrap(await api.patch(`/leave/requests/${payload.id}/reject`, { reason: payload.reason })), onSuccess: () => { setRejecting(null); qc.invalidateQueries(); } });
  const adjust = useMutation({ mutationFn: async (payload: any) => unwrap(await api.post("/leave/balance-adjustments", payload)), onSuccess: () => { setAdjusting(null); qc.invalidateQueries(); } });

  function onTypeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    createType.mutate({
      name: form.name,
      affectsBalance: form.affectsBalance === "on",
      defaultAnnualDays: form.defaultAnnualDays ? Number(form.defaultAnnualDays) : undefined,
      requiresAttachment: form.requiresAttachment === "on"
    });
    event.currentTarget.reset();
  }

  function onRequestSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    requestLeave.mutate({
      leaveTypeId: form.leaveTypeId,
      startDate: form.startDate,
      endDate: form.endDate,
      reason: form.reason
    });
    event.currentTarget.reset();
  }

  function onRejectSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    reject.mutate({ id: rejecting.id, reason: form.reason });
  }

  function onAdjustSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    adjust.mutate({ employeeId: adjusting.id, days: Number(form.days), reason: form.reason });
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("leave.title")}</Typography>
      <DataPanel title={t("leave.requestLeave")}>
        <Stack component="form" direction={{ xs: "column", lg: "row" }} spacing={1} onSubmit={onRequestSubmit}>
          <TextField name="leaveTypeId" label={t("leave.leaveType")} select size="small" required sx={{ minWidth: 220 }} defaultValue="">
            <MenuItem value="">{t("leave.selectType")}</MenuItem>
            {(types.data ?? []).map((type) => <MenuItem key={type.id} value={type.id}>{type.name}</MenuItem>)}
          </TextField>
          <TextField name="startDate" label={t("leave.start")} type="date" size="small" InputLabelProps={{ shrink: true }} required />
          <TextField name="endDate" label={t("leave.end")} type="date" size="small" InputLabelProps={{ shrink: true }} required />
          <TextField name="reason" label={t("common.reason")} size="small" required sx={{ minWidth: 260 }} />
          <Button type="submit" variant="contained" startIcon={<Add />} disabled={requestLeave.isPending}>{t("leave.submit")}</Button>
        </Stack>
      </DataPanel>

      {canAdmin && (
        <DataPanel title={t("leave.leaveTypes")}>
          <Stack component="form" direction={{ xs: "column", lg: "row" }} spacing={1} onSubmit={onTypeSubmit} sx={{ mb: 2, alignItems: { lg: "center" } }}>
            <TextField name="name" label={t("leave.typeName")} size="small" required />
            <TextField name="defaultAnnualDays" label={t("leave.annualDays")} type="number" size="small" inputProps={{ min: 0, max: 365, step: 0.5 }} />
            <FormControlLabel control={<Checkbox name="affectsBalance" defaultChecked />} label={t("leave.affectsBalance")} />
            <FormControlLabel control={<Checkbox name="requiresAttachment" />} label={t("leave.requiresAttachment")} />
            <Button type="submit" variant="contained" startIcon={<Add />}>{t("leave.addType")}</Button>
          </Stack>
          <Table size="small">
            <TableHead><TableRow><TableCell>{t("common.name")}</TableCell><TableCell>{t("leave.affectsBalance")}</TableCell><TableCell>{t("leave.annualDays")}</TableCell><TableCell>{t("leave.attachment")}</TableCell></TableRow></TableHead>
            <TableBody>
              {(types.data ?? []).map((type) => (
                <TableRow key={type.id}>
                  <TableCell>{type.name}</TableCell>
                  <TableCell>{type.affectsBalance ? t("common.yes") : t("common.no")}</TableCell>
                  <TableCell>{type.defaultAnnualDays ?? "-"}</TableCell>
                  <TableCell>{type.requiresAttachment ? t("common.required") : "-"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataPanel>
      )}

      {canApprove && (
        <DataPanel title={t("leave.leaveBalances")}>
          <Table size="small">
            <TableHead><TableRow><TableCell>{t("common.employee")}</TableCell><TableCell>{t("common.job")}</TableCell><TableCell>{t("common.department")}</TableCell><TableCell>{t("leave.balance")}</TableCell><TableCell /></TableRow></TableHead>
            <TableBody>
              {(balances.data ?? []).map((employee) => (
                <TableRow key={employee.id}>
                  <TableCell>{employee.name}</TableCell>
                  <TableCell>{employee.jobTitle}</TableCell>
                  <TableCell>{employee.department?.name ?? "-"}</TableCell>
                  <TableCell>{employee.leaveBalance}</TableCell>
                  <TableCell>{canAdmin && <Button size="small" startIcon={<Tune />} onClick={() => setAdjusting(employee)}>{t("leave.adjust")}</Button>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataPanel>
      )}

      <DataPanel title={t("leave.requests")}>
        <Table size="small">
          <TableHead><TableRow><TableCell>{t("common.employee")}</TableCell><TableCell>{t("common.type")}</TableCell><TableCell>{t("leave.dates")}</TableCell><TableCell>{t("leave.days")}</TableCell><TableCell>{t("common.reason")}</TableCell><TableCell>{t("common.status")}</TableCell><TableCell /></TableRow></TableHead>
          <TableBody>
            {(requests.data ?? []).map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.employee?.name}</TableCell>
                <TableCell>{row.leaveType?.name}</TableCell>
                <TableCell>{toDate(row.startDate)} - {toDate(row.endDate)}</TableCell>
                <TableCell>{row.numberOfDays}</TableCell>
                <TableCell>{row.reason}</TableCell>
                <TableCell><Chip size="small" label={enumLabel(row.status)} /></TableCell>
                <TableCell>
                  {canApprove && row.status === "PENDING" && (
                    <Box sx={{ display: "flex", gap: 0.5 }}>
                      <Tooltip title={t("common.approve")}><IconButton size="small" onClick={() => approve.mutate(row.id)}><Check fontSize="small" /></IconButton></Tooltip>
                      <Tooltip title={t("common.reject")}><IconButton size="small" onClick={() => setRejecting(row)}><Close fontSize="small" /></IconButton></Tooltip>
                    </Box>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>

      <Dialog open={!!rejecting} onClose={() => setRejecting(null)} fullWidth maxWidth="sm">
        <DialogTitle>{t("leave.rejectLeaveRequest")}</DialogTitle>
        <DialogContent>
          <Stack component="form" id="reject-leave-form" spacing={2} onSubmit={onRejectSubmit} sx={{ mt: 1 }}>
            <TextField name="reason" label={t("leave.rejectionReason")} multiline minRows={3} required />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejecting(null)}>{t("common.cancel")}</Button>
          <Button type="submit" form="reject-leave-form" variant="contained" color="error">{t("common.reject")}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={!!adjusting} onClose={() => setAdjusting(null)} fullWidth maxWidth="sm">
        <DialogTitle>{t("leave.adjustLeaveBalance")}</DialogTitle>
        <DialogContent>
          <Stack component="form" id="adjust-leave-form" spacing={2} onSubmit={onAdjustSubmit} sx={{ mt: 1 }}>
            <Typography color="text.secondary">{adjusting?.name}</Typography>
            <TextField name="days" label={t("leave.daysAdjustment")} type="number" inputProps={{ min: -365, max: 365, step: 0.5 }} required />
            <TextField name="reason" label={t("common.reason")} multiline minRows={3} required />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAdjusting(null)}>{t("common.cancel")}</Button>
          <Button type="submit" form="adjust-leave-form" variant="contained">{t("leave.saveAdjustment")}</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
