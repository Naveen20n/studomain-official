import {apiRequest} from './api';

export type ActivityLog = {
  id: number;
  actor: string;
  action: string;
  target: string;
  description: string;
  created_at: string;
};

export const getActivityLogs =
  async (): Promise<ActivityLog[]> => {
    const response = await apiRequest(
      '/activity-logs/',
    );

    return response.json();
  };