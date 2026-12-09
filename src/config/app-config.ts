import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "TalentAI HR",
  version: packageJson.version,
  copyright: `© ${currentYear}, TalentAI HR.`,
  meta: {
    title: "TalentAI HR — AI-Powered Recruitment & Candidate Portal",
    description:
      "AI HR Portal with Gemini CV evaluation, Google Drive CV storage, and Supabase candidate management.",
  },
};
