
import React, {useState} from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

import {
  loginUser,
  getUserProfile,
} from '../services/auth';

import type {
  UserProfile,
  Tokens,
} from '../services/auth';

type Props = {
  onLogin: (user: UserProfile, tokens: Tokens) => void;
};

export default function LoginScreen({onLogin}: Props) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (loading) {
      return;
    }

    if (!username.trim() || !password) {
      setError('Please fill all fields');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const tokens = await loginUser(
        username.trim(),
        password,
      );

      const user = await getUserProfile(tokens.access);

      setPassword('');
      onLogin(user, tokens);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to login',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Login</Text>

        <Text style={styles.subtitle}>
          Student Management System
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Username"
          placeholderTextColor="#94a3b8"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
          autoCorrect={false}
          editable={!loading}
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#94a3b8"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          editable={!loading}
        />

        {error !== '' && (
          <Text style={styles.error}>{error}</Text>
        )}

        <Pressable
          style={[
            styles.button,
            loading && styles.disabled,
          ]}
          disabled={loading}
          onPress={handleLogin}>
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.buttonText}>
              Login
            </Text>
          )}
        </Pressable>

        <Text style={styles.footer}>
          Django Authentication
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#eff4fa',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#ffffff',
    padding: 24,
    borderRadius: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1e293b',
    textAlign: 'center',
  },
  subtitle: {
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 24,
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
    color: '#1e293b',
  },
  error: {
    color: '#dc2626',
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#2563eb',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  disabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  footer: {
    color: '#64748b',
    textAlign: 'center',
    marginTop: 20,
    fontSize: 12,
  },
});
