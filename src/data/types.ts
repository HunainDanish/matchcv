import type { MatchResult } from '@/match/engine';

export type JobStatus = 'saved' | 'applied' | 'interview' | 'offer' | 'rejected';

export const JOB_STATUSES: { key: JobStatus; label: string }[] = [
  { key: 'saved', label: 'Saved' },
  { key: 'applied', label: 'Applied' },
  { key: 'interview', label: 'Interview' },
  { key: 'offer', label: 'Offer' },
  { key: 'rejected', label: 'Rejected' },
];

export interface Cv {
  id: string;
  title: string;
  text: string;
  updated_at: string;
}

/** One requirement from the job post and the CV line that best covers it (from the AI review). */
export interface RequirementMatch {
  requirement: string;
  evidence: string | null;
  similarity: number;
  status: 'strong' | 'partial' | 'missing';
}

export interface BulletRewrite {
  original: string;
  improved: string;
  why: string;
}

export interface AiReview {
  coverage: number; // 0-100, meaning-based
  requirements: RequirementMatch[];
  summary: string; // suggested CV summary for this job
  bullets: BulletRewrite[];
  gaps: string[]; // honest advice for missing must-haves
  model: string;
  created_at: string;
}

export interface Check {
  id: string;
  cv_id: string | null;
  cv_title: string;
  cv_text: string;
  job_title: string;
  company: string;
  job_text: string;
  score: number;
  result: MatchResult;
  ai: AiReview | null;
  created_at: string;
  updated_at: string;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  url: string;
  status: JobStatus;
  notes: string;
  check_id: string | null;
  score: number | null;
  applied_on: string | null; // YYYY-MM-DD
  updated_at: string;
}

export type Table = 'cvs' | 'checks' | 'jobs';

export interface Db {
  cvs: Cv[];
  checks: Check[];
  jobs: Job[];
}
