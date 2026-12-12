import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import type { Session } from '@supabase/supabase-js';

import { supabase } from './supabase';
import type { Check, Cv, Db, Job, Table } from './types';

const DB_KEY = 'matchcv.db.v1';
const ONBOARDED_KEY = 'matchcv.onboarded';
const OWNER_KEY = 'matchcv.owner'; // user id the device copy was last synced with

const EMPTY: Db = { cvs: [], checks: [], jobs: [] };
const TABLES: Table[] = ['cvs', 'checks', 'jobs'];

type Row = Cv | Check | Job;
type SyncState = 'off' | 'signed-out' | 'syncing' | 'synced' | 'error';

interface StoreValue {
  ready: boolean;
  db: Db;
  onboarded: boolean;
  finishOnboarding: () => void;
  session: Session | null;
  sync: SyncState;
  syncError: string | null;
  syncNow: () => Promise<void>;
  saveCv: (cv: Omit<Cv, 'id' | 'updated_at'> & { id?: string }) => Cv;
  saveCheck: (check: Omit<Check, 'id' | 'created_at' | 'updated_at'> & { id?: string; created_at?: string }) => Check;
  saveJob: (job: Omit<Job, 'id' | 'updated_at'> & { id?: string }) => Job;
  remove: (table: Table, id: string) => void;
  signOut: () => Promise<void>;
  /** Delete the online account and everything in it, then clear this device. Throws a message fit to show. */
  deleteAccount: () => Promise<void>;
}

const StoreContext = createContext<StoreValue | null>(null);

export const newId = () => Crypto.randomUUID();
const now = () => new Date().toISOString();

function sortDb(db: Db): Db {
  const byUpdated = <T extends { updated_at: string }>(a: T, b: T) => b.updated_at.localeCompare(a.updated_at);
  return {
    cvs: [...db.cvs].sort(byUpdated),
    checks: [...db.checks].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    jobs: [...db.jobs].sort(byUpdated),
  };
}

