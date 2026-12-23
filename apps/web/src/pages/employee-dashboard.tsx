import { Alert, Box, Button, Stack, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { DataPanel } from "../components/data-panel";
import { StatGrid } from "../components/stat-grid";
import { api, unwrap } from "../api/client";
import { useEnumLabel } from "../i18n/translation";

async function geolocationPayload() {
  if (!("geolocation" in navigator)) return {};
  try {
    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 8_000, maximumAge: 60_000 });
    });
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracyMeters: position.coords.accuracy,
      clientRecordedAt: new Date(position.timestamp).toISOString()
    };
  } catch {
    return {};
  }
}

export function EmployeeDashboard() {
  const { t } = useTranslation();
  const enumLabel = useEnumLabel();
  const qc = useQueryClient();
  const [officeNotice, setOfficeNotice] = useState("");
  const me = useQuery({ queryKey: ["me-employee"], queryFn: async () => unwrap<any>(await api.get("/employees/me")) });
  const leaves = useQuery({ queryKey: ["leave-requests"], queryFn: async () => unwrap<any[]>(await api.get("/leave/requests")) });
  const history = useQuery({ queryKey: ["my-attendance"], queryFn: async () => unwrap<any[]>(await api.get("/attendance/me")) });
  const today = history.data?.[0];
  const handleAttendanceResult = (record: any) => {
    if (record.officeValidationStatus && !["VALID", "NOT_REQUIRED"].includes(record.officeValidationStatus)) {
      setOfficeNotice(t("dashboard.officeReviewNotice", { status: enumLabel(record.officeValidationStatus) }));
    } else {
      setOfficeNotice("");
    }
    qc.invalidateQueries();
  };
  const checkIn = useMutation({ mutationFn: async () => unwrap<any>(await api.post("/attendance/check-in", await geolocationPayload())), onSuccess: handleAttendanceResult });
  const checkOut = useMutation({ mutationFn: async () => unwrap<any>(await api.post("/attendance/check-out", await geolocationPayload())), onSuccess: handleAttendanceResult });

  return (
    <Stack spacing={2}>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("dashboard.myWorkspace")}</Typography>
      <StatGrid stats={[
        { label: t("dashboard.leaveBalance"), value: me.data?.leaveBalance ?? "-" },
        { label: t("dashboard.leaveRequests"), value: leaves.data?.length ?? 0 },
        { label: t("dashboard.role"), value: me.data?.jobTitle ?? t("common.employee") }
      ]} />
      <DataPanel title={t("dashboard.attendanceActions")} action={
        <Box sx={{ display: "flex", gap: 1 }}>
          <Button variant="contained" disabled={!!today?.checkIn || checkIn.isPending} onClick={() => checkIn.mutate()}>{t("dashboard.checkIn")}</Button>
          <Button variant="outlined" disabled={!today?.checkIn || !!today?.checkOut || checkOut.isPending} onClick={() => checkOut.mutate()}>{t("dashboard.checkOut")}</Button>
          <Button component={Link} to="/app/timesheet" variant="outlined">{t("dashboard.monthlyTimesheet")}</Button>
        </Box>
      }>
        {officeNotice && <Alert severity="warning" sx={{ mb: 1 }}>{officeNotice}</Alert>}
        <Typography color="text.secondary">
          {t("dashboard.today", { status: today?.status ?? t("dashboard.noStatus") })}
          {today?.checkIn ? ` - ${t("dashboard.inAt", { time: new Date(today.checkIn).toLocaleTimeString() })}` : ""}
          {today?.checkOut ? ` - ${t("dashboard.outAt", { time: new Date(today.checkOut).toLocaleTimeString() })}` : ""}
        </Typography>
      </DataPanel>
      <DataPanel title={t("dashboard.recentAttendance")}>
        <Stack spacing={1}>
          {(history.data ?? []).slice(0, 7).map((row) => (
            <Box key={row.id} sx={{ display: "grid", gridTemplateColumns: "130px 1fr 90px", gap: 1 }}>
              <Typography>{new Date(row.date).toLocaleDateString()}</Typography>
              <Typography color="text.secondary">{row.status}</Typography>
              <Typography color="text.secondary">{row.workedHours ?? "-"} {t("common.hours")}</Typography>
            </Box>
          ))}
        </Stack>
      </DataPanel>
      <DataPanel title={t("dashboard.myProfile")}>
        <Typography sx={{ fontWeight: 800 }}>{me.data?.name ?? t("dashboard.noProfile")}</Typography>
        <Typography color="text.secondary">{me.data?.email}{me.data?.phone ? ` - ${me.data.phone}` : ""}</Typography>
        <Typography color="text.secondary">{me.data?.jobTitle}{me.data?.department?.name ? ` - ${me.data.department.name}` : ""}{me.data?.branch?.name ? ` - ${me.data.branch.name}` : ""}</Typography>
        <Typography color="text.secondary">{t("dashboard.assignedOffice")}: {me.data?.branch?.name ?? "-"}{me.data?.branch?.address ? ` - ${me.data.branch.address}` : ""}</Typography>
        <Typography color="text.secondary">{t("common.manager")}: {me.data?.manager?.name ?? "-"}</Typography>
        <Typography color="text.secondary">{t("dashboard.emergency")}: {me.data?.emergencyName ?? "-"} {me.data?.emergencyPhone ?? ""}</Typography>
      </DataPanel>
    </Stack>
  );
}
