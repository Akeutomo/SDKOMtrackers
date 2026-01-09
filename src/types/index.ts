export type PersonRole = 'sales' | 'presales' | 'other';

export interface Person {
  id: string;
  name: string;
  role: PersonRole;
  createdAt: Date;
}

export type ActivityType = 'visit' | 'call' | 'email' | 'meeting' | 'other';

export interface CollaborationPerson {
  personId?: string;
  personName: string;
  division: 'sales' | 'presales' | 'manager' | 'other';
}

export interface Collaboration {
  division: 'presales' | 'other';
  personId?: string;
  personName: string;
  collaborators?: CollaborationPerson[];
}

export type ActivityCategory = 'sales' | 'presales';

export interface DailyActivity {
  id: string;
  userId: string;
  date: Date;
  category: ActivityCategory;
  personId: string;
  personName: string;
  activityType: ActivityType;
  customerName: string;
  project?: string;
  opportunity?: string;
  notes: string;
  collaboration?: Collaboration;
  photos?: string[]; // Base64 encoded photos for visit activity
  latitude?: number;
  longitude?: number;
  locationName?: string;
  reminderAt?: Date | null;
  createdAt: Date;
}

// Sales related types
export interface SalesLineItem {
  id: string;
  customerName: string;
  description: string;
  qty: number;
  price: number;
  total: number;
}

export interface Sales {
  id: string;
  userId: string;
  userName: string;
  customerName: string;
  lineItems: SalesLineItem[];
  totalDPP: number;
  totalModal: number;
  otherExpense: number;
  margin: number;
  date: Date;
  createdAt: Date;
}

export type SalesReportPeriod = 'weekly' | 'monthly' | 'yearly';

export interface SalesTarget {
  id: string;
  userId: string;
  userName: string;
  targetAmount: number;
  currentMargin: number;
  remainingTarget: number;
  period: 'monthly' | 'yearly';
  year: number;
  month?: number;
  createdAt: Date;
  updatedAt: Date;
}
