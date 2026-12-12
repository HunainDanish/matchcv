import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { Empty, PrimaryButton, Screen, ScoreBadge, formatDate } from '@/components/ui';
import { useStore } from '@/data/store';
import { F, useStyles, type Palette } from '@/theme';

export default function HistoryScreen() {
  const s = useStyles(makeStyles);
  const { db } = useStore();
  const checks = db.checks;

  return (
    <Screen title="History" lede={checks.length ? 'Every CV check you have run, newest first.' : undefined}>
      {checks.length === 0 ? (
        <Empty
          title="No checks yet"
          body="When you check a CV against a job post, the result is kept here so you can come back to it."
          action={<PrimaryButton label="Check a CV" onPress={() => router.navigate('/')} />}
        />
      ) : (
        <View style={s.list}>
          {checks.map((c, i) => (
            <Pressable
              key={c.id}
              onPress={() => router.push(`/check/${c.id}`)}
              style={({ pressed }) => [s.row, i === checks.length - 1 && { borderBottomWidth: 0 }, pressed && s.pressed]}
              accessibilityRole="button"
              accessibilityLabel={`${c.job_title}, ${c.score} percent`}
            >
              <ScoreBadge score={c.score} />
              <View style={{ flex: 1 }}>
                <Text style={s.title} numberOfLines={2}>
                  {c.job_title}
                  {c.company ? <Text style={s.company}> at {c.company}</Text> : null}
                </Text>
                <Text style={s.meta} numberOfLines={1}>
                  {c.cv_title}, {formatDate(c.created_at)}
                </Text>
              </View>
              {c.ai ? <Text style={s.ai}>AI</Text> : null}
            </Pressable>
          ))}
        </View>
      )}
    </Screen>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    list: {
      backgroundColor: c.paper,
      borderRadius: 3,
      borderWidth: 1,
      borderColor: c.edge,
      marginRight: 5,
      boxShadow: `5px 5px 0px 0px ${c.stack}`,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderBottomColor: c.rule,
    },
    pressed: { backgroundColor: c.desk },
    title: { fontFamily: F.semibold, fontSize: 16, lineHeight: 22, color: c.ink },
    company: { fontFamily: F.regular, color: c.pencil },
    meta: { fontFamily: F.regular, fontSize: 13, color: c.pencil, marginTop: 3 },
    ai: { fontFamily: F.penBold, fontSize: 16, color: c.pen },
  });
