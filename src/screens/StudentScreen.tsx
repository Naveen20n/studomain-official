
import {Linking} from 'react-native';
import {API_URL} from '../services/api';
import React, {useEffect, useState} from 'react';
import useAutoSync from '../hooks/useAutoSync';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

import {
  getStudents,
  addStudent,
  updateStudent,
  deleteStudent,
} from '../services/api';

import type {Student} from '../services/api';
import type {Role} from '../services/auth';

import {
  hasPermission,
  getRoleLabel,
} from '../utils/permissions';

type Props = {
  role: Role;
};

export default function StudentScreen({role}: Props) {
  const [students, setStudents] = useState<Student[]>([]);
  const [name, setName] = useState('');
  const [course, setCourse] = useState('');
  const [search, setSearch] = useState('');

  const [editingId, setEditingId] =
    useState<number | null>(null);

  const [confirmStudent, setConfirmStudent] =
    useState<Student | null>(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formKey, setFormKey] = useState(0);

  const canAdd = hasPermission(role, 'add_students');
  const canEdit = hasPermission(role, 'edit_students');
  const canDelete = hasPermission(role, 'delete_students');

  const load1Students = async () => {
    setLoading(true);

    try {
      const data = await getStudents();
        setStudents(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to load students',
        );
      } finally {
        setLoading(false);
      }
    };

    
  
  const fetchStudents = async (
    silent: boolean = false,
  ) => {
    if (!silent) {
      setLoading(true);
    }

    try {
      const data = await getStudents();

      setStudents(data);
      setError('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load students',
      );
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  const loadStudents = useAutoSync(
    fetchStudents,
    !busy && !loading,
    5000,
  );

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);



  const clearMessages = () => {
    setError('');
    setSuccess('');
  };

  const resetForm = () => {
    setName('');
    setCourse('');
    setEditingId(null);
    setFormKey(previous => previous + 1);
  };

  const saveStudent = async () => {
    if (busy) {
      return;
    }

    clearMessages();

    if (
      (editingId === null && !canAdd) ||
      (editingId !== null && !canEdit)
    ) {
      setError('Permission denied');
      return;
    }

    if (!name.trim() || !course.trim()) {
      setError('Name and course are required');
      return;
    }

    setBusy(true);

    try {
      const student = {
        name: name.trim(),
        course: course.trim(),
      };

      if (editingId === null) {
        await addStudent(student);
        setSuccess('Student added successfully');
      } else {
        await updateStudent(editingId, student);
        setSuccess('Student updated successfully');
      }

      resetForm();
      await loadStudents();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save student',
      );
    } finally {
      setBusy(false);
    }
  };

  const editStudent = (student: Student) => {
    if (!canEdit || busy) {
      return;
    }

    clearMessages();
    setConfirmStudent(null);
    setEditingId(student.id);
    setName(student.name);
    setCourse(student.course);
    setFormKey(previous => previous + 1);
  };

  const requestDelete = (student: Student) => {
    if (!canDelete || busy) {
      return;
    }

    clearMessages();
    resetForm();
    setConfirmStudent(student);
  };

  const removeStudent = async () => {
    if (!canDelete || !confirmStudent || busy) {
      return;
    }

    clearMessages();
    setBusy(true);

    try {
      await deleteStudent(confirmStudent.id);
      setConfirmStudent(null);
      setSuccess('Student deleted successfully');
      await loadStudents();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to delete student',
      );
    } finally {
      setBusy(false);
    }
  };

  const query = search.trim().toLowerCase();

  const filteredStudents = students.filter(student =>
    student.name.toLowerCase().includes(query) ||
    student.course.toLowerCase().includes(query),
  );

  const openStudentFiles = async (studentId: number) => {
    const backendUrl = API_URL.replace(/\/api\/?$/, '');

    try {
      await Linking.openURL(
        `${backendUrl}/files/${studentId}/`,
      );
    } catch {
      setError('Unable to open student file manager');
    }
  };

  return (
    <View style={styles.container}>

      <Text style={styles.heading}>
        Student Management
      </Text>

      <Text style={styles.subtitle}>
        {getRoleLabel(role)} · {students.length} students
      </Text>

      {!!error && (
        <Text style={styles.error}>{error}</Text>
      )}

      {!!success && (
        <Text style={styles.success}>{success}</Text>
      )}

      <FlatList
        data={loading ? [] : filteredStudents}
        keyExtractor={item => String(item.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.listContent}

        ListHeaderComponent={
          <View>
            {/* Student form */}

            {(canAdd || canEdit) && (
              <View style={styles.formCard}>
                <Text style={styles.formTitle}>
                  {editingId === null
                    ? 'Add Student'
                    : 'Edit Student'}
                </Text>

                <TextInput
                  key={`name-${formKey}`}
                  style={styles.input}
                  placeholder="Student name"
                  placeholderTextColor="#94a3b8"
                  value={name}
                  editable={!busy}
                  onChangeText={setName}
                  maxLength={100}
                />

                <TextInput
                  key={`course-${formKey}`}
                  style={styles.input}
                  placeholder="Course"
                  placeholderTextColor="#94a3b8"
                  value={course}
                  editable={!busy}
                  onChangeText={setCourse}
                  maxLength={100}
                />

                <View style={styles.actionRow}>
                  <Pressable
                    disabled={
                      busy ||
                      loading ||
                      !!confirmStudent ||
                      (editingId === null
                        ? !canAdd
                        : !canEdit)
                    }
                    style={[
                      styles.button,
                      styles.primaryButton,
                    ]}
                    onPress={saveStudent}>

                    <Text style={styles.buttonText}>
                      {busy
                        ? 'Saving...'
                        : editingId === null
                        ? 'Add Student'
                        : 'Save Changes'}
                    </Text>
                  </Pressable>

                  {editingId !== null && (
                    <Pressable
                      disabled={busy}
                      style={[
                        styles.button,
                        styles.secondaryButton,
                      ]}
                      onPress={resetForm}>
                      <Text style={styles.buttonText}>
                        Cancel
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>
            )}

            {/* Delete confirmation */}

            {confirmStudent && canDelete && (
              <View style={styles.confirmCard}>
                <Text style={styles.formTitle}>
                  Confirm Deletion
                </Text>

                <Text style={styles.detail}>
                  Permanently delete {confirmStudent.name}?
                </Text>

                <View style={styles.actionRow}>
                  <Pressable
                    disabled={busy}
                    style={[
                      styles.button,
                      styles.dangerButton,
                    ]}
                    onPress={removeStudent}>
                    <Text style={styles.buttonText}>
                      Confirm Delete
                    </Text>
                  </Pressable>

                  <Pressable
                    disabled={busy}
                    style={[
                      styles.button,
                      styles.secondaryButton,
                    ]}
                    onPress={() => setConfirmStudent(null)}>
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
              placeholder="Search students..."
              placeholderTextColor="#94a3b8"
              value={search}
              onChangeText={setSearch}
            />

            <Pressable
              disabled={loading || busy}
              style={[
                styles.button,
                styles.primaryButton,
                {marginBottom: 12},
              ]}
              onPress={() => {
                clearMessages();
                loadStudents();
              }}>
              <Text style={styles.buttonText}>
                Refresh Students
              </Text>
            </Pressable>

            {!canDelete && (
              <Text style={styles.permissionNotice}>
                Your role can add and edit students,
                but cannot delete records.
              </Text>
            )}
          </View>
        }

        ListEmptyComponent={
          loading ? (
            <ActivityIndicator
              size="large"
              color="#2563eb"
            />
          ) : (
            <Text style={styles.emptyText}>
              {error
                ? 'Unable to display students'
                : 'No students found'}
            </Text>
          )
        }

        renderItem={({item}) => (
          <View style={styles.studentCard}>
            <Text style={styles.studentName}>
              {item.name}
            </Text>

            <Text style={styles.detail}>
              ID: {item.id}
            </Text>

            <Text style={styles.detail}>
              Course: {item.course}
            </Text>

            <View style={styles.actionRow}>
              {canEdit && (
                <Pressable
                  disabled={busy}
                  style={[
                    styles.button,
                    styles.primaryButton,
                  ]}
                  onPress={() => editStudent(item)}>
                  <Text style={styles.buttonText}>
                    Edit
                  </Text>
                </Pressable>
              )}

              {canDelete && (
                <Pressable
                  disabled={busy}
                  style={[
                    styles.button,
                    styles.dangerButton,
                  ]}
                  onPress={() => requestDelete(item)}>
                  <Text style={styles.buttonText}>
                    Delete
                  </Text>
                </Pressable>
              )}
            </View>

            <Pressable
              disabled={busy}
              style={styles.fileButton}
              onPress={() => openStudentFiles(item.id)}>
              <Text style={styles.fileButtonText}>
                Manage Files
              </Text>
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#eff4fa',
  },
  heading: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  subtitle: {
    fontSize: 14,
    color: '#64748b',
    marginVertical: 10,
  },
  listContent: {
    paddingBottom: 30,
  },
  formCard: {
    backgroundColor: '#ffffff',
    padding: 16,
    borderRadius: 12,
    marginBottom: 14,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 12,
  },
  input: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    padding: 12,
    borderRadius: 8,
    color: '#1e293b',
    fontSize: 15,
    marginBottom: 12,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  button: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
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
  buttonText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  fileButton: {
    backgroundColor: '#7c3aed',
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
    alignItems: 'center',
  },
  fileButtonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  studentCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  studentName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  detail: {
    fontSize: 14,
    color: '#64748b',
    marginVertical: 4,
  },
  confirmCard: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#dc2626',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  permissionNotice: {
    backgroundColor: '#dbeafe',
    color: '#1e40af',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  error: {
    color: '#b91c1c',
    backgroundColor: '#fee2e2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  success: {
    color: '#166534',
    backgroundColor: '#dcfce7',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  emptyText: {
    color: '#64748b',
    textAlign: 'center',
    padding: 20,
  },
});
