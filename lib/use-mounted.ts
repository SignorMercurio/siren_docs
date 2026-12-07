import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

// False on the server and while hydrating, true after that: client-only
// values must not show in the server-rendered markup.
export function useMounted(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