/** Newest version of each row wins. */
function merge<T extends { id: string; updated_at: string }>(local: T[], remote: T[]): T[] {
  const out = new Map<string, T>();
  for (const r of [...local, ...remote]) {
    const prev = out.get(r.id);
    if (!prev || r.updated_at > prev.updated_at) out.set(r.id, r);
  }
  return [...out.values()];
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [db, setDb] = useState<Db>(EMPTY);
  const [onboarded, setOnboarded] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [sync, setSync] = useState<SyncState>(supabase ? 'signed-out' : 'off');
  const [syncError, setSyncError] = useState<string | null>(null);
  const dbRef = useRef(db);
  // Deletes made offline, pushed on the next sync.
  const pendingDeletes = useRef<{ table: Table; id: string }[]>([]);

  const commit = useCallback((next: Db) => {
    const sorted = sortDb(next);
    dbRef.current = sorted;
    setDb(sorted);
    AsyncStorage.setItem(DB_KEY, JSON.stringify({ ...sorted, pendingDeletes: pendingDeletes.current }));
  }, []);

  // Load from the device.
  useEffect(() => {
    (async () => {
      const [raw, flag] = await Promise.all([AsyncStorage.getItem(DB_KEY), AsyncStorage.getItem(ONBOARDED_KEY)]);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          pendingDeletes.current = parsed.pendingDeletes ?? [];
          const loaded = sortDb({ cvs: parsed.cvs ?? [], checks: parsed.checks ?? [], jobs: parsed.jobs ?? [] });
          dbRef.current = loaded;
          setDb(loaded);
        } catch {
          // Corrupt cache: start fresh rather than crash.
        }
      }
      setOnboarded(flag === '1');
      setReady(true);
    })();
  }, []);

  const pushRow = useCallback(
    async (table: Table, row: Row) => {
      if (!supabase || !session) return;
      const { error } = await supabase.from(table).upsert({ ...row, user_id: session.user.id });
      if (error) {
        setSync('error');
        setSyncError(error.message);
      }
    },
    [session],
  );

  const syncNow = useCallback(async () => {
    if (!supabase || !session) return;
    setSync('syncing');
    setSyncError(null);
    try {
      for (const d of pendingDeletes.current) {
        const { error } = await supabase.from(d.table).delete().eq('id', d.id);
        if (error) throw error;
      }
      pendingDeletes.current = [];

      const remote: Db = { ...EMPTY };
      for (const t of TABLES) {
        const { data, error } = await supabase.from(t).select('*');
        if (error) throw error;
        // Drop the server-only column before it reaches the device cache.
        (remote as unknown as Record<Table, Row[]>)[t] = (data ?? []).map(({ user_id: _u, ...r }) => r as Row);
      }
      // A different account on this device: don't mix the previous person's data into it.
      const owner = await AsyncStorage.getItem(OWNER_KEY);
      const local = owner && owner !== session.user.id ? EMPTY : dbRef.current;
      const merged: Db = {
        cvs: merge(local.cvs, remote.cvs),
        checks: merge(local.checks, remote.checks),
        jobs: merge(local.jobs, remote.jobs),
      };
      // Upload anything the server is missing or has older.
      for (const t of TABLES) {
        const remoteById = new Map((remote[t] as Row[]).map((r) => [r.id, r.updated_at]));
        const toPush = (merged[t] as Row[]).filter((r) => {
          const u = remoteById.get(r.id);
          return u === undefined || r.updated_at > u;
        });
        if (toPush.length) {
          const { error } = await supabase
            .from(t)
            .upsert(toPush.map((r) => ({ ...r, user_id: session.user.id })));
          if (error) throw error;
        }
      }
      commit(merged);
      await AsyncStorage.setItem(OWNER_KEY, session.user.id);
      setSync('synced');
    } catch (e) {
      setSync('error');
      setSyncError(e instanceof Error ? e.message : String(e));
    }
  }, [session, commit]);

  // Auth
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase) return;
    // Run after this render, so sync state changes don't cascade inside the effect.
    const t = setTimeout(() => {
      if (session && ready) syncNow();
      else if (!session) setSync('signed-out');
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user.id, ready]);

  const upsertLocal = useCallback(
    <T extends Row>(table: Table, row: T) => {
      const cur = dbRef.current;
      const list = cur[table] as Row[];
      const next = { ...cur, [table]: [row, ...list.filter((r) => r.id !== row.id)] } as Db;
      commit(next);
      pushRow(table, row);
      return row;
    },
    [commit, pushRow],
  );

  const value = useMemo<StoreValue>(
    () => ({
      ready,
      db,
      onboarded,
      finishOnboarding: () => {
        setOnboarded(true);
        AsyncStorage.setItem(ONBOARDED_KEY, '1');
      },
      session,
      sync,
      syncError,
      syncNow,
      saveCv: (cv) => upsertLocal('cvs', { ...cv, id: cv.id ?? newId(), updated_at: now() } as Cv),
      saveCheck: (check) =>
        upsertLocal('checks', {
          ...check,
          id: check.id ?? newId(),
          created_at: check.created_at ?? now(),
          updated_at: now(),
        } as Check),
      saveJob: (job) => upsertLocal('jobs', { ...job, id: job.id ?? newId(), updated_at: now() } as Job),
      remove: (table, id) => {
        const cur = dbRef.current;
        const next = { ...cur, [table]: (cur[table] as Row[]).filter((r) => r.id !== id) } as Db;
        if (supabase && session) {
          supabase
            .from(table)
            .delete()
            .eq('id', id)
            .then(({ error }) => {
              if (error) pendingDeletes.current.push({ table, id });
            });
        } else if (supabase) {
          pendingDeletes.current.push({ table, id });
        }
        commit(next);
      },
      signOut: async () => {
        if (!supabase) return;
        await supabase.auth.signOut();
        // Keep the device copy: it was the user's before they signed in too.
        setSession(null);
      },
      deleteAccount: async () => {
        if (!supabase || !session) return;
        const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
        if (error) throw new Error('Couldn’t delete your account. Check your connection and try again.');
        await supabase.auth.signOut();
        pendingDeletes.current = [];
        await AsyncStorage.removeItem(OWNER_KEY);
        commit(EMPTY);
        setSession(null);
      },
    }),
    [ready, db, onboarded, session, sync, syncError, syncNow, upsertLocal, commit],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const v = useContext(StoreContext);
  if (!v) throw new Error('useStore must be used inside StoreProvider');
  return v;
}
