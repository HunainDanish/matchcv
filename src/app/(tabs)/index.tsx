import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { Keyboard } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams } from 'expo-router';

import { fileTitle, pickCvFile } from '@/ai/api';
import { AiPanel } from '@/components/AiPanel';
import { Review } from '@/components/Review';
import { PrimaryButton, Screen, SecondaryButton, Sheet, SheetTitle, TextButton } from '@/components/ui';
import { useStore } from '@/data/store';
import { shareCheck, trackJob } from '@/data/actions';
import { matchCv } from '@/match/engine';
import { SAMPLE_CV, SAMPLE_JOB } from '@/match/sample';
import { F, useStyles, useTheme, type Palette } from '@/theme';

const MIN_WORDS = 30;
const wordCount = (s: string) => (s.match(/\S+/g) ?? []).length;

export default function CheckScreen() {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  const { db, saveCheck, saveCv, saveJob } = useStore();
  const params = useLocalSearchParams<{ cvId?: string }>();

  const [cv, setCv] = useState('');
  const [cvId, setCvId] = useState<string | null>(null);
  const [job, setJob] = useState('');
  const [checkId, setCheckId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollToResults = useRef(false);

  const check = checkId ? db.checks.find((x) => x.id === checkId) ?? null : null;
  const savedCv = cvId ? db.cvs.find((x) => x.id === cvId) : undefined;
  const cvIsSaved = !!savedCv && savedCv.text === cv;
  const trackedJob = check ? db.jobs.find((j) => j.check_id === check.id) : undefined;

  // Opened from "Check against a job" on a saved CV: load it once per request.
  const [appliedParam, setAppliedParam] = useState<string | undefined>(undefined);
  if (params.cvId && params.cvId !== appliedParam) {
    setAppliedParam(params.cvId);
    const found = db.cvs.find((x) => x.id === params.cvId);
    if (found) {
      setCv(found.text);
      setCvId(found.id);
      setCheckId(null);
    }
  }

  const changed = () => {
    setCheckId(null);
    setError(null);
  };

  const run = () => {
    const short = [wordCount(cv) < MIN_WORDS && 'your CV', wordCount(job) < MIN_WORDS && 'the job post'].filter(Boolean);
    if (short.length) {
      setError(`Paste more of ${short.join(' and ')}. MatchCV needs at least ${MIN_WORDS} words of each.`);
      setCheckId(null);
      return;
    }
    Keyboard.dismiss();
    setError(null);
    const result = matchCv(cv, job);
    const saved = saveCheck({
      cv_id: cvIsSaved ? cvId : null,
      cv_title: cvIsSaved && savedCv ? savedCv.title : 'Pasted CV',
      cv_text: cv,
      job_title: result.jobTitle ?? 'Untitled job',
      company: '',
      job_text: job,
      score: result.score,
      result,
      ai: null,
    });
    scrollToResults.current = true;
    setCheckId(saved.id);
  };

  const upload = async () => {
    setError(null);
    setUploading(true);
    try {
      const file = await pickCvFile();
      if (file) {
        setCv(file.text);
        const created = saveCv({ title: fileTitle(file.name), text: file.text });
        setCvId(created.id);
        changed();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setUploading(false);
    }
  };

  const paste = async (set: (t: string) => void) => {
    const text = await Clipboard.getStringAsync();
    if (text) {
      set(text);
      changed();
    }
  };

  const reset = () => {
    setCv('');
    setCvId(null);
    setJob('');
    changed();
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  return (
    <Screen
      scrollRef={scrollRef}
      title="MatchCV"
      lede="Paste your CV and a job post. MatchCV marks up your CV the way a recruiter would: what fits, what's missing and what to fix first."
    >
      <Sheet>
        <SheetTitle
          right={
            <>
              {cv ? (
                <TextButton
                  label="Clear"
                  small
                  onPress={() => {
                    setCv('');
                    setCvId(null);
                    changed();
                  }}
                />
              ) : null}
              <TextButton label="Upload" small onPress={upload} />
              <TextButton label="Paste" small onPress={() => paste((t) => { setCv(t); setCvId(null); })} />
            </>
          }
        >
          Your CV
        </SheetTitle>

        {db.cvs.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.savedRow}>
            {db.cvs.map((x) => {
              const on = x.id === cvId && cvIsSaved;
              return (
                <Pressable
                  key={x.id}
                  onPress={() => {
                    setCv(x.text);
                    setCvId(x.id);
                    changed();
                  }}
                  style={[s.savedChip, on && s.savedChipOn]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                >
                  <Text style={[s.savedChipText, on && s.savedChipTextOn]} numberOfLines={1}>
                    {x.title}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {uploading ? (
          <View style={s.uploading}>
            <ActivityIndicator color={c.ink} />
            <Text style={s.meta}>Reading your file…</Text>
          </View>
        ) : (
          <TextInput
            style={s.input}
            multiline
            value={cv}
            onChangeText={(t) => {
              setCv(t);
              changed();
            }}
            placeholder="Paste the text of your CV, or upload a PDF or Word file"
            placeholderTextColor={c.pencil}
            textAlignVertical="top"
            accessibilityLabel="Your CV"
          />
        )}
        <View style={s.metaRow}>
          <Text style={s.meta}>{wordCount(cv)} words</Text>
          {cv && !cvIsSaved && wordCount(cv) >= MIN_WORDS ? (
            <TextButton
              label="Save to My CVs"
              small
              onPress={() => {
                const created = saveCv({ title: guessCvTitle(cv), text: cv });
                setCvId(created.id);
              }}
            />
          ) : cvIsSaved ? (
            <Text style={s.meta}>Saved as “{savedCv?.title}”</Text>
          ) : null}
        </View>
      </Sheet>

      <Sheet>
        <SheetTitle
          right={
            <>
              {job ? (
                <TextButton
                  label="Clear"
                  small
                  onPress={() => {
                    setJob('');
                    changed();
                  }}
                />
              ) : null}
              <TextButton label="Paste" small onPress={() => paste(setJob)} />
            </>
          }
        >
          Job post
        </SheetTitle>
        <TextInput
          style={s.input}
          multiline
          value={job}
          onChangeText={(t) => {
            setJob(t);
            changed();
          }}
          placeholder="Paste the whole job post, requirements included"
          placeholderTextColor={c.pencil}
          textAlignVertical="top"
          accessibilityLabel="Job post"
        />
        <Text style={s.meta}>{wordCount(job)} words</Text>
      </Sheet>

      {error ? <Text style={s.error}>{error}</Text> : null}

      <View style={{ marginRight: 5 }}>
        <PrimaryButton label="Check my CV" onPress={run} />
      </View>
      <View style={s.quietRow}>
        <TextButton
          label="Try a sample"
          onPress={() => {
            setCv(SAMPLE_CV);
            setCvId(null);
            setJob(SAMPLE_JOB);
            changed();
          }}
        />
        {cv || job ? <TextButton label="Clear all" onPress={reset} /> : null}
      </View>
      <Text style={s.privacy}>
        The check runs on your phone. Files you upload and AI reviews are processed online and not kept.
      </Text>

      {check ? (
        <View
          style={{ marginTop: 28 }}
          onLayout={(e) => {
            if (!scrollToResults.current) return;
            scrollToResults.current = false;
            const y = e.nativeEvent.layout.y - 16;
            // Wait a frame so the content height includes the results before scrolling.
            setTimeout(() => scrollRef.current?.scrollTo({ y, animated: true }), 80);
          }}
        >
          <Review
            result={check.result}
            footer={
              <>
                <PrimaryButton
                  label={trackedJob ? 'Open in job tracker' : 'Track this job'}
                  onPress={() => trackJob(check, saveJob, trackedJob?.id)}
                />
                <SecondaryButton label="Share this review" onPress={() => shareCheck(check)} />
                <Text style={s.small}>
                  Saved to History. The score estimates how screening software might read your CV for this post. Only
                  add skills you really have.
                </Text>
              </>
            }
          />
          <AiPanel check={check} />
        </View>
      ) : null}
    </Screen>
  );
}

function guessCvTitle(text: string) {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  // Usually line 1 is the name and line 2 the role.
  const role = lines[1] && lines[1].length < 50 && !/@|\d{4}/.test(lines[1]) ? lines[1] : null;
  return role ? `${role} CV` : `CV ${new Date().toLocaleDateString()}`;
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    input: {
      marginTop: 10,
      minHeight: 132,
      maxHeight: 260,
      paddingTop: 10,
      paddingBottom: 4,
      paddingHorizontal: 0,
      borderTopWidth: 1,
      borderTopColor: c.rule,
      fontFamily: F.regular,
      fontSize: 15,
      lineHeight: 22,
      color: c.ink,
    },
    uploading: { minHeight: 132, alignItems: 'center', justifyContent: 'center', gap: 10, marginTop: 10, borderTopWidth: 1, borderTopColor: c.rule },
    metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 },
    meta: { fontFamily: F.regular, fontSize: 13, color: c.pencil, marginTop: 6 },
    savedRow: { gap: 8, paddingTop: 12, paddingBottom: 2 },
    savedChip: { borderWidth: 1, borderColor: c.edge, borderRadius: 6, paddingVertical: 7, paddingHorizontal: 11, maxWidth: 200 },
    savedChipOn: { backgroundColor: c.highlight, borderColor: c.highlight },
    savedChipText: { fontFamily: F.medium, fontSize: 14, color: c.ink },
    savedChipTextOn: { color: c.onHighlight, fontFamily: F.semibold },
    error: { fontFamily: F.medium, fontSize: 15, lineHeight: 21, color: c.pen, marginBottom: 12 },
    quietRow: { flexDirection: 'row', gap: 24, marginTop: 16, paddingHorizontal: 2 },
    privacy: { fontFamily: F.regular, fontSize: 13, lineHeight: 19, color: c.pencil, marginTop: 14, paddingHorizontal: 2 },
    small: { fontFamily: F.regular, fontSize: 13, lineHeight: 19, color: c.pencil },
  });
