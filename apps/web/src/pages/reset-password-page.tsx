import { Alert, Box, Button, Paper, Stack, TextField, Typography } from "@mui/material";
import { FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";

export function ResetPasswordPage() {
  const { t } = useTranslation();
  const { token } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const password = String(new FormData(event.currentTarget).get("password"));
    try {
      await api.post("/auth/password-reset/complete", { token, password });
      navigate("/login");
    } catch {
      setError(t("auth.invalidReset"));
    }
  }

  return (
    <Box className="auth-page">
      <Paper component="form" onSubmit={onSubmit} variant="outlined" sx={{ width: "100%", maxWidth: 440, padding: "var(--cardPad)" }}>
        <Stack spacing={2}>
          <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("auth.setNewPassword")}</Typography>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField name="password" label={t("auth.newPassword")} type="password" required />
          <Button type="submit" variant="contained">{t("auth.savePassword")}</Button>
        </Stack>
      </Paper>
    </Box>
  );
}
