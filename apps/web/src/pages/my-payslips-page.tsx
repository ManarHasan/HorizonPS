import { Chip, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api, unwrap } from "../api/client";
import { DataPanel } from "../components/data-panel";
import { useEnumLabel } from "../i18n/translation";

export function MyPayslipsPage() {
  const { t } = useTranslation();
  const enumLabel = useEnumLabel();
  const payslips = useQuery({ queryKey: ["my-payslips"], queryFn: async () => unwrap<any[]>(await api.get("/payroll/payslips/me")) });

  return (
    <Stack spacing={2}>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("payroll.myPayslips")}</Typography>
      <DataPanel title={t("payroll.issuedPayslips")}>
        <Table size="small">
          <TableHead><TableRow><TableCell>{t("common.month")}</TableCell><TableCell>{t("common.status")}</TableCell><TableCell>{t("payroll.currency")}</TableCell><TableCell>{t("payroll.gross")}</TableCell><TableCell>{t("payroll.net")}</TableCell><TableCell>{t("payroll.issuedAt")}</TableCell></TableRow></TableHead>
          <TableBody>
            {(payslips.data ?? []).map((payslip) => (
              <TableRow key={payslip.id}>
                <TableCell>{payslip.snapshot?.run?.period?.month}</TableCell>
                <TableCell><Chip size="small" label={enumLabel(payslip.snapshot?.run?.status)} /></TableCell>
                <TableCell>{payslip.currency}</TableCell>
                <TableCell>{Number(payslip.grossPay).toFixed(2)}</TableCell>
                <TableCell>{Number(payslip.netPay).toFixed(2)}</TableCell>
                <TableCell>{String(payslip.issuedAt).slice(0, 10)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>
    </Stack>
  );
}
