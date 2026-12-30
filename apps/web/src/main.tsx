import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./app";
import "./i18n";
import { LocalizationProvider } from "./i18n/localization-provider";
import { AuthProvider } from "./state/auth";
import { ColorModeProvider } from "./state/color-mode";
import "./styles/global.css";

const queryClient = new QueryClient();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <ColorModeProvider>
            <LocalizationProvider>
              <App />
            </LocalizationProvider>
          </ColorModeProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);
