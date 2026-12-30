import { Box, Paper, Typography } from "@mui/material";
import { ReactNode } from "react";

interface DataPanelProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  flush?: boolean;
}

export function DataPanel({ title, subtitle, action, children, flush = false }: DataPanelProps) {
  return (
    <Paper variant="outlined" sx={{ overflow: "hidden", borderRadius: "var(--radius-lg)", background: "var(--surface-card)" }}>
      <Box sx={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", padding: "var(--cardPad)", borderBottom: "1px solid var(--border-subtle)" }}>
        <Box>
          <Typography sx={{ fontSize: 15, fontWeight: 600, color: "var(--text-strong)" }}>{title}</Typography>
          {subtitle && <Typography sx={{ fontSize: 12.5, color: "var(--text-muted)", marginBlockStart: "2px" }}>{subtitle}</Typography>}
        </Box>
        {action}
      </Box>
      <Box sx={{
        padding: flush ? 0 : "var(--cardPad)",
        overflowX: "auto",
        // Tables run edge to edge; filters and forms beside them keep the card padding.
        "&:has(> .MuiTable-root)": { padding: 0 },
        "&:has(> * ~ .MuiTable-root)": { paddingBlockStart: "var(--cardPad)" },
        "&:has(> .MuiTable-root) > :not(.MuiTable-root)": { marginInline: "var(--cardPad)" },
        "& > .MuiTable-root .MuiTableCell-root:first-of-type": { paddingInlineStart: "var(--cardPad)" },
        "& > .MuiTable-root .MuiTableCell-root:last-of-type": { paddingInlineEnd: "var(--cardPad)" }
      }}>{children}</Box>
    </Paper>
  );
}
