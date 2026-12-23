import { Alert, Box, Button, Paper, Stack, TextField, Typography } from "@mui/material";
import { useMutation, useQuery } from "@tanstack/react-query";
import { FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { api, unwrap } from "../api/client";

export function PublicApplyPage() {
  const { t } = useTranslation();
  const { slug } = useParams();
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const job = useQuery({ queryKey: ["public-job", slug], queryFn: async () => unwrap<any>(await api.get(`/jobs/public/${slug}`)), enabled: !!slug });
  const apply = useMutation({
    mutationFn: async (payload: FormData) => unwrap(await api.post(`/candidates/public/${slug}/apply`, payload, { headers: { "Content-Type": "multipart/form-data" } })),
    onSuccess: () => { setSubmitted(true); setError(""); },
    onError: (err: any) => setError(err.response?.data?.message ?? t("publicJobs.submitError"))
  });

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const answers: Record<string, string> = {};
    for (const question of job.data?.screeningQuestions ?? []) {
      answers[question.id] = String(form.get(`question-${question.id}`) ?? "");
      form.delete(`question-${question.id}`);
    }
    form.set("answers", JSON.stringify(answers));
    apply.mutate(form);
  }

  return (
    <Box sx={{ minHeight: "100vh", padding: { xs: 2, sm: 3 }, background: "var(--surface-page)" }}>
      <Paper variant="outlined" sx={{ maxWidth: 760, marginInline: "auto", padding: "var(--cardPad)" }}>
        <Stack component="form" spacing={2} onSubmit={onSubmit}>
          <Typography variant="h4" sx={{ fontWeight: 900 }}>{job.data?.title ?? t("publicJobs.application")}</Typography>
          <Typography color="text.secondary">{job.data?.company?.name}{job.data?.location ? ` - ${job.data.location}` : ""}{job.data?.jobType ? ` - ${job.data.jobType}` : ""}</Typography>
          <Typography>{job.data?.description}</Typography>
          <Typography color="text.secondary">{job.data?.requirements}</Typography>
          {submitted && <Alert severity="success">{t("publicJobs.applicationReceived")}</Alert>}
          {error && <Alert severity="error">{error}</Alert>}
          <TextField name="name" label={t("publicJobs.fullName")} required />
          <TextField name="email" label={t("common.email")} type="email" required />
          <TextField name="phone" label={t("common.phone")} required />
          <TextField name="city" label={t("publicJobs.city")} />
          <TextField name="linkedinUrl" label={t("publicJobs.linkedinUrl")} />
          <TextField name="githubUrl" label={t("publicJobs.githubUrl")} />
          <TextField name="portfolioUrl" label={t("publicJobs.portfolioUrl")} />
          <TextField name="expectedSalary" label={t("publicJobs.expectedSalary")} type="number" />
          <TextField name="availability" label={t("publicJobs.availability")} />
          <Button component="label" variant="outlined">
            {t("publicJobs.uploadCv")}
            <input hidden name="cv" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" />
          </Button>
          {(job.data?.screeningQuestions ?? []).map((question: any) => (
            <TextField
              key={question.id}
              name={`question-${question.id}`}
              label={question.label}
              required={question.required}
              multiline
              minRows={2}
            />
          ))}
          <Button type="submit" variant="contained" disabled={apply.isPending || submitted}>{t("publicJobs.submitApplication")}</Button>
        </Stack>
      </Paper>
    </Box>
  );
}
