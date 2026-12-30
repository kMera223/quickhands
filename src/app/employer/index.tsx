import { router } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/quickhands/icon';
import { JobCard } from '@/components/quickhands/job-card';
import { ErrorText, LoadStatus, Muted } from '@/components/quickhands/message';
import { Screen, SectionTitle } from '@/components/quickhands/screen';
import { Brand, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { categories, getMyPostedJobs } from '@/lib/jobs';
import { useProfile } from '@/lib/session';

export default function EmployerHome() {
  const profile = useProfile();
  const id = profile?.id;
  const {
    data: jobs,
    error,
    reload,
  } = useLoad(
    useCallback(async () => (id ? getMyPostedJobs(id) : []), [id]),
    id && `employer_id=eq.${id}`
  );

  return (
    <Screen title={`Hi, ${profile?.full_name?.split(' ')[0] || 'there'}`} onRefresh={reload}>
      <View style={styles.panel}>
        <Text style={styles.question}>What do you need help with?</Text>
        <View style={styles.row}>
          {categories.map((category) => (
            <Pressable
              key={category.name}
              accessibilityRole="button"
              accessibilityLabel={`Post a ${category.name.toLowerCase()} job`}
              onPress={() =>
                router.navigate({ pathname: '/employer/post', params: { category: category.name } })
              }
              style={({ pressed }) => [styles.category, pressed && styles.pressed]}>
              <Icon name={category.icon} size={30} color={Brand.deep} />
              <Text style={styles.categoryText}>{category.name}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <SectionTitle>My jobs</SectionTitle>
      {!jobs && <LoadStatus error={error} onRetry={reload} />}
      {jobs && <ErrorText>{error}</ErrorText>}
      {jobs?.length === 0 && <Muted>You haven’t posted a job yet. Tap + to post your first one.</Muted>}
      {jobs?.map((job) => {
        const count = job.applications.length;
        return (
          <JobCard
            key={job.id}
            job={job}
            showProgress
            note={
              job.status === 'posted'
                ? count === 0
                  ? 'No one has applied yet.'
                  : `${count} ${count === 1 ? 'worker has' : 'workers have'} applied.`
                : undefined
            }
          />
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  panel: { padding: Spacing.three, gap: 14, borderRadius: 22, backgroundColor: Brand.sky },
  question: { fontSize: 18, fontWeight: '700', color: Brand.ink },
  row: { flexDirection: 'row', gap: 10 },
  category: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: Brand.white,
  },
  pressed: { opacity: 0.6 },
  categoryText: { fontSize: 14, fontWeight: '600', color: Brand.ink },
});
