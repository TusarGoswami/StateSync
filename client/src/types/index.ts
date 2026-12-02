export type UserRole = 'owner' | 'editor' | 'viewer';

export interface DeviceInfo {
  deviceId: string;
  name: string;
  lastSeen: string;
  userAgent?: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  devices: DeviceInfo[];
}

export type WidgetType = 'line' | 'bar' | 'kpi' | 'table';

export interface WidgetLayout {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface WidgetItem {
  id: string;
  type: WidgetType;
  title: string;
  layout: WidgetLayout;
  config: Record<string, unknown>;
}

export type WorkflowStep = 'template' | 'widgets' | 'configure' | 'publish';

export interface DashboardDoc {
  id: string;
  title: string;
  description: string;
  templateId: string;
  workflowStep: WorkflowStep;
  widgets: WidgetItem[];
  published: boolean;
  publishedAt?: string;
  updatedAt: string;
}
