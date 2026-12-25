import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { TransactionType } from '../domain/models';

export type RootRoutes = {
  Onboarding: undefined;
  Welcome: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  Tabs: { screen: keyof TabRoutes } | undefined;
  TransactionForm: { id?: string; type?: TransactionType; accountId?: string } | undefined;
  TransactionDetail: { id: string };
  BudgetForm: { id?: string } | undefined;
  BudgetDetail: { id: string };
  CategoryDetail: { categoryId: string };
  Accounts: undefined;
  AccountDetail: { id: string };
  AccountForm: { id?: string } | undefined;
  Goals: undefined;
  GoalDetail: { id: string };
  GoalForm: { id?: string } | undefined;
  Recurring: undefined;
  RecurringForm: { id?: string } | undefined;
  Categories: undefined;
  CategoryForm: { id?: string } | undefined;
  Notifications: undefined;
  Settings: undefined;
  EditProfile: undefined;
  Privacy: undefined;
  About: undefined;
};

export type TabRoutes = {
  Home: undefined;
  Transactions: undefined;
  Budgets: undefined;
  Analytics: undefined;
  Profile: undefined;
};

export type ScreenProps<T extends keyof RootRoutes> = NativeStackScreenProps<RootRoutes, T>;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootRoutes {}
  }
}
