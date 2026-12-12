import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { Mark } from '@/components/Review';
import { StatusMark } from '@/components/StatusMark';
import { PrimaryButton, ScoreBadge, TextButton } from '@/components/ui';
import { useStore } from '@/data/store';
import { F, useStyles, type Palette } from '@/theme';

const PAGES = [
  {
    title: 'See your CV the way a recruiter does',
    body: 'Paste a job post and get your CV marked up: the skills you show, the ones it asks for that you’re missing, and what to fix first.',
  },
  {
    title: 'Keep every CV and application together',
    body: 'Save a CV for each kind of role, look back at past checks and track each job from saved to offer.',
  },
  {
    title: 'Go deeper with AI, when you want it',
    body: 'Sign in to sync across devices, upload PDF or Word CVs and get an AI review with stronger bullets written for the job. All optional.',
  },
];

export default function Onboarding() {
  const s = useStyles(makeStyles);
  const { width } = useWindowDimensions();
  const pageWidth = Math.min(width, 640);
  const { finishOnboarding } = useStore();
  const [page, setPage] = useState(0);
  const ref = useRef<ScrollViewInstance>(null);
  const last = page === PAGES.length - 1;

  const done = () => {
    finishOnboarding();
    router.replace('/');
  };

  const next = () => {
    if (last) return done();
    ref.current?.scrollTo({ x: (page + 1) * pageWidth, animated: true });
    setPage(page + 1);
  };

  return (
    <SafeAreaView style={s.desk}>
      <View style={[s.top, { width: pageWidth }]}>
        <Text style={s.wordmark}>MatchCV</Text>
        {!last ? <TextButton small label="Skip" onPress={done} /> : null}
      </View>
      <ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        style={{ width: pageWidth, alignSelf: 'center', flexGrow: 0 }}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / pageWidth))}
      >
        {PAGES.map((p, i) => (
          <View key={i} style={[s.page, { width: pageWidth }]}>
            <View style={s.sheet}>
              <Illustration index={i} />
            </View>
            <Text style={s.title}>{p.title}</Text>
            <Text style={s.body}>{p.body}</Text>
          </View>
        ))}
      </ScrollView>
      <View style={[s.bottom, { width: pageWidth }]}>
        <View style={s.dots} accessibilityLabel={`Page ${page + 1} of ${PAGES.length}`}>
          {PAGES.map((_, i) => (
            <View key={i} style={[s.dot, i === page && s.dotOn]} />
          ))}
        </View>
        <PrimaryButton label={last ? 'Get started' : 'Next'} onPress={next} />
      </View>
    </SafeAreaView>
  );
}

/** Each page shows a piece of the real interface rather than a stock picture. */
function Illustration({ index }: { index: number }) {
  const s = useStyles(makeStyles);
  if (index === 0) {
    return (
      <View style={{ gap: 14 }}>
        <View style={s.row}>
          <ScoreBadge score={72} size={70} />
          <Text style={s.pen}>Good match</Text>
        </View>
        <View style={s.marks}>
          <Mark kind="have" text="TypeScript" />
          <Mark kind="required" text="React Native" />
          <Mark kind="have" text="Git" />
          <Mark kind="other" text="Supabase" />
        </View>
      </View>
    );
  }
  if (index === 1) {
    return (
      <View style={{ gap: 12 }}>
        {[
          { t: 'Frontend Developer, Brightline', st: 'interview' as const, sc: 81 },
          { t: 'React Native Developer, Loop', st: 'applied' as const, sc: 64 },
          { t: 'UI Engineer, Northwind', st: 'offer' as const, sc: 88 },
        ].map((j) => (
          <View key={j.t} style={s.jobRow}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={s.jobTitle} numberOfLines={1}>
                {j.t}
              </Text>
              <StatusMark status={j.st} />
            </View>
            <ScoreBadge score={j.sc} size={40} />
          </View>
        ))}
      </View>
    );
  }
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.struck}>Worked on the website frontend</Text>
      <Text style={s.better}>Rebuilt the checkout in React and TypeScript, cutting load time by 40% for 12,000 monthly users</Text>
      <Text style={s.penSmall}>Specific, measured and uses the job’s words</Text>
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    desk: { flex: 1, backgroundColor: c.desk, alignItems: 'center' },
    top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingTop: 12 },
    wordmark: { fontFamily: F.black, fontSize: 24, color: c.ink, letterSpacing: -0.8 },
    page: { paddingHorizontal: 24, paddingTop: 28 },
    sheet: {
      backgroundColor: c.paper,
      borderWidth: 1,
      borderColor: c.edge,
      borderRadius: 3,
      padding: 20,
      minHeight: 200,
      justifyContent: 'center',
      marginRight: 5,
      boxShadow: `5px 5px 0px 0px ${c.stack}`,
      transform: [{ rotate: '-1deg' }],
    },
    title: { fontFamily: F.black, fontSize: 30, lineHeight: 35, color: c.ink, letterSpacing: -0.9, marginTop: 36 },
    body: { fontFamily: F.regular, fontSize: 17, lineHeight: 26, color: c.ink, marginTop: 12 },
    bottom: { marginTop: 'auto', paddingHorizontal: 24, paddingBottom: 16, gap: 18 },
    dots: { flexDirection: 'row', gap: 8 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: c.edge },
    dotOn: { width: 22, backgroundColor: c.pen },
    row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    pen: { fontFamily: F.penBold, fontSize: 24, color: c.pen, transform: [{ rotate: '-3deg' }] },
    marks: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, rowGap: 10 },
    jobRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: c.rule },
    jobTitle: { fontFamily: F.semibold, fontSize: 15, color: c.ink },
    struck: { fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: c.pencil, textDecorationLine: 'line-through', textDecorationColor: c.pen },
    better: { fontFamily: F.semibold, fontSize: 16, lineHeight: 23, color: c.ink },
    penSmall: { fontFamily: F.pen, fontSize: 17, color: c.pen },
  });
