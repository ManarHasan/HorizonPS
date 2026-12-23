import { Button, Chip, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { DataPanel } from "../components/data-panel";
import { api, unwrap } from "../api/client";
import { useMemo, useState } from "react";
import { useEnumLabel } from "../i18n/translation";

const stages = ["APPLIED", "AI_REVIEWED", "SHORTLISTED", "PHONE_SCREEN", "TECHNICAL_INTERVIEW", "FINAL_INTERVIEW", "OFFER", "HIRED", "REJECTED"];

export function CandidatesPage() {
  const { t } = useTranslation();
  const enumLabel = useEnumLabel();
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("");
  const [jobId, setJobId] = useState("");
  const jobs = useQuery({ queryKey: ["jobs"], queryFn: async () => unwrap<any[]>(await api.get("/jobs")) });
  const queryString = useMemo(() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (stage) params.set("stage", stage);
    if (jobId) params.set("jobId", jobId);
    return params.toString();
  }, [search, stage, jobId]);
  const query = useQuery({ queryKey: ["candidates", queryString], queryFn: async () => unwrap<any[]>(await api.get(`/candidates?${queryString}`)) });
  return (
    <Stack spacing={2}>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("candidates.title")}</Typography>
      <DataPanel title={t("candidates.filters")}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
          <TextField size="small" label={t("common.search")} value={search} onChange={(event) => setSearch(event.target.value)} />
          <TextField size="small" label={t("candidates.stage")} select value={stage} onChange={(event) => setStage(event.target.value)} sx={{ minWidth: 220 }}>
            <MenuItem value="">{t("candidates.allStages")}</MenuItem>
            {stages.map((item) => <MenuItem key={item} value={item}>{enumLabel(item)}</MenuItem>)}
          </TextField>
          <TextField size="small" label={t("common.job")} select value={jobId} onChange={(event) => setJobId(event.target.value)} sx={{ minWidth: 260 }}>
            <MenuItem value="">{t("candidates.allJobs")}</MenuItem>
            {(jobs.data ?? []).map((job) => <MenuItem key={job.id} value={job.id}>{job.title}</MenuItem>)}
          </TextField>
        </Stack>
      </DataPanel>
      <DataPanel title={t("candidates.pipeline")}>
        <Table size="small">
          <TableHead><TableRow><TableCell>{t("common.name")}</TableCell><TableCell>{t("common.email")}</TableCell><TableCell>{t("common.job")}</TableCell><TableCell>{t("candidates.stage")}</TableCell><TableCell>{t("candidates.notes")}</TableCell><TableCell>{t("candidates.aiScore")}</TableCell><TableCell /></TableRow></TableHead>
          <TableBody>
            {(query.data ?? []).map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.name}</TableCell>
                <TableCell>{row.email}</TableCell>
                <TableCell>{row.job?.title}</TableCell>
                <TableCell><Chip size="small" label={enumLabel(row.stage)} /></TableCell>
                <TableCell>{row._count?.notes ?? 0}</TableCell>
                <TableCell>{row.aiReviews?.[0]?.score ?? "-"}</TableCell>
                <TableCell><Button component={Link} to={`/admin/candidates/${row.id}`} size="small">{t("common.open")}</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>
    </Stack>
  );
}
