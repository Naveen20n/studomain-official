
import React, {useEffect, useState} from 'react';
import useAutoSync from '../hooks/useAutoSync';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

import {getStudents} from '../services/api';
import {getUsers} from '../services/users';
import type {UserProfile} from '../services/auth';

import {
  hasPermission,
  getRoleLabel,
  getRoleColor,
} from '../utils/permissions';

import type {Permission} from '../utils/permissions';

type Props = {
  user: UserProfile;
  onLogout: () => void;
  onNavigate: (page: 'students' | 'users') => void;
};

type Stats = {
  students: number;
  users: number;
  active: number;
  inactive: number;
  admins: number;
  staff: number;
};

const initialStats: Stats = {
  students: 0,
  users: 0,
  active: 0,
  inactive: 0,
  admins: 0,
  staff: 0,
};

const permissionList: {
  label: string;
  permission: Permission;
}[] = [
  {label: 'View Students', permission: 'view_students'},
  {label: 'Add Students', permission: 'add_students'},
  {label: 'Edit Students', permission: 'edit_students'},
  {label: 'Delete Students', permission: 'delete_students'},
  {label: 'Manage Users', permission: 'view_users'},
  {label: 'Assign Roles', permission: 'assign_roles'},
  {label: 'Change User Status', permission: 'change_user_status'},
  {label: 'Reset Passwords', permission: 'reset_password'},
];

