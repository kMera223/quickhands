import { StyleSheet, Text, View } from 'react-native';

import { ConfirmButton } from '@/components/quickhands/confirm-button';
import { ConfirmWork } from '@/components/quickhands/confirm-work';
import { InfoList } from '@/components/quickhands/info-list';
import { Muted } from '@/components/quickhands/message';
import { PayButton } from '@/components/quickhands/pay-button';
import { SectionTitle } from '@/components/quickhands/screen';
import { Brand, Spacing } from '@/constants/theme';
import {
  acceptWorker,
  canCancel,
  cancelJob,
  canPay,
  type CodeStatus,
  type getApplicants,
  type Job,
} from '@/lib/jobs';

type Props = {
  job: Job;
  applicants: Awaited<ReturnType<typeof getApplicants>>;
  codeStatus: CodeStatus | null;
  onChanged: () => Promise<void>;
};

/** Employer's part of the job page: applicants, Accept, Pay, Cancel and Confirm work. */
export function EmployerActions({ job, applicants, codeStatus, onChanged }: Props) {
  const chosen = applicants.find((a) => a.worker_id === job.worker_id)?.profiles;

  return (
    <>
      {chosen && (
        <>
          <SectionTitle>Your worker</SectionTitle>
          <InfoList
            rows={[
              { icon: 'person', label: 'Name', value: chosen.full_name || 'No name' },
              { icon: 'phone', label: 'Phone', value: chosen.phone || 'Not given' },
            ]}
          />
        </>
      )}

      {job.status === 'posted' && (
        <>
          <SectionTitle>Applicants</SectionTitle>
          {applicants.length === 0 && <Muted>No one has applied yet. Pull down to check again.</Muted>}
          {applicants.map(({ worker_id, profiles }) => {
            const name = profiles.full_name || 'No name';
            return (
              <View key={worker_id} style={styles.card}>
                <View>
                  <Text style={styles.name}>{name}</Text>
                  {profiles.phone && <Text style={styles.phone}>{profiles.phone}</Text>}
                </View>
                <ConfirmButton
                  label={`Accept ${name}`}
                  question={`Accept ${name} for this job? They’ll see the contact’s phone and address, and the other applicants won’t get the job.`}
                  confirmLabel="Yes, accept"
                  backLabel="Not yet"
                  action={async () => {
                    await acceptWorker(job.id, worker_id);
                    await onChanged();
                  }}
                />
              </View>
            );
          })}
        </>
      )}

      {canPay(job.status) && <PayButton jobId={job.id} onChanged={onChanged} />}

      <ConfirmWork job={job} codeStatus={codeStatus} onChanged={onChanged} />

      {canCancel(job.status) && (
        <ConfirmButton
          label="Cancel job"
          variant="outline"
          question="Cancel this job? You can’t undo this."
          confirmLabel="Yes, cancel job"
          backLabel="Keep job"
          action={async () => {
            await cancelJob(job.id);
            await onChanged();
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: 12,
    padding: Spacing.three,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Brand.line,
  },
  name: { fontSize: 17, fontWeight: '700', color: Brand.ink },
  phone: { fontSize: 15, lineHeight: 22, color: Brand.muted },
});
