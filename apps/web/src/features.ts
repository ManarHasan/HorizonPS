// Build-time switches. Both default to on.
export const aiEnabled = import.meta.env.VITE_AI_ENABLED !== "false";
export const demoLogin = import.meta.env.VITE_DEMO_LOGIN !== "false";

export const candidateStages = ["APPLIED", ...(aiEnabled ? ["AI_REVIEWED"] : []), "SHORTLISTED", "PHONE_SCREEN", "TECHNICAL_INTERVIEW", "FINAL_INTERVIEW", "OFFER", "HIRED", "REJECTED"];
