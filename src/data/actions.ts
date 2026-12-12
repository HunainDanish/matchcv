import { Share } from 'react-native';
import { router } from 'expo-router';

import type { Check, Job } from './types';

type SaveJob = (job: Omit<Job, 'id' | 'updated_at'> & { id?: string }) => Job;

export function shareCheck(check: Check) {
  const r = check.result;
  const lines = [
    `MatchCV: ${r.score}%, ${r.verdict.toLowerCase()}${r.jobTitle ? ` for ${r.jobTitle}` : ''}`,
    r.missingRequired.length ? `Required and missing: ${r.missingRequired.join(', ')}` : 'Every required skill is on the CV',
    r.missingOther.length ? `Also asked for: ${r.missingOther.join(', ')}` : '',
    '',
    'Fix first:',
    ...r.tips.map((t, i) => `${i + 1}. ${t}`),
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '');
  Share.share({ message: lines.join('\n') });
}

export function trackJob(check: Check, saveJob: SaveJob, existingId?: string) {
  if (existingId) return router.push(`/job/${existingId}`);
  const job = saveJob({
    title: check.job_title || 'Untitled job',
    company: check.company,
    url: '',
    status: 'saved',
    notes: '',
    check_id: check.id,
    score: check.score,
    applied_on: null,
  });
  router.push(`/job/${job.id}`);
}

