import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Platform, StyleSheet, Text, View } from 'react-native';

import type { MatchResult } from '@/match/engine';
import { F, useStyles, useTheme, type Palette } from '@/theme';

/** The local (on-device) review: score, breakdown, marked-up skills, words, experience, fixes. */
export function Review({ result: r, footer }: { result: MatchResult; footer?: ReactNode }) {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  const skillCount = r.matchedSkills.length + r.missingRequired.length + r.missingOther.length;

  return (
    <View style={s.sheet}>
      <ScoreMark score={r.score} verdict={r.verdict} />
      {r.jobTitle ? <Text style={s.forRole}>against {r.jobTitle}</Text> : null}

      <View style={s.breakdown}>
        {r.parts.map((p) => (
          <View key={p.label} style={s.partRow}>
            <Text style={s.partLabel}>{p.label}</Text>
            <View style={s.track}>
              <View style={[s.fill, { width: `${p.score}%`, backgroundColor: p.score < 45 ? c.pen : c.ink }]} />
            </View>
            <Text style={s.partValue}>{p.score}%</Text>
          </View>
        ))}
      </View>

      {skillCount > 0 && (
        <Block title="Skills the post asks for">
          <View style={s.legend}>
            <LegendItem kind="have" label="on your CV" />
            <LegendItem kind="required" label="required, missing" />
            <LegendItem kind="other" label="asked for, missing" />
          </View>
          <View style={s.marks}>
            {r.missingRequired.map((x) => (
              <Mark key={x} kind="required" text={x} />
            ))}
            {r.missingOther.map((x) => (
              <Mark key={x} kind="other" text={x} />
            ))}
            {r.matchedSkills.map((x) => (
              <Mark key={x.name} kind="have" text={x.name} />
            ))}
          </View>
        </Block>
      )}

      {r.missingKeywords.length > 0 && (
        <Block title="Words from the post your CV doesn't use">
          <Text style={s.body}>{r.missingKeywords.join(', ')}</Text>
        </Block>
      )}

      {r.yearsRequired !== null && (
        <Block title="Experience">
          <Text style={s.body}>
            The post asks for {r.yearsRequired}+ years.{' '}
            {r.yearsInCv === null ? 'Your CV has no dates to count from.' : `Your CV shows about ${r.yearsInCv}.`}
          </Text>
        </Block>
      )}

      {r.tips.length > 0 && (
        <Block title="Fix these first">
          <MarginNotes items={r.tips} />
        </Block>
      )}

      {footer ? <View style={s.foot}>{footer}</View> : null}
    </View>
  );
}

