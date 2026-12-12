import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

import { AiPanel } from '@/components/AiPanel';
import { Review } from '@/components/Review';
import { confirm } from '@/components/confirm';
import { Empty, PrimaryButton, Screen, SecondaryButton, Sheet, SheetTitle, TextButton, formatDate } from '@/components/ui';
import { shareCheck, trackJob } from '@/data/actions';
import { useStore } from '@/data/store';
import { F, useStyles, type Palette } from '@/theme';

export default function CheckDetail() {
  const s = useStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, saveJob, remove } = useStore();
  const [showJob, setShowJob] = useState(false);
  const check = db.checks.find((x) => x.id === id);
  const tracked = check ? db.jobs.find((j) => j.check_id === check.id) : undefined;

  if (!check) {
    return (
      <Screen edges={['left', 'right']}>
        <Empty title="Check not found" body="It may have been deleted on another device." />
      </Screen>
    );
  }

  return (
    <Screen edges={['left', 'right']}>
      <Stack.Screen options={{ title: check.job_title }} />
      <Text style={s.meta}>
        {check.cv_title}, checked {formatDate(check.created_at)}
      </Text>
      <Review
        result={check.result}
        footer={
          <>
            <PrimaryButton
              label={tracked ? 'Open in job tracker' : 'Track this job'}
              onPress={() => trackJob(check, saveJob, tracked?.id)}
            />
            <SecondaryButton label="Share this review" onPress={() => shareCheck(check)} />
          </>
        }
      />
      <AiPanel check={check} />

      <Sheet>
        <SheetTitle right={<TextButton small label={showJob ? 'Hide' : 'Show'} onPress={() => setShowJob(!showJob)} />}>
          Job post
        </SheetTitle>
        {showJob ? (
          <Text style={s.post} selectable>
            {check.job_text}
          </Text>
        ) : null}
      </Sheet>

      <View style={{ alignItems: 'flex-start', marginTop: 4 }}>
        <TextButton
          danger
          label="Delete this check"
          onPress={async () => {
            if (await confirm('Delete this check?', 'This removes it from History on all your devices.', 'Delete')) {
              remove('checks', check.id);
              router.back();
            }
          }}
        />
      </View>
    </Screen>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    meta: { fontFamily: F.medium, fontSize: 14, color: c.pencil, marginBottom: 14 },
    post: { fontFamily: F.regular, fontSize: 15, lineHeight: 22, color: c.ink, marginTop: 12 },
  });
