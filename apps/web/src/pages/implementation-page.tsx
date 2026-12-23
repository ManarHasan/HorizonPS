import { CloudUpload, Download, Refresh } from "@mui/icons-material";
import { Alert, Box, Button, Chip, LinearProgress, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { api, unwrap } from "../api/client";
import { DataPanel } from "../components/data-panel";
import { StatGrid } from "../components/stat-grid";
import { useEnumLabel } from "../i18n/translation";

const importTypes = ["EMPLOYEES", "DEPARTMENTS", "BRANCHES_OFFICES", "HOLIDAYS", "PAYROLL_OPENING_BALANCES"];
const stepStatuses = ["NOT_STARTED", "NEEDS_REVIEW", "COMPLETE", "BLOCKED"];

function templateUrl(type: string, extension: "csv" | "xlsx") {
  return `${api.defaults.baseURL}/implementation/imports/${type}/template.${extension}`;
}

export function ImplementationPage() {
  const { t, i18n } = useTranslation();
  const enumLabel = useEnumLabel();
  const qc = useQueryClient();
  const [selectedType, setSelectedType] = useState("EMPLOYEES");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [stepDrafts, setStepDrafts] = useState<Record<string, { manualStatus?: string; notes?: string }>>({});
  const steps = useQuery({ queryKey: ["implementation-steps"], queryFn: async () => unwrap<any[]>(await api.get("/implementation/steps")) });
  const imports = useQuery({ queryKey: ["implementation-imports"], queryFn: async () => unwrap<any[]>(await api.get("/implementation/imports")) });
  const recompute = useMutation({ mutationFn: async () => unwrap(await api.post("/implementation/steps/recompute")), onSuccess: () => qc.invalidateQueries() });
  const updateStep = useMutation({
    mutationFn: async (payload: any) => unwrap(await api.patch(`/implementation/steps/${payload.stepKey}`, payload)),
    onSuccess: () => qc.invalidateQueries()
  });
  const preview = useMutation({
    mutationFn: async () => {
      if (!selectedFile) throw new Error("file");
      const form = new FormData();
      form.append("file", selectedFile);
      form.append("language", i18n.language === "ar" ? "ar" : "en");
      return unwrap<any>(await api.post(`/implementation/imports/${selectedType}/preview`, form));
    },
    onSuccess: () => {
      setSelectedFile(null);
      qc.invalidateQueries();
    }
  });
  const commit = useMutation({ mutationFn: async (id: string) => unwrap(await api.post(`/implementation/imports/${id}/commit`)), onSuccess: () => qc.invalidateQueries() });
  const cancel = useMutation({ mutationFn: async (id: string) => unwrap(await api.patch(`/implementation/imports/${id}/cancel`)), onSuccess: () => qc.invalidateQueries() });

  const progress = useMemo(() => {
    const items = steps.data ?? [];
    const complete = items.filter((item) => item.effectiveStatus === "COMPLETE").length;
    return { complete, total: items.length, percent: items.length ? Math.round((complete / items.length) * 100) : 0 };
  }, [steps.data]);

  function updateDraft(stepKey: string, patch: { manualStatus?: string; notes?: string }) {
    setStepDrafts((current) => ({ ...current, [stepKey]: { ...current[stepKey], ...patch } }));
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("implementation.title")}</Typography>
      <StatGrid stats={[
        { label: t("implementation.readiness"), value: `${progress.percent}%` },
        { label: t("implementation.completedSteps"), value: `${progress.complete}/${progress.total}` },
        { label: t("implementation.importBatches"), value: imports.data?.length ?? 0 }
      ]} />
      <DataPanel title={t("implementation.setupChecklist")} action={<Button startIcon={<Refresh />} variant="outlined" onClick={() => recompute.mutate()}>{t("implementation.recompute")}</Button>}>
        <LinearProgress variant="determinate" value={progress.percent} sx={{ mb: 2 }} />
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{t("implementation.step")}</TableCell>
              <TableCell>{t("implementation.autoStatus")}</TableCell>
              <TableCell>{t("implementation.manualStatus")}</TableCell>
              <TableCell>{t("implementation.effectiveStatus")}</TableCell>
              <TableCell>{t("implementation.notes")}</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {(steps.data ?? []).map((step) => (
              <TableRow key={step.id}>
                <TableCell>{enumLabel(step.stepKey)}</TableCell>
                <TableCell><Chip size="small" label={enumLabel(step.autoStatus)} /></TableCell>
                <TableCell>{step.manualStatus ? <Chip size="small" label={enumLabel(step.manualStatus)} color="warning" /> : "-"}</TableCell>
                <TableCell><Chip size="small" color={step.effectiveStatus === "COMPLETE" ? "success" : step.effectiveStatus === "BLOCKED" ? "error" : "default"} label={enumLabel(step.effectiveStatus)} /></TableCell>
                <TableCell sx={{ minWidth: 260 }}>
                  <TextField
                    size="small"
                    fullWidth
                    value={stepDrafts[step.stepKey]?.notes ?? step.notes ?? ""}
                    placeholder={t("implementation.notes")}
                    onChange={(event) => updateDraft(step.stepKey, { notes: event.target.value })}
                  />
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={1}>
                    <TextField
                      size="small"
                      select
                      value={stepDrafts[step.stepKey]?.manualStatus ?? step.manualStatus ?? ""}
                      onChange={(event) => updateDraft(step.stepKey, { manualStatus: event.target.value })}
                      sx={{ minWidth: 150 }}
                    >
                      <MenuItem value="">{t("implementation.useAuto")}</MenuItem>
                      {stepStatuses.map((status) => <MenuItem key={status} value={status}>{enumLabel(status)}</MenuItem>)}
                    </TextField>
                    <Button onClick={() => updateStep.mutate({ stepKey: step.stepKey, manualStatus: stepDrafts[step.stepKey]?.manualStatus || undefined, notes: stepDrafts[step.stepKey]?.notes ?? step.notes ?? "" })}>{t("common.save")}</Button>
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>
      <DataPanel title={t("implementation.importHelpers")}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1} sx={{ mb: 2 }} alignItems={{ md: "center" }}>
          <TextField select size="small" label={t("implementation.importType")} value={selectedType} onChange={(event) => setSelectedType(event.target.value)} sx={{ minWidth: 260 }}>
            {importTypes.map((type) => <MenuItem key={type} value={type}>{enumLabel(type)}</MenuItem>)}
          </TextField>
          <Button startIcon={<Download />} href={templateUrl(selectedType, "csv")}>{t("implementation.csvTemplate")}</Button>
          <Button startIcon={<Download />} href={templateUrl(selectedType, "xlsx")}>{t("implementation.xlsxTemplate")}</Button>
          <Button component="label" variant="outlined" startIcon={<CloudUpload />}>
            {selectedFile?.name ?? t("implementation.chooseFile")}
            <input hidden type="file" accept=".csv,.xlsx" onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)} />
          </Button>
          <Button variant="contained" disabled={!selectedFile || preview.isPending} onClick={() => preview.mutate()}>{t("implementation.previewImport")}</Button>
        </Stack>
        {preview.isError && <Alert severity="error">{t("implementation.previewFailed")}</Alert>}
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{t("implementation.type")}</TableCell>
              <TableCell>{t("common.status")}</TableCell>
              <TableCell>{t("implementation.file")}</TableCell>
              <TableCell>{t("implementation.validRows")}</TableCell>
              <TableCell>{t("implementation.errorRows")}</TableCell>
              <TableCell>{t("common.createdAt")}</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {(imports.data ?? []).map((batch) => (
              <TableRow key={batch.id}>
                <TableCell>{enumLabel(batch.type)}</TableCell>
                <TableCell><Chip size="small" label={enumLabel(batch.status)} color={batch.status === "VALIDATED" ? "success" : batch.status === "FAILED" ? "error" : "default"} /></TableCell>
                <TableCell>{batch.sourceFileName ?? "-"}</TableCell>
                <TableCell>{batch.validRowCount}</TableCell>
                <TableCell>{batch.errorRowCount}</TableCell>
                <TableCell>{new Date(batch.createdAt).toLocaleString()}</TableCell>
                <TableCell>
                  {batch.status === "VALIDATED" && <Button size="small" onClick={() => commit.mutate(batch.id)}>{t("implementation.commit")}</Button>}
                  {["VALIDATED", "FAILED"].includes(batch.status) && <Button size="small" onClick={() => cancel.mutate(batch.id)}>{t("common.cancel")}</Button>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>
    </Stack>
  );
}
