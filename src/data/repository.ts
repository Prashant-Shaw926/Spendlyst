import { createMMKV } from 'react-native-mmkv';

/** The only module that touches device storage; swap it to add a backend. */
export interface KeyValueRepository {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const mmkv = createMMKV({ id: 'spendlyst-storage' });

export const repository: KeyValueRepository = {
  getItem: key => mmkv.getString(key) ?? null,
  setItem: (key, value) => mmkv.set(key, value),
  removeItem: key => {
    mmkv.remove(key);
  },
};
