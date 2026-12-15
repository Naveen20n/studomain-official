
import React, {useEffect, useState, useRef} from 'react';
import useAutoSync from '../hooks/useAutoSync';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

import {
  getUsers,
  createUser,
  updateUser,
  changeUserStatus,
  resetUserPassword,
} from '../services/users';

import type {
  ManagedUser,
  UserInput,
} from '../services/users';

type FormMode = 'add' | 'edit' | 'password' | null;

const emptyForm: UserInput = {
  username: '',
  email: '',
  first_name: '',
  last_name: '',
  password: '',
  role: 'staff',
  is_active: true,
};

export default function UserScreen() {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [mode, setMode] = useState<FormMode>(null);
  const [selectedUser, setSelectedUser] =
    useState<ManagedUser | null>(null);

  const [form, setForm] = useState<UserInput>({
    ...emptyForm,
  });

  const [confirmUser, setConfirmUser] =
    useState<ManagedUser | null>(null);

  const scrollRef = useRef<ScrollView>(null);

  
  const fetchUsers = async (
    silent: boolean = false,
  ) => {
    if (!silent) {
      setLoading(true);
    }

    try {
      const data = await getUsers();

      setUsers(data);
      setError('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load users',
      );
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  const loadUsers = useAutoSync(
    fetchUsers,
    !busy && !loading,
    5000,
  );

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);


  const clearMessages = () => {
    setError('');
    setSuccess('');
  };

  const updateField = <K extends keyof UserInput,>(
    field: K,
    value: UserInput[K],
  ) => {
    setForm(previous => ({
      ...previous,
      [field]: value,
    }));
  };

  const closeForm = () => {
    setMode(null);
    setSelectedUser(null);
    setForm({...emptyForm});
  };

  const openAddForm = () => {
    clearMessages();
    setConfirmUser(null);
    setSelectedUser(null);
    setForm({...emptyForm});
    setMode('add');

    scrollRef.current?.scrollTo({
      y: 0,
      animated: true,
    });
  };

  const openEditForm = (user: ManagedUser) => {
    if (user.role === 'super_admin') {
      return;
    }

    clearMessages();
    setConfirmUser(null);
    setSelectedUser(user);

    setForm({
      username: user.username,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      password: '',
      role: user.role,
      is_active: user.is_active,
    });

    setMode('edit');

    scrollRef.current?.scrollTo({
      y: 0,
      animated: true,
    });
  };

  const openPasswordForm = (user: ManagedUser) => {
    if (user.role === 'super_admin') {
      return;
    }

    clearMessages();
    setConfirmUser(null);
    setSelectedUser(user);
    setForm({...emptyForm});
    setMode('password');

    scrollRef.current?.scrollTo({
      y: 0,
      animated: true,
    });
  };

  const saveUser = async () => {
    if (busy || !mode) {
      return;
    }

    clearMessages();

    if (mode !== 'password' && !form.username.trim()) {
      setError('Username is required');
      return;
    }

    if (
      (mode === 'add' || mode === 'password') &&
      !form.password.trim()
    ) {
      setError('Password is required');
      return;
    }

    if (
      mode !== 'add' &&
      (!selectedUser || selectedUser.role === 'super_admin')
    ) {
      setError('Invalid or protected user');
      return;
    }

    setBusy(true);

    try {
      if (mode === 'add') {
        await createUser({
          ...form,
          username: form.username.trim(),
          email: form.email.trim(),
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
        });

        setSuccess('User created successfully');
      } else if (mode === 'edit' && selectedUser) {
        await updateUser(selectedUser.id, {
          username: form.username.trim(),
          email: form.email.trim(),
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          role: form.role,
        });

        setSuccess('User updated successfully');
      } else if (mode === 'password' && selectedUser) {
        await resetUserPassword(
          selectedUser.id,
          form.password,
        );

        setSuccess('Password reset successfully');
      }

      closeForm();
      await loadUsers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Operation failed',
      );
    } finally {
      setBusy(false);
    }
  };

  const requestStatusChange = (user: ManagedUser) => {
    if (user.role === 'super_admin' || busy) {
      return;
    }

    clearMessages();
    closeForm();
    setConfirmUser(user);

    scrollRef.current?.scrollTo({
      y: 0,
      animated: true,
    });
  };

  const confirmStatusChange = async () => {
    if (
      !confirmUser ||
      busy ||
      confirmUser.role === 'super_admin'
    ) {
      return;
    }

    clearMessages();
    setBusy(true);

    try {
      const newStatus = !confirmUser.is_active;

      await changeUserStatus(
        confirmUser.id,
        newStatus,
      );

      setSuccess(
        newStatus
          ? 'User activated successfully'
          : 'User deactivated successfully',
      );

      setConfirmUser(null);
      await loadUsers();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to change user status',
      );
    } finally {
      setBusy(false);
    }
  };

  const getRoleLabel = (role: string) => {
    if (role === 'super_admin') {
      return 'Super Admin';
    }

    if (role === 'admin') {
      return 'Admin';
    }

    return 'Staff';
  };

  const getRoleColor = (role: string) => {
    if (role === 'super_admin') {
      return '#7c3aed';
    }

    if (role === 'admin') {
      return '#2563eb';
    }

    return '#059669';
  };

  const activeUsers = users.filter(
    user => user.is_active,
  ).length;

  const inactiveUsers = users.length - activeUsers;

  const query = search.trim().toLowerCase();

  const filteredUsers = users.filter(user => {
    return (
      user.username.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query) ||
      user.first_name.toLowerCase().includes(query) ||
      user.last_name.toLowerCase().includes(query) ||
      getRoleLabel(user.role).toLowerCase().includes(query)
    );
  });

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">

      <Text style={styles.heading}>
        User Management
      </Text>

      <Text style={styles.subtitle}>
        Manage accounts, roles and permissions
      </Text>

      {/* Statistics */}

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statLabel}>
            Total Users
          </Text>
          <Text style={styles.statValue}>
            {users.length}
          </Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statLabel}>
            Active
          </Text>
          <Text
            style={[
              styles.statValue,
              {color: '#059669'},
            ]}>
            {activeUsers}
          </Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statLabel}>
            Inactive
          </Text>
          <Text
            style={[
              styles.statValue,
              {color: '#dc2626'},
            ]}>
            {inactiveUsers}
          </Text>
        </View>
      </View>

      {/* Main actions */}

      <View style={styles.actionRow}>
        <Pressable
          style={[styles.button, styles.primaryButton]}
          disabled={busy || loading}
          onPress={openAddForm}>
          <Text style={styles.buttonText}>
            + Add User
          </Text>
        </Pressable>

        <Pressable
          style={[styles.button, styles.secondaryButton]}
          disabled={loading || busy}
          onPress={() => {
            clearMessages();
            loadUsers();
          }}>
          <Text style={styles.buttonText}>
            Refresh
          </Text>
        </Pressable>
      </View>

      {/* Messages */}

      {!!error && (
        <Text style={styles.errorMessage}>
          {error}
        </Text>
      )}

      {!!success && (
        <Text style={styles.successMessage}>
          {success}
        </Text>
      )}

      {/* Add, edit and password forms */}

      {mode !== null && (
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>
            {mode === 'add'
              ? 'Create New User'
              : mode === 'edit'
              ? 'Edit User'
              : 'Reset Password'}
          </Text>

          {selectedUser && (
            <Text style={styles.subtitle}>
              Account: {selectedUser.username}
            </Text>
          )}

          {mode !== 'password' && (
            <>
              <Text style={styles.label}>
                Username
              </Text>

              <TextInput
                style={styles.input}
                value={form.username}
                editable={!busy}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="Enter username"
                placeholderTextColor="#94a3b8"
                onChangeText={value =>
                  updateField('username', value)
                }
              />

              <Text style={styles.label}>
                Email
              </Text>

              <TextInput
                style={styles.input}
                value={form.email}
                editable={!busy}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="Enter email"
                placeholderTextColor="#94a3b8"
                onChangeText={value =>
                  updateField('email', value)
                }
              />

              <Text style={styles.label}>
                First Name
              </Text>

              <TextInput
                style={styles.input}
                value={form.first_name}
                editable={!busy}
                placeholder="Enter first name"
                placeholderTextColor="#94a3b8"
                onChangeText={value =>
                  updateField('first_name', value)
                }
              />

              <Text style={styles.label}>
                Last Name
              </Text>

              <TextInput
                style={styles.input}
                value={form.last_name}
                editable={!busy}
                placeholder="Enter last name"
                placeholderTextColor="#94a3b8"
                onChangeText={value =>
                  updateField('last_name', value)
                }
              />

              <Text style={styles.label}>
                Select Role
              </Text>

              <View style={styles.actionRow}>
                {(['admin', 'staff'] as const).map(
                  role => (
                    <Pressable
                      key={role}
                      disabled={busy}
                      style={[
                        styles.roleButton,
                        form.role === role &&
                          styles.selectedRole,
                      ]}
                      onPress={() =>
                        updateField('role', role)
                      }>
                      <Text
                        style={[
                          styles.roleButtonText,
                          form.role === role &&
                            styles.selectedRoleText,
                        ]}>
                        {getRoleLabel(role)}
                      </Text>
                    </Pressable>
                  ),
                )}
              </View>

              {mode === 'add' && (
                <>
                  <Text style={styles.label}>
                    Account Status
                  </Text>

                  <View style={styles.actionRow}>
                    <Pressable
                      disabled={busy}
                      style={[
                        styles.roleButton,
                        form.is_active &&
                          styles.selectedRole,
                      ]}
                      onPress={() =>
                        updateField('is_active', true)
                      }>
                      <Text
                        style={[
                          styles.roleButtonText,
                          form.is_active &&
                            styles.selectedRoleText,
                        ]}>
                        Active
                      </Text>
                    </Pressable>

                    <Pressable
                      disabled={busy}
                      style={[
                        styles.roleButton,
                        !form.is_active &&
                          styles.selectedRole,
                      ]}
                      onPress={() =>
                        updateField('is_active', false)
                      }>
                      <Text
                        style={[
                          styles.roleButtonText,
                          !form.is_active &&
                            styles.selectedRoleText,
                        ]}>
                        Inactive
                      </Text>
                    </Pressable>
                  </View>
                </>
              )}
            </>
          )}

          {(mode === 'add' || mode === 'password') && (
            <>
              <Text style={styles.label}>
                {mode === 'password'
                  ? 'New Password'
                  : 'Password'}
              </Text>

              <TextInput
                style={styles.input}
                value={form.password}
                editable={!busy}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="Enter strong password"
                placeholderTextColor="#94a3b8"
                onChangeText={value =>
                  updateField('password', value)
                }
              />
            </>
          )}

          <View style={styles.actionRow}>
            <Pressable
              style={[
                styles.button,
                styles.primaryButton,
                busy && styles.disabledButton,
              ]}
              disabled={busy}
              onPress={saveUser}>
              <Text style={styles.buttonText}>
                {busy
                  ? 'Saving...'
                  : mode === 'add'
                  ? 'Create User'
                  : mode === 'edit'
                  ? 'Save Changes'
                  : 'Reset Password'}
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.button,
                styles.secondaryButton,
              ]}
              disabled={busy}
              onPress={closeForm}>
              <Text style={styles.buttonText}>
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Status confirmation */}

      {confirmUser && (
        <View style={styles.confirmCard}>
          <Text style={styles.formTitle}>
            {confirmUser.is_active
              ? 'Deactivate User'
              : 'Activate User'}
          </Text>

          <Text style={styles.detail}>
            Are you sure you want to{' '}
            {confirmUser.is_active
              ? 'deactivate'
              : 'activate'}{' '}
            {confirmUser.username}?
          </Text>

          <View style={styles.actionRow}>
            <Pressable
              disabled={busy}
              style={[
                styles.button,
                confirmUser.is_active
                  ? styles.dangerButton
                  : styles.successButton,
              ]}
              onPress={confirmStatusChange}>
              <Text style={styles.buttonText}>
                {busy ? 'Processing...' : 'Confirm'}
              </Text>
            </Pressable>

            <Pressable
              disabled={busy}
              style={[
                styles.button,
                styles.secondaryButton,
              ]}
              onPress={() => setConfirmUser(null)}>
              <Text style={styles.buttonText}>
                Cancel
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* Search */}

      <TextInput
        style={styles.input}
        placeholder="Search users..."
        placeholderTextColor="#94a3b8"
        value={search}
        onChangeText={setSearch}
      />

      {/* User list */}

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#2563eb"
          style={styles.loader}
        />
      ) : filteredUsers.length === 0 ? (
        <Text style={styles.emptyText}>
          No users found
        </Text>
      ) : (
        filteredUsers.map(user => (
          <View key={user.id} style={styles.userCard}>
            <View style={styles.userHeader}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {user.username.charAt(0).toUpperCase()}
                </Text>
              </View>

              <View style={styles.userInfo}>
                <Text style={styles.username}>
                  {user.username}
                </Text>

                <Text
                  style={[
                    styles.roleText,
                    {color: getRoleColor(user.role)},
                  ]}>
                  {getRoleLabel(user.role)}
                </Text>
              </View>

              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: user.is_active
                      ? '#dcfce7'
                      : '#fee2e2',
                  },
                ]}>
                <Text
                  style={{
                    color: user.is_active
                      ? '#166534'
                      : '#991b1b',
                    fontWeight: '600',
                    fontSize: 12,
                  }}>
                  {user.is_active
                    ? 'Active'
                    : 'Inactive'}
                </Text>
              </View>
            </View>

            <Text style={styles.detail}>
              ID: {user.id}
            </Text>

            <Text style={styles.detail}>
              Name: {user.first_name}{' '}
              {user.last_name}
            </Text>

            <Text style={styles.detail}>
              Email: {user.email || 'Not provided'}
            </Text>

            <Text style={styles.detail}>
              Joined:{' '}
              {new Date(
                user.date_joined,
              ).toLocaleDateString()}
            </Text>

            {user.role === 'super_admin' ? (
              <View style={styles.protectedBox}>
                <Text style={styles.protectedText}>
                  Protected Super Admin Account
                </Text>
              </View>
            ) : (
              <View style={styles.userActions}>
                <Pressable
                  disabled={busy}
                  style={[
                    styles.smallButton,
                    styles.primaryButton,
                  ]}
                  onPress={() => openEditForm(user)}>
                  <Text style={styles.buttonText}>
                    Edit
                  </Text>
                </Pressable>

                <Pressable
                  disabled={busy}
                  style={[
                    styles.smallButton,
                    styles.passwordButton,
                  ]}
                  onPress={() =>
                    openPasswordForm(user)
                  }>
                  <Text style={styles.buttonText}>
                    Reset Password
                  </Text>
                </Pressable>

                <Pressable
                  disabled={busy}
                  style={[
                    styles.smallButton,
                    user.is_active
                      ? styles.dangerButton
                      : styles.successButton,
                  ]}
                  onPress={() =>
                    requestStatusChange(user)
                  }>
                  <Text style={styles.buttonText}>
                    {user.is_active
                      ? 'Deactivate'
                      : 'Activate'}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>
        ))
      )}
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
    fontSize: 14,
    color: '#64748b',
    marginTop: 5,
    marginBottom: 15,
  },

  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },

  statCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 14,
    borderRadius: 12,
  },

  statLabel: {
    color: '#64748b',
    fontSize: 12,
  },

  statValue: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1e293b',
    marginTop: 6,
  },

  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },

  button: {
    flex: 1,
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  smallButton: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 7,
    alignItems: 'center',
  },

  primaryButton: {
    backgroundColor: '#2563eb',
  },

  secondaryButton: {
    backgroundColor: '#64748b',
  },

  dangerButton: {
    backgroundColor: '#dc2626',
  },

  successButton: {
    backgroundColor: '#059669',
  },

  passwordButton: {
    backgroundColor: '#7c3aed',
  },

  disabledButton: {
    opacity: 0.5,
  },

  buttonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '600',
  },

  formCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },

  formTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 12,
  },

  label: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },

  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
    color: '#1e293b',
    marginBottom: 12,
  },

  roleButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    alignItems: 'center',
  },

  selectedRole: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },

  roleButtonText: {
    color: '#334155',
    fontWeight: '600',
  },

  selectedRoleText: {
    color: '#ffffff',
  },

  userCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },

  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },

  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#dbeafe',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },

  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2563eb',
  },

  userInfo: {
    flex: 1,
  },

  username: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#1e293b',
  },

  roleText: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },

  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },

  detail: {
    fontSize: 14,
    color: '#475569',
    marginBottom: 6,
  },

  userActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },

  protectedBox: {
    backgroundColor: '#f3e8ff',
    borderRadius: 8,
    padding: 12,
    marginTop: 10,
  },

  protectedText: {
    color: '#7c3aed',
    fontWeight: '600',
    fontSize: 13,
  },

  confirmCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#f59e0b',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },

  errorMessage: {
    color: '#b91c1c',
    backgroundColor: '#fee2e2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },

  successMessage: {
    color: '#166534',
    backgroundColor: '#dcfce7',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },

  loader: {
    marginTop: 25,
  },

  emptyText: {
    textAlign: 'center',
    color: '#64748b',
    marginTop: 20,
  },
});
