import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';

import { runAiReview } from '@/ai/api';
import { useStore } from '@/data/store';
import type { AiReview, Check } from '@/data/types';
import { supabase } from '@/data/supabase';
import { F, useStyles, useTheme, type Palette } from '@/theme';
import { Block, MarginNotes, Mark } from './Review';
import { PrimaryButton, SecondaryButton } from './ui';

/** AI review for a saved check: run it, show it, keep it with the check. */
export function AiPanel({ check }: { check: Check }) {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  const { session, saveCheck } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      const ai = await runAiReview(check.cv_text, check.job_text);
      saveCheck({ ...check, ai });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  if (!check.ai) {
    return (
      <View style={s.sheet}>
        <Text style={s.title}>AI review</Text>
        <Text style={[s.body, { marginTop: 6 }]}>
          Reads your CV for meaning, not just keywords: which requirements your experience really covers, a summary
          written for this job and stronger versions of your bullets.
        </Text>
        {!supabase ? (
          <Text style={[s.body, s.muted, { marginTop: 14 }]}>AI review isn’t available in this build.</Text>
        ) : !session ? (
          <View style={{ marginTop: 16 }}>
            <PrimaryButton label="Sign in to use AI review" onPress={() => router.push('/sign-in')} />
          </View>
        ) : (
          <View style={{ marginTop: 16, gap: 10 }}>
            <PrimaryButton label={busy ? 'Reviewing your CV…' : 'Run AI review'} onPress={run} busy={busy} />
            {busy ? (
              <View style={s.busyRow}>
                <ActivityIndicator color={c.ink} />
                <Text style={[s.body, s.muted]}>This takes about 15 seconds.</Text>
              </View>
            ) : null}
          </View>
        )}
        {error ? <Text style={s.error}>{error}</Text> : null}
      </View>
    );
  }

  return <AiResult ai={check.ai} onRerun={session ? run : undefined} busy={busy} error={error} />;
}

function AiResult({
  ai,
  onRerun,
  busy,
  error,
}: {
  ai: AiReview;
  onRerun?: () => void;
  busy: boolean;
  error: string | null;
}) {
  const s = useStyles(makeStyles);
  const strong = ai.requirements.filter((r) => r.status === 'strong').length;

  return (
    <View style={s.sheet}>
      <View style={s.headRow}>
        <Text style={s.title}>AI review</Text>
        <Text style={s.coverage}>{ai.coverage}% covered</Text>
      </View>
      <Text style={[s.body, s.muted, { marginTop: 4 }]}>
        {strong} of {ai.requirements.length} requirements are clearly shown in your CV.
      </Text>

      <Block title="Requirement by requirement">
        {ai.requirements.map((r, i) => (
          <View key={i} style={s.req}>
            <Mark
              kind={r.status === 'strong' ? 'have' : r.status === 'missing' ? 'required' : 'other'}
              text={r.requirement}
            />
            <Text style={s.evidence}>
              {r.status === 'missing' || !r.evidence
                ? 'Nothing in your CV covers this yet.'
                : `${r.status === 'partial' ? 'Partly shown by' : 'Shown by'}: “${r.evidence}”`}
            </Text>
          </View>
        ))}
      </Block>

      {ai.summary ? (
        <Block title="A summary written for this job">
          <CopyText text={ai.summary} />
        </Block>
      ) : null}

      {ai.bullets.length > 0 && (
        <Block title="Stronger bullets">
          {ai.bullets.map((b, i) => (
            <View key={i} style={s.bullet}>
              <Text style={s.before}>{b.original}</Text>
              <CopyText text={b.improved} />
              <Text style={s.why}>{b.why}</Text>
            </View>
          ))}
        </Block>
      )}

      {ai.gaps.length > 0 && (
        <Block title="Gaps to close honestly">
          <MarginNotes items={ai.gaps} />
        </Block>
      )}

      <Text style={s.small}>
        Written by AI ({ai.model}). Check every suggestion is true before you use it.
      </Text>
      {onRerun ? (
        <SecondaryButton label={busy ? 'Reviewing again…' : 'Run AI review again'} onPress={onRerun} style={{ marginTop: 12 }} />
      ) : null}
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

function CopyText({ text }: { text: string }) {
  const s = useStyles(makeStyles);
  const [copied, setCopied] = useState(false);
  return (
    <View style={s.copyBox}>
      <Text style={[s.body, { flex: 1 }]} selectable>
        {text}
      </Text>
      <Pressable
        onPress={async () => {
          await Clipboard.setStringAsync(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Copy"
      >
        <Text style={s.copy}>{copied ? 'Copied' : 'Copy'}</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    sheet: {
      backgroundColor: c.paper,
      borderRadius: 3,
      borderWidth: 1,
      borderColor: c.edge,
      padding: 18,
      marginBottom: 18,
      marginRight: 5,
      boxShadow: `5px 5px 0px 0px ${c.stack}`,
    },
    headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
    title: { fontFamily: F.heavy, fontSize: 20, color: c.ink, letterSpacing: -0.3 },
    coverage: { fontFamily: F.penBold, fontSize: 20, color: c.pen },
    body: { fontFamily: F.regular, fontSize: 16, lineHeight: 24, color: c.ink },
    muted: { color: c.pencil },
    busyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    error: { fontFamily: F.medium, fontSize: 15, lineHeight: 21, color: c.pen, marginTop: 12 },
    req: { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.rule, alignItems: 'flex-start', gap: 6 },
    evidence: { fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: c.pencil },
    copyBox: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', backgroundColor: c.desk, borderRadius: 4, padding: 12 },
    copy: { fontFamily: F.semibold, fontSize: 14, color: c.ink, textDecorationLine: 'underline' },
    bullet: { marginBottom: 16, gap: 6 },
    before: {
      fontFamily: F.regular,
      fontSize: 14,
      lineHeight: 20,
      color: c.pencil,
      textDecorationLine: 'line-through',
      textDecorationColor: c.pen,
    },
    why: { fontFamily: F.pen, fontSize: 16, lineHeight: 20, color: c.pen },
    small: { fontFamily: F.regular, fontSize: 13, lineHeight: 19, color: c.pencil, marginTop: 20 },
  });
