import { Button, Checkbox, Chip, FormControlLabel, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { api, unwrap } from "../api/client";
import { DataPanel } from "../components/data-panel";
import { useEnumLabel } from "../i18n/translation";

const templateCategories = ["SUPPORT", "CANDIDATE", "INTERVIEW", "LEAVE", "PAYROLL", "ATTENDANCE"];

export function WhatsAppPage() {
  const { t } = useTranslation();
  const enumLabel = useEnumLabel();
  const qc = useQueryClient();
  const [phone, setPhone] = useState("");
  const config = useQuery({ queryKey: ["whatsapp-config"], queryFn: async () => unwrap<any>(await api.get("/whatsapp/config")) });
  const templates = useQuery({ queryKey: ["whatsapp-templates"], queryFn: async () => unwrap<any[]>(await api.get("/whatsapp/templates")) });
  const consent = useQuery({ queryKey: ["whatsapp-consent", phone], queryFn: async () => unwrap<any>(await api.get(`/whatsapp/consents/${phone}`)), enabled: !!phone });
  const updateConfig = useMutation({ mutationFn: async (payload: any) => unwrap(await api.patch("/whatsapp/config", payload)), onSuccess: () => qc.invalidateQueries() });
  const upsertTemplate = useMutation({ mutationFn: async (payload: any) => unwrap(await api.post("/whatsapp/templates", payload)), onSuccess: () => qc.invalidateQueries() });
  const updateConsent = useMutation({ mutationFn: async (payload: any) => unwrap(await api.patch(`/whatsapp/consents/${payload.phone}`, payload)), onSuccess: () => qc.invalidateQueries() });
  const sendMessage = useMutation({ mutationFn: async (payload: any) => unwrap(await api.post("/whatsapp/messages", payload)), onSuccess: () => qc.invalidateQueries() });

  function submitConfig(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    updateConfig.mutate({ provider: "SANDBOX", enabled: form.enabled === "on", sandbox: true, senderId: form.senderId, webhookVerifyToken: form.webhookVerifyToken, defaultLanguage: form.defaultLanguage });
  }

  function submitTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    upsertTemplate.mutate({ key: form.key, category: form.category, language: form.language, providerTemplateName: form.providerTemplateName, bodyPreview: form.bodyPreview, variables: String(form.variables ?? "").split(",").map((item) => item.trim()).filter(Boolean), approved: true, active: true });
    event.currentTarget.reset();
  }

  function submitMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    sendMessage.mutate({ phone: form.phone, templateKey: form.templateKey, language: form.language, variables: {}, supportOptIn: form.supportOptIn === "on", relatedEntityType: "support" });
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("whatsapp.title")}</Typography>
      <DataPanel title={t("whatsapp.providerConfig")}>
        <Stack component="form" key={config.data ? "ready" : "loading"} direction={{ xs: "column", md: "row" }} spacing={1} onSubmit={submitConfig} sx={{ alignItems: { md: "center" } }}>
          <TextField label={t("whatsapp.provider")} size="small" value="SANDBOX" disabled />
          <TextField name="senderId" label={t("whatsapp.senderId")} size="small" defaultValue={config.data?.senderId ?? "sandbox"} />
          <TextField name="webhookVerifyToken" label={t("whatsapp.webhookToken")} size="small" defaultValue={config.data?.webhookVerifyToken ?? "sandbox-token"} />
          <TextField name="defaultLanguage" label={t("common.language")} select size="small" defaultValue={config.data?.defaultLanguage ?? "en"} sx={{ minWidth: 120 }}><MenuItem value="en">English</MenuItem><MenuItem value="ar">العربية</MenuItem></TextField>
          <FormControlLabel control={<Checkbox name="enabled" defaultChecked={config.data?.enabled ?? true} />} label={t("whatsapp.enabled")} />
          <Button type="submit" variant="contained">{t("common.save")}</Button>
        </Stack>
      </DataPanel>
      <DataPanel title={t("whatsapp.templates")}>
        <Stack component="form" direction={{ xs: "column", md: "row" }} spacing={1} useFlexGap onSubmit={submitTemplate} sx={{ mb: 2, flexWrap: "wrap" }}>
          <TextField name="key" label={t("whatsapp.templateKey")} size="small" required />
          <TextField name="category" label={t("common.category")} select size="small" defaultValue="SUPPORT">{templateCategories.map((item) => <MenuItem key={item} value={item}>{enumLabel(item)}</MenuItem>)}</TextField>
          <TextField name="language" label={t("common.language")} select size="small" defaultValue="en"><MenuItem value="en">English</MenuItem><MenuItem value="ar">العربية</MenuItem></TextField>
          <TextField name="providerTemplateName" label={t("whatsapp.providerTemplate")} size="small" required />
          <TextField name="variables" label={t("whatsapp.variables")} size="small" />
          <TextField name="bodyPreview" label={t("whatsapp.bodyPreview")} size="small" required />
          <Button type="submit" variant="contained">{t("common.save")}</Button>
        </Stack>
        <Table size="small">
          <TableHead><TableRow><TableCell>{t("whatsapp.templateKey")}</TableCell><TableCell>{t("common.category")}</TableCell><TableCell>{t("common.language")}</TableCell><TableCell>{t("common.status")}</TableCell></TableRow></TableHead>
          <TableBody>{(templates.data ?? []).map((row) => <TableRow key={row.id}><TableCell>{row.key}</TableCell><TableCell>{enumLabel(row.category)}</TableCell><TableCell>{row.language}</TableCell><TableCell><Chip size="small" label={row.approved ? enumLabel("APPROVED") : enumLabel("PENDING")} /></TableCell></TableRow>)}</TableBody>
        </Table>
      </DataPanel>
      <DataPanel title={t("whatsapp.consentAndSend")}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1} sx={{ mb: 2 }}>
          <TextField label={t("common.phone")} size="small" value={phone} onChange={(event) => setPhone(event.target.value)} />
          <Button variant="outlined" onClick={() => updateConsent.mutate({ phone, optedIn: true, source: "manual", notes: "Manual HR opt-in" })}>{t("whatsapp.optIn")}</Button>
          <Chip label={consent.data?.optedIn ? t("whatsapp.optedIn") : t("whatsapp.noConsent")} />
        </Stack>
        <Stack component="form" direction={{ xs: "column", md: "row" }} spacing={1} onSubmit={submitMessage} sx={{ alignItems: { md: "center" } }}>
          <TextField name="phone" label={t("common.phone")} size="small" defaultValue={phone} required />
          <TextField name="templateKey" label={t("whatsapp.templateKey")} select size="small" defaultValue="">
            {(templates.data ?? []).filter((item) => item.approved && item.active).map((item) => <MenuItem key={item.id} value={item.key}>{item.key} ({item.language})</MenuItem>)}
          </TextField>
          <TextField name="language" label={t("common.language")} select size="small" defaultValue="en"><MenuItem value="en">English</MenuItem><MenuItem value="ar">العربية</MenuItem></TextField>
          <FormControlLabel control={<Checkbox name="supportOptIn" />} label={t("whatsapp.supportOptIn")} />
          <Button type="submit" variant="contained">{t("whatsapp.sendSandbox")}</Button>
        </Stack>
      </DataPanel>
    </Stack>
  );
}
