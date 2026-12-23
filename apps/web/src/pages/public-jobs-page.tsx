import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { DataPanel } from "../components/data-panel";
import { EmptyState, PageHeader } from "../components/ui-primitives";
import { api, unwrap } from "../api/client";

export function PublicJobsPage() {
  const { t } = useTranslation();
  const query = useQuery({ queryKey: ["public-jobs"], queryFn: async () => unwrap<any[]>(await api.get("/jobs/public")) });
  return (
    <Box sx={{ padding: { xs: 2, sm: 3 }, maxWidth: 1100, marginInline: "auto" }}>
      <Stack spacing={2}>
        <PageHeader title={t("publicJobs.title")} eyebrow="HorizonPS" />
        {!query.isLoading && (query.data ?? []).length === 0 && <EmptyState title={t("publicJobs.title")} body={t("publicJobs.noOpenings")} />}
        {(query.data ?? []).map((job) => (
          <DataPanel key={job.id} title={job.title} action={<Chip label={job.company?.name} />}>
            <Typography color="text.secondary">{job.location} · {job.jobType}</Typography>
            <Button component={Link} to={`/jobs/${job.publicSlug}/apply`} variant="contained" sx={{ mt: 2 }}>{t("common.apply")}</Button>
          </DataPanel>
        ))}
      </Stack>
    </Box>
  );
}
