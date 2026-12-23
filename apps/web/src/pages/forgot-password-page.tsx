import { Alert, Box, Button, Paper, Stack, TextField, Typography } from "@mui/material";
import { FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { api, unwrap } from "../api/client";

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [devLink, setDevLink] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const result = unwrap<{ ok: boolean; devLink?: string }>(
      await api.post("/auth/password-reset/request", { email: String(form.get("email")) })
    );
    setDevLink(result.devLink ?? "");
    setSubmitted(true);
  }

  return (
    <Box className="auth-page">
      <Paper component="form" onSubmit={onSubmit} variant="outlined" sx={{ width: "100%", maxWidth: 440, padding: "var(--cardPad)" }}>
        <Stack spacing={2}>
          <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("auth.resetPassword")}</Typography>
          {submitted && <Alert severity="success">{t("auth.resetReady")}{devLink ? ` ${t("auth.developmentLink", { link: devLink })}` : ""}</Alert>}
          <TextField name="email" label={t("common.email")} type="email" required />
          <Button type="submit" variant="contained">{t("auth.requestReset")}</Button>
        </Stack>
      </Paper>
    </Box>
  );
}
