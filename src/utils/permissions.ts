
import type {Role} from '../services/auth';

export type Permission =
  | 'view_dashboard'
  | 'view_students'
  | 'add_students'
  | 'edit_students'
  | 'delete_students'
  | 'view_users'
  | 'add_users'
  | 'edit_users'
  | 'assign_roles'
  | 'change_user_status'
  | 'reset_password'
  | 'view_activity_logs';

const rolePermissions: Record<Role, Permission[]> = {
  super_admin: [
    'view_dashboard',
    'view_students',
    'add_students',
    'edit_students',
    'delete_students',
    'view_users',
    'add_users',
    'edit_users',
    'assign_roles',
    'change_user_status',
    'reset_password',
    'view_activity_logs',
  ],

  admin: [
    'view_dashboard',
    'view_students',
    'add_students',
    'edit_students',
    'delete_students',
  ],

  staff: [
    'view_dashboard',
    'view_students',
    'add_students',
    'edit_students',
  ],
};

export const hasPermission = (
  role: Role,
  permission: Permission,
): boolean => {
  return (
    rolePermissions[role]?.includes(permission) ??
    false
  );
};

export const getRoleLabel = (role: Role): string => {
  switch (role) {
    case 'super_admin':
      return 'Super Admin';

    case 'admin':
      return 'Admin';

    case 'staff':
      return 'Staff';

    default:
      return 'Unknown';
  }
};

export const getRoleColor = (role: Role): string => {
  switch (role) {
    case 'super_admin':
      return '#7c3aed';

    case 'admin':
      return '#2563eb';

    case 'staff':
      return '#059669';

    default:
      return '#64748b';
  }
};
