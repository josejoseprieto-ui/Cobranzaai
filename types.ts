export interface Payment {
  id: string;
  amount: number;
  date: string;
  note?: string;
}

export interface Charge {
  id: string;
  amount: number;
  date: string;
  description: string;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  totalDebt: number;
  dueDate: string;
  status: 'active' | 'overdue' | 'settled';
  description: string; // General description or category
  charges: Charge[];
  payments: Payment[];
}

export enum ViewState {
  DASHBOARD = 'DASHBOARD',
  CLIENTS = 'CLIENTS',
  CLIENT_DETAIL = 'CLIENT_DETAIL'
}

export enum MessageTone {
  POLITE = 'Amable',
  FIRM = 'Firme',
  URGENT = 'Urgente',
  LEGAL = 'Legal'
}