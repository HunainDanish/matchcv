import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type ScrollViewInstance,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { F, useStyles, useTheme, type Palette } from '@/theme';

export function Screen({
  title,
  lede,
  right,
  children,
  scrollRef,
  edges = ['top', 'left', 'right'],
}: {
  title?: string;
  lede?: string;
  right?: ReactNode;
  children: ReactNode;
  scrollRef?: React.Ref<ScrollViewInstance>;
  edges?: ('top' | 'left' | 'right' | 'bottom')[];
}) {
  const s = useStyles(makeStyles);
  return (
    <SafeAreaView style={s.desk} edges={edges}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
          {title ? (
            <View style={s.header}>
              <View style={s.headerRow}>
                <Text style={s.title} accessibilityRole="header">
                  {title}
                </Text>
                {right}
              </View>
              {lede ? <Text style={s.lede}>{lede}</Text> : null}
            </View>
          ) : null}
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Sheet({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const s = useStyles(makeStyles);
  return <View style={[s.sheet, style]}>{children}</View>;
}

export function SheetTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  const s = useStyles(makeStyles);
  return (
    <View style={s.sheetHead}>
      <Text style={s.sheetTitle}>{children}</Text>
      {right ? <View style={s.sheetActions}>{right}</View> : null}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
  busy,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
}) {
  const s = useStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [s.primary, pressed && s.primaryPressed, (disabled || busy) && { opacity: 0.55 }]}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || busy), busy: !!busy }}
    >
      <Text style={s.primaryText}>{label}</Text>
    </Pressable>
  );
}

export function SecondaryButton({
  label,
  onPress,
  danger,
  style,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [s.secondary, danger && { borderColor: c.pen }, pressed && { opacity: 0.7 }, style]}
      accessibilityRole="button"
    >
      <Text style={[s.secondaryText, danger && { color: c.pen }]}>{label}</Text>
    </Pressable>
  );
}

export function TextButton({
  label,
  onPress,
  small,
  danger,
}: {
  label: string;
  onPress: () => void;
  small?: boolean;
  danger?: boolean;
}) {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      style={({ pressed }) => (pressed ? { opacity: 0.6 } : null)}
    >
      <Text style={[s.textButton, small && { fontSize: 15 }, danger && { color: c.pen }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  multiline,
  style,
  ...props
}: TextInputProps & { label?: string }) {
  const s = useStyles(makeStyles);
  const { c } = useTheme();
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={s.fieldLabel}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={c.pencil}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[s.field, multiline && s.fieldMulti, style]}
        accessibilityLabel={label ?? props.placeholder}
        {...props}
      />
    </View>
  );
}

export function Body({ children, muted, style }: { children: ReactNode; muted?: boolean; style?: object }) {
  const s = useStyles(makeStyles);
  return <Text style={[s.body, muted && s.muted, style]}>{children}</Text>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  const s = useStyles(makeStyles);
  return <Text style={s.sectionTitle}>{children}</Text>;
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  const s = useStyles(makeStyles);
  return (
    <Sheet style={{ paddingVertical: 28 }}>
      <Text style={s.emptyTitle}>{title}</Text>
      <Text style={[s.body, s.muted, { marginTop: 6 }]}>{body}</Text>
      {action ? <View style={{ marginTop: 18 }}>{action}</View> : null}
    </Sheet>
  );
}

/** Small score with a red-pen ring, for lists. */
export function ScoreBadge({ score, size = 52 }: { score: number; size?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ width: size, height: size * 0.78, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          position: 'absolute',
          width: size,
          height: size * 0.7,
          borderRadius: size / 2,
          borderWidth: 2,
          borderColor: c.pen,
          transform: [{ rotate: '-8deg' }],
        }}
      />
      <Text style={{ fontFamily: F.black, fontSize: size * 0.36, color: c.ink, letterSpacing: -0.5 }}>{score}</Text>
    </View>
  );
}

export function Choice<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const s = useStyles(makeStyles);
  return (
    <View style={s.choiceRow} accessibilityRole="radiogroup">
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
            style={[s.choice, on && s.choiceOn]}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
          >
            <Text style={[s.choiceText, on && s.choiceTextOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Rule() {
  const s = useStyles(makeStyles);
  return <View style={s.rule} />;
}

export function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export const makeStyles = (c: Palette) =>
  StyleSheet.create({
    desk: { flex: 1, backgroundColor: c.desk },
    content: { padding: 20, paddingBottom: 48, maxWidth: 640, width: '100%', alignSelf: 'center' },
    header: { marginTop: 8, marginBottom: 20 },
    headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    title: { fontFamily: F.black, fontSize: 32, lineHeight: 38, color: c.ink, letterSpacing: -1, flexShrink: 1 },
    lede: { fontFamily: F.regular, fontSize: 16, lineHeight: 24, color: c.ink, marginTop: 6, maxWidth: 520 },

    sheet: {
      backgroundColor: c.paper,
      borderRadius: 3,
      borderWidth: 1,
      borderColor: c.edge,
      padding: 18,
      marginBottom: 18,
      marginRight: 5,
      boxShadow: `5px 5px 0px 0px ${c.stack}`,
    },
    sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
    sheetTitle: { fontFamily: F.heavy, fontSize: 18, color: c.ink, letterSpacing: -0.2, flexShrink: 1 },
    sheetActions: { flexDirection: 'row', gap: 18 },

    primary: { backgroundColor: c.ink, borderRadius: 8, paddingVertical: 16, paddingHorizontal: 20, alignItems: 'center' },
    primaryPressed: { backgroundColor: c.inkPressed },
    primaryText: { fontFamily: F.semibold, fontSize: 17, color: c.onInk },
    secondary: {
      borderWidth: 1.5,
      borderColor: c.ink,
      borderRadius: 8,
      paddingVertical: 13,
      paddingHorizontal: 18,
      alignItems: 'center',
    },
    secondaryText: { fontFamily: F.semibold, fontSize: 16, color: c.ink },
    textButton: {
      fontFamily: F.semibold,
      fontSize: 16,
      color: c.ink,
      textDecorationLine: 'underline',
      textDecorationColor: c.edge,
    },

    fieldLabel: { fontFamily: F.semibold, fontSize: 14, color: c.ink, marginBottom: 6 },
    field: {
      borderWidth: 1,
      borderColor: c.edge,
      borderRadius: 6,
      paddingHorizontal: 12,
      paddingVertical: 11,
      fontFamily: F.regular,
      fontSize: 16,
      color: c.ink,
      backgroundColor: c.paper,
    },
    fieldMulti: { minHeight: 120, maxHeight: 320, lineHeight: 22, paddingTop: 11 },

    body: { fontFamily: F.regular, fontSize: 16, lineHeight: 24, color: c.ink },
    muted: { color: c.pencil },
    sectionTitle: { fontFamily: F.heavy, fontSize: 18, color: c.ink, letterSpacing: -0.2, marginBottom: 10 },
    emptyTitle: { fontFamily: F.heavy, fontSize: 20, color: c.ink, letterSpacing: -0.3 },

    choiceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    choice: { borderWidth: 1, borderColor: c.edge, borderRadius: 6, paddingVertical: 8, paddingHorizontal: 12 },
    choiceOn: { backgroundColor: c.ink, borderColor: c.ink },
    choiceText: { fontFamily: F.medium, fontSize: 15, color: c.ink },
    choiceTextOn: { color: c.onInk },

    rule: { height: 1, backgroundColor: c.rule, marginVertical: 14 },
  });
