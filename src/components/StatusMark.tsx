import { StyleSheet, Text, View } from 'react-native';

import { JOB_STATUSES, type JobStatus } from '@/data/types';
import { F, useStyles, type Palette } from '@/theme';

/**
 * A job's status, marked the way you'd mark a list on paper:
 * offer highlighted, interview underlined in pen, rejected struck through.
 */
export function StatusMark({ status }: { status: JobStatus }) {
  const s = useStyles(makeStyles);
  const label = JOB_STATUSES.find((x) => x.key === status)?.label ?? status;
  return (
    <View style={[s.wrap, status === 'offer' && s.offer]}>
      <Text
        style={[
          s.text,
          status === 'offer' && s.offerText,
          status === 'rejected' && s.rejected,
          (status === 'saved' || status === 'applied') && s.quiet,
        ]}
      >
        {label}
      </Text>
      {status === 'interview' ? <View style={s.penLine} /> : null}
    </View>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    wrap: { alignSelf: 'flex-start', paddingHorizontal: 3 },
    offer: { backgroundColor: c.highlight, borderRadius: 2, transform: [{ rotate: '-0.8deg' }] },
    text: { fontFamily: F.semibold, fontSize: 14, color: c.ink },
    offerText: { color: c.onHighlight },
    quiet: { fontFamily: F.medium, color: c.soft },
    rejected: { color: c.pencil, textDecorationLine: 'line-through', textDecorationColor: c.pen },
    penLine: { height: 2.5, backgroundColor: c.pen, borderRadius: 2, marginHorizontal: -2, transform: [{ rotate: '-1deg' }] },
  });
