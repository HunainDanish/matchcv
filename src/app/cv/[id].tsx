import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Stack, router, useLocalSearchParams } from 'expo-router';

import { fileTitle, pickCvFile } from '@/ai/api';
import { confirm } from '@/components/confirm';
import { Field, PrimaryButton, Screen, SecondaryButton, TextButton } from '@/components/ui';
import { useStore } from '@/data/store';
import { F, useStyles, useTheme, type Palette } from '@/theme';

export default function CvEditor() {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { db, saveCv, remove } = useStore();
  const existing = id !== 'new' ? db.cvs.find((x) => x.id === id) : undefined;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [text, setText] = useState(existing?.text ?? '');
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const words = (text.match(/\S+/g) ?? []).length;
  const dirty = !existing || existing.title !== title || existing.text !== text;

  const save = () => {
    if (!title.trim()) return setError('Give this CV a name, like "Frontend developer CV".');
    if (words < 30) return setError('Add the full text of your CV (at least 30 words).');
    const cv = saveCv({ id: existing?.id, title: title.trim(), text });
    setError(null);
    if (!existing) router.replace(`/cv/${cv.id}`);
  };

  const upload = async () => {
    setError(null);
    setUploading(true);
    try {
      const file = await pickCvFile();
      if (file) {
        setText(file.text);
        if (!title.trim()) setTitle(fileTitle(file.name));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setUploading(false);
    }
  };

  return (
    <Screen edges={['left', 'right']}>
      <Stack.Screen options={{ title: existing ? 'Edit CV' : 'New CV' }} />
      <Field label="Name" value={title} onChangeText={setTitle} placeholder="e.g. Frontend developer CV" />

      <View style={s.textHead}>
        <Text style={s.label}>CV text</Text>
        <View style={s.actions}>
          <TextButton small label="Upload file" onPress={upload} />
          <TextButton
            small
            label="Paste"
            onPress={async () => {
              const t = await Clipboard.getStringAsync();
              if (t) setText(t);
            }}
          />
        </View>
      </View>
      {uploading ? (
        <View style={s.uploading}>
          <ActivityIndicator color={c.ink} />
          <Text style={s.meta}>Reading your file…</Text>
        </View>
      ) : (
        <Field multiline value={text} onChangeText={setText} placeholder="Paste your CV, or upload a PDF or Word file" style={{ minHeight: 280, maxHeight: 520 }} />
      )}
      <Text style={s.meta}>{words} words</Text>

      {error ? <Text style={s.error}>{error}</Text> : null}

      <View style={{ gap: 10, marginTop: 16 }}>
        <PrimaryButton label={existing ? (dirty ? 'Save changes' : 'Saved') : 'Save CV'} onPress={save} disabled={!dirty} />
        {existing ? (
          <SecondaryButton
            label="Check against a job"
            onPress={() => router.navigate({ pathname: '/', params: { cvId: existing.id } })}
          />
        ) : null}
      </View>

      {existing ? (
        <View style={{ alignItems: 'flex-start', marginTop: 24 }}>
          <TextButton
            danger
            label="Delete this CV"
            onPress={async () => {
              if (await confirm('Delete this CV?', 'Past checks made with it stay in History.', 'Delete')) {
                remove('cvs', existing.id);
                router.back();
              }
            }}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    textHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 },
    label: { fontFamily: F.semibold, fontSize: 14, color: c.ink },
    actions: { flexDirection: 'row', gap: 18 },
    meta: { fontFamily: F.regular, fontSize: 13, color: c.pencil, marginTop: -6 },
    uploading: { minHeight: 280, alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 14 },
    error: { fontFamily: F.medium, fontSize: 15, lineHeight: 21, color: c.pen, marginTop: 12 },
  });
