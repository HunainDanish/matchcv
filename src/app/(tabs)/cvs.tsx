import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';

import { Empty, PrimaryButton, Screen, TextButton, formatDate } from '@/components/ui';
import { useStore } from '@/data/store';
import { F, useStyles, useTheme, type Palette } from '@/theme';

export default function CvsScreen() {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  const { db } = useStore();

  return (
    <Screen
      title="My CVs"
      lede={db.cvs.length ? 'Keep a version of your CV for each kind of role, and pick one when you run a check.' : undefined}
      right={db.cvs.length ? <TextButton label="Add CV" onPress={() => router.push('/cv/new')} /> : undefined}
    >
      {db.cvs.length === 0 ? (
        <Empty
          title="No saved CVs"
          body="Save your CV once, from text or a PDF or Word file, and reuse it for every job you check."
          action={<PrimaryButton label="Add your CV" onPress={() => router.push('/cv/new')} />}
        />
      ) : (
        db.cvs.map((cv) => {
          const checks = db.checks.filter((x) => x.cv_id === cv.id);
          const best = checks.length ? Math.max(...checks.map((x) => x.score)) : null;
          const words = (cv.text.match(/\S+/g) ?? []).length;
          return (
            <Pressable
              key={cv.id}
              onPress={() => router.push(`/cv/${cv.id}`)}
              style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
            >
              <View style={s.fold} />
              <View style={{ flex: 1 }}>
                <Text style={s.title} numberOfLines={1}>
                  {cv.title}
                </Text>
                <Text style={s.preview} numberOfLines={2}>
                  {cv.text.replace(/\s+/g, ' ').trim()}
                </Text>
                <Text style={s.meta}>
                  {words} words, edited {formatDate(cv.updated_at)}
                  {checks.length
                    ? `. ${checks.length} ${checks.length === 1 ? 'check' : 'checks'}, best ${best}%`
                    : ''}
                </Text>
              </View>
              <Feather name="chevron-right" size={20} color={c.pencil} />
            </Pressable>
          );
        })
      )}
    </Screen>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      backgroundColor: c.paper,
      borderRadius: 3,
      borderWidth: 1,
      borderColor: c.edge,
      padding: 16,
      paddingLeft: 22,
      marginBottom: 14,
      marginRight: 5,
      boxShadow: `5px 5px 0px 0px ${c.stack}`,
      overflow: 'hidden',
    },
    // A highlighter stripe down the edge, like a tabbed folder.
    fold: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 6, backgroundColor: c.highlight },
    title: { fontFamily: F.heavy, fontSize: 17, color: c.ink },
    preview: { fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: c.soft, marginTop: 4 },
    meta: { fontFamily: F.regular, fontSize: 13, color: c.pencil, marginTop: 6 },
  });
