import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import { confirm } from '@/components/confirm';
import { Choice, Field, PrimaryButton, Screen, ScoreBadge, TextButton } from '@/components/ui';
import { useStore } from '@/data/store';
import { JOB_STATUSES, type JobStatus } from '@/data/types';
import { F, useStyles, type Palette } from '@/theme';

const today = () => new Date().toISOString().slice(0, 10);

export default function JobEditor() {
  const s = useStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, saveJob, remove } = useStore();
  const existing = id !== 'new' ? db.jobs.find((x) => x.id === id) : undefined;
  const check = existing?.check_id ? db.checks.find((x) => x.id === existing.check_id) : undefined;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [company, setCompany] = useState(existing?.company ?? '');
  const [url, setUrl] = useState(existing?.url ?? '');
  const [status, setStatus] = useState<JobStatus>(existing?.status ?? 'saved');
  const [appliedOn, setAppliedOn] = useState(existing?.applied_on ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  const changeStatus = (next: JobStatus) => {
    setStatus(next);
    if (next !== 'saved' && !appliedOn) setAppliedOn(today());
  };

  const save = () => {
    if (!title.trim()) return setError('Add the job title.');
    if (appliedOn && !/^\d{4}-\d{2}-\d{2}$/.test(appliedOn)) return setError('Write the date as YYYY-MM-DD, e.g. 2026-12-14.');
    const job = saveJob({
      id: existing?.id,
      title: title.trim(),
      company: company.trim(),
      url: url.trim(),
      status,
      applied_on: appliedOn || null,
      notes,
      check_id: existing?.check_id ?? null,
      score: existing?.score ?? null,
    });
    setError(null);
    setSavedAt(Date.now());
    if (!existing) router.replace(`/job/${job.id}`);
  };

  const openLink = () => {
    const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    WebBrowser.openBrowserAsync(href);
  };

  return (
    <Screen edges={['left', 'right']}>
      <Stack.Screen options={{ title: existing ? existing.title : 'New job' }} />

      {check ? (
        <Pressable onPress={() => router.push(`/check/${check.id}`)} style={s.checkLink} accessibilityRole="button">
          <ScoreBadge score={check.score} size={48} />
          <View style={{ flex: 1 }}>
            <Text style={s.checkTitle}>Your CV match</Text>
            <Text style={s.checkMeta}>
              {check.cv_title}. {check.ai ? 'AI review done.' : 'Open to see what to fix.'}
            </Text>
          </View>
        </Pressable>
      ) : null}

      <Field label="Job title" value={title} onChangeText={setTitle} placeholder="e.g. React Native Developer" />
      <Field label="Company" value={company} onChangeText={setCompany} placeholder="Company name" />
      <Field
        label="Link to the post"
        value={url}
        onChangeText={setUrl}
        placeholder="https://"
        autoCapitalize="none"
        keyboardType="url"
      />
      {url ? (
        <View style={{ alignItems: 'flex-start', marginTop: -6, marginBottom: 14 }}>
          <TextButton small label="Open link" onPress={openLink} />
        </View>
      ) : null}

      <Text style={s.label}>Status</Text>
      <View style={{ marginBottom: 16 }}>
        <Choice options={JOB_STATUSES} value={status} onChange={changeStatus} />
      </View>

      {status !== 'saved' ? (
        <Field label="Applied on" value={appliedOn} onChangeText={setAppliedOn} placeholder="YYYY-MM-DD" />
      ) : null}
      <Field
        label="Notes"
        multiline
        value={notes}
        onChangeText={setNotes}
        placeholder="Who you spoke to, interview dates, what to prepare"
      />

      {error ? <Text style={s.error}>{error}</Text> : null}
      <PrimaryButton label={existing ? 'Save changes' : 'Add job'} onPress={save} />
      {savedAt && existing ? <Text style={s.saved}>Saved.</Text> : null}

      {existing ? (
        <View style={{ alignItems: 'flex-start', marginTop: 24 }}>
          <TextButton
            danger
            label="Delete this job"
            onPress={async () => {
              if (await confirm('Delete this job?', 'This removes it from your tracker on all your devices.', 'Delete')) {
                remove('jobs', existing.id);
                router.back();
              }
            }}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    label: { fontFamily: F.semibold, fontSize: 14, color: c.ink, marginBottom: 8 },
    error: { fontFamily: F.medium, fontSize: 15, lineHeight: 21, color: c.pen, marginBottom: 12 },
    saved: { fontFamily: F.pen, fontSize: 18, color: c.pen, marginTop: 8 },
    checkLink: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: c.paper,
      borderWidth: 1,
      borderColor: c.edge,
      borderRadius: 3,
      padding: 14,
      marginBottom: 20,
      marginRight: 5,
      boxShadow: `5px 5px 0px 0px ${c.stack}`,
    },
    checkTitle: { fontFamily: F.heavy, fontSize: 16, color: c.ink },
    checkMeta: { fontFamily: F.regular, fontSize: 14, color: c.pencil, marginTop: 2 },
  });
