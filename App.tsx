import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Clipboard from 'expo-clipboard';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  useFonts,
  SchibstedGrotesk_400Regular,
  SchibstedGrotesk_500Medium,
  SchibstedGrotesk_600SemiBold,
  SchibstedGrotesk_800ExtraBold,
  SchibstedGrotesk_900Black,
} from '@expo-google-fonts/schibsted-grotesk';
import { Kalam_400Regular, Kalam_700Bold } from '@expo-google-fonts/kalam';

import { matchCv, type MatchResult } from './src/match/engine';
import { SAMPLE_CV, SAMPLE_JOB } from './src/match/sample';

SplashScreen.preventAutoHideAsync().catch(() => {});

const MIN_WORDS = 30;

// "Recruiter's markup": paper on a desk, navy ink, red pen, yellow highlighter.
const C = {
  desk: '#DFE5EB',
  paper: '#FFFFFF',
  edge: '#C5CFDA',
  stack: '#B3BFCC',
  ink: '#1C2B3D',
  pencil: '#667386',
  rule: '#E7ECF1',
  pen: '#D22B3C',
  highlight: '#F7E463',
};

const F = {
  regular: 'SchibstedGrotesk_400Regular',
  medium: 'SchibstedGrotesk_500Medium',
  semibold: 'SchibstedGrotesk_600SemiBold',
  heavy: 'SchibstedGrotesk_800ExtraBold',
  black: 'SchibstedGrotesk_900Black',
  pen: 'Kalam_400Regular',
  penBold: 'Kalam_700Bold',
};

function wordCount(s: string) {
  return (s.match(/\S+/g) ?? []).length;
}