export default function DashboardScreen({
  user,
  onLogout,
  onNavigate,
}: Props) {
  const [stats, setStats] = useState<Stats>(initialStats);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState('');

  const canManageUsers = hasPermission(
    user.role,
    'view_users',
  );

  
  const fetchDashboard = async (
    silent: boolean = false,
  ) => {
    if (!silent) {
      setLoading(true);
    }

    try {
      const students = await getStudents();

      const nextStats: Stats = {
        ...initialStats,
        students: students.length,
      };

      if (canManageUsers) {
        const users = await getUsers();

        nextStats.users = users.length;

        nextStats.active = users.filter(
          item => item.is_active,
        ).length;

        nextStats.inactive =
          users.length - nextStats.active;

        nextStats.admins = users.filter(
          item =>
            item.role === 'admin' ||
            item.role === 'super_admin',
        ).length;

        nextStats.staff = users.filter(
          item => item.role === 'staff',
        ).length;
      }

      setStats(nextStats);
      setError('');

      setLastUpdated(
        new Date().toLocaleTimeString(),
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load dashboard',
      );
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  const loadDashboard = useAutoSync(
    fetchDashboard,
    !loading,
    5000,
  );

useEffect(() => {
  loadDashboard();
}, [loadDashboard, user.id, user.role]);


  const renderStat = (
    label: string,
    value: string | number,
    color: string,
  ) => (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>

      <Text style={[styles.statValue, {color}]}>
        {value}
      </Text>
    </View>
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}>

      <Text style={styles.heading}>
        {getRoleLabel(user.role)} Dashboard
      </Text>

      <Text style={styles.subtitle}>
        Welcome back, {user.username}
      </Text>

      {/* Profile */}

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user.username.charAt(0).toUpperCase()}
          </Text>
        </View>

        <View style={styles.profileInfo}>
          <Text style={styles.username}>
            {user.username}
          </Text>

          <Text
            style={[
              styles.role,
              {color: getRoleColor(user.role)},
            ]}>
            {getRoleLabel(user.role)}
          </Text>

          <Text style={styles.detail}>
            {user.email || 'No email provided'}
          </Text>
        </View>
      </View>

      {/* Dashboard controls */}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          Overview
        </Text>

        <Pressable
          disabled={loading}
          style={styles.refreshButton}
          onPress={() => loadDashboard()}
        >
          <Text style={styles.buttonText}>
            {loading ? 'Loading...' : 'Refresh'}
          </Text>
        </Pressable>
      </View>

      {!!error && (
        <Text style={styles.error}>{error}</Text>
      )}

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#2563eb"
          style={styles.loader}
        />
      ) : (
        <>
          <View style={styles.statsRow}>
            {renderStat(
              'Total Students',
              stats.students,
              '#2563eb',
            )}

            {renderStat(
              'Account Role',
              getRoleLabel(user.role),
              getRoleColor(user.role),
            )}
          </View>

          {canManageUsers && (
            <>
              <View style={styles.statsRow}>
                {renderStat(
                  'Total Users',
                  stats.users,
                  '#2563eb',
                )}

                {renderStat(
                  'Active Users',
                  stats.active,
                  '#059669',
                )}
              </View>

              <View style={styles.statsRow}>
                {renderStat(
                  'Inactive Users',
                  stats.inactive,
                  '#dc2626',
                )}

                {renderStat(
                  'Administrators',
                  stats.admins,
                  '#7c3aed',
                )}
              </View>

              <View style={styles.statsRow}>
                {renderStat(
                  'Staff Accounts',
                  stats.staff,
                  '#059669',
                )}
              </View>
            </>
          )}

          {!!lastUpdated && (
            <Text style={styles.updated}>
              Last updated: {lastUpdated}
              {!!error && ' (may be outdated)'}
            </Text>
          )}
        </>
      )}

      {/* Quick actions */}

      <Text style={styles.sectionTitle}>
        Quick Actions
      </Text>

      {hasPermission(user.role, 'view_students') && (
        <Pressable
          style={styles.actionCard}
          onPress={() => onNavigate('students')}>
          <View style={styles.actionInfo}>
            <Text style={styles.actionTitle}>
              Manage Students
            </Text>

            <Text style={styles.detail}>
              View, add and update student records
            </Text>
          </View>

          <Text style={styles.arrow}>{'>'}</Text>
        </Pressable>
      )}

      {canManageUsers && (
        <Pressable
          style={styles.actionCard}
          onPress={() => onNavigate('users')}>
          <View style={styles.actionInfo}>
            <Text style={styles.actionTitle}>
              Manage Users
            </Text>

            <Text style={styles.detail}>
              Manage accounts, roles and passwords
            </Text>
          </View>

          <Text style={styles.arrow}>{'>'}</Text>
        </Pressable>
      )}

      {/* Permissions */}

      <Text style={styles.sectionTitle}>
        Your Permissions
      </Text>

      <View style={styles.permissionCard}>
        {permissionList.map(item => {
          const allowed = hasPermission(
            user.role,
            item.permission,
          );

          return (
            <View
              key={item.permission}
              style={styles.permissionRow}>

              <Text style={styles.permissionLabel}>
                {item.label}
              </Text>

              <Text
                style={{
                  color: allowed
                    ? '#059669'
                    : '#dc2626',
                  fontWeight: '600',
                }}>
                {allowed ? 'Allowed' : 'Restricted'}
              </Text>
            </View>
          );
        })}
      </View>

      <Pressable
        style={styles.logoutButton}
        onPress={onLogout}>
        <Text style={styles.buttonText}>
          Logout
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#eff4fa',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  heading: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  subtitle: {
    color: '#64748b',
    fontSize: 15,
    marginTop: 5,
    marginBottom: 18,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  avatarText: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#2563eb',
  },
  profileInfo: {
    flex: 1,
  },
  username: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  role: {
    fontSize: 14,
    fontWeight: '600',
    marginVertical: 4,
  },
  detail: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#1e293b',
    marginVertical: 12,
  },
  refreshButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: '600',
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
  },
  statLabel: {
    fontSize: 13,
    color: '#64748b',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 8,
  },
  updated: {
    color: '#64748b',
    fontSize: 12,
    marginBottom: 12,
  },
  actionCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionInfo: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2563eb',
  },
  arrow: {
    fontSize: 22,
    color: '#64748b',
  },
  permissionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
  },
  permissionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  permissionLabel: {
    color: '#334155',
    fontSize: 14,
    flex: 1,
  },
  logoutButton: {
    backgroundColor: '#dc2626',
    padding: 14,
    borderRadius: 8,
    marginTop: 22,
  },
  loader: {
    marginVertical: 20,
  },
  error: {
    color: '#b91c1c',
    backgroundColor: '#fee2e2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
});
