"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  ExternalLink,
  FileText,
  LogOut,
  Plus,
  Sparkles,
  Users,
  CheckCircle2,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import type { Application, Job } from "@/lib/supabase";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

const STATUS_BADGE: Record<Application["status"], "default" | "secondary" | "destructive" | "outline"> = {
  pending: "outline",
  reviewing: "secondary",
  shortlisted: "default",
  hired: "default",
  rejected: "destructive",
};

const REC_LABEL: Record<string, string> = {
  strong_hire: "Strong Hire",
  hire: "Hire",
  maybe: "Maybe",
  reject: "Reject",
};

export default function AdminHrDashboardPage() {
  const router = useRouter();
  const [applications, setApplications] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [createJobOpen, setCreateJobOpen] = useState(false);

  // New job form state
  const [jobTitle, setJobTitle] = useState("");
  const [jobDept, setJobDept] = useState("");
  const [jobLocation, setJobLocation] = useState("");
  const [jobType, setJobType] = useState("Full-time");
  const [jobSalary, setJobSalary] = useState("");
  const [jobDesc, setJobDesc] = useState("");
  const [jobReqs, setJobReqs] = useState("");
  const [creatingJob, setCreatingJob] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [appsRes, jobsRes] = await Promise.all([
        fetch("/api/applications"),
        fetch("/api/jobs"),
      ]);
      const appsData = await appsRes.json();
      const jobsData = await jobsRes.json();

      if (appsRes.ok) setApplications(appsData.applications || []);
      if (jobsRes.ok) setJobs(jobsData.jobs || []);
    } catch {
      toast.error("Failed to load HR dashboard data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleLogout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST", keepalive: true });
    } finally {
      window.location.replace("/login");
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      navigator.sendBeacon("/api/auth/logout");
      window.location.replace("/login");
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const filteredApplications = useMemo(() => {
    return applications.filter((app) => {
      const matchesStatus = statusFilter === "all" || app.status === statusFilter;
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        app.candidate_name.toLowerCase().includes(q) ||
        app.candidate_email.toLowerCase().includes(q) ||
        (app.jobs?.title || "").toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [applications, search, statusFilter]);

  const stats = useMemo(() => {
    const total = applications.length;
    const scored = applications.filter((a) => typeof a.ai_score === "number" && a.ai_score > 0);
    const avgScore =
      scored.length > 0
        ? Math.round(scored.reduce((sum, a) => sum + (a.ai_score || 0), 0) / scored.length)
        : 0;
    const shortlisted = applications.filter(
      (a) => a.status === "shortlisted" || a.status === "hired",
    ).length;
    const openJobs = jobs.filter((j) => j.status === "open").length;
    return { total, avgScore, shortlisted, openJobs };
  }, [applications, jobs]);

  async function handleStatusChange(appId: string, newStatus: Application["status"]) {
    try {
      const res = await fetch(`/api/applications/${appId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status: newStatus } : a)),
      );
      if (selectedApp?.id === appId) {
        setSelectedApp((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
      toast.success("Candidate status updated");
    } catch {
      toast.error("Failed to update status");
    }
  }

  async function handleCreateJob(e: React.FormEvent) {
    e.preventDefault();
    setCreatingJob(true);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: jobTitle,
          department: jobDept,
          location: jobLocation,
          type: jobType,
          salary_range: jobSalary,
          description: jobDesc,
          requirements: jobReqs,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setJobs((prev) => [data.job, ...prev]);
      setCreateJobOpen(false);
      setJobTitle("");
      setJobDept("");
      setJobLocation("");
      setJobSalary("");
      setJobDesc("");
      setJobReqs("");
      toast.success("Job position created");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create job");
    } finally {
      setCreatingJob(false);
    }
  }

  async function handleToggleJobStatus(job: Job) {
    const nextStatus = job.status === "open" ? "closed" : "open";
    try {
      const res = await fetch(`/api/jobs/${job.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Failed to update job");
      setJobs((prev) =>
        prev.map((j) => (j.id === job.id ? { ...j, status: nextStatus } : j)),
      );
      toast.success(`Job marked as ${nextStatus}`);
    } catch {
      toast.error("Failed to update job status");
    }
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI HR Admin Portal</h1>
          <p className="text-sm text-muted-foreground">
            Review candidates, Gemini AI CV evaluations, and manage open positions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/jobs" target="_blank">
            <Button variant="outline" size="sm" className="gap-2">
              <ExternalLink className="h-4 w-4" />
              Candidate Portal
            </Button>
          </Link>
          <Button size="sm" className="gap-2" onClick={() => setCreateJobOpen(true)}>
            <Plus className="h-4 w-4" />
            Post New Job
          </Button>
          <Button variant="destructive" size="sm" className="gap-2" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Candidates</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Avg Gemini AI Score</CardTitle>
            <Sparkles className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgScore}/100</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Shortlisted / Hired</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.shortlisted}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Open Positions</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.openJobs}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="candidates" className="space-y-4">
        <TabsList>
          <TabsTrigger value="candidates">Candidates ({applications.length})</TabsTrigger>
          <TabsTrigger value="jobs">Job Postings ({jobs.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="candidates" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Input
              placeholder="Search by candidate name, email, or job..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="sm:max-w-sm"
            />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="sm:w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="reviewing">Reviewing</SelectItem>
                <SelectItem value="shortlisted">Shortlisted</SelectItem>
                <SelectItem value="hired">Hired</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Position</TableHead>
                    <TableHead>AI Score</TableHead>
                    <TableHead>AI Verdict</TableHead>
                    <TableHead>CV (Drive)</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        Loading candidates...
                      </TableCell>
                    </TableRow>
                  ) : filteredApplications.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        No candidate applications found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredApplications.map((app) => (
                      <TableRow key={app.id}>
                        <TableCell>
                          <div className="font-medium">{app.candidate_name}</div>
                          <div className="text-xs text-muted-foreground">{app.candidate_email}</div>
                        </TableCell>
                        <TableCell>{app.jobs?.title || "—"}</TableCell>
                        <TableCell>
                          <Badge variant={app.ai_score && app.ai_score >= 70 ? "default" : "secondary"}>
                            <TrendingUp className="mr-1 h-3 w-3" />
                            {app.ai_score ?? "—"}/100
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="text-xs font-medium">
                            {app.ai_recommendation ? REC_LABEL[app.ai_recommendation] || app.ai_recommendation : "—"}
                          </span>
                        </TableCell>
                        <TableCell>
                          {app.cv_drive_url ? (
                            <a
                              href={app.cv_drive_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              View CV
                            </a>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant={STATUS_BADGE[app.status]}>{app.status}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedApp(app)}
                          >
                            Review
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="jobs" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => (
              <Card key={job.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge variant="outline">{job.department}</Badge>
                    <Badge variant={job.status === "open" ? "default" : "secondary"}>
                      {job.status}
                    </Badge>
                  </div>
                  <CardTitle className="mt-2 text-lg">{job.title}</CardTitle>
                  <CardDescription>
                    {job.location} • {job.type}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-between border-t pt-4">
                  <span className="text-xs text-muted-foreground">
                    {job.salary_range || "Salary not specified"}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleToggleJobStatus(job)}
                  >
                    {job.status === "open" ? "Close Job" : "Reopen Job"}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Candidate AI Evaluation Dialog */}
      <Dialog open={!!selectedApp} onOpenChange={(open) => !open && setSelectedApp(null)}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedApp?.candidate_name}</DialogTitle>
            <DialogDescription>
              Applied for {selectedApp?.jobs?.title} • {selectedApp?.candidate_email}
            </DialogDescription>
          </DialogHeader>

          {selectedApp && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/40 p-4">
                <div>
                  <div className="text-xs text-muted-foreground">Gemini AI Match Score</div>
                  <div className="text-2xl font-bold">{selectedApp.ai_score ?? 0}/100</div>
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-xs">Status:</Label>
                  <Select
                    value={selectedApp.status}
                    onValueChange={(val) =>
                      handleStatusChange(selectedApp.id, val as Application["status"])
                    }
                  >
                    <SelectTrigger className="w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="reviewing">Reviewing</SelectItem>
                      <SelectItem value="shortlisted">Shortlisted</SelectItem>
                      <SelectItem value="hired">Hired</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <h4 className="text-sm font-semibold mb-1">AI Summary</h4>
                <p className="text-sm text-muted-foreground">
                  {selectedApp.ai_summary || "No AI summary available."}
                </p>
              </div>

              {Array.isArray(selectedApp.ai_strengths) && selectedApp.ai_strengths.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-1 text-emerald-600">Key Strengths</h4>
                  <ul className="list-disc pl-5 text-sm space-y-1">
                    {selectedApp.ai_strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
              )}

              {Array.isArray(selectedApp.ai_gaps) && selectedApp.ai_gaps.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold mb-1 text-amber-600">Potential Gaps</h4>
                  <ul className="list-disc pl-5 text-sm space-y-1">
                    {selectedApp.ai_gaps.map((g, i) => (
                      <li key={i}>{g}</li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedApp.cv_drive_url && (
                <div className="pt-2">
                  <a href={selectedApp.cv_drive_url} target="_blank" rel="noreferrer">
                    <Button variant="outline" className="w-full gap-2">
                      <FileText className="h-4 w-4" />
                      Open CV in Google Drive ({selectedApp.cv_file_name})
                    </Button>
                  </a>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Job Dialog */}
      <Dialog open={createJobOpen} onOpenChange={setCreateJobOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Post New Job</DialogTitle>
            <DialogDescription>
              Create a new open position on the Candidate Portal.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateJob} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Job Title *</Label>
              <Input required value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="e.g. Senior Backend Engineer" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Department *</Label>
                <Input required value={jobDept} onChange={(e) => setJobDept(e.target.value)} placeholder="Engineering" />
              </div>
              <div className="space-y-1.5">
                <Label>Location *</Label>
                <Input required value={jobLocation} onChange={(e) => setJobLocation(e.target.value)} placeholder="Remote" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Input value={jobType} onChange={(e) => setJobType(e.target.value)} placeholder="Full-time" />
              </div>
              <div className="space-y-1.5">
                <Label>Salary Range</Label>
                <Input value={jobSalary} onChange={(e) => setJobSalary(e.target.value)} placeholder="$120k - $150k" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Description *</Label>
              <Textarea required rows={3} value={jobDesc} onChange={(e) => setJobDesc(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Requirements (one per line)</Label>
              <Textarea rows={3} value={jobReqs} onChange={(e) => setJobReqs(e.target.value)} placeholder="3+ years React&#10;TypeScript experience" />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setCreateJobOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creatingJob}>
                {creatingJob ? "Posting..." : "Publish Job"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