export default function App() {
  const [loaded, fontError] = useFonts({
    SchibstedGrotesk_400Regular,
    SchibstedGrotesk_500Medium,
    SchibstedGrotesk_600SemiBold,
    SchibstedGrotesk_800ExtraBold,
    SchibstedGrotesk_900Black,
    Kalam_400Regular,
    Kalam_700Bold,
  });

  useEffect(() => {
    if (loaded || fontError) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, fontError]);

  if (!loaded && !fontError) return null;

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
    const short = [wordCount(cv) < MIN_WORDS && 'your CV', wordCount(job) < MIN_WORDS && 'the job post'].filter(
      Boolean,
    );
    if (short.length) {
      setError(`Paste more of ${short.join(' and ')}. MatchCV needs at least ${MIN_WORDS} words of each.`);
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

  const edit = (setter: (t: string) => void) => (t: string) => {
    setter(t);
    setResult(null);
  };

  return (
    <SafeAreaView style={styles.desk} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.wordmark} accessibilityRole="header">
              MatchCV
            </Text>
            <Text style={styles.lede}>
              Paste your CV and a job post. MatchCV marks up your CV the way a recruiter would: what fits, what's
              missing and what to fix first.
            </Text>
          </View>

          <PaperInput title="Your CV" placeholder="Paste the text of your CV" value={cv} onChange={edit(setCv)} />
          <PaperInput
            title="Job post"
            placeholder="Paste the whole job post, requirements included"
            value={job}
            onChange={edit(setJob)}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            onPress={check}
            style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
            accessibilityRole="button"
          >
            <Text style={styles.primaryText}>Check my CV</Text>
          </Pressable>

          <View style={styles.quietRow}>
            <TextButton label="Try a sample" onPress={trySample} />
            {cv || job ? <TextButton label="Clear all" onPress={reset} /> : null}
          </View>

          <Text style={styles.privacy}>Runs on your phone. Nothing you paste is uploaded or saved.</Text>

          {result ? (
            <View
              onLayout={(e) => {
                if (!scrollToResults.current) return;
                scrollToResults.current = false;
                scrollRef.current?.scrollTo({ y: e.nativeEvent.layout.y - 16, animated: true });
              }}
            >
              <Review result={result} />
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function PaperInput(props: { title: string; placeholder: string; value: string; onChange: (t: string) => void }) {
  const words = wordCount(props.value);
  const paste = async () => {
    const text = await Clipboard.getStringAsync();
    if (text) props.onChange(text);
  };
  return (
    <View style={styles.sheet}>
      <View style={styles.sheetHead}>
        <Text style={styles.sheetTitle}>{props.title}</Text>
        <View style={styles.sheetActions}>
          {props.value ? <TextButton label="Clear" onPress={() => props.onChange('')} small /> : null}
          <TextButton label="Paste" onPress={paste} small />
        </View>
      </View>
      <TextInput
        style={styles.input}
        multiline
        value={props.value}
        onChangeText={props.onChange}
        placeholder={props.placeholder}
        placeholderTextColor={C.pencil}
        textAlignVertical="top"
        accessibilityLabel={props.title}
      />
      <Text style={styles.wordCount}>{words === 1 ? '1 word' : `${words} words`}</Text>
    </View>
  );
}

function TextButton({ label, onPress, small }: { label: string; onPress: () => void; small?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      style={({ pressed }) => (pressed ? { opacity: 0.6 } : null)}
    >
      <Text style={[styles.textButton, small && styles.textButtonSmall]}>{label}</Text>
    </Pressable>
  );
}

// ---------- results ----------

function Review({ result: r }: { result: MatchResult }) {
  const share = () => {
    const lines = [
      `MatchCV: ${r.score}%, ${r.verdict.toLowerCase()}${r.jobTitle ? ` for ${r.jobTitle}` : ''}`,
      r.missingRequired.length ? `Required and missing: ${r.missingRequired.join(', ')}` : 'Every required skill is on the CV',
      r.missingOther.length ? `Also asked for: ${r.missingOther.join(', ')}` : '',
      '',
      'Fix first:',
      ...r.tips.map((t, i) => `${i + 1}. ${t}`),
    ].filter((l, i, a) => l !== '' || a[i - 1] !== '');
    Share.share({ message: lines.join('\n') });
  };

  const skillCount = r.matchedSkills.length + r.missingRequired.length + r.missingOther.length;

  return (
    <View style={[styles.sheet, styles.review]}>
      <ScoreMark score={r.score} verdict={r.verdict} />
      {r.jobTitle ? <Text style={styles.forRole}>against {r.jobTitle}</Text> : null}

      <View style={styles.breakdown}>
        {r.parts.map((p) => (
          <View key={p.label} style={styles.partRow}>
            <Text style={styles.partLabel}>{p.label}</Text>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${p.score}%`, backgroundColor: p.score < 45 ? C.pen : C.ink }]} />
            </View>
            <Text style={styles.partValue}>{p.score}%</Text>
          </View>
        ))}
      </View>

      {skillCount > 0 && (
        <Block title="Skills the post asks for">
          <View style={styles.legend}>
            <LegendItem kind="have" label="on your CV" />
            <LegendItem kind="required" label="required, missing" />
            <LegendItem kind="other" label="asked for, missing" />
          </View>
          <View style={styles.marks}>
            {r.missingRequired.map((s) => (
              <Mark key={s} kind="required" text={s} />
            ))}
            {r.missingOther.map((s) => (
              <Mark key={s} kind="other" text={s} />
            ))}
            {r.matchedSkills.map((s) => (
              <Mark key={s.name} kind="have" text={s.name} />
            ))}
          </View>
        </Block>
      )}

      {r.missingKeywords.length > 0 && (
        <Block title="Words from the post your CV doesn't use">
          <Text style={styles.body}>{r.missingKeywords.join(', ')}</Text>
        </Block>
      )}

      {r.yearsRequired !== null && (
        <Block title="Experience">
          <Text style={styles.body}>
            The post asks for {r.yearsRequired}+ years.{' '}
            {r.yearsInCv === null ? 'Your CV has no dates to count from.' : `Your CV shows about ${r.yearsInCv}.`}
          </Text>
        </Block>
      )}

      {r.tips.length > 0 && (
        <Block title="Fix these first">
          <View style={styles.margin}>
            {r.tips.map((t, i) => (
              <View key={i} style={styles.note}>
                <Text style={styles.noteNum}>{i + 1}</Text>
                <Text style={[styles.body, styles.noteText]}>{t}</Text>
              </View>
            ))}
          </View>
        </Block>
      )}

      <View style={styles.reviewFoot}>
        <Pressable
          onPress={share}
          style={({ pressed }) => [styles.secondary, pressed && { opacity: 0.7 }]}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryText}>Share this review</Text>
        </Pressable>
        <Text style={styles.disclaimer}>
          The score estimates how screening software might read your CV for this post. Only add skills you really
          have.
        </Text>
      </View>
    </View>
  );
}

/** The score, circled in red pen. The one animated moment in the app. */
function ScoreMark({ score, verdict }: { score: number; verdict: string }) {
  const draw = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let cancelled = false;
    draw.setValue(0);
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) draw.setValue(1);
        else Animated.timing(draw, { toValue: 1, duration: 420, delay: 120, useNativeDriver: Platform.OS !== 'web' }).start();
      });
    return () => {
      cancelled = true;
    };
  }, [draw, score]);

  const ring = {
    opacity: draw,
    transform: [{ rotate: '-7deg' }, { scale: draw.interpolate({ inputRange: [0, 1], outputRange: [1.25, 1] }) }],
  };

  return (
    <View style={styles.scoreWrap} accessible accessibilityLabel={`Match score ${score} percent, ${verdict}`}>
      <View style={styles.scoreBox}>
        <Animated.View style={[styles.ring, ring]} />
        <Animated.View style={[styles.ring, styles.ringEcho, { opacity: Animated.multiply(draw, 0.55) }]} />
        <Text style={styles.score}>
          {score}
          <Text style={styles.scorePct}>%</Text>
        </Text>
      </View>
      <Animated.Text style={[styles.verdict, { opacity: draw }]}>{verdict}</Animated.Text>
    </View>
  );
}

type MarkKind = 'have' | 'required' | 'other';

function Mark({ kind, text }: { kind: MarkKind; text: string }) {
  return (
    <View style={[styles.mark, kind === 'have' && styles.markHave]}>
      <Text style={[styles.markText, kind === 'other' && styles.markTextOther]}>{text}</Text>
      {kind === 'required' ? <View style={styles.penLine} /> : null}
      {kind === 'other' ? <View style={styles.pencilLine} /> : null}
    </View>
  );
}

function LegendItem({ kind, label }: { kind: MarkKind; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View
        style={[
          styles.swatch,
          kind === 'have' && { backgroundColor: C.highlight },
          kind === 'required' && styles.swatchPen,
          kind === 'other' && styles.swatchPencil,
        ]}
      />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.block}>
      <Text style={styles.blockTitle}>{title}</Text>
      {children}
    </View>
  );
}

// ---------- styles ----------

const styles = StyleSheet.create({
  desk: { flex: 1, backgroundColor: C.desk },
  content: { padding: 20, paddingBottom: 56, maxWidth: 620, width: '100%', alignSelf: 'center' },

  header: { marginTop: 12, marginBottom: 24 },
  wordmark: { fontFamily: F.black, fontSize: 36, lineHeight: 40, color: C.ink, letterSpacing: -1.2 },
  lede: { fontFamily: F.regular, fontSize: 16, lineHeight: 24, color: C.ink, marginTop: 8, maxWidth: 520 },

  sheet: {
    backgroundColor: C.paper,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: C.edge,
    padding: 18,
    marginBottom: 18,
    marginRight: 5,
    boxShadow: `5px 5px 0px 0px ${C.stack}`,
  },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  sheetTitle: { fontFamily: F.heavy, fontSize: 18, color: C.ink, letterSpacing: -0.2 },
  sheetActions: { flexDirection: 'row', gap: 18 },
  input: {
    marginTop: 10,
    minHeight: 132,
    maxHeight: 260,
    paddingTop: 10,
    paddingBottom: 4,
    paddingHorizontal: 0,
    borderTopWidth: 1,
    borderTopColor: C.rule,
    fontFamily: F.regular,
    fontSize: 15,
    lineHeight: 22,
    color: C.ink,
  },
  wordCount: { fontFamily: F.regular, fontSize: 13, color: C.pencil, marginTop: 6 },

  error: { fontFamily: F.medium, fontSize: 15, lineHeight: 21, color: C.pen, marginBottom: 12 },

  primary: { backgroundColor: C.ink, borderRadius: 8, paddingVertical: 17, alignItems: 'center', marginRight: 5 },
  primaryPressed: { backgroundColor: '#2C3F56' },
  primaryText: { fontFamily: F.semibold, fontSize: 17, color: C.paper, letterSpacing: 0.1 },

  quietRow: { flexDirection: 'row', gap: 24, marginTop: 16, paddingHorizontal: 2 },
  textButton: {
    fontFamily: F.semibold,
    fontSize: 16,
    color: C.ink,
    textDecorationLine: 'underline',
    textDecorationColor: C.edge,
  },
  textButtonSmall: { fontSize: 15 },
  privacy: { fontFamily: F.regular, fontSize: 13, lineHeight: 19, color: C.pencil, marginTop: 14, paddingHorizontal: 2 },

  review: { marginTop: 28, paddingTop: 26, paddingBottom: 22 },
  scoreWrap: { flexDirection: 'row', alignItems: 'center', gap: 22 },
  scoreBox: { width: 150, height: 112, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 150, height: 104, borderRadius: 75, borderWidth: 3, borderColor: C.pen },
  ringEcho: { width: 142, height: 110, borderWidth: 1.5, transform: [{ rotate: '5deg' }] },
  score: { fontFamily: F.black, fontSize: 60, lineHeight: 68, color: C.ink, letterSpacing: -2.5 },
  scorePct: { fontFamily: F.heavy, fontSize: 28, letterSpacing: 0 },
  verdict: {
    flex: 1,
    fontFamily: F.penBold,
    fontSize: 26,
    lineHeight: 32,
    color: C.pen,
    transform: [{ rotate: '-3deg' }],
  },
  forRole: { fontFamily: F.medium, fontSize: 15, color: C.pencil, marginTop: 10 },

  breakdown: { marginTop: 22, borderTopWidth: 1, borderTopColor: C.rule },
  partRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: C.rule,
  },
  partLabel: { width: 92, fontFamily: F.medium, fontSize: 15, color: C.ink },
  track: { flex: 1, height: 6, backgroundColor: C.rule, borderRadius: 1, overflow: 'hidden' },
  fill: { height: 6 },
  partValue: { width: 44, textAlign: 'right', fontFamily: F.semibold, fontSize: 15, color: C.ink },

  block: { marginTop: 26 },
  blockTitle: { fontFamily: F.heavy, fontSize: 18, color: C.ink, letterSpacing: -0.2, marginBottom: 10 },
  body: { fontFamily: F.regular, fontSize: 16, lineHeight: 24, color: C.ink },

  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6, marginBottom: 14 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 18, height: 10 },
  swatchPen: { height: 3, backgroundColor: C.pen, marginTop: 6 },
  swatchPencil: { height: 1.5, backgroundColor: C.pencil, marginTop: 6 },
  legendText: { fontFamily: F.regular, fontSize: 13, color: C.pencil },

  marks: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 12 },
  mark: { paddingHorizontal: 3, paddingVertical: 1 },
  markHave: { backgroundColor: C.highlight, borderRadius: 2, transform: [{ rotate: '-0.6deg' }] },
  markText: { fontFamily: F.semibold, fontSize: 16, lineHeight: 22, color: C.ink },
  markTextOther: { fontFamily: F.medium, color: '#3C4A5C' },
  penLine: {
    height: 3,
    backgroundColor: C.pen,
    borderRadius: 2,
    marginTop: 1,
    marginHorizontal: -2,
    transform: [{ rotate: '-1deg' }],
  },
  pencilLine: { height: 1.5, backgroundColor: C.pencil, marginTop: 2 },

  margin: { borderLeftWidth: 2, borderLeftColor: C.pen, paddingLeft: 14, marginLeft: 22 },
  note: { flexDirection: 'row', marginBottom: 12 },
  noteNum: {
    position: 'absolute',
    left: -50,
    width: 22,
    textAlign: 'right',
    fontFamily: F.penBold,
    fontSize: 20,
    lineHeight: 24,
    color: C.pen,
  },
  noteText: { flex: 1 },

  reviewFoot: { marginTop: 22, paddingTop: 18, borderTopWidth: 1, borderTopColor: C.rule },
  secondary: { borderWidth: 1.5, borderColor: C.ink, borderRadius: 8, paddingVertical: 14, alignItems: 'center' },
  secondaryText: { fontFamily: F.semibold, fontSize: 16, color: C.ink },
  disclaimer: { fontFamily: F.regular, fontSize: 13, lineHeight: 19, color: C.pencil, marginTop: 12 },
});
