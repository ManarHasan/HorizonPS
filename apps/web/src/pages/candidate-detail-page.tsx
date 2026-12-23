import { Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { DataPanel } from "../components/data-panel";
import { api, unwrap } from "../api/client";
import { useEnumLabel } from "../i18n/translation";

const stages = ["APPLIED", "AI_REVIEWED", "SHORTLISTED", "PHONE_SCREEN", "TECHNICAL_INTERVIEW", "FINAL_INTERVIEW", "OFFER", "HIRED", "REJECTED"];

export function CandidateDetailPage() {
  const { i18n, t } = useTranslation();
  const enumLabel = useEnumLabel();
  const { id } = useParams();
  const qc = useQueryClient();
  const [rejecting, setRejecting] = useState(false);
  const [editingReview, setEditingReview] = useState(false);
  const query = useQuery({ queryKey: ["candidate", id], queryFn: async () => unwrap<any>(await api.get(`/candidates/${id}`)), enabled: !!id });
  const ai = useMutation({ mutationFn: async () => unwrap(await api.post(`/ai/candidates/${id}/review`)), onSuccess: () => qc.invalidateQueries() });
  const hire = useMutation({ mutationFn: async () => unwrap(await api.patch(`/candidates/${id}/hire`)), onSuccess: () => qc.invalidateQueries() });
  const move = useMutation({ mutationFn: async (stage: string) => unwrap(await api.patch(`/candidates/${id}/move`, { stage })), onSuccess: () => qc.invalidateQueries() });
  const note = useMutation({ mutationFn: async (payload: any) => unwrap(await api.post(`/candidates/${id}/notes`, payload)), onSuccess: () => qc.invalidateQueries() });
  const reject = useMutation({ mutationFn: async (reason: string) => unwrap(await api.patch(`/candidates/${id}/reject`, { reason })), onSuccess: () => { setRejecting(false); qc.invalidateQueries(); } });
  const updateReview = useMutation({
    mutationFn: async (payload: any) => unwrap(await api.patch(`/ai/reviews/${review?.id}`, payload)),
    onSuccess: () => { setEditingReview(false); qc.invalidateQueries(); }
  });
  const candidate = query.data;
  const review = candidate?.aiReviews?.[0];
  const whatsApp = useMutation({
    mutationFn: async (template: "candidate_followup" | "interview_invite") => unwrap<{ url: string }>(await api.post("/notifications/whatsapp-link", {
      phone: candidate?.phone,
      name: candidate?.name,
      role: candidate?.job?.title,
      template,
      language: i18n.language === "ar" ? "ar" : "en"
    })),
    onSuccess: (data) => window.open(data.url, "_blank", "noopener,noreferrer")
  });

  function onNoteSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    note.mutate({ note: form.note });
    event.currentTarget.reset();
  }

  function onRejectSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    reject.mutate(String(form.reason));
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h4" sx={{ fontWeight: 900 }}>{candidate?.name ?? t("candidates.candidate")}</Typography>
      <DataPanel title={t("candidates.profile")} action={<Chip label={enumLabel(candidate?.stage)} />}>
        <Typography>{candidate?.email} - {candidate?.phone}</Typography>
        <Typography color="text.secondary">{t("candidates.appliedFor", { job: candidate?.job?.title ?? "-" })}</Typography>
        <Typography color="text.secondary">{candidate?.city ?? ""}{candidate?.availability ? ` - ${candidate.availability}` : ""}</Typography>
        <Typography color="text.secondary">{candidate?.linkedinUrl || candidate?.githubUrl || candidate?.portfolioUrl || ""}</Typography>
        {candidate?.rejectionReason && <Typography color="error.main">{t("candidates.rejected", { reason: candidate.rejectionReason })}</Typography>}
        <Stack direction={{ xs: "column", md: "row" }} spacing={1} sx={{ mt: 2 }}>
          {candidate?.cvFile && (
            <Button variant="outlined" href={`${api.defaults.baseURL}/files/${candidate.cvFile.id}/download`} target="_blank" rel="noreferrer">
              {t("candidates.downloadCv")}
            </Button>
          )}
          <Button variant="outlined" onClick={() => whatsApp.mutate("candidate_followup")} disabled={!candidate?.phone}>{t("candidates.whatsappFollowup")}</Button>
          <Button variant="outlined" onClick={() => whatsApp.mutate("interview_invite")} disabled={!candidate?.phone}>{t("candidates.whatsappInterview")}</Button>
        </Stack>
      </DataPanel>

      <DataPanel title={t("candidates.pipeline")} action={<Button variant="contained" disabled={candidate?.stage === "HIRED"} onClick={() => hire.mutate()}>{t("candidates.hireCandidate")}</Button>}>
        <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
          <TextField label={t("candidates.stage")} select size="small" value={candidate?.stage ?? ""} onChange={(event) => move.mutate(event.target.value)} sx={{ minWidth: 260 }}>
            {stages.map((stage) => <MenuItem key={stage} value={stage}>{enumLabel(stage)}</MenuItem>)}
          </TextField>
          <Button color="error" variant="outlined" onClick={() => setRejecting(true)}>{t("candidates.rejectWithReason")}</Button>
        </Stack>
      </DataPanel>

      <DataPanel title={t("candidates.screeningAnswers")}>
        <Table size="small">
          <TableHead><TableRow><TableCell>{t("candidates.question")}</TableCell><TableCell>{t("candidates.answer")}</TableCell></TableRow></TableHead>
          <TableBody>
            {(candidate?.answers ?? []).map((answer: any) => (
              <TableRow key={answer.id}>
                <TableCell>{answer.question?.label}</TableCell>
                <TableCell>{answer.answer}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DataPanel>

      <DataPanel title={t("candidates.aiReview")} action={<Button variant="outlined" onClick={() => ai.mutate()}>{t("candidates.regenerate")}</Button>}>
        <Stack spacing={1.5}>
          <Stack direction={{ xs: "column", md: "row" }} spacing={1} sx={{ alignItems: { md: "center" } }}>
            <Typography variant="h5" sx={{ fontWeight: 900 }}>{t("candidates.score", { score: review?.score ?? "-" })}</Typography>
            <Chip size="small" label={enumLabel(review?.status ?? "NO_REVIEW")} />
            {review?.hiddenByHr && <Chip size="small" color="warning" label={t("candidates.hiddenByHr")} />}
            {review?.errorMessage && <Chip size="small" color="warning" label={t("candidates.fallbackWarning")} />}
          </Stack>
          <Typography sx={{ my: 1 }}>{review?.hiddenByHr ? t("candidates.aiSummaryHidden") : review?.summary ?? t("candidates.noAiReview")}</Typography>
          <Typography color="text.secondary">{review?.explanation}</Typography>
          {review?.errorMessage && <Typography color="warning.main">{t("candidates.aiNote", { message: review.errorMessage })}</Typography>}
          {!!review?.skills?.length && <Typography color="text.secondary">{t("candidates.skills", { skills: review.skills.join(", ") })}</Typography>}
          {!!review?.redFlags?.length && <Typography color="text.secondary">{t("candidates.neutralRedFlags", { flags: review.redFlags.join("; ") })}</Typography>}
          {!!review?.interviewQuestions?.length && (
            <Stack spacing={0.5}>
              <Typography sx={{ fontWeight: 800 }}>{t("candidates.interviewQuestions")}</Typography>
              {review.interviewQuestions.map((question: string, index: number) => <Typography key={`${question}-${index}`} color="text.secondary">{question}</Typography>)}
            </Stack>
          )}
          {review && (
            <Stack direction="row" spacing={1}>
              <Button size="small" variant="outlined" onClick={() => setEditingReview(true)}>{t("candidates.editSummary")}</Button>
              <Button size="small" variant="outlined" onClick={() => updateReview.mutate({ hiddenByHr: !review.hiddenByHr })}>
                {review.hiddenByHr ? t("candidates.unhide") : t("candidates.hide")}
              </Button>
            </Stack>
          )}
        </Stack>
      </DataPanel>

      <DataPanel title={t("candidates.notes")}>
        <Stack component="form" direction={{ xs: "column", md: "row" }} spacing={1} onSubmit={onNoteSubmit} sx={{ mb: 2 }}>
          <TextField name="note" label={t("candidates.addNote")} size="small" fullWidth required />
          <Button type="submit" variant="contained">{t("common.add")}</Button>
        </Stack>
        <Stack spacing={1}>
          {(candidate?.notes ?? []).map((item: any) => (
            <Stack key={item.id} spacing={0.25}>
              <Typography>{item.note}</Typography>
              <Typography variant="caption" color="text.secondary">{item.author?.name ?? t("common.user")} - {new Date(item.createdAt).toLocaleString()}</Typography>
            </Stack>
          ))}
        </Stack>
      </DataPanel>

      <Dialog open={rejecting} onClose={() => setRejecting(false)} fullWidth maxWidth="sm">
        <DialogTitle>{t("candidates.rejectCandidate")}</DialogTitle>
        <DialogContent>
          <Stack component="form" id="reject-candidate-form" spacing={2} onSubmit={onRejectSubmit} sx={{ mt: 1 }}>
            <TextField name="reason" label={t("leave.rejectionReason")} multiline minRows={3} required />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejecting(false)}>{t("common.cancel")}</Button>
          <Button type="submit" form="reject-candidate-form" variant="contained" color="error">{t("common.reject")}</Button>
        </DialogActions>
      </Dialog>

      <Dialog open={editingReview} onClose={() => setEditingReview(false)} fullWidth maxWidth="sm">
        <DialogTitle>{t("candidates.editAiSummary")}</DialogTitle>
        <DialogContent>
          <Stack component="form" id="edit-ai-review-form" spacing={2} onSubmit={(event) => {
            event.preventDefault();
            const form = Object.fromEntries(new FormData(event.currentTarget));
            updateReview.mutate({ summary: form.summary });
          }} sx={{ mt: 1 }}>
            <TextField name="summary" label={t("candidates.summary")} multiline minRows={5} defaultValue={review?.summary ?? ""} required />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditingReview(false)}>{t("common.cancel")}</Button>
          <Button type="submit" form="edit-ai-review-form" variant="contained">{t("common.save")}</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
