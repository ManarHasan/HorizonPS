import { InboxOutlined } from "@mui/icons-material";
import { Box, Button, Chip, Stack, Typography } from "@mui/material";
import { ComponentProps, ReactNode } from "react";

export function PageHeader({ title, eyebrow, subtitle, action }: { title: string; eyebrow?: string; subtitle?: string; action?: ReactNode }) {
  return (
    <Box sx={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: 2 }}>
      <Box>
        {eyebrow && <Typography sx={{ fontFamily: "var(--font-mono)", fontSize: 11, letterSpacing: ".08em", textTransform: "uppercase", color: "var(--brand)", marginBlockEnd: "4px" }}>{eyebrow}</Typography>}
        <Typography component="h1" className="page-title">{title}</Typography>
        {subtitle && <Typography sx={{ color: "var(--text-muted)", marginBlockStart: "5px" }}>{subtitle}</Typography>}
      </Box>
      {action}
    </Box>
  );
}

export function EmptyState({ title, body, actionLabel, onAction, icon = <InboxOutlined /> }: { title: string; body: string; actionLabel?: string; onAction?: () => void; icon?: ReactNode }) {
  return (
    <Stack alignItems="center" sx={{ textAlign: "center", padding: "36px 20px" }} spacing={1}>
      <Box sx={{ width: 46, height: 46, display: "grid", placeItems: "center", borderRadius: "var(--radius-md)", background: "var(--surface-sunken)", color: "var(--text-muted)" }}>{icon}</Box>
      <Typography sx={{ fontSize: 15, fontWeight: 600, color: "var(--text-strong)" }}>{title}</Typography>
      <Typography sx={{ maxWidth: 420, color: "var(--text-muted)" }}>{body}</Typography>
      {actionLabel && onAction && <Button variant="contained" onClick={onAction} sx={{ marginBlockStart: "8px !important" }}>{actionLabel}</Button>}
    </Stack>
  );
}

export type StatusTone = "neutral" | "info" | "positive" | "caution" | "critical";
const toneColor: Record<StatusTone, ComponentProps<typeof Chip>["color"]> = { neutral: "default", info: "info", positive: "success", caution: "warning", critical: "error" };

export function StatusBadge({ label, tone = "neutral" }: { label: ReactNode; tone?: StatusTone }) {
  return <Chip size="small" label={label} color={toneColor[tone]} />;
}

export function NumericText({ children, component = "span" }: { children: ReactNode; component?: React.ElementType }) {
  return <Typography component={component} className="numeric" sx={{ display: "inline", fontSize: "inherit" }}>{children}</Typography>;
}
