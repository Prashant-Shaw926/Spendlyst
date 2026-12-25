import type { IconName } from '../../components/ui/Icon';
import type { AccountType } from '../../domain/models';

export const ACCOUNT_TYPES: Record<AccountType, { label: string; icon: IconName }> = {
  savings: { label: 'Savings account', icon: 'bank' },
  current: { label: 'Current account', icon: 'briefcase' },
  cash: { label: 'Cash wallet', icon: 'wallet' },
  credit: { label: 'Credit card', icon: 'card' },
  other: { label: 'Other', icon: 'dots' },
};
