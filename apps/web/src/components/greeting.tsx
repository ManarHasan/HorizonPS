import { Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

function greetingKey(hour: number) {
  if (hour >= 5 && hour < 12) return "appShell.goodMorning";
  if (hour >= 12 && hour < 17) return "appShell.goodAfternoon";
  return "appShell.goodEvening";
}

export function Greeting({ name }: { name: string }) {
  const { t } = useTranslation();
  const [key, setKey] = useState(() => greetingKey(new Date().getHours()));

  // Keep the greeting right when the app stays open across the day.
  useEffect(() => {
    const timer = window.setInterval(() => setKey(greetingKey(new Date().getHours())), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <Typography noWrap sx={{ display: { xs: "none", sm: "block" }, fontSize: 15, fontWeight: 600, color: "var(--text-strong)" }}>
      {t(key, { name })}
    </Typography>
  );
}