export function MarginNotes({ items }: { items: string[] }) {
  const s = useStyles(makeStyles);
  return (
    <View style={s.margin}>
      {items.map((t, i) => (
        <View key={i} style={s.note}>
          <Text style={s.noteNum}>{i + 1}</Text>
          <Text style={[s.body, { flex: 1 }]}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

/** The score, circled in red pen. The one animated moment in the app. */
export function ScoreMark({ score, verdict }: { score: number; verdict: string }) {
  const s = useStyles(makeStyles);
  const [draw] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let cancelled = false;
    draw.setValue(0);
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) draw.setValue(1);
        else
          Animated.timing(draw, {
            toValue: 1,
            duration: 420,
            delay: 120,
            useNativeDriver: Platform.OS !== 'web',
          }).start();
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
    <View style={s.scoreWrap} accessible accessibilityLabel={`Match score ${score} percent, ${verdict}`}>
      <View style={s.scoreBox}>
        <Animated.View style={[s.ring, ring]} />
        <Animated.View style={[s.ring, s.ringEcho, { opacity: Animated.multiply(draw, 0.55) }]} />
        <Text style={s.score}>
          {score}
          <Text style={s.scorePct}>%</Text>
        </Text>
      </View>
      <Animated.Text style={[s.verdict, { opacity: draw }]}>{verdict}</Animated.Text>
    </View>
  );
}

export type MarkKind = 'have' | 'required' | 'other';

export function Mark({ kind, text }: { kind: MarkKind; text: string }) {
  const s = useStyles(makeStyles);
  return (
    <View style={[s.mark, kind === 'have' && s.markHave]}>
      <Text style={[s.markText, kind === 'have' && s.markTextHave, kind === 'other' && s.markTextOther]}>{text}</Text>
      {kind === 'required' ? <View style={s.penLine} /> : null}
      {kind === 'other' ? <View style={s.pencilLine} /> : null}
    </View>
  );
}

function LegendItem({ kind, label }: { kind: MarkKind; label: string }) {
  const s = useStyles(makeStyles);
  return (
    <View style={s.legendItem}>
      <View style={[s.swatch, kind === 'have' && s.swatchHave, kind === 'required' && s.swatchPen, kind === 'other' && s.swatchPencil]} />
      <Text style={s.legendText}>{label}</Text>
    </View>
  );
}

export function Block({ title, children }: { title: string; children: ReactNode }) {
  const s = useStyles(makeStyles);
  return (
    <View style={s.block}>
      <Text style={s.blockTitle}>{title}</Text>
      {children}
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
      paddingHorizontal: 18,
      paddingTop: 26,
      paddingBottom: 22,
      marginBottom: 18,
      marginRight: 5,
      boxShadow: `5px 5px 0px 0px ${c.stack}`,
    },
    scoreWrap: { flexDirection: 'row', alignItems: 'center', gap: 22 },
    scoreBox: { width: 150, height: 112, alignItems: 'center', justifyContent: 'center' },
    ring: { position: 'absolute', width: 150, height: 104, borderRadius: 75, borderWidth: 3, borderColor: c.pen },
    ringEcho: { width: 142, height: 110, borderWidth: 1.5, transform: [{ rotate: '5deg' }] },
    score: { fontFamily: F.black, fontSize: 60, lineHeight: 68, color: c.ink, letterSpacing: -2.5 },
    scorePct: { fontFamily: F.heavy, fontSize: 28, letterSpacing: 0 },
    verdict: { flex: 1, fontFamily: F.penBold, fontSize: 26, lineHeight: 32, color: c.pen, transform: [{ rotate: '-3deg' }] },
    forRole: { fontFamily: F.medium, fontSize: 15, color: c.pencil, marginTop: 10 },

    breakdown: { marginTop: 22, borderTopWidth: 1, borderTopColor: c.rule },
    partRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: c.rule },
    partLabel: { width: 92, fontFamily: F.medium, fontSize: 15, color: c.ink },
    track: { flex: 1, height: 6, backgroundColor: c.rule, borderRadius: 1, overflow: 'hidden' },
    fill: { height: 6 },
    partValue: { width: 44, textAlign: 'right', fontFamily: F.semibold, fontSize: 15, color: c.ink },

    block: { marginTop: 26 },
    blockTitle: { fontFamily: F.heavy, fontSize: 18, color: c.ink, letterSpacing: -0.2, marginBottom: 10 },
    body: { fontFamily: F.regular, fontSize: 16, lineHeight: 24, color: c.ink },

    legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 6, marginBottom: 14 },
    legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    swatch: { width: 18, height: 10 },
    swatchHave: { backgroundColor: c.highlight },
    swatchPen: { height: 3, backgroundColor: c.pen, marginTop: 6 },
    swatchPencil: { height: 1.5, backgroundColor: c.pencil, marginTop: 6 },
    legendText: { fontFamily: F.regular, fontSize: 13, color: c.pencil },

    marks: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 12 },
    mark: { paddingHorizontal: 3, paddingVertical: 1 },
    markHave: { backgroundColor: c.highlight, borderRadius: 2, transform: [{ rotate: '-0.6deg' }] },
    markText: { fontFamily: F.semibold, fontSize: 16, lineHeight: 22, color: c.ink },
    markTextHave: { color: c.onHighlight },
    markTextOther: { fontFamily: F.medium, color: c.soft },
    penLine: { height: 3, backgroundColor: c.pen, borderRadius: 2, marginTop: 1, marginHorizontal: -2, transform: [{ rotate: '-1deg' }] },
    pencilLine: { height: 1.5, backgroundColor: c.pencil, marginTop: 2 },

    margin: { borderLeftWidth: 2, borderLeftColor: c.pen, paddingLeft: 14, marginLeft: 22 },
    note: { flexDirection: 'row', marginBottom: 12 },
    noteNum: {
      position: 'absolute',
      left: -50,
      width: 22,
      textAlign: 'right',
      fontFamily: F.penBold,
      fontSize: 20,
      lineHeight: 24,
      color: c.pen,
    },

    foot: { marginTop: 22, paddingTop: 18, borderTopWidth: 1, borderTopColor: c.rule, gap: 12 },
  });
