import { Alert, Box, Button, Link, Paper, Stack, TextField, Typography } from "@mui/material";
import { FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Link as RouterLink } from "react-router-dom";
import { demoLogin } from "../features";
import { useAuth } from "../state/auth";

export function LoginPage() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const user = await login(String(form.get("email")), String(form.get("password")));
      navigate(user.role === "PLATFORM_ADMIN" ? "/platform" : "/app");
    } catch {
      setError(t("auth.invalidCredentials"));
    }
  }

  return (
    <Box className="auth-page">
      <Paper component="form" onSubmit={onSubmit} variant="outlined" sx={{ width: "100%", maxWidth: 420, padding: "var(--cardPad)" }}>
        <Stack spacing={2}>
          <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("auth.product")}</Typography>
          <Typography color="text.secondary">{t("auth.signInSubtitle")}</Typography>
          {error && <Alert severity="error">{error}</Alert>}
          <TextField name="email" label={t("common.email")} defaultValue={demoLogin ? "owner@horizonps.local" : ""} required />
          <TextField name="password" label={t("auth.password")} type="password" defaultValue={demoLogin ? "Password123!" : ""} required />
          <Button type="submit" variant="contained">{t("auth.signIn")}</Button>
          <Link component={RouterLink} to="/forgot-password" underline="hover">{t("auth.forgotPassword")}</Link>
          {demoLogin && <Typography variant="caption" color="text.secondary">
            {t("auth.demoUsers")}
          </Typography>}
        </Stack>
      </Paper>
    </Box>
  );
}
