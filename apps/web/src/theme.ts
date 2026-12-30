import { createTheme } from "@mui/material/styles";
import type { Direction } from "@mui/material";
import type { ColorMode } from "./state/color-mode";

const border = "var(--border-subtle)";
const mono = "var(--font-mono)";

// MUI derives hover and disabled shades from these, so they must be real colors, not CSS variables.
// The rest of the dark colors are in global.css under :root[data-theme="dark"].
const palettes = {
  light: {
    primary: { main: "#4e79ba", dark: "#395173", contrastText: "#ffffff" },
    secondary: { main: "#d3893e", dark: "#8e5421" },
    success: { main: "#3E9B6B", dark: "#2A6E4B", light: "#E8F5EC" },
    warning: { main: "#E89211", dark: "#9E5D0C", light: "#FFF4DE" },
    error: { main: "#D8362E", dark: "#9E2520", light: "#FCEBE7" },
    info: { main: "#4F63B0", dark: "#344583", light: "#ECEFF9" },
    text: { primary: "#17191b", secondary: "#797c82" },
    divider: "#d9dbe0"
  },
  dark: {
    primary: { main: "#8fb0e6", dark: "#7b9fd8", contrastText: "#121318" },
    secondary: { main: "#de9d54", dark: "#b66d2a" },
    success: { main: "#6fc797", dark: "#3E9B6B", light: "#1b3628" },
    warning: { main: "#f0b04e", dark: "#E89211", light: "#3a2c13" },
    error: { main: "#f28b84", dark: "#D8362E", light: "#40201e" },
    info: { main: "#a3b1ec", dark: "#4F63B0", light: "#252c4a" },
    text: { primary: "#f3f5f8", secondary: "#9aa2b1" },
    divider: "#2c323e"
  }
};

