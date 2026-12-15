
import {API_URL, apiRequest} from './api';

export type Role = 'super_admin' | 'admin' | 'staff';

export type UserProfile = {
  id: number;
  username: string;
  email: string;
  role: Role;
  is_superuser: boolean;
  is_staff: boolean;
};

export type Tokens = {
  access: string;
  refresh: string;
};

// Login API
export const loginUser = async (
  username: string,
  password: string,
): Promise<Tokens> => {
  const response = await fetch(`${API_URL}/token/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      username,
      password,
    }),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Invalid username or password');
    }

    throw new Error(`Login failed: ${response.status}`);
  }

  return response.json();
};

// Get authenticated user profile
export const getUserProfile = async (
  accessToken: string,
): Promise<UserProfile> => {
  const response = await fetch(`${API_URL}/profile/`, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to retrieve user profile');
  }

  return response.json();
};

// Generate new access token
export const refreshAccessToken = async (
  refreshToken: string,
): Promise<string> => {
  const response = await fetch(`${API_URL}/token/refresh/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      refresh: refreshToken,
    }),
  });

  if (!response.ok) {
    throw new Error('Session expired. Please login again.');
  }

  const data = await response.json();

  return data.access;
};


export const getCurrentUserProfile =
  async (): Promise<UserProfile> => {
    const response = await apiRequest('/profile/');

    return response.json();
  };