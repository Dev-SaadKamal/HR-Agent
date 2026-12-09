import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");

  let query = supabaseAdmin
    .from("jobs")
    .select("*")
    .order("created_at", { ascending: false });

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ jobs: data ?? [] });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, department, location, type, salary_range, description, requirements } = body;

    if (!title || !department || !location || !description) {
      return NextResponse.json(
        { error: "Title, department, location, and description are required." },
        { status: 400 },
      );
    }

    const reqArray = Array.isArray(requirements)
      ? requirements
      : typeof requirements === "string"
        ? requirements
            .split("\n")
            .map((s: string) => s.trim())
            .filter(Boolean)
        : [];

    const { data, error } = await supabaseAdmin
      .from("jobs")
      .insert({
        title,
        department,
        location,
        type: type || "Full-time",
        salary_range: salary_range || null,
        description,
        requirements: reqArray,
        status: "open",
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ job: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create job" },
      { status: 500 },
    );
  }
}
