
import React, {useEffect, useState} from 'react';

import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';

import {getActivityLogs} from '../services/activityLogs';
import type {ActivityLog} from '../services/activityLogs';

import useAutoSync from '../hooks/useAutoSync';

type Filter =
  | 'all'
  | 'students'
  | 'login'
  | 'users'
  | 'files';

const filters: {value: Filter; label: string}[] = [
  {value: 'all', label: 'All'},
  {value: 'students', label: 'Students'},
  {value: 'login', label: 'Login'},
  {value: 'users', label: 'Users'},
  {value: 'files', label: 'Files'},
];

const isUserEvent = (action: string) =>
  action.startsWith('USER_') ||
  action === 'ROLE_CHANGED' ||
  action === 'PASSWORD_RESET';

const getColor = (action: string) => {
  if (
    action.includes('DELETED') ||
    action.includes('DEACTIVATED')
  ) {
    return '#dc2626';
  }

  if (
    action.includes('CREATED') ||
    action === 'USER_ACTIVATED'
  ) {
    return '#059669';
  }

  if (action === 'FILE_UPLOADED') {
    return '#7c3aed';
  }

  if (
    action === 'ROLE_CHANGED' ||
    action === 'PASSWORD_RESET'
  ) {
    return '#d97706';
  }

  return '#2563eb';
};

export default function ActivityLogScreen() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');

  const fetchLogs = async (silent = false) => {
    if (!silent) {
      setLoading(true);
    }

    try {
      const data = await getActivityLogs();

      setLogs(data);
      setError('');
      setLastUpdated(
        new Date().toLocaleTimeString(),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load activity logs',
      );
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  const refresh = useAutoSync(
    fetchLogs,
    !loading,
    5000,
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  const studentCount = logs.filter(item =>
    item.action.startsWith('STUDENT_'),
  ).length;

  const userCount = logs.filter(item =>
    isUserEvent(item.action),
  ).length;

  const fileCount = logs.filter(item =>
    item.action.startsWith('FILE_'),
  ).length;

  const query = search.trim().toLowerCase();

  const filteredLogs = logs.filter(item => {
    const searchableText = [
      item.actor,
      item.action,
      item.action.replace(/_/g, ' '),
      item.target,
      item.description,
    ].join(' ').toLowerCase();

    let matchesFilter = true;

    if (filter === 'students') {
      matchesFilter =
        item.action.startsWith('STUDENT_');
    }

    if (filter === 'login') {
      matchesFilter =
        item.action.startsWith('LOGIN_');
    }

    if (filter === 'users') {
      matchesFilter = isUserEvent(item.action);
    }

    if (filter === 'files') {
      matchesFilter =
        item.action.startsWith('FILE_');
    }

    return (
      matchesFilter &&
      searchableText.includes(query)
    );
  });

  const renderStat = (
    label: string,
    value: number,
    color: string,
  ) => (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>
        {label}
      </Text>

      <Text style={[styles.statValue, {color}]}>
        {value}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={loading ? [] : filteredLogs}
        keyExtractor={item => String(item.id)}
        keyboardShouldPersistTaps="handled"

        ListHeaderComponent={
          <View>
            <Text style={styles.heading}>
              Activity Logs
            </Text>

            <Text style={styles.subtitle}>
              Monitor the latest 200 system activities
            </Text>

            <View style={styles.statsRow}>
              {renderStat(
                'Recent Logs',
                logs.length,
                '#2563eb',
              )}

              {renderStat(
                'Student Events',
                studentCount,
                '#059669',
              )}
            </View>

            <View style={styles.statsRow}>
              {renderStat(
                'Account Events',
                userCount,
                '#d97706',
              )}

              {renderStat(
                'File Events',
                fileCount,
                '#7c3aed',
              )}
            </View>

            <TextInput
              style={styles.input}
              placeholder="Search activity..."
              placeholderTextColor="#94a3b8"
              value={search}
              onChangeText={setSearch}
            />

            <View style={styles.filters}>
              {filters.map(item => (
                <Pressable
                  key={item.value}
                  style={[
                    styles.filterButton,
                    filter === item.value &&
                      styles.activeFilter,
                  ]}
                  onPress={() =>
                    setFilter(item.value)
                  }>

                  <Text
                    style={[
                      styles.filterText,
                      filter === item.value &&
                        styles.whiteText,
                    ]}>
                    {item.label}
                  </Text>

                </Pressable>
              ))}
            </View>

            <Pressable
              style={[
                styles.refreshButton,
                loading && styles.disabled,
              ]}
              disabled={loading}
              onPress={() => refresh()}>

              <Text style={styles.whiteText}>
                {loading
                  ? 'Loading...'
                  : 'Refresh Logs'}
              </Text>

            </Pressable>

            {!!lastUpdated && (
              <Text style={styles.syncText}>
                Last updated: {lastUpdated}
                {error ? ' (may be outdated)' : ''}
              </Text>
            )}

            {!!error && (
              <Text style={styles.error}>
                {error}
              </Text>
            )}

            <Text style={styles.resultCount}>
              Showing {filteredLogs.length} records
            </Text>
          </View>
        }

        ListEmptyComponent={
          loading ? (
            <ActivityIndicator
              size="large"
              color="#2563eb"
            />
          ) : (
            <Text style={styles.empty}>
              {error
                ? 'Unable to load records'
                : 'No matching activity logs'}
            </Text>
          )
        }

        renderItem={({item}) => (
          <View style={styles.logCard}>

            <Text
              style={[
                styles.action,
                {color: getColor(item.action)},
              ]}>
              {item.action.replace(/_/g, ' ')}
            </Text>

            <Text style={styles.actor}>
              Performed by: {item.actor}
            </Text>

            <Text style={styles.detail}>
              Target: {item.target}
            </Text>

            {!!item.description && (
              <Text style={styles.detail}>
                {item.description}
              </Text>
            )}

            <Text style={styles.date}>
              {new Date(
                item.created_at,
              ).toLocaleString()}
            </Text>

          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eff4fa',
    padding: 16,
  },
  heading: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  subtitle: {
    color: '#64748b',
    marginVertical: 10,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  statLabel: {
    color: '#64748b',
    fontSize: 13,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 6,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 12,
    color: '#1e293b',
    marginBottom: 12,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  filterButton: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  activeFilter: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  filterText: {
    color: '#334155',
    fontWeight: '600',
  },
  whiteText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  refreshButton: {
    backgroundColor: '#2563eb',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  disabled: {
    opacity: 0.6,
  },
  syncText: {
    color: '#64748b',
    fontSize: 12,
    marginBottom: 10,
  },
  resultCount: {
    color: '#475569',
    marginBottom: 12,
  },
  logCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 10,
  },
  action: {
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  actor: {
    color: '#334155',
    fontWeight: '600',
    marginBottom: 6,
  },
  detail: {
    color: '#64748b',
    fontSize: 13,
    marginBottom: 4,
  },
  date: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 8,
  },
  error: {
    color: '#dc2626',
    backgroundColor: '#fee2e2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  empty: {
    color: '#64748b',
    textAlign: 'center',
    padding: 20,
  },
});
