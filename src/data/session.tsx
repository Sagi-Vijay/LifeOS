import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { fictionalState, type LifeState } from './domain';
import { store } from './local';

type Change = (before: LifeState) => LifeState;
const Session = createContext<{ value?: LifeState; error?: string; change: (edit: Change) => Promise<void> } | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [value, setValue] = useState<LifeState>();
  const [error, setError] = useState<string>();
  const current = useRef<LifeState | undefined>(undefined);
  const queue = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    async function load() {
      const existing = await store.load();
      const initial = existing ?? fictionalState();
      if (!existing) await store.save(initial);
      if (active) { current.current = initial; setValue(initial); }
    }
    void load().catch(() => { if (active) setError('Local storage could not open. Check browser or device storage and reopen LifeOS.'); });
    return () => { active = false; };
  }, []);

  function change(edit: Change) {
    const task = queue.current.then(async () => {
      if (!current.current) throw new Error('Local storage is not ready.');
      const next = edit(current.current);
      try { await store.save(next); }
      catch { throw new Error('The change could not be saved. Try again after checking local storage.'); }
      current.current = next;
      setValue(next);
    });
    queue.current = task.catch(() => {});
    return task;
  }

  return <Session.Provider value={{ value, error, change }}>{children}</Session.Provider>;
}

export function useSession() {
  const session = useContext(Session);
  if (!session) throw new Error('Session provider is missing.');
  return session;
}
