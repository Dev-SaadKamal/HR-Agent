-- Run this SQL in your Supabase SQL Editor (Project: ommezdbmsuwbfjzpdikk)

create extension if not exists "pgcrypto";

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  department text not null,
  location text not null,
  type text not null default 'Full-time',
  salary_range text,
  description text not null,
  requirements jsonb not null default '[]'::jsonb,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  candidate_name text not null,
  candidate_email text not null,
  candidate_phone text,
  linkedin_url text,
  cover_letter text,
  cv_drive_file_id text,
  cv_drive_url text,
  cv_file_name text,
  ai_score integer check (ai_score >= 0 and ai_score <= 100),
  ai_summary text,
  ai_strengths jsonb default '[]'::jsonb,
  ai_gaps jsonb default '[]'::jsonb,
  ai_recommendation text check (ai_recommendation in ('strong_hire', 'hire', 'maybe', 'reject')),
  status text not null default 'pending' check (status in ('pending', 'reviewing', 'shortlisted', 'rejected', 'hired')),
  created_at timestamptz not null default now()
);

-- Seed sample open positions
insert into public.jobs (title, department, location, type, salary_range, description, requirements, status)
values
  (
    'Senior Full-Stack Engineer',
    'Engineering',
    'Remote / Hybrid',
    'Full-time',
    '$130,000 - $165,000',
    'We are looking for a Senior Full-Stack Engineer to architect and build our next-generation AI-powered SaaS platform using Next.js, TypeScript, and PostgreSQL.',
    '["5+ years of experience with React, Next.js, and TypeScript", "Strong experience with PostgreSQL or Supabase", "Experience integrating LLM APIs (Gemini, OpenAI)", "Excellent system design and communication skills"]'::jsonb,
    'open'
  ),
  (
    'AI / ML Engineer',
    'AI Research',
    'San Francisco, CA (Hybrid)',
    'Full-time',
    '$150,000 - $190,000',
    'Join our AI team to design, evaluate, and deploy production LLM workflows, RAG pipelines, and intelligent document-processing agents.',
    '["3+ years of production ML/LLM engineering experience", "Proficiency in Python and TypeScript", "Experience with prompt engineering, structured outputs, and evals", "Familiarity with vector databases and embedding models"]'::jsonb,
    'open'
  ),
  (
    'Product Designer (UI/UX)',
    'Design',
    'Remote',
    'Full-time',
    '$110,000 - $140,000',
    'Shape intuitive, accessible, and delightful user experiences across our web applications and design system.',
    '["4+ years of product design experience for B2B/SaaS", "Mastery of Figma and modern design systems", "Strong portfolio demonstrating end-to-end UX problem solving", "Experience collaborating closely with frontend engineers"]'::jsonb,
    'open'
  )
on conflict do nothing;
