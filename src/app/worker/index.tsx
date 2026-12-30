import { router } from 'expo-router';
import { useCallback } from 'react';

import { Button } from '@/components/quickhands/button';
import { JobCard } from '@/components/quickhands/job-card';
import { ErrorText, LoadStatus, Muted } from '@/components/quickhands/message';
import { Screen, SectionTitle } from '@/components/quickhands/screen';
import { useLoad } from '@/hooks/use-load';
import { getMyApplications } from '@/lib/jobs';
import { useProfile } from '@/lib/session';

export default function WorkerHome() {
  const profile = useProfile();
  const id = profile?.id;
  const {
    data: jobs,
    error,
    reload,
  } = useLoad(
    useCallback(async () => (id ? getMyApplications(id) : []), [id]),
    id && `worker_id=eq.${id}`
  );

  const booked = jobs?.filter((job) => job.worker_id === id) ?? [];
  const others = jobs?.filter((job) => job.worker_id !== id) ?? [];

  return (
    <Screen title={`Hi, ${profile?.full_name?.split(' ')[0] || 'there'}`} onRefresh={reload}>
      {!jobs && <LoadStatus error={error} onRetry={reload} />}
      {jobs && <ErrorText>{error}</ErrorText>}
      {jobs?.length === 0 && <Muted>You haven’t applied for a job yet.</Muted>}

      {booked.length > 0 && <SectionTitle>My jobs</SectionTitle>}
      {booked.map((job) => (
        <JobCard key={job.id} job={job} showProgress forWorker />
      ))}

      {others.length > 0 && <SectionTitle>My applications</SectionTitle>}
      {others.map((job) => (
        <JobCard
          key={job.id}
          job={job}
          note={
            job.status === 'posted'
              ? 'Waiting for the employer to choose.'
              : job.worker_id
                ? 'Someone else was chosen.'
                : 'The employer cancelled this job.'
          }
        />
      ))}

      <Button label="Find jobs" variant="outline" onPress={() => router.navigate('/worker/search')} />
    </Screen>
  );
}
