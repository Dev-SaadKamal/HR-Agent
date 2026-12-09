"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  MapPin,
  DollarSign,
  Clock,
  Upload,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  Search,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import type { Application, Job } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const STATUS_DISPLAY: Record<
  Application["status"],
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  pending: { label: "Pending Review", variant: "outline" },
  reviewing: { label: "Under Review", variant: "secondary" },
  shortlisted: { label: "Approved / Shortlisted", variant: "default" },
  hired: { label: "Hired", variant: "default" },
  rejected: { label: "Rejected", variant: "destructive" },
};

export default function CandidateJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedApp, setSubmittedApp] = useState<Application | null>(null);

  // My Applications state
  const [lookupEmail, setLookupEmail] = useState("");
  const [myApps, setMyApps] = useState<Application[]>([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [hasSearchedApps, setHasSearchedApps] = useState(false);

  // Application form state
  const [candidateName, setCandidateName] = useState("");
  const [candidateEmail, setCandidateEmail] = useState("");
  const [candidatePhone, setCandidatePhone] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [cvFile, setCvFile] = useState<File | null>(null);

  const fetchMyApplications = useCallback(async (emailToFetch: string) => {
    if (!emailToFetch.trim()) return;
    setLoadingApps(true);
    setHasSearchedApps(true);
    try {
      const res = await fetch(
        `/api/applications?email=${encodeURIComponent(emailToFetch.trim())}`,
      );
      const data = await res.json();
      if (res.ok) {
        setMyApps(data.applications || []);
      } else {
        toast.error(data.error || "Failed to load your applications");
      }
    } catch {
      toast.error("Failed to load your applications");
    } finally {
      setLoadingApps(false);
    }
  }, []);

  useEffect(() => {
    async function fetchJobs() {
      try {
        const res = await fetch("/api/jobs?status=open");
        const data = await res.json();
        if (res.ok) {
          setJobs(data.jobs || []);
        } else {
          toast.error(data.error || "Failed to load open positions");
        }
      } catch {
        toast.error("Failed to load open positions");
      } finally {
        setLoading(false);
      }
    }
    fetchJobs();

    const savedEmail = localStorage.getItem("candidate_email");
    if (savedEmail) {
      setLookupEmail(savedEmail);
      fetchMyApplications(savedEmail);
    }
  }, [fetchMyApplications]);

  function openApplyModal(job: Job) {
    setSelectedJob(job);
    setSubmittedApp(null);
    setCandidateName("");
    setCandidateEmail(lookupEmail || "");
    setCandidatePhone("");
    setLinkedinUrl("");
    setCoverLetter("");
    setCvFile(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedJob || !cvFile) {
      toast.error("Please upload your CV.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("job_id", selectedJob.id);
      formData.append("candidate_name", candidateName);
      formData.append("candidate_email", candidateEmail);
      formData.append("candidate_phone", candidatePhone);
      formData.append("linkedin_url", linkedinUrl);
      formData.append("cover_letter", coverLetter);
      formData.append("cv", cvFile);

      const res = await fetch("/api/applications", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to submit application");
      }

      setSubmittedApp(data.application);
      localStorage.setItem("candidate_email", candidateEmail);
      setLookupEmail(candidateEmail);
      fetchMyApplications(candidateEmail);
      toast.success("Application submitted! See your Gemini AI CV match score.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/60 backdrop-blur-sm sticky top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold leading-none">TalentAI Careers</h1>
              <p className="text-xs text-muted-foreground mt-0.5">AI-Powered Recruitment Portal</p>
            </div>
          </div>
          <Link href="/dashboard/hr">
            <Button variant="outline" size="sm" className="gap-2">
              <ShieldCheck className="h-4 w-4" />
              Admin HR Portal
            </Button>
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="border-b bg-muted/30 py-10 px-6">
        <div className="mx-auto max-w-6xl">
          <Badge variant="secondary" className="mb-3">
            Candidate Portal
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Find your next role & track your applications
          </h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Apply in seconds, see your instant Gemini AI CV match score, and track whether your
            application is approved or rejected.
          </p>
        </div>
      </section>

      {/* Main Tabs */}
      <main className="mx-auto max-w-6xl px-6 py-8">
        <Tabs defaultValue="jobs" className="space-y-6">
          <TabsList>
            <TabsTrigger value="jobs">Open Positions ({jobs.length})</TabsTrigger>
            <TabsTrigger value="my-applications">
              My Applications {myApps.length > 0 ? `(${myApps.length})` : ""}
            </TabsTrigger>
          </TabsList>

          {/* Open Positions Tab */}
          <TabsContent value="jobs">
            {loading ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <Card key={i} className="animate-pulse">
                    <CardHeader>
                      <div className="h-5 w-2/3 rounded bg-muted" />
                      <div className="h-4 w-1/2 rounded bg-muted mt-2" />
                    </CardHeader>
                    <CardContent>
                      <div className="h-16 rounded bg-muted" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : jobs.length === 0 ? (
              <Card className="p-10 text-center">
                <Briefcase className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
                <h3 className="text-lg font-medium">No open positions right now</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Check back soon or ask an HR administrator to publish new roles.
                </p>
              </Card>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {jobs.map((job) => (
                  <Card key={job.id} className="flex flex-col justify-between">
                    <div>
                      <CardHeader>
                        <div className="flex items-start justify-between gap-2">
                          <Badge variant="outline">{job.department}</Badge>
                          <Badge variant="secondary">{job.type}</Badge>
                        </div>
                        <CardTitle className="mt-2 text-xl">{job.title}</CardTitle>
                        <CardDescription className="flex flex-wrap items-center gap-3 pt-1">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {job.location}
                          </span>
                          {job.salary_range && (
                            <span className="inline-flex items-center gap-1">
                              <DollarSign className="h-3.5 w-3.5" />
                              {job.salary_range}
                            </span>
                          )}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <p className="text-sm text-muted-foreground line-clamp-3">
                          {job.description}
                        </p>
                        {Array.isArray(job.requirements) && job.requirements.length > 0 && (
                          <ul className="space-y-1 text-xs text-muted-foreground list-disc pl-4">
                            {job.requirements.slice(0, 3).map((req, idx) => (
                              <li key={idx} className="line-clamp-1">
                                {req}
                              </li>
                            ))}
                          </ul>
                        )}
                      </CardContent>
                    </div>
                    <CardFooter className="flex items-center justify-between border-t pt-4">
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" />
                        Open
                      </span>
                      <Button onClick={() => openApplyModal(job)}>Apply Now</Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* My Applications Tab */}
          <TabsContent value="my-applications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Track Your Applications</CardTitle>
                <CardDescription>
                  Enter the email address you used to apply to see your CV match score and
                  application status.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    localStorage.setItem("candidate_email", lookupEmail);
                    fetchMyApplications(lookupEmail);
                  }}
                  className="flex flex-col gap-3 sm:flex-row"
                >
                  <Input
                    type="email"
                    required
                    placeholder="Enter your email (e.g. jane@example.com)"
                    value={lookupEmail}
                    onChange={(e) => setLookupEmail(e.target.value)}
                    className="sm:max-w-md"
                  />
                  <Button type="submit" disabled={loadingApps} className="gap-2">
                    <Search className="h-4 w-4" />
                    {loadingApps ? "Checking..." : "Check Status"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {hasSearchedApps && !loadingApps && myApps.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-sm text-muted-foreground">
                  No applications found for <strong>{lookupEmail}</strong>.
                </p>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {myApps.map((app) => {
                  const statusInfo = STATUS_DISPLAY[app.status] || STATUS_DISPLAY.pending;
                  return (
                    <Card key={app.id}>
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <CardTitle className="text-lg">
                              {app.jobs?.title || "Position"}
                            </CardTitle>
                            <CardDescription>
                              {app.jobs?.department} • {app.jobs?.location}
                            </CardDescription>
                          </div>
                          <Badge variant={statusInfo.variant} className="shrink-0">
                            {app.status === "shortlisted" || app.status === "hired" ? (
                              <CheckCircle2 className="mr-1 h-3 w-3" />
                            ) : app.status === "rejected" ? (
                              <XCircle className="mr-1 h-3 w-3" />
                            ) : null}
                            {statusInfo.label}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex items-center justify-between rounded-lg border bg-muted/40 p-3">
                          <span className="text-xs font-medium text-muted-foreground">
                            Gemini AI CV Match Score
                          </span>
                          <Badge variant={app.ai_score && app.ai_score >= 70 ? "default" : "secondary"}>
                            <TrendingUp className="mr-1 h-3 w-3" />
                            {app.ai_score ?? 0}/100
                          </Badge>
                        </div>
                        {app.ai_summary && (
                          <p className="text-xs text-muted-foreground">{app.ai_summary}</p>
                        )}
                        <div className="text-xs text-muted-foreground">
                          Applied on {new Date(app.created_at).toLocaleDateString()}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Application Modal */}
      <Dialog open={!!selectedJob} onOpenChange={(open) => !open && setSelectedJob(null)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Apply for {selectedJob?.title}</DialogTitle>
            <DialogDescription>
              {selectedJob?.department} • {selectedJob?.location}
            </DialogDescription>
          </DialogHeader>

          {submittedApp ? (
            <div className="py-4 space-y-4">
              <div className="text-center space-y-2">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
                <h3 className="text-lg font-semibold">Application Received!</h3>
                <p className="text-sm text-muted-foreground">
                  Your CV for <strong>{selectedJob?.title}</strong> has been evaluated by Gemini AI.
                </p>
              </div>

              <div className="rounded-lg border bg-muted/40 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Your CV Match Score</span>
                  <Badge variant={submittedApp.ai_score && submittedApp.ai_score >= 70 ? "default" : "secondary"} className="text-sm px-2.5 py-0.5">
                    {submittedApp.ai_score ?? 0}/100
                  </Badge>
                </div>
                {submittedApp.ai_summary && (
                  <p className="text-xs text-muted-foreground">{submittedApp.ai_summary}</p>
                )}
              </div>

              <Button className="w-full" onClick={() => setSelectedJob(null)}>
                Done
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="candidate_name">Full Name *</Label>
                <Input
                  id="candidate_name"
                  required
                  placeholder="Jane Doe"
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="candidate_email">Email *</Label>
                  <Input
                    id="candidate_email"
                    type="email"
                    required
                    placeholder="jane@example.com"
                    value={candidateEmail}
                    onChange={(e) => setCandidateEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="candidate_phone">Phone</Label>
                  <Input
                    id="candidate_phone"
                    placeholder="+1 (555) 000-0000"
                    value={candidatePhone}
                    onChange={(e) => setCandidatePhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="linkedin_url">LinkedIn / Portfolio URL</Label>
                <Input
                  id="linkedin_url"
                  type="url"
                  placeholder="https://linkedin.com/in/janedoe"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cv">Upload CV (PDF or TXT) *</Label>
                <Input
                  id="cv"
                  type="file"
                  accept=".pdf,.txt,.doc,.docx"
                  required
                  onChange={(e) => setCvFile(e.target.files?.[0] || null)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cover_letter">Cover Letter / Note</Label>
                <Textarea
                  id="cover_letter"
                  rows={3}
                  placeholder="Tell us why you're a great fit for this role..."
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedJob(null)}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={submitting} className="gap-2">
                  <Upload className="h-4 w-4" />
                  {submitting ? "Uploading & Evaluating..." : "Submit Application"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
