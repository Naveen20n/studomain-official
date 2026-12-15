
import {Platform} from 'react-native';

import {
  getTokens,
  getSessionVersion,
  updateAccessToken,
  expireSession,
} from './session';

export const API_URL =
  Platform.OS === 'android'|| Platform.OS === 'ios'
   ? 'https://studomain-official.onrender.com/api'
: 'http://127.0.0.1:8000/api';

export type Student = {
  id: number;
  name: string;
  course: string;
};

type StudentInput = {
  name: string;
  course: string;
};

let refreshTask: {
  version: number;
  promise: Promise<string>;
} | null = null;

// Refresh expired access token
const refreshToken = async (
  version: number,
): Promise<string> => {
  if (refreshTask?.version === version) {
    return refreshTask.promise;
  }

  const current = getTokens();

  if (!current || version !== getSessionVersion()) {
    throw new Error('Please login again');
  }

  const promise = (async () => {
    const response = await fetch(
      `${API_URL}/token/refresh/`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          refresh: current.refresh,
        }),
      },
    );

    if (!response.ok) {
      const data = await response.json().catch(() => null);

      let message = `API error: ${response.status}`;

      if (data && typeof data === 'object') {
        const errors = Object.entries(data).map(
          ([field, value]) => {
            const detail = Array.isArray(value)
              ? value.join(', ')
              : String(value);

            return `${field}: ${detail}`;
          },
        );

        if (errors.length > 0) {
          message = errors.join('\n');
        }
      }

      throw new Error(message);
    }

    const data = await response.json();

    if (version !== getSessionVersion()) {
      throw new Error('Session changed');
    }

    updateAccessToken(data.access, version);

    return data.access as string;
  })();

  refreshTask = {version, promise};

  try {
    return await promise;
  } finally {
    if (refreshTask?.promise === promise) {
      refreshTask = null;
    }
  }
};

// Authenticated API requests
export const apiRequest = async (
  endpoint: string,
  options: RequestInit = {},
): Promise<Response> => {
  const version = getSessionVersion();
  const current = getTokens();

  if (!current) {
    throw new Error('Please login again');
  }

  const sendRequest = (access: string) => {
    const headers = new Headers(options.headers);

    headers.set('Content-Type', 'application/json');
    headers.set('Authorization', `Bearer ${access}`);

    return fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });
  };

  let response = await sendRequest(current.access);

  if (version !== getSessionVersion()) {
    throw new Error('Session changed');
  }

  // Retry once after refreshing expired token
  if (response.status === 401) {
    const latest = getTokens();

    const access =
      latest && latest.access !== current.access
        ? latest.access
        : await refreshToken(version);

    if (version !== getSessionVersion()) {
      throw new Error('Session changed');
    }

    response = await sendRequest(access);
  }

  if (version !== getSessionVersion()) {
    throw new Error('Session changed');
  }

  if (response.status === 401) {
    expireSession(version);
    throw new Error('Session expired');
  }

  if (response.status === 403) {
    throw new Error('Permission denied');
  }

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`);
  }

  return response;
};

// GET
export const getStudents = async (): Promise<Student[]> => {
  const response = await apiRequest('/students/');
  return response.json();
};

// POST
export const addStudent = async (
  student: StudentInput,
): Promise<Student> => {
  const response = await apiRequest('/students/', {
    method: 'POST',
    body: JSON.stringify(student),
  });

  return response.json();
};

// PUT
export const updateStudent = async (
  id: number,
  student: StudentInput,
): Promise<Student> => {
  const response = await apiRequest(`/students/${id}/`, {
    method: 'PUT',
    body: JSON.stringify(student),
  });

  return response.json();
};

// DELETE
export const deleteStudent = async (
  id: number,
): Promise<void> => {
  await apiRequest(`/students/${id}/`, {
    method: 'DELETE',
  });
};
