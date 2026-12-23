import { Box, Paper, Typography } from "@mui/material";

interface Stat { label: string; value: string | number; sub?: string; }

export function StatGrid({ stats }: { stats: Stat[] }) {
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "14px" }}>
      {stats.map((stat) => (
        <Paper key={stat.label} variant="outlined" sx={{ padding: "var(--cardPad)", borderInlineStart: "3px solid var(--accent) !important", borderRadius: "var(--radius-lg)" }}>
          <Typography sx={{ fontSize: 13, color: "var(--text-muted)" }}>{stat.label}</Typography>
          <Typography className="numeric" sx={{ marginBlockStart: "4px", fontSize: 24, lineHeight: 1.2, fontWeight: 600, color: "var(--text-strong)" }}>{stat.value}</Typography>
          {stat.sub && <Typography sx={{ marginBlockStart: "4px", fontSize: 12, color: "var(--text-muted)" }}>{stat.sub}</Typography>}
        </Paper>
      ))}
    </Box>
  );
}
