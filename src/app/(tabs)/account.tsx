import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import { Choice, PrimaryButton, Rule, Screen, SecondaryButton, Sheet, SheetTitle, TextButton } from '@/components/ui';
import { confirm } from '@/components/confirm';
import { useStore } from '@/data/store';
import { supabase } from '@/data/supabase';
import { F, useStyles, useTheme, type Palette, type ThemePref } from '@/theme';

const PRIVACY_URL = 'https://matchcv-tawny-omega.vercel.app/privacy';

const SYNC_LABEL = {
  off: '',
  'signed-out': '',
  syncing: 'Syncing…',
  synced: 'Everything is synced.',
  error: 'Couldn’t sync.',
} as const;

export default function AccountScreen() {
  const s = useStyles(makeStyles);
  const { pref, setPref } = useTheme();
  const { session, sync, syncError, syncNow, signOut, deleteAccount, db } = useStore();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  return (
    <Screen title="Account">
      <Sheet>
        <SheetTitle>Sync and AI</SheetTitle>
        {!supabase ? (
          <Text style={[s.body, s.muted, { marginTop: 8 }]}>
            Online sync isn’t set up in this build. Everything is saved on this device.
          </Text>
        ) : !session ? (
          <>
            <Text style={[s.body, { marginTop: 8 }]}>
              Sign in to keep your CVs, checks and jobs on every device, and to use AI review and PDF upload. No
              password: we email you a code.
            </Text>
            <View style={{ marginTop: 16 }}>
              <PrimaryButton label="Sign in with email" onPress={() => router.push('/sign-in')} />
            </View>
          </>
        ) : (
          <>
            <Text style={[s.body, { marginTop: 8 }]}>
              Signed in as <Text style={s.strong}>{session.user.email}</Text>
            </Text>
            <Text style={[s.small, sync === 'error' && s.errorText]}>
              {SYNC_LABEL[sync]}
              {sync === 'error' && syncError ? ` ${syncError}` : ''}
            </Text>
            <View style={s.row}>
              <SecondaryButton label="Sync now" onPress={syncNow} style={{ flex: 1 }} />
              <SecondaryButton
                label="Sign out"
                style={{ flex: 1 }}
                onPress={async () => {
                  if (await confirm('Sign out?', 'Your data stays on this device and in your account.', 'Sign out'))
                    signOut();
                }}
              />
            </View>
            <View style={s.danger}>
              <TextButton
                label="Delete my account"
                danger
                onPress={async () => {
                  setDeleteError(null);
                  const ok = await confirm(
                    'Delete your account?',
                    'This permanently deletes your account and every CV, check and job saved in it, online and on this device. It can’t be undone.',
                    'Delete account',
                  );
                  if (!ok) return;
                  try {
                    await deleteAccount();
                  } catch (e) {
                    setDeleteError(e instanceof Error ? e.message : String(e));
                  }
                }}
              />
              {deleteError ? <Text style={[s.small, s.errorText]}>{deleteError}</Text> : null}
            </View>
          </>
        )}
      </Sheet>

      <Sheet>
        <SheetTitle>Appearance</SheetTitle>
        <View style={{ marginTop: 12 }}>
          <Choice<ThemePref>
            options={[
              { key: 'system', label: 'Match phone' },
              { key: 'light', label: 'Light' },
              { key: 'dark', label: 'Dark' },
            ]}
            value={pref}
            onChange={setPref}
          />
        </View>
      </Sheet>

      <Sheet>
        <SheetTitle>On this device</SheetTitle>
        <Text style={[s.body, { marginTop: 8 }]}>
          {db.cvs.length} {db.cvs.length === 1 ? 'CV' : 'CVs'}, {db.checks.length}{' '}
          {db.checks.length === 1 ? 'check' : 'checks'}, {db.jobs.length} {db.jobs.length === 1 ? 'job' : 'jobs'}
        </Text>
        <Rule />
        <View style={s.links}>
          <TextButton label="Privacy policy" onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL)} />
          <TextButton label="Show the intro again" onPress={() => router.push('/onboarding')} />
        </View>
        <Text style={s.small}>MatchCV {Constants.expoConfig?.version ?? ''}</Text>
      </Sheet>
    </Screen>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    body: { fontFamily: F.regular, fontSize: 16, lineHeight: 24, color: c.ink },
    strong: { fontFamily: F.semibold },
    muted: { color: c.pencil },
    small: { fontFamily: F.regular, fontSize: 13, lineHeight: 19, color: c.pencil, marginTop: 8 },
    errorText: { color: c.pen },
    row: { flexDirection: 'row', gap: 10, marginTop: 14 },
    links: { gap: 14, alignItems: 'flex-start' },
    danger: { marginTop: 18, alignItems: 'flex-start' },
  });
