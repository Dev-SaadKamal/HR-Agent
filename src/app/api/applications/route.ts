import { NextRequest, NextResponse } from "next/server";
import { evaluateCandidateWithGemini } from "@/lib/gemini";
import { uploadCvToGoogleDrive } from "@/lib/google-drive";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get("email");

  let query = supabaseAdmin
    .from("applications")
    .select("*, jobs(*)")
    .order("created_at", { ascending: false });

  if (email) {
    query = query.ilike("candidate_email", email.trim());
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ applications: data ?? [] });
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const jobId = formData.get("job_id") as string | null;
    const candidateName = formData.get("candidate_name") as string | null;
    const candidateEmail = formData.get("candidate_email") as string | null;
    const candidatePhone = (formData.get("candidate_phone") as string | null) || null;
    const linkedinUrl = (formData.get("linkedin_url") as string | null) || null;
    const coverLetter = (formData.get("cover_letter") as string | null) || null;
    const cvFile = formData.get("cv") as File | null;

    if (!jobId || !candidateName || !candidateEmail || !cvFile) {
      return NextResponse.json(
        { error: "Job, name, email, and CV file are required." },
        { status: 400 },
      );
    }

    // 1. Fetch job details from Supabase
    const { data: job, error: jobError } = await supabaseAdmin
      .from("jobs")
      .select("*")
      .eq("id", jobId)
      .single();

    if (jobError || !job) {
      return NextResponse.json({ error: "Selected job not found." }, { status: 404 });
    }

    const arrayBuffer = await cvFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const mimeType = cvFile.type || "application/pdf";
    const safeFileName = `${candidateName.replace(/[^a-zA-Z0-9_-]/g, "_")}_${Date.now()}_${cvFile.name}`;

    // 2. Upload CV to Google Drive
    const driveResult = await uploadCvToGoogleDrive({
      fileName: safeFileName,
      mimeType,
      buffer,
    });

    // 3. Evaluate candidate & CV with Gemini AI
    const evaluation = await evaluateCandidateWithGemini({
      jobTitle: job.title,
      jobDescription: job.description,
      jobRequirements: Array.isArray(job.requirements) ? job.requirements : [],
      candidateName,
      coverLetter,
      cvBuffer: buffer,
      cvMimeType: mimeType,
    });

    // 4. Store candidate & evaluation in Supabase
    const { data: application, error: insertError } = await supabaseAdmin
      .from("applications")
      .insert({
        job_id: jobId,
        candidate_name: candidateName,
        candidate_email: candidateEmail,
        candidate_phone: candidatePhone,
        linkedin_url: linkedinUrl,
        cover_letter: coverLetter,
        cv_drive_file_id: driveResult.fileId,
        cv_drive_url: driveResult.webViewLink,
        cv_file_name: cvFile.name,
        ai_score: evaluation.score,
        ai_summary: evaluation.summary,
        ai_strengths: evaluation.strengths,
        ai_gaps: evaluation.gaps,
        ai_recommendation: evaluation.recommendation,
        status: "pending",
      })
      .select("*, jobs(*)")
      .single();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ application }, { status: 201 });
  } catch (err) {
    console.error("Application submission error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to submit application" },
      { status: 500 },
    );
  }
}
