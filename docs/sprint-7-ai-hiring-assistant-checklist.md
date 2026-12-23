# Sprint 7 AI Hiring Assistant Checklist

Sprint 7 makes candidate AI review functional, local/private, advisory, and protected-trait aware.

## CV Extraction

- [ ] PDF CV text extraction is attempted from uploaded private file metadata.
- [ ] DOCX CV text extraction is attempted from uploaded private file metadata.
- [ ] Text extraction stores `Candidate.cvText` when successful.
- [ ] Candidate profile remains usable if extraction fails.

## AI Review Jobs

- [ ] Candidate applications enqueue an AI review job.
- [ ] Manual regenerate action enqueues a fresh review job.
- [ ] Review status starts as `PROCESSING`.
- [ ] Successful local AI output stores score, summary, skills, explanation, questions, and red flags.
- [ ] Local AI unavailable state creates a fallback review instead of breaking the candidate page.
- [ ] Failed extraction/review is stored with `FAILED` and `errorMessage` when unrecoverable.

## Safety

- [ ] Prompts instruct the model not to infer or use protected traits.
- [ ] Stored output is filtered for protected-trait topics.
- [ ] AI output is advisory only.
- [ ] AI never auto-rejects candidates.
- [ ] AI only moves `APPLIED` candidates to `AI_REVIEWED`.
- [ ] Human pipeline decisions remain separate from AI review records.

## UI

- [ ] Candidate profile shows AI status.
- [ ] Candidate profile shows score, summary, explanation, skills, questions, and red flags.
- [ ] Candidate profile shows fallback/error note when relevant.
- [ ] Owner/HR can hide or unhide AI summary.
- [ ] Owner/HR can manually edit AI summary.

## Automated Checks

- [ ] AI prompt guardrail tests pass.
- [ ] Protected-trait filtering tests pass.
- [ ] Fallback review tests pass.
- [ ] `npm run check` passes.

## Manual QA

- [ ] Submit a candidate with CV.
- [ ] Confirm AI review job is queued.
- [ ] Open candidate detail and review AI status.
- [ ] Trigger regenerate.
- [ ] Stop or misconfigure Ollama and confirm fallback/error state is visible.
- [ ] Hide/unhide AI summary.
- [ ] Edit AI summary.
