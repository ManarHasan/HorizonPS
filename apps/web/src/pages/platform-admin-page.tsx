import { Chip, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { DataPanel } from "../components/data-panel";
import { StatGrid } from "../components/stat-grid";
import { api, unwrap } from "../api/client";
import { useEnumLabel } from "../i18n/translation";

export function PlatformAdminPage() {
  const { t } = useTranslation();
  const enumLabel = useEnumLabel();
  const overview = useQuery({ queryKey: ["platform-overview"], queryFn: async () => unwrap<any>(await api.get("/platform-admin/overview")) });
  const companies = useQuery({ queryKey: ["platform-companies"], queryFn: async () => unwrap<any[]>(await api.get("/platform-admin/companies")) });
  const implementation = useQuery({ queryKey: ["platform-implementation"], queryFn: async () => unwrap<any[]>(await api.get("/implementation/platform/companies")) });
  return (
    <Stack spacing={2}>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("platform.title")}</Typography>
      <StatGrid stats={[
        { label: t("platform.companies"), value: overview.data?.companies ?? 0 },
        { label: t("platform.users"), value: overview.data?.users ?? 0 },
        { label: t("platform.jobs"), value: overview.data?.jobs ?? 0 },
        { label: t("platform.candidates"), value: overview.data?.candidates ?? 0 }
      ]} />
      <DataPanel title={t("platform.tenantCompanies")}>
        <Table size="small">
          <TableHead><TableRow><TableCell>{t("common.name")}</TableCell><TableCell>{t("common.status")}</TableCell><TableCell>{t("platform.timezone")}</TableCell><TableCell>{t("common.language")}</TableCell></TableRow></TableHead>
          <TableBody>
            {(companies.data ?? []).map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.name}</TableCell>
                <TableCell><Chip size="small" label={enumLabel(row.status)} /></TableCell>
                <TableCell>{row.timezone}</TableCell>
                <TableCell>{row.language}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>
      <DataPanel title={t("platform.implementationReadiness")}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{t("common.name")}</TableCell>
              <TableCell>{t("implementation.readiness")}</TableCell>
              <TableCell>{t("implementation.completedSteps")}</TableCell>
              <TableCell>{t("implementation.needsReview")}</TableCell>
              <TableCell>{t("implementation.blocked")}</TableCell>
              <TableCell>{t("implementation.lastImport")}</TableCell>
              <TableCell>{t("implementation.legalReview")}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(implementation.data ?? []).map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.name}</TableCell>
                <TableCell>{row.readinessPercent}%</TableCell>
                <TableCell>{row.complete}/{row.totalSteps}</TableCell>
                <TableCell><Chip size="small" label={row.needsReview} color={row.needsReview ? "warning" : "default"} /></TableCell>
                <TableCell><Chip size="small" label={row.blocked} color={row.blocked ? "error" : "default"} /></TableCell>
                <TableCell>{row.lastImport ? `${enumLabel(row.lastImport.type)} · ${enumLabel(row.lastImport.status)}` : "-"}</TableCell>
                <TableCell>{enumLabel(row.legalReviewFlags?.laborPolicy)} / {enumLabel(row.legalReviewFlags?.payrollRules)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>
    </Stack>
  );
}
