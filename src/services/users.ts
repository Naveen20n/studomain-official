
import {apiRequest} from './api';
import type {Role} from './auth';

export type ManagedUser = {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  is_active: boolean;
  date_joined: string;
};

export type UserInput = {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  password: string;
  role: 'admin' | 'staff';
  is_active: boolean;
};

// Get all users
export const getUsers = async (): Promise<ManagedUser[]> => {
  const response = await apiRequest('/users/');
  return response.json();
};

// Create user
export const createUser = async (
  user: UserInput,
): Promise<ManagedUser> => {
  const response = await apiRequest('/users/', {
    method: 'POST',
    body: JSON.stringify(user),
  });

  return response.json();
};

// Update user
export const updateUser = async (
  id: number,
  user: Partial<UserInput>,
): Promise<ManagedUser> => {
  const response = await apiRequest(`/users/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(user),
  });

  return response.json();
};

// Change user role
export const changeUserRole = async (
  id: number,
  role: 'admin' | 'staff',
): Promise<ManagedUser> => {
  return updateUser(id, {role});
};

// Activate or deactivate user
export const changeUserStatus = async (
  id: number,
  isActive: boolean,
): Promise<ManagedUser> => {
  return updateUser(id, {
    is_active: isActive,
  });
};

// Reset user password
export const resetUserPassword = async (
  id: number,
  password: string,
): Promise<ManagedUser> => {
  return updateUser(id, {password});
};
