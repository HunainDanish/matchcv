import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { Field, PrimaryButton, Screen, TextButton } from '@/components/ui';
import { supabase } from '@/data/supabase';
import { F, useStyles, type Palette } from '@/theme';

export default function SignIn() {
  const s = useStyles(makeStyles);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!supabase) {
    return (
      <Screen edges={['left', 'right', 'bottom']}>
        <Text style={s.body}>Sign-in isn’t set up in this build.</Text>
      </Screen>
    );
  }

  const sb = supabase;

  const sendCode = async () => {
    const e = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return setError('Enter a valid email address.');
    setBusy(true);
    setError(null);
    const { error: err } = await sb.auth.signInWithOtp({ email: e, options: { shouldCreateUser: true } });
    setBusy(false);
    if (err) return setError(err.message);
    setEmail(e);
    setSent(true);
  };

  const verify = async () => {
    const token = code.replace(/\s/g, '');
    if (!/^\d{6,10}$/.test(token)) return setError('Enter the code from the email.');
    setBusy(true);
    setError(null);
    const { error: err } = await sb.auth.verifyOtp({ email, token, type: 'email' });
    setBusy(false);
    if (err) return setError(err.message.includes('expired') ? 'That code has expired. Send a new one.' : err.message);
    router.back();
  };

  return (
    <Screen edges={['left', 'right', 'bottom']}>
      <Text style={s.heading}>{sent ? 'Check your email' : 'Sign in or create an account'}</Text>
      <Text style={[s.body, { marginBottom: 20 }]}>
        {sent
          ? `We sent a code to ${email}. Enter it here. It works for 1 hour.`
          : 'Enter your email and we will send you a sign-in code. No password needed.'}
      </Text>

      {!sent ? (
        <>
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            onSubmitEditing={sendCode}
          />
          {error ? <Text style={s.error}>{error}</Text> : null}
          <PrimaryButton label={busy ? 'Sending…' : 'Email me a code'} onPress={sendCode} busy={busy} />
        </>
      ) : (
        <>
          <Field
            label="Code"
            value={code}
            onChangeText={setCode}
            placeholder="123456"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            maxLength={10}
            onSubmitEditing={verify}
            style={s.code}
          />
          {error ? <Text style={s.error}>{error}</Text> : null}
          <PrimaryButton label={busy ? 'Signing in…' : 'Sign in'} onPress={verify} busy={busy} />
          <View style={s.again}>
            <TextButton
              small
              label="Use a different email"
              onPress={() => {
                setSent(false);
                setCode('');
                setError(null);
              }}
            />
            <TextButton small label="Send a new code" onPress={sendCode} />
          </View>
        </>
      )}
      <Text style={s.small}>
        Signing in syncs your CVs, checks and jobs to your account. What’s already on this device is added to it.
      </Text>
    </Screen>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    heading: { fontFamily: F.black, fontSize: 26, lineHeight: 32, color: c.ink, letterSpacing: -0.6, marginTop: 8, marginBottom: 8 },
    body: { fontFamily: F.regular, fontSize: 16, lineHeight: 24, color: c.ink },
    error: { fontFamily: F.medium, fontSize: 15, lineHeight: 21, color: c.pen, marginBottom: 12 },
    code: { fontFamily: F.heavy, fontSize: 24, letterSpacing: 6 },
    again: { flexDirection: 'row', gap: 20, marginTop: 18 },
    small: { fontFamily: F.regular, fontSize: 13, lineHeight: 19, color: c.pencil, marginTop: 28 },
  });
