import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

export function UnauthorizedPage() {
  const { t } = useTranslation();
  return (
    <Box className="auth-page">
      <Paper variant="outlined" sx={{ width: "100%", maxWidth: 460, padding: "var(--cardPad)" }}>
        <Stack spacing={2}>
          <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("auth.unauthorized")}</Typography>
          <Typography color="text.secondary">{t("auth.unauthorizedBody")}</Typography>
          <Button component={Link} to="/app" variant="contained">{t("auth.goToDashboard")}</Button>
        </Stack>
      </Paper>
    </Box>
  );
}
