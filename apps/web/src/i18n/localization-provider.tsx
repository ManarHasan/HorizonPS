import createCache from "@emotion/cache";
import { CacheProvider } from "@emotion/react";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { ReactNode, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import rtlPlugin from "stylis-plugin-rtl";
import { prefixer } from "stylis";
import { api, unwrap } from "../api/client";
import { useAuth } from "../state/auth";
import { useColorMode } from "../state/color-mode";
import { createAppTheme } from "../theme";
import { languageDirection, normalizeLanguage } from "./types";

const ltrCache = createCache({ key: "mui" });
const rtlCache = createCache({ key: "muirtl", stylisPlugins: [prefixer, rtlPlugin] });

export function LocalizationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const { mode } = useColorMode();
  const company = useQuery({
    queryKey: ["company"],
    queryFn: async () => unwrap<any>(await api.get("/company")),
    enabled: !!user?.companyId
  });
  const language = normalizeLanguage(company.data?.language);
  const direction = languageDirection(language);
  const theme = useMemo(() => createAppTheme(direction, mode), [direction, mode]);
  const cache = direction === "rtl" ? rtlCache : ltrCache;

  useEffect(() => {
    if (i18n.language !== language) void i18n.changeLanguage(language);
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
  }, [direction, i18n, language]);

  return (
    <CacheProvider value={cache}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </CacheProvider>
  );
}
