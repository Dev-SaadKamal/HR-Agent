import { GoogleGenAI, Type } from "@google/genai";

export interface CandidateEvaluation {
  score: number;
  summary: string;
  strengths: string[];
  gaps: string[];
  recommendation: "strong_hire" | "hire" | "maybe" | "reject";
}

export async function evaluateCandidateWithGemini(params: {
  jobTitle: string;
  jobDescription: string;
  jobRequirements: string[];
  candidateName: string;
  coverLetter?: string | null;
  cvBuffer: Buffer;
  cvMimeType: string;
}): Promise<CandidateEvaluation> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      score: 0,
      summary:
        "Gemini AI evaluation skipped: GEMINI_API_KEY is not configured in .env. Please add your Gemini API key to enable automated CV scoring.",
      strengths: [],
      gaps: ["GEMINI_API_KEY not configured"],
      recommendation: "maybe",
    };
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `You are an expert technical recruiter and HR evaluator.
Evaluate the candidate's CV against the following job opening.

Job Title: ${params.jobTitle}
Job Description: ${params.jobDescription}
Job Requirements:
${params.jobRequirements.map((r) => `- ${r}`).join("\n")}

Candidate Name: ${params.candidateName}
${params.coverLetter ? `Cover Letter:\n${params.coverLetter}` : ""}

Provide an objective, structured evaluation of how well the candidate's CV matches the role.
Return a JSON object with:
- score: integer from 0 to 100
- summary: concise 2-3 sentence assessment
- strengths: array of 2-4 key strengths matching the role
- gaps: array of 1-3 potential gaps or areas to probe in an interview
- recommendation: one of "strong_hire", "hire", "maybe", or "reject"`;

  const parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  > = [{ text: prompt }];

  const hasValidBuffer = params.cvBuffer && params.cvBuffer.length > 0;
  let usedInlineData = false;

  if (hasValidBuffer && params.cvMimeType.startsWith("text/")) {
    const cvText = params.cvBuffer.toString("utf-8").trim();
    if (cvText) {
      parts.push({ text: `Candidate CV Content:\n${cvText}` });
    }
  } else if (hasValidBuffer && params.cvMimeType === "application/pdf") {
    parts.push({
      inlineData: {
        mimeType: "application/pdf",
        data: params.cvBuffer.toString("base64"),
      },
    });
    usedInlineData = true;
  } else {
    parts.push({
      text: `Note: Candidate uploaded a CV file of type ${params.cvMimeType}. Evaluate based on available information.`,
    });
  }

  const config = {
    responseMimeType: "application/json",
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        score: { type: Type.INTEGER },
        summary: { type: Type.STRING },
        strengths: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        gaps: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        recommendation: {
          type: Type.STRING,
          enum: ["strong_hire", "hire", "maybe", "reject"],
        },
      },
      required: ["score", "summary", "strengths", "gaps", "recommendation"],
    },
  };

  let response;
  try {
    response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: parts,
      config,
    });
  } catch (err) {
    // If Gemini rejects the PDF/media bytes (e.g. corrupted or empty), retry with text-only context
    if (usedInlineData) {
      response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: [
          { text: prompt },
          {
            text: "Note: The uploaded PDF could not be parsed by the media processor. Evaluate based on the candidate's name, cover letter, and job requirements.",
          },
        ],
        config,
      });
    } else {
      throw err;
    }
  }

  const text = response.text;
  if (!text) {
    throw new Error("Empty response from Gemini AI");
  }

  const parsed = JSON.parse(text) as CandidateEvaluation;
  return {
    score: Math.max(0, Math.min(100, Math.round(parsed.score))),
    summary: parsed.summary,
    strengths: parsed.strengths ?? [],
    gaps: parsed.gaps ?? [],
    recommendation: parsed.recommendation ?? "maybe",
  };
}
