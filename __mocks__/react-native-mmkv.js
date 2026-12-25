// In-memory stand-in for the native store.
export const createMMKV = () => {
  const map = new Map();
  return {
    getString: key => map.get(key),
    set: (key, value) => map.set(key, value),
    remove: key => map.delete(key),
  };
};
