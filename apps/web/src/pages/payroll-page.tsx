import { Download } from "@mui/icons-material";
import { Button, Chip, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { api, unwrap } from "../api/client";
import { fetchAllEmployees } from "../api/employees";
import { DataPanel } from "../components/data-panel";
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

export function PayrollPage() {
  const { t } = useTranslation();
  const enumLabel = useEnumLabel();
  const qc = useQueryClient();
  const [month, setMonth] = useState(currentMonth());
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const rules = useQuery({ queryKey: ["payroll-rules"], queryFn: async () => unwrap<any[]>(await api.get("/payroll/rules")) });
  const runs = useQuery({ queryKey: ["payroll-runs"], queryFn: async () => unwrap<any[]>(await api.get("/payroll/runs")) });
  const employees = useQuery({ queryKey: ["employees", "payroll"], queryFn: () => fetchAllEmployees() });
  const selectedRun = useQuery({
    queryKey: ["payroll-run", selectedRunId],
    queryFn: async () => unwrap<any>(await api.get(`/payroll/runs/${selectedRunId}`)),
    enabled: !!selectedRunId
  });
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["payroll-rules"] });
    qc.invalidateQueries({ queryKey: ["payroll-runs"] });
    qc.invalidateQueries({ queryKey: ["payroll-run", selectedRunId] });
  };
  const ensureRules = useMutation({ mutationFn: async () => unwrap(await api.post("/payroll/rules/default")), onSuccess: invalidate });
  const createRun = useMutation({ mutationFn: async (payload: any) => unwrap<any>(await api.post("/payroll/runs", payload)), onSuccess: (run) => { setSelectedRunId(run.id); invalidate(); } });
  const action = useMutation({ mutationFn: async ({ id, path, method }: any) => unwrap(await api({ method, url: `/payroll/runs/${id}/${path}` })), onSuccess: invalidate });
  const addAdjustment = useMutation({ mutationFn: async (payload: any) => unwrap(await api.post(`/payroll/runs/${payload.runId}/adjustments`, payload)), onSuccess: invalidate });

  function onCreateRun(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    createRun.mutate({ month: form.month, ruleSetId: form.ruleSetId || undefined });
  }

  function onAdjustment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedRunId) return;
    const form = Object.fromEntries(new FormData(event.currentTarget));
    addAdjustment.mutate({ runId: selectedRunId, employeeId: form.employeeId, type: form.type, amount: Number(form.amount), reason: form.reason });
    event.currentTarget.reset();
  }

  async function exportRun(run: any) {
    const response = await api.get(`/payroll/runs/${run.id}/export`, { responseType: "blob" });
    downloadBlob(response.data, `payroll-${run.period?.month ?? run.id}.xlsx`);
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("payroll.title")}</Typography>

      <DataPanel title={t("payroll.ruleSetup")} action={<Button variant="outlined" onClick={() => ensureRules.mutate()}>{t("payroll.ensureDefaultRules")}</Button>}>
        <Table size="small">
          <TableHead><TableRow><TableCell>{t("common.name")}</TableCell><TableCell>{t("payroll.currency")}</TableCell><TableCell>{t("settings.effectiveFrom")}</TableCell><TableCell>{t("settings.legalReviewStatus")}</TableCell><TableCell>{t("payroll.taxBrackets")}</TableCell></TableRow></TableHead>
          <TableBody>
            {(rules.data ?? []).map((rule) => (
              <TableRow key={rule.id}>
                <TableCell>{rule.name}</TableCell>
                <TableCell>{rule.currency}</TableCell>
                <TableCell>{String(rule.effectiveFrom).slice(0, 10)}</TableCell>
                <TableCell><Chip size="small" label={enumLabel(rule.legalReviewStatus)} color={rule.legalReviewStatus === "REVIEWED" ? "success" : "warning"} /></TableCell>
                <TableCell>{rule.taxBrackets?.map((bracket: any) => `${bracket.minAnnualIncome}-${bracket.maxAnnualIncome ?? "∞"} @ ${bracket.ratePercent}%`).join(", ")}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>

      <DataPanel title={t("payroll.runs")}>
        <Stack component="form" direction={{ xs: "column", md: "row" }} spacing={1} onSubmit={onCreateRun} sx={{ mb: 2 }}>
          <TextField name="month" label={t("common.month")} type="month" size="small" value={month} onChange={(event) => setMonth(event.target.value)} InputLabelProps={{ shrink: true }} required />
          <TextField name="ruleSetId" label={t("payroll.ruleSet")} select size="small" defaultValue="" sx={{ minWidth: 240 }}>
            <MenuItem value="">{t("payroll.latestEffectiveRule")}</MenuItem>
            {(rules.data ?? []).map((rule) => <MenuItem key={rule.id} value={rule.id}>{rule.name} ({rule.currency})</MenuItem>)}
          </TextField>
          <Button type="submit" variant="contained">{t("payroll.createRun")}</Button>
        </Stack>
        <Table size="small">
          <TableHead><TableRow><TableCell>{t("common.month")}</TableCell><TableCell>{t("common.status")}</TableCell><TableCell>{t("payroll.currency")}</TableCell><TableCell>{t("payroll.gross")}</TableCell><TableCell>{t("payroll.tax")}</TableCell><TableCell>{t("payroll.net")}</TableCell><TableCell /></TableRow></TableHead>
          <TableBody>
            {(runs.data ?? []).map((run) => (
              <TableRow key={run.id} selected={run.id === selectedRunId}>
                <TableCell>{run.period?.month}</TableCell>
                <TableCell><Chip size="small" label={enumLabel(run.status)} /></TableCell>
                <TableCell>{run.currency}</TableCell>
                <TableCell>{Number(run.totalGross).toFixed(2)}</TableCell>
                <TableCell>{Number(run.totalTax).toFixed(2)}</TableCell>
                <TableCell>{Number(run.totalNet).toFixed(2)}</TableCell>
                <TableCell>
                  <Button size="small" onClick={() => setSelectedRunId(run.id)}>{t("common.open")}</Button>
                  <Button size="small" onClick={() => action.mutate({ id: run.id, path: "calculate", method: "post" })}>{t("payroll.calculate")}</Button>
                  <Button size="small" onClick={() => action.mutate({ id: run.id, path: "review", method: "patch" })}>{t("payroll.review")}</Button>
                  <Button size="small" onClick={() => action.mutate({ id: run.id, path: "approve", method: "patch" })}>{t("common.approve")}</Button>
                  <Button size="small" onClick={() => action.mutate({ id: run.id, path: "lock", method: "patch" })}>{t("payroll.lock")}</Button>
                  <Button size="small" startIcon={<Download />} onClick={() => exportRun(run)}>{t("common.exportXlsx")}</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>

      {selectedRun.data && (
        <DataPanel title={t("payroll.runDetails", { month: selectedRun.data.period.month })}>
          <Stack component="form" direction={{ xs: "column", lg: "row" }} spacing={1} onSubmit={onAdjustment} sx={{ mb: 2 }}>
            <TextField name="employeeId" label={t("common.employee")} select size="small" sx={{ minWidth: 220 }} defaultValue="" required>
              <MenuItem value="">{t("common.employee")}</MenuItem>
              {(employees.data ?? []).map((employee: any) => <MenuItem key={employee.id} value={employee.id}>{employee.name}</MenuItem>)}
            </TextField>
            <TextField name="type" label={t("common.type")} select size="small" defaultValue="ADDITION">
              {["ADDITION", "DEDUCTION"].map((type) => <MenuItem key={type} value={type}>{enumLabel(type)}</MenuItem>)}
            </TextField>
            <TextField name="amount" label={t("payroll.amount")} type="number" size="small" inputProps={{ min: 0.01, step: 0.01 }} required />
            <TextField name="reason" label={t("common.reason")} size="small" required />
            <Button type="submit" variant="contained">{t("payroll.addAdjustment")}</Button>
          </Stack>
          <Table size="small">
            <TableHead><TableRow><TableCell>{t("common.employee")}</TableCell><TableCell>{t("payroll.salary")}</TableCell><TableCell>{t("payroll.absenceDays")}</TableCell><TableCell>{t("payroll.lateMinutes")}</TableCell><TableCell>{t("payroll.gross")}</TableCell><TableCell>{t("payroll.tax")}</TableCell><TableCell>{t("payroll.deductions")}</TableCell><TableCell>{t("payroll.net")}</TableCell></TableRow></TableHead>
            <TableBody>
              {(selectedRun.data.employeeSnapshots ?? []).map((snapshot: any) => (
                <TableRow key={snapshot.id}>
                  <TableCell>{snapshot.employeeName}</TableCell>
                  <TableCell>{Number(snapshot.monthlySalary).toFixed(2)} {snapshot.currency}</TableCell>
                  <TableCell>{Number(snapshot.absenceDays)}</TableCell>
                  <TableCell>{snapshot.lateMinutes}</TableCell>
                  <TableCell>{Number(snapshot.grossPay).toFixed(2)}</TableCell>
                  <TableCell>{Number(snapshot.pitDeduction).toFixed(2)}</TableCell>
                  <TableCell>{Number(snapshot.otherDeductions).toFixed(2)}</TableCell>
                  <TableCell>{Number(snapshot.netPay).toFixed(2)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DataPanel>
      )}
    </Stack>
  );
}
