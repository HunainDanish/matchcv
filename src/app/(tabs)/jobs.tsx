import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { StatusMark } from '@/components/StatusMark';
import { Empty, PrimaryButton, Screen, ScoreBadge, TextButton } from '@/components/ui';
import { useStore } from '@/data/store';
import { JOB_STATUSES, type JobStatus } from '@/data/types';
import { F, useStyles, type Palette } from '@/theme';

type Filter = 'all' | JobStatus;

export default function JobsScreen() {
  const s = useStyles(makeStyles);
  const { db } = useStore();
  const [filter, setFilter] = useState<Filter>('all');

  const counts = Object.fromEntries(JOB_STATUSES.map((x) => [x.key, db.jobs.filter((j) => j.status === x.key).length]));
  const jobs = filter === 'all' ? db.jobs : db.jobs.filter((j) => j.status === filter);
  const active = db.jobs.filter((j) => j.status === 'applied' || j.status === 'interview').length;

  return (
    <Screen
      title="Jobs"
      lede={
        db.jobs.length
          ? `${db.jobs.length} ${db.jobs.length === 1 ? 'job' : 'jobs'} tracked, ${active} in progress.`
          : undefined
      }
      right={db.jobs.length ? <TextButton label="Add job" onPress={() => router.push('/job/new')} /> : undefined}
    >
      {db.jobs.length === 0 ? (
        <Empty
          title="Nothing tracked yet"
          body="Keep every application in one place: where you applied, how it's going and how well your CV matched."
          action={<PrimaryButton label="Add a job" onPress={() => router.push('/job/new')} />}
        />
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>
            {[{ key: 'all' as Filter, label: 'All', n: db.jobs.length }, ...JOB_STATUSES.map((x) => ({ ...x, n: counts[x.key] }))].map(
              (f) => {
                const on = f.key === filter;
                return (
                  <Pressable
                    key={f.key}
                    onPress={() => setFilter(f.key)}
                    style={[s.filter, on && s.filterOn]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                  >
                    <Text style={[s.filterText, on && s.filterTextOn]}>
                      {f.label} {f.n}
                    </Text>
                  </Pressable>
                );
              },
            )}
          </ScrollView>

          {jobs.length === 0 ? (
            <Text style={s.none}>No jobs with this status.</Text>
          ) : (
            <View style={s.list}>
              {jobs.map((j, i) => (
                <Pressable
                  key={j.id}
                  onPress={() => router.push(`/job/${j.id}`)}
                  style={({ pressed }) => [s.row, i === jobs.length - 1 && { borderBottomWidth: 0 }, pressed && s.pressed]}
                  accessibilityRole="button"
                >
                  <View style={{ flex: 1, gap: 6 }}>
                    <Text style={s.title} numberOfLines={2}>
                      {j.title}
                    </Text>
                    {j.company ? <Text style={s.company}>{j.company}</Text> : null}
                    <StatusMark status={j.status} />
                  </View>
                  {j.score !== null ? <ScoreBadge score={j.score} size={46} /> : null}
                </Pressable>
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    filters: { gap: 8, paddingBottom: 16 },
    filter: { borderWidth: 1, borderColor: c.edge, borderRadius: 6, paddingVertical: 7, paddingHorizontal: 12, backgroundColor: c.paper },
    filterOn: { backgroundColor: c.ink, borderColor: c.ink },
    filterText: { fontFamily: F.medium, fontSize: 14, color: c.ink },
    filterTextOn: { color: c.onInk },
    none: { fontFamily: F.regular, fontSize: 15, color: c.pencil, paddingVertical: 12 },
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
    company: { fontFamily: F.regular, fontSize: 14, color: c.pencil, marginTop: -4 },
  });
