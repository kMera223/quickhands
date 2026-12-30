import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { JobCard } from '@/components/quickhands/job-card';
import { ErrorText, LoadStatus, Muted } from '@/components/quickhands/message';
import { Screen } from '@/components/quickhands/screen';
import { TextField } from '@/components/quickhands/text-field';
import { Brand, Spacing } from '@/constants/theme';
import { useLoad } from '@/hooks/use-load';
import { categories, getCategory, getMyApplications, getOpenJobs, type Category } from '@/lib/jobs';
import { useProfile } from '@/lib/session';

const filters: ('All' | Category)[] = ['All', ...categories.map((c) => c.name)];

export default function FindJobsScreen() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'All' | Category>('All');

  const id = useProfile()?.id;
  const { data, error, reload } = useLoad(
    useCallback(async () => {
      const [jobs, applications] = await Promise.all([getOpenJobs(), id ? getMyApplications(id) : []]);
      return { jobs, applied: new Set(applications.map((job) => job.id)) };
    }, [id])
  );

  const words = query.trim().toLowerCase();
  const results = data?.jobs.filter(
    (job) =>
      (filter === 'All' || getCategory(job)?.name === filter) &&
      `${job.title} ${job.area}`.toLowerCase().includes(words)
  );

  return (
    <Screen title="Find jobs" onRefresh={reload}>
      <TextField
        label="Search by job or area"
        placeholder="Madina"
        value={query}
        onChangeText={setQuery}
        returnKeyType="search"
      />
      <View style={styles.filters}>
        {filters.map((name) => {
          const selected = name === filter;
          return (
            <Pressable
              key={name}
              accessibilityRole="button"
              aria-selected={selected}
              onPress={() => setFilter(name)}
              style={[styles.chip, selected && styles.chipSelected]}>
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{name}</Text>
            </Pressable>
          );
        })}
      </View>
      {!data && <LoadStatus error={error} onRetry={reload} />}
      {data && <ErrorText>{error}</ErrorText>}
      {results?.map((job) => (
        <JobCard key={job.id} job={job} note={data?.applied.has(job.id) ? 'You’ve applied.' : undefined} />
      ))}
      {results?.length === 0 && (
        <Muted>
          {data?.jobs.length === 0
            ? 'There are no open jobs right now. Check again later.'
            : 'No jobs match. Try another area or choose All.'}
        </Muted>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: 22,
    backgroundColor: Brand.sky,
  },
  chipSelected: { backgroundColor: Brand.deep },
  chipText: { fontSize: 14, fontWeight: '600', color: Brand.ink },
  chipTextSelected: { color: Brand.white },
});