export function createAppTheme(direction: Direction = "ltr", mode: ColorMode = "light") {
  return createTheme({
    direction,
    palette: {
      mode,
      ...palettes[mode],
      background: { default: "var(--surface-page)", paper: "var(--surface-card)" }
    },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: "var(--font-sans)",
      fontSize: 13.5,
      h1: { fontFamily: "var(--font-serif)", fontSize: 26, fontWeight: 500, lineHeight: 1.15 },
      h2: { fontFamily: "var(--font-serif)", fontSize: 24, fontWeight: 500 },
      h3: { fontFamily: "var(--font-serif)", fontSize: 22, fontWeight: 500 },
      h4: { fontFamily: "var(--font-serif)", fontSize: 26, fontWeight: 500, lineHeight: 1.15 },
      h5: { fontSize: 17, fontWeight: 600 },
      h6: { fontSize: 15, fontWeight: 600 },
      body1: { fontSize: 13.5 },
      body2: { fontSize: 12.5 },
      caption: { fontSize: 11, color: "var(--text-muted)" },
      button: { textTransform: "none", fontSize: 13.5, fontWeight: 600 }
    },
    components: {
      MuiCssBaseline: { styleOverrides: { body: { backgroundColor: "var(--surface-page)", color: "var(--text-body)" } } },
      MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: {
        root: { minHeight: 38, borderRadius: "var(--radius-full)", paddingInline: 16, gap: 7, borderWidth: 1.5, transition: "background-color .12s, border-color .12s, transform .12s", "&:active": { transform: "translateY(1px)" } },
        sizeSmall: { minHeight: 32, paddingInline: 13, fontSize: 13 },
        containedPrimary: { boxShadow: "0 8px 22px -8px color-mix(in oklab,var(--brand) 55%,transparent)", "&:hover": { background: "var(--brand-hover)" }, "&:active": { background: "var(--brand-press)" } },
        outlined: { borderColor: "var(--border-default)", background: "var(--surface-card)", color: "var(--text-strong)", "&:hover": { borderColor: "var(--brand)", background: "var(--surface-card)" } },
        text: { color: "var(--brand)" }
      } },
      MuiIconButton: { styleOverrides: { root: { borderRadius: "var(--radius-full)", color: "var(--text-body)" } } },
      MuiPaper: { styleOverrides: { root: { backgroundImage: "none" }, outlined: { borderColor: border, borderRadius: "var(--radius-lg) !important", boxShadow: "var(--shadow-sm)" } } },
      MuiTextField: { defaultProps: { size: "small" } },
      MuiOutlinedInput: { styleOverrides: {
        root: { minHeight: 38, borderRadius: "var(--radius-md)", background: "var(--surface-card)", fontSize: 13.5, "& .MuiOutlinedInput-notchedOutline": { borderWidth: 1.5, borderColor: "var(--border-default)" }, "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "var(--warm-500)" }, "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "var(--border-focus)", borderWidth: 1.5 } },
        input: { paddingBlock: 8.5, paddingInline: 12 }
      } },
      MuiInputLabel: { styleOverrides: { root: { fontSize: 13.5, fontWeight: 600, color: "var(--text-strong)" } } },
      MuiTable: { styleOverrides: { root: { fontSize: "var(--tblFont)" } } },
      MuiTableHead: { styleOverrides: { root: { "& .MuiTableCell-root": { fontFamily: mono, fontSize: 10.5, fontWeight: 500, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--text-muted)", paddingBlock: 10 } } } },
      MuiTableCell: { styleOverrides: { root: { borderBottom: `1px solid ${border}`, paddingBlock: "var(--rowY)", paddingInline: 14, color: "var(--text-body)" } } },
      MuiTableRow: { styleOverrides: { root: { "&:hover": { background: "var(--surface-sunken)" }, "&:last-child td": { borderBottom: 0 } } } },
      MuiChip: { styleOverrides: { root: { height: 26, borderRadius: "var(--radius-full)", fontSize: 12, fontWeight: 600, background: "var(--warm-100)", color: "var(--warm-700)" }, colorSuccess: { background: "var(--positive-50)", color: "var(--positive-700)" }, colorWarning: { background: "var(--caution-50)", color: "var(--caution-700)" }, colorError: { background: "var(--critical-50)", color: "var(--critical-700)" }, colorInfo: { background: "var(--info-50)", color: "var(--info-700)" } } },
      MuiDialog: { styleOverrides: { paper: { borderRadius: "var(--radius-lg)", boxShadow: "var(--shadow-xl)" } } },
      MuiDialogTitle: { styleOverrides: { root: { padding: 20, borderBottom: `1px solid ${border}`, fontSize: 17, fontWeight: 600 } } },
      MuiDialogContent: { styleOverrides: { root: { padding: "20px !important" } } },
      MuiDialogActions: { styleOverrides: { root: { padding: 20, borderTop: `1px solid ${border}`, gap: 8 } } },
      MuiBackdrop: { styleOverrides: { root: { backgroundColor: "rgba(29,33,40,.40)", backdropFilter: "blur(1.5px)" } } },
      MuiMenu: { styleOverrides: { paper: { border: `1px solid ${border}`, borderRadius: "var(--radius-md)", boxShadow: "var(--shadow-xl)" } } },
      MuiMenuItem: { styleOverrides: { root: { minHeight: 38, fontSize: 13.5, borderRadius: "var(--radius-sm)", marginInline: 4 } } },
      MuiTooltip: { styleOverrides: { tooltip: { background: "var(--surface-tooltip)", borderRadius: "var(--radius-sm)", fontSize: 11.5 } } },
      MuiAlert: { styleOverrides: { root: { borderRadius: "var(--radius-md)", border: "1px solid currentColor", alignItems: "center" }, standardSuccess: { background: "var(--positive-50)", color: "var(--positive-700)" }, standardWarning: { background: "var(--caution-50)", color: "var(--caution-700)" }, standardError: { background: "var(--critical-50)", color: "var(--critical-700)" }, standardInfo: { background: "var(--info-50)", color: "var(--info-700)" } } },
      MuiTabs: { styleOverrides: { root: { minHeight: 40, borderBottom: `1.5px solid ${border}` }, indicator: { height: 2 } } },
      MuiTab: { styleOverrides: { root: { minHeight: 40, paddingBlock: 8, paddingInline: 14, textTransform: "none", fontSize: 13.5, fontWeight: 500, color: "var(--text-muted)", "&.Mui-selected": { color: "var(--brand)", fontWeight: 600 } } } },
      MuiLinearProgress: { styleOverrides: { root: { height: 7, borderRadius: "var(--radius-full)", background: "var(--warm-100)" }, bar: { borderRadius: "var(--radius-full)" } } },
      MuiSwitch: { styleOverrides: { switchBase: { "&.Mui-checked": { color: "var(--brand)", "& + .MuiSwitch-track": { backgroundColor: "var(--brand)" } } } } },
      MuiCheckbox: { styleOverrides: { root: { color: "var(--warm-400)", "&.Mui-checked": { color: "var(--brand)" } } } }
    }
  });
}
