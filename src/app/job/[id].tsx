import { useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, Text } from 'react-native';

import { BackHeader } from '@/components/quickhands/app-header';
import { EmployerActions } from '@/components/quickhands/employer-actions';
import { InfoList } from '@/components/quickhands/info-list';
import { JobProgress } from '@/components/quickhands/job-card';
import { ErrorText, LoadStatus, Muted } from '@/components/quickhands/message';
import { Screen, SectionTitle } from '@/components/quickhands/screen';
import { WorkerActions } from '@/components/quickhands/worker-actions';
import { Brand } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import {
  formatPrice,
  formatWhen,
  getApplicants,
  getCodeStatus,
  getJob,
  hasApplied,
} from '@/lib/jobs';
import { useProfile } from '@/lib/session';

/** One job. Employers see applicants and can cancel; workers can apply. */
export default function JobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const profile = useProfile();
  const userId = profile?.id;
  const isEmployer = profile?.role === 'employer';

  const { data, error, reload } = useLoad(
    useCallback(async () => {
      if (!userId) return null;
      const [job, applicants, applied] = await Promise.all([
        getJob(id),
        isEmployer ? getApplicants(id) : [],
        isEmployer ? false : hasApplied(id, userId),
      ]);
      const codeStatus = job?.status === 'confirmed' ? await getCodeStatus(id) : null;
      return job && { job, applicants, applied, codeStatus };
    }, [id, userId, isEmployer]),
    `id=eq.${id}`
  );

  if (!data) {
    return (
      <>
        <BackHeader />
        <Screen>
          {data === null ? (
            <Muted>This job isn’t available any more.</Muted>
          ) : (
            <LoadStatus error={error} onRetry={reload} />
          )}
        </Screen>
      </>
    );
  }

  const { job, applicants, applied, codeStatus } = data;
  const mine = job.employer_id === userId || job.worker_id === userId;

  return (
    <>
      <BackHeader />
      <Screen title={job.title} onRefresh={reload}>
        <ErrorText>{error}</ErrorText>
        <Text style={styles.price}>{formatPrice(job.price_pesewas)}</Text>
        {mine && <JobProgress status={job.status} forWorker={!isEmployer} />}
        {job.description && <Text style={styles.description}>{job.description}</Text>}
        <InfoList
          rows={[
            { icon: 'place', label: 'Area', value: job.area },
            { icon: 'time', label: 'When', value: formatWhen(job.scheduled_for) },
          ]}
        />

        {job.contact && (
          <>
            <SectionTitle>Contact at the job</SectionTitle>
            <InfoList
              rows={[
                { icon: 'person', label: 'Name', value: job.contact.name || 'Not given' },
                { icon: 'phone', label: 'Phone', value: job.contact.phone },
                { icon: 'home', label: 'Address', value: job.contact.address },
              ]}
            />
          </>
        )}

        {isEmployer ? (
          <EmployerActions
            job={job}
            applicants={applicants}
            codeStatus={codeStatus}
            onChanged={reload}
          />
        ) : (
          userId && (
            <WorkerActions
              job={job}
              applied={applied}
              codeStatus={codeStatus}
              workerId={userId}
              onChanged={reload}
            />
          )
        )}
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  price: { fontSize: 22, fontWeight: '800', color: Brand.deep, marginTop: -8 },
  description: { fontSize: 16, lineHeight: 24, color: Brand.ink },
});
