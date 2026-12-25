import { useCallback } from 'react';
import type { Money } from '../domain/models';
import { formatMoney } from '../domain/money';
import { useStore } from '../store/useStore';

/** Formats money in the chosen currency, masked when balances are hidden. */
export function useMoney() {
  const currency = useStore(s => s.preferences.currency);
  const hidden = useStore(s => s.preferences.hideBalances);
  return useCallback(
    (value: Money, options?: { decimals?: boolean; signed?: boolean }) =>
      hidden ? '••••••' : formatMoney(value, currency, options),
    [currency, hidden],
  );
}
