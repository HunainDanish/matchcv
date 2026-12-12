import { useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Clipboard from 'expo-clipboard';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { matchCv, type MatchResult } from './src/match/engine';
import { SAMPLE_CV, SAMPLE_JOB } from './src/match/sample';

const MIN_WORDS = 30;

const C = {
  bg: '#F5F6FA',
  card: '#FFFFFF',
  ink: '#111827',
  muted: '#6B7280',
  line: '#E5E7EB',
  primary: '#4338CA',
  primarySoft: '#EEF2FF',
  good: '#047857',
  goodSoft: '#ECFDF5',
  warn: '#B45309',
  warnSoft: '#FFFBEB',
  bad: '#B91C1C',
  badSoft: '#FEF2F2',
};

function wordCount(s: string) {
  return (s.match(/\S+/g) ?? []).length;
}

function scoreColor(score: number) {
  return score >= 65 ? C.good : score >= 45 ? C.warn : C.bad;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <MatchScreen />
    </SafeAreaProvider>
  );
}

function MatchScreen() {
  const [cv, setCv] = useState('');
  const [job, setJob] = useState('');
  const [result, setResult] = useState<MatchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollToResults = useRef(false);

  const check = () => {
    if (wordCount(cv) < MIN_WORDS || wordCount(job) < MIN_WORDS) {
      setError(`Paste your full CV and the full job post (at least ${MIN_WORDS} words each).`);
      setResult(null);
      return;
    }
    Keyboard.dismiss();
    setError(null);
    scrollToResults.current = true;
    setResult(matchCv(cv, job));
  };

  const trySample = () => {
    setCv(SAMPLE_CV);
    setJob(SAMPLE_JOB);
    setResult(null);
    setError(null);
  };

  const reset = () => {
    setCv('');
    setJob('');
    setResult(null);
    setError(null);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.brand}>MatchCV</Text>
            <Text style={styles.tagline}>See how well your CV fits a job, and what to fix before you apply.</Text>
          </View>

          <InputCard
            label="Your CV"
            placeholder="Paste the text of your CV here"
            value={cv}
            onChange={(t) => {
              setCv(t);
              setResult(null);
            }}
          />
          <InputCard
            label="Job post"
            placeholder="Paste the full job description, including requirements"
            value={job}
            onChange={(t) => {
              setJob(t);
              setResult(null);
            }}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            onPress={check}
            style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.85 }]}
            accessibilityRole="button"
          >
            <Text style={styles.primaryBtnText}>Check match</Text>
          </Pressable>

          <View style={styles.row}>
            <SecondaryButton label="Try a sample" onPress={trySample} />
            {cv || job ? <SecondaryButton label="Clear all" onPress={reset} /> : null}
          </View>

          <Text style={styles.privacy}>Everything runs on your phone. Nothing you paste is uploaded or stored.</Text>

          {result && (
            <View
              onLayout={(e) => {
                if (!scrollToResults.current) return;
                scrollToResults.current = false;
                scrollRef.current?.scrollTo({ y: e.nativeEvent.layout.y - 12, animated: true });
              }}
            >
              <Results result={result} />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function InputCard(props: { label: string; placeholder: string; value: string; onChange: (t: string) => void }) {
  const words = wordCount(props.value);
  const paste = async () => {
    const text = await Clipboard.getStringAsync();
    if (text) props.onChange(text);
  };
  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <Text style={styles.cardTitle}>{props.label}</Text>
        <View style={styles.row}>
          {props.value ? (
            <Pressable onPress={() => props.onChange('')} hitSlop={8} accessibilityRole="button">
              <Text style={styles.link}>Clear</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={paste} hitSlop={8} accessibilityRole="button" style={{ marginLeft: 16 }}>
            <Text style={styles.link}>Paste</Text>
          </Pressable>
        </View>
      </View>
      <TextInput
        style={styles.input}
        multiline
        value={props.value}
        onChangeText={props.onChange}
        placeholder={props.placeholder}
        placeholderTextColor="#9CA3AF"
        textAlignVertical="top"
        accessibilityLabel={props.label}
      />
      <Text style={styles.count}>{words} words</Text>
    </View>
  );
}

function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.secondaryBtn, { flex: 1 }, pressed && { opacity: 0.7 }]}
      accessibilityRole="button"
    >
      <Text style={styles.secondaryBtnText}>{label}</Text>
    </Pressable>
  );
}

