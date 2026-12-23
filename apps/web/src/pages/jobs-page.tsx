import { Add, ContentCopy, Edit, Link as LinkIcon } from "@mui/icons-material";
import { Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Tooltip, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { DataPanel } from "../components/data-panel";
import { api, unwrap } from "../api/client";
import { useEnumLabel } from "../i18n/translation";

type QuestionDraft = { label: string; required: boolean };

function publicApplyUrl(slug: string) {
  return `${window.location.origin}/jobs/${slug}/apply`;
}

function questionsFromText(value: string): QuestionDraft[] {
  return value.split("\n").map((line) => line.trim()).filter(Boolean).map((label) => ({
    label: label.replace(/\s+\*$/, ""),
    required: label.endsWith("*")
  }));
}

export function JobsPage() {
  const { t } = useTranslation();
  const enumLabel = useEnumLabel();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<any | null>(null);
  const query = useQuery({ queryKey: ["jobs"], queryFn: async () => unwrap<any[]>(await api.get("/jobs")) });
  const departments = useQuery({ queryKey: ["departments"], queryFn: async () => unwrap<any[]>(await api.get("/company/departments")) });
  const save = useMutation({
    mutationFn: async (payload: any) => payload.id ? unwrap(await api.patch(`/jobs/${payload.id}`, payload)) : unwrap(await api.post("/jobs", payload)),
    onSuccess: () => { setEditing(null); qc.invalidateQueries(); }
  });
  const publish = useMutation({ mutationFn: async (id: string) => unwrap(await api.patch(`/jobs/${id}/publish`)), onSuccess: () => qc.invalidateQueries() });
  const close = useMutation({ mutationFn: async (id: string) => unwrap(await api.patch(`/jobs/${id}/close`)), onSuccess: () => qc.invalidateQueries() });
  const duplicate = useMutation({ mutationFn: async (id: string) => unwrap(await api.post(`/jobs/${id}/duplicate`)), onSuccess: () => qc.invalidateQueries() });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    save.mutate({
      ...editing,
      title: form.title,
      departmentId: form.departmentId || undefined,
      location: form.location,
      jobType: form.jobType,
      description: form.description,
      requirements: form.requirements,
      screeningQuestions: questionsFromText(String(form.screeningQuestions ?? ""))
    });
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("jobs.title")}</Typography>
      <DataPanel title={t("jobs.openings")} action={<Button variant="contained" startIcon={<Add />} onClick={() => setEditing({})}>{t("jobs.addJob")}</Button>}>
        <Table size="small">
          <TableHead><TableRow><TableCell>{t("common.title")}</TableCell><TableCell>{t("common.department")}</TableCell><TableCell>{t("jobs.location")}</TableCell><TableCell>{t("common.status")}</TableCell><TableCell>{t("jobs.candidates")}</TableCell><TableCell>{t("jobs.publicLink")}</TableCell><TableCell /></TableRow></TableHead>
          <TableBody>
            {(query.data ?? []).map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.title}</TableCell>
                <TableCell>{row.department?.name ?? "-"}</TableCell>
                <TableCell>{row.location}</TableCell>
                <TableCell><Chip size="small" label={enumLabel(row.status)} /></TableCell>
                <TableCell>{row._count?.candidates ?? 0}</TableCell>
                <TableCell>
                  {row.status === "PUBLISHED" ? (
                    <Tooltip title={t("jobs.copyPublicLink")}>
                      <IconButton size="small" onClick={() => navigator.clipboard.writeText(publicApplyUrl(row.publicSlug))}>
                        <LinkIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  ) : "-"}
                </TableCell>
                <TableCell>
                  <Box sx={{ display: "flex", gap: 0.5, justifyContent: "flex-end" }}>
                    <Tooltip title={t("common.edit")}><IconButton size="small" onClick={() => setEditing(row)}><Edit fontSize="small" /></IconButton></Tooltip>
                    <Tooltip title={t("jobs.duplicate")}><IconButton size="small" onClick={() => duplicate.mutate(row.id)}><ContentCopy fontSize="small" /></IconButton></Tooltip>
                    {row.status === "DRAFT" && <Button size="small" onClick={() => publish.mutate(row.id)}>{t("jobs.publish")}</Button>}
                    {row.status === "PUBLISHED" && <Button size="small" color="warning" onClick={() => close.mutate(row.id)}>{t("common.close")}</Button>}
                  </Box>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>

      <Dialog open={!!editing} onClose={() => setEditing(null)} fullWidth maxWidth="md">
        <DialogTitle>{editing?.id ? t("jobs.editJob") : t("jobs.addJob")}</DialogTitle>
        <DialogContent>
          <Stack component="form" id="job-form" spacing={2} onSubmit={onSubmit} sx={{ mt: 1 }}>
            <TextField name="title" label={t("common.title")} defaultValue={editing?.title ?? ""} required />
            <TextField name="departmentId" label={t("common.department")} select defaultValue={editing?.departmentId ?? ""}>
              <MenuItem value="">{t("employeesPage.noDepartment")}</MenuItem>
              {(departments.data ?? []).filter((department) => department.status === "ACTIVE").map((department) => <MenuItem key={department.id} value={department.id}>{department.name}</MenuItem>)}
            </TextField>
            <TextField name="location" label={t("jobs.location")} defaultValue={editing?.location ?? ""} />
            <TextField name="jobType" label={t("jobs.jobType")} defaultValue={editing?.jobType ?? "Full-time"} required />
            <TextField name="description" label={t("jobs.description")} multiline minRows={4} defaultValue={editing?.description ?? ""} required />
            <TextField name="requirements" label={t("jobs.requirements")} multiline minRows={4} defaultValue={editing?.requirements ?? ""} required />
            <TextField
              name="screeningQuestions"
              label={t("jobs.screeningQuestions")}
              helperText={t("jobs.screeningHelper")}
              multiline
              minRows={3}
              defaultValue={(editing?.screeningQuestions ?? []).map((question: any) => `${question.label}${question.required ? " *" : ""}`).join("\n")}
            />
            {editing?.status && <FormControlLabel control={<Checkbox checked={editing.status === "PUBLISHED"} disabled />} label={t("jobs.currentStatus", { status: enumLabel(editing.status) })} />}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditing(null)}>{t("common.cancel")}</Button>
          <Button type="submit" form="job-form" variant="contained">{t("common.save")}</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
