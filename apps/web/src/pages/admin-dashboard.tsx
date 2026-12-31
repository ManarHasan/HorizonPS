import { Stack, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { DataPanel } from "../components/data-panel";
import { StatGrid } from "../components/stat-grid";
import { api, unwrap, unwrapPage } from "../api/client";
import { aiEnabled } from "../features";

export function AdminDashboard() {
  const { t } = useTranslation();
  const employees = useQuery({ queryKey: ["employees"], queryFn: async () => unwrapPage<any>(await api.get("/employees")) });
  const jobs = useQuery({ queryKey: ["jobs"], queryFn: async () => unwrap<any[]>(await api.get("/jobs")) });
  const candidates = useQuery({ queryKey: ["candidates"], queryFn: async () => unwrap<any[]>(await api.get("/candidates")) });

  return (
    <Stack spacing={2}>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("dashboard.adminTitle")}</Typography>
      <StatGrid stats={[
        { label: t("common.employees"), value: employees.data?.meta?.total ?? 0 },
        { label: t("dashboard.openJobs"), value: jobs.data?.length ?? 0 },
        { label: t("dashboard.candidates"), value: candidates.data?.length ?? 0 }
      ]} />
      <DataPanel title={t("dashboard.operationalFocus")}>
        <Typography color="text.secondary">
          {t(aiEnabled ? "dashboard.operationalFocusBody" : "dashboard.operationalFocusBodyNoAi")}
        </Typography>
      </DataPanel>
    </Stack>
  );
}
