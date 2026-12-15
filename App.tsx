
import React, {useEffect, useState} from 'react';

import {
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import StudentScreen from './src/screens/StudentScreen';
import UserScreen from './src/screens/UserScreen';
import ActivityLogScreen from './src/screens/ActivityLogScreen';

import {getCurrentUserProfile} from './src/services/auth';

import type {UserProfile} from './src/services/auth';

import {
  setTokens,
  clearTokens,
  setSessionExpiredHandler,
  getSessionVersion,
} from './src/services/session';

import {
  hasPermission,
  getRoleLabel,
} from './src/utils/permissions';

import useAutoSync from './src/hooks/useAutoSync';

type Page =
  | 'dashboard'
  | 'students'
  | 'users'
  | 'logs';

type Session = {
  user: UserProfile;
};

type ConnectionStatus =
  | 'checking'
  | 'online'
  | 'offline';

export default function App() {
  const [session, setSession] =
    useState<Session | null>(null);

  const [page, setPage] =
    useState<Page>('dashboard');

  const [connection, setConnection] =
    useState<ConnectionStatus>('checking');

  const [lastSync, setLastSync] =
    useState('');

  const logout = () => {
    clearTokens();

    setSession(null);
    setPage('dashboard');
    setConnection('checking');
    setLastSync('');
  };

  useEffect(() => {
    setSessionExpiredHandler(() => {
      setSession(null);
      setPage('dashboard');
      setConnection('checking');
      setLastSync('');
    });

    return () => {
      setSessionExpiredHandler(null);
    };
  }, []);

  const syncProfile = async (
    silent = false,
  ) => {
    if (!session) {
      return;
    }

    const version = getSessionVersion();

    if (!silent) {
      setConnection('checking');
    }

    try {
      const profile =
        await getCurrentUserProfile();

      if (version !== getSessionVersion()) {
        return;
      }

      setSession(previous => {
        if (
          !previous ||
          previous.user.id !== profile.id
        ) {
          return previous;
        }

        return {user: profile};
      });

      setPage(previous => {
        if (
          previous === 'users' &&
          !hasPermission(
            profile.role,
            'view_users',
          )
        ) {
          return 'dashboard';
        }

        if (
          previous === 'students' &&
          !hasPermission(
            profile.role,
            'view_students',
          )
        ) {
          return 'dashboard';
        }

        if (
          previous === 'logs' &&
          !hasPermission(
            profile.role,
            'view_activity_logs',
          )
        ) {
          return 'dashboard';
        }

        return previous;
      });

      setConnection('online');

      setLastSync(
        new Date().toLocaleTimeString(),
      );
    } catch {
      if (version !== getSessionVersion()) {
        return;
      }

      setConnection('offline');
    }
  };

  const refreshProfile = useAutoSync(
    syncProfile,
    session !== null,
    5000,
  );

  const userId = session?.user.id;

  useEffect(() => {
    if (userId !== undefined) {
      refreshProfile();
    }
  }, [userId, refreshProfile]);

  if (session === null) {
    return (
      <LoginScreen
        onLogin={(user, tokens) => {
          setTokens(tokens);

          setSession({user});
          setPage('dashboard');
          setConnection('online');

          setLastSync(
            new Date().toLocaleTimeString(),
          );
        }}
      />
    );
  }

  const {user} = session;

  const canViewStudents = hasPermission(
    user.role,
    'view_students',
  );

  const canViewUsers = hasPermission(
    user.role,
    'view_users',
  );

  const canViewLogs = hasPermission(
    user.role,
    'view_activity_logs',
  );

  const navigate = (nextPage: Page) => {
    if (
      nextPage === 'users' &&
      !canViewUsers
    ) {
      setPage('dashboard');
      return;
    }

    if (
      nextPage === 'students' &&
      !canViewStudents
    ) {
      setPage('dashboard');
      return;
    }

    if (
      nextPage === 'logs' &&
      !canViewLogs
    ) {
      setPage('dashboard');
      return;
    }

    setPage(nextPage);
  };

  const renderPage = () => {
    if (
      page === 'logs' &&
      canViewLogs
    ) {
      return <ActivityLogScreen />;
    }

    if (
      page === 'users' &&
      canViewUsers
    ) {
      return <UserScreen />;
    }

    if (
      page === 'students' &&
      canViewStudents
    ) {
      return (
        <StudentScreen role={user.role} />
      );
    }

    return (
      <DashboardScreen
        user={user}
        onLogout={logout}
        onNavigate={navigate}
      />
    );
  };

  const connectionColor =
    connection === 'online'
      ? '#16a34a'
      : connection === 'offline'
        ? '#dc2626'
        : '#d97706';

  const connectionLabel =
    connection === 'online'
      ? 'Connected'
      : connection === 'offline'
        ? 'Connection unavailable'
        : 'Connecting...';

  const renderMenuButton = (
    target: Page,
    label: string,
  ) => (
    <TouchableOpacity
      style={[
        styles.menuButton,
        page === target &&
          styles.activeButton,
      ]}
      onPress={() => navigate(target)}>

      <Text style={styles.menuText}>
        {label}
      </Text>

    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>

      <View style={styles.navbar}>

        <View style={styles.brandContainer}>
          <Text style={styles.brand}>
            Student Manager
          </Text>

          <Text style={styles.role}>
            {getRoleLabel(user.role)}
          </Text>
        </View>

        <TouchableOpacity onPress={logout}>
          <Text style={styles.logout}>
            Logout
          </Text>
        </TouchableOpacity>

      </View>

      <View style={styles.connectionBar}>

        <View
          style={[
            styles.connectionDot,
            {backgroundColor: connectionColor},
          ]}
        />

        <View style={styles.connectionInfo}>

          <Text
            style={[
              styles.connectionText,
              {color: connectionColor},
            ]}>
            {connectionLabel}
          </Text>

          {!!lastSync && (
            <Text style={styles.syncTime}>
              Last profile sync: {lastSync}
            </Text>
          )}

        </View>

        <TouchableOpacity
          onPress={() => refreshProfile()}>

          <Text style={styles.syncButton}>
            Sync
          </Text>

        </TouchableOpacity>

      </View>

      {connection === 'offline' && (
        <View style={styles.warningBox}>
          <Text style={styles.warningText}>
            Unable to reach or verify the backend.
            Displayed records may be outdated.
          </Text>
        </View>
      )}

      <View style={styles.menu}>

        {renderMenuButton(
          'dashboard',
          'Dashboard',
        )}

        {canViewStudents &&
          renderMenuButton(
            'students',
            'Students',
          )}

        {canViewUsers &&
          renderMenuButton(
            'users',
            'Users',
          )}

        {canViewLogs &&
          renderMenuButton(
            'logs',
            'Logs',
          )}

      </View>

      <View style={styles.content}>
        {renderPage()}
      </View>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  navbar: {
    backgroundColor: '#1e3a8a',
    padding: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brandContainer: {
    flex: 1,
  },
  brand: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  role: {
    color: '#bfdbfe',
    fontSize: 13,
    marginTop: 4,
  },
  logout: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },
  connectionBar: {
    backgroundColor: '#ffffff',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  connectionDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  connectionInfo: {
    flex: 1,
  },
  connectionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  syncTime: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 3,
  },
  syncButton: {
    color: '#2563eb',
    fontSize: 14,
    fontWeight: '600',
    padding: 8,
  },
  warningBox: {
    backgroundColor: '#fef3c7',
    padding: 10,
  },
  warningText: {
    color: '#92400e',
    fontSize: 12,
    textAlign: 'center',
  },
  menu: {
    flexDirection: 'row',
    backgroundColor: '#2563eb',
  },
  menuButton: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 4,
    alignItems: 'center',
  },
  activeButton: {
    backgroundColor: '#1d4ed8',
  },
  menuText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 13,
  },
  content: {
    flex: 1,
  },
});
