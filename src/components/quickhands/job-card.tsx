import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/quickhands/icon';
import { Brand, Spacing } from '@/constants/theme';
import { formatPrice, formatWhen, getCategory, type Job, type JobStatus } from '@/lib/jobs';

const statusText: Record<JobStatus, string> = {
  posted: 'Open',
  accepted: 'Worker accepted',
  awaiting_payment: 'Waiting for payment',
  held: 'Payment secured',
  in_progress: 'Work in progress',
  work_done: 'Work done, waiting for you to confirm',
  confirmed: 'Work confirmed',
  released: 'Worker paid (test payout)',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
};

// Stages the worker sees in different words
const workerText: Partial<Record<JobStatus, string>> = {
  held: 'Payment secured, you can start',
  work_done: 'Waiting for employer to confirm',
};

const steps: JobStatus[] = [
  'posted',
  'accepted',
  'awaiting_payment',
  'held',
  'in_progress',
  'work_done',
  'confirmed',
  'released',
];

type Props = {
  job: Job;
  /** Adds the job's stage, for jobs the user is already part of. */
  showProgress?: boolean;
  /** The person looking is the job's worker. */
  forWorker?: boolean;
  /** Short line about what is happening with the job. */
  note?: string;
};

export function JobCard({ job, showProgress, forWorker, note }: Props) {
  const icon = getCategory(job)?.icon ?? 'tools';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${job.title}, ${formatPrice(job.price_pesewas)}, ${job.area}`}
      onPress={() => router.push({ pathname: '/job/[id]', params: { id: job.id } })}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.row}>
        <View style={styles.badge}>
          <Icon name={icon} size={22} />
        </View>
        <View style={styles.main}>
          <Text style={styles.title}>{job.title}</Text>
          <Detail icon="place" text={job.area} />
          <Detail icon="time" text={formatWhen(job.scheduled_for)} />
        </View>
        <Text style={styles.price}>{formatPrice(job.price_pesewas)}</Text>
      </View>

      {showProgress && <JobProgress job={job} forWorker={forWorker} />}
      {note && <Text style={styles.detail}>{note}</Text>}
    </Pressable>
  );
}

/** The job's stage in words, with a bar. Cancelled and refunded jobs have no bar. */
export function JobProgress({ job, forWorker }: { job: Job; forWorker?: boolean }) {
  const { status } = job;
  const paidText = `Payment released: ${formatPrice(job.price_pesewas)} (test payout)`;
  const forWorkerText = status === 'released' ? paidText : workerText[status];
  const done = steps.indexOf(status) + 1;
  return (
    <View style={styles.progress}>
      <Text style={styles.status}>
        {(forWorker && forWorkerText) || statusText[status]}
      </Text>
      {done > 0 && (
        <View accessibilityLabel={`Step ${done} of ${steps.length}`} style={styles.steps}>
          {steps.map((step, i) => (
            <View key={step} style={[styles.step, i < done && styles.stepDone]} />
          ))}
        </View>
      )}
    </View>
  );
}

function Detail({ icon, text }: { icon: 'place' | 'time'; text: string }) {
  return (
    <View style={styles.detailRow}>
      <Icon name={icon} size={16} color={Brand.muted} />
      <Text style={[styles.detail, styles.shrink]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.three,
    gap: 14,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Brand.line,
    backgroundColor: Brand.white,
  },
  pressed: { backgroundColor: Brand.wash },
  row: { flexDirection: 'row', gap: 12 },
  badge: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.sky,
  },
  main: { flex: 1, gap: 4 },
  title: { fontSize: 16, lineHeight: 21, fontWeight: '700', color: Brand.ink },
  price: { fontSize: 16, lineHeight: 21, fontWeight: '800', color: Brand.ink },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  detail: { fontSize: 14, lineHeight: 19, color: Brand.muted },
  shrink: { flexShrink: 1 },
  progress: { gap: 8 },
  status: { fontSize: 14, fontWeight: '700', color: Brand.deep },
  steps: { flexDirection: 'row', gap: 4 },
  step: { flex: 1, height: 6, borderRadius: 3, backgroundColor: Brand.sky },
  stepDone: { backgroundColor: Brand.blue },
});
