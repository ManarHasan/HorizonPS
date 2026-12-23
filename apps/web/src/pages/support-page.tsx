import { Button, Chip, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { api, unwrap } from "../api/client";
import { DataPanel } from "../components/data-panel";
import { useEnumLabel } from "../i18n/translation";
import { useAuth } from "../state/auth";

const categories = ["GENERAL", "TECHNICAL", "PAYROLL", "ATTENDANCE", "WHATSAPP", "IMPLEMENTATION"];
const priorities = ["LOW", "NORMAL", "HIGH", "URGENT"];
const statuses = ["OPEN", "IN_PROGRESS", "WAITING_ON_CUSTOMER", "RESOLVED", "CLOSED"];

export function SupportPage({ platform = false, admin = false }: { platform?: boolean; admin?: boolean }) {
  const { t } = useTranslation();
  const enumLabel = useEnumLabel();
  const { hasRole } = useAuth();
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const canManage = platform || admin || hasRole("OWNER", "HR_ADMIN", "PLATFORM_ADMIN");
  const tickets = useQuery({ queryKey: ["support-tickets", platform, admin], queryFn: async () => unwrap<any[]>(await api.get(`/support/tickets${admin || platform ? "" : "?mine=true"}`)) });
  const selected = useQuery({ queryKey: ["support-ticket", selectedId], queryFn: async () => unwrap<any>(await api.get(`/support/tickets/${selectedId}`)), enabled: !!selectedId });
  const createTicket = useMutation({ mutationFn: async (payload: any) => unwrap<any>(await api.post("/support/tickets", payload)), onSuccess: (ticket) => { setSelectedId(ticket.id); qc.invalidateQueries({ queryKey: ["support-tickets"] }); } });
  const updateTicket = useMutation({ mutationFn: async (payload: any) => unwrap(await api.patch(`/support/tickets/${payload.id}`, payload)), onSuccess: () => qc.invalidateQueries() });
  const addNote = useMutation({ mutationFn: async (payload: any) => unwrap(await api.post(`/support/tickets/${payload.id}/notes`, payload)), onSuccess: () => qc.invalidateQueries() });

  function submitTicket(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    createTicket.mutate({ category: form.category, priority: form.priority, subject: form.subject, description: form.description });
    event.currentTarget.reset();
  }

  function submitNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedId) return;
    const form = Object.fromEntries(new FormData(event.currentTarget));
    addNote.mutate({ id: selectedId, body: form.body, internal: form.internal === "true" });
    event.currentTarget.reset();
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>{t("support.title")}</Typography>
      {!platform && !admin && (
        <DataPanel title={t("support.newTicket")}>
          <Stack component="form" direction={{ xs: "column", md: "row" }} spacing={1} onSubmit={submitTicket}>
            <TextField name="subject" label={t("support.subject")} size="small" required />
            <TextField name="category" label={t("support.category")} size="small" select defaultValue="GENERAL">
              {categories.map((item) => <MenuItem key={item} value={item}>{enumLabel(item)}</MenuItem>)}
            </TextField>
            <TextField name="priority" label={t("support.priority")} size="small" select defaultValue="NORMAL">
              {priorities.map((item) => <MenuItem key={item} value={item}>{enumLabel(item)}</MenuItem>)}
            </TextField>
            <TextField name="description" label={t("support.description")} size="small" required />
            <Button type="submit" variant="contained">{t("support.createTicket")}</Button>
          </Stack>
        </DataPanel>
      )}
      <DataPanel title={admin || platform ? t("support.allTickets") : t("support.myTickets")}>
        <Table size="small">
          <TableHead><TableRow><TableCell>{t("support.subject")}</TableCell><TableCell>{t("support.category")}</TableCell><TableCell>{t("support.priority")}</TableCell><TableCell>{t("common.status")}</TableCell><TableCell /></TableRow></TableHead>
          <TableBody>
            {(tickets.data ?? []).map((ticket) => (
              <TableRow key={ticket.id} selected={ticket.id === selectedId}>
                <TableCell>{ticket.subject}</TableCell>
                <TableCell>{enumLabel(ticket.category)}</TableCell>
                <TableCell><Chip size="small" label={enumLabel(ticket.priority)} /></TableCell>
                <TableCell><Chip size="small" label={enumLabel(ticket.status)} /></TableCell>
                <TableCell><Button size="small" onClick={() => setSelectedId(ticket.id)}>{t("common.open")}</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>
      {selected.data && (
        <DataPanel title={selected.data.subject}>
          <Typography color="text.secondary" sx={{ mb: 2 }}>{selected.data.description}</Typography>
          {canManage && (
            <Stack direction={{ xs: "column", md: "row" }} spacing={1} sx={{ mb: 2 }}>
              <TextField size="small" label={t("common.status")} select value={selected.data.status} onChange={(event) => updateTicket.mutate({ id: selected.data.id, status: event.target.value })}>
                {statuses.map((item) => <MenuItem key={item} value={item}>{enumLabel(item)}</MenuItem>)}
              </TextField>
              <TextField size="small" label={t("support.priority")} select value={selected.data.priority} onChange={(event) => updateTicket.mutate({ id: selected.data.id, priority: event.target.value })}>
                {priorities.map((item) => <MenuItem key={item} value={item}>{enumLabel(item)}</MenuItem>)}
              </TextField>
            </Stack>
          )}
          <Stack spacing={1} sx={{ mb: 2 }}>
            {(selected.data.notes ?? []).map((note: any) => (
              <Typography key={note.id} variant="body2" color={note.internal ? "warning.main" : "text.secondary"}>{note.internal ? `[${t("support.internal")}] ` : ""}{note.body}</Typography>
            ))}
          </Stack>
          <Stack component="form" direction={{ xs: "column", md: "row" }} spacing={1} onSubmit={submitNote}>
            <TextField name="body" label={t("support.note")} size="small" required sx={{ flex: 1 }} />
            {canManage && <TextField name="internal" label={t("support.visibility")} select size="small" defaultValue="false"><MenuItem value="false">{t("support.public")}</MenuItem><MenuItem value="true">{t("support.internal")}</MenuItem></TextField>}
            <Button type="submit" variant="contained">{t("support.addNote")}</Button>
          </Stack>
        </DataPanel>
      )}
    </Stack>
  );
}