function Results({ result: r }: { result: MatchResult }) {
  const color = scoreColor(r.score);

  const share = () => {
    const lines = [
      `MatchCV: ${r.score}% (${r.verdict})${r.jobTitle ? ` for ${r.jobTitle}` : ''}`,
      r.missingRequired.length ? `Missing must-haves: ${r.missingRequired.join(', ')}` : 'All must-have skills found',
      r.missingOther.length ? `Also asked for: ${r.missingOther.join(', ')}` : '',
      '',
      'To fix:',
      ...r.tips.map((t) => `- ${t}`),
    ].filter((l, i, a) => l !== '' || a[i - 1] !== '');
    Share.share({ message: lines.join('\n') });
  };

  return (
    <View style={{ marginTop: 24 }}>
      <View style={[styles.card, styles.scoreCard]}>
        <Text style={[styles.score, { color }]}>{r.score}%</Text>
        <Text style={[styles.verdict, { color }]}>{r.verdict}</Text>
        {r.jobTitle ? <Text style={styles.muted}>for {r.jobTitle}</Text> : null}
        <View style={styles.parts}>
          {r.parts.map((p) => (
            <View key={p.label}>
              <View style={styles.partHead}>
                <Text style={styles.partLabel}>{p.label}</Text>
                <Text style={styles.partValue}>{p.score}%</Text>
              </View>
              <View style={styles.bar}>
                <View style={[styles.barFill, { width: `${p.score}%`, backgroundColor: scoreColor(p.score) }]} />
              </View>
            </View>
          ))}
        </View>
      </View>

      {r.missingRequired.length > 0 && (
        <Section title="Missing must-haves" note="The post lists these as required.">
          <Chips items={r.missingRequired} fg={C.bad} bg={C.badSoft} />
        </Section>
      )}
      {r.missingOther.length > 0 && (
        <Section title="Also asked for" note="Mentioned or nice to have, and not in your CV.">
          <Chips items={r.missingOther} fg={C.warn} bg={C.warnSoft} />
        </Section>
      )}
      {r.matchedSkills.length > 0 && (
        <Section title="You already show">
          <Chips items={r.matchedSkills.map((s) => s.name)} fg={C.good} bg={C.goodSoft} />
        </Section>
      )}
      {r.missingKeywords.length > 0 && (
        <Section title="Words from the post to reuse">
          <Chips items={r.missingKeywords} fg={C.primary} bg={C.primarySoft} />
        </Section>
      )}
      {r.yearsRequired !== null && (
        <Section title="Experience">
          <Text style={styles.body}>
            Post asks for {r.yearsRequired}+ years.{' '}
            {r.yearsInCv === null ? 'No dates found in your CV.' : `Your CV shows about ${r.yearsInCv}.`}
          </Text>
        </Section>
      )}
      {r.tips.length > 0 && (
        <Section title="What to fix">
          {r.tips.map((t, i) => (
            <View key={i} style={styles.tip}>
              <Text style={styles.tipNum}>{i + 1}</Text>
              <Text style={[styles.body, { flex: 1 }]}>{t}</Text>
            </View>
          ))}
        </Section>
      )}

      <Pressable
        onPress={share}
        style={({ pressed }) => [styles.secondaryBtn, styles.shareBtn, pressed && { opacity: 0.7 }]}
        accessibilityRole="button"
      >
        <Text style={styles.secondaryBtnText}>Share results</Text>
      </Pressable>
      <Text style={styles.disclaimer}>
        The score estimates how an applicant tracking system might read your CV for this post. Only add skills you
        really have.
      </Text>
    </View>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {note ? <Text style={[styles.muted, { marginTop: 2 }]}>{note}</Text> : null}
      <View style={{ marginTop: 10 }}>{children}</View>
    </View>
  );
}

function Chips({ items, fg, bg }: { items: string[]; fg: string; bg: string }) {
  return (
    <View style={styles.chips}>
      {items.map((it) => (
        <View key={it} style={[styles.chip, { backgroundColor: bg }]}>
          <Text style={[styles.chipText, { color: fg }]}>{it}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  content: { padding: 16, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
  header: { marginTop: 8, marginBottom: 16 },
  brand: { fontSize: 28, fontWeight: '800', color: C.primary, letterSpacing: -0.5 },
  tagline: { fontSize: 15, color: C.muted, marginTop: 4, lineHeight: 21 },
  card: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: C.line,
  },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: C.ink },
  link: { color: C.primary, fontWeight: '600', fontSize: 15 },
  input: {
    minHeight: 140,
    maxHeight: 260,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    lineHeight: 21,
    color: C.ink,
    backgroundColor: '#FAFAFB',
  },
  count: { color: C.muted, fontSize: 12, marginTop: 6, textAlign: 'right' },
  error: { color: C.bad, marginBottom: 10, fontSize: 14 },
  primaryBtn: {
    backgroundColor: C.primary,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  secondaryBtn: {
    marginTop: 10,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.card,
  },
  secondaryBtnText: { color: C.ink, fontSize: 15, fontWeight: '600' },
  privacy: { color: C.muted, fontSize: 13, textAlign: 'center', marginTop: 14 },
  scoreCard: { alignItems: 'center', paddingVertical: 24 },
  score: { fontSize: 56, fontWeight: '800', letterSpacing: -1 },
  verdict: { fontSize: 18, fontWeight: '700', marginTop: 2 },
  muted: { color: C.muted, fontSize: 14 },
  parts: { alignSelf: 'stretch', marginTop: 20, gap: 12 },
  partHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  partLabel: { color: C.ink, fontSize: 14, fontWeight: '600' },
  partValue: { color: C.muted, fontSize: 14 },
  bar: { height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontSize: 14, fontWeight: '600' },
  body: { color: C.ink, fontSize: 15, lineHeight: 22 },
  tip: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  tipNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: C.primarySoft,
    color: C.primary,
    textAlign: 'center',
    lineHeight: 22,
    fontSize: 12,
    fontWeight: '700',
    overflow: 'hidden',
  },
  shareBtn: { marginTop: 4 },
  disclaimer: { color: C.muted, fontSize: 12, textAlign: 'center', marginTop: 12, lineHeight: 17 },
});
