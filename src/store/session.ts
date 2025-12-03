import { create } from "zustand";
import { AuthUser, setAuthToken } from "../lib/api";

type State = {
  user: AuthUser | null;
  token: string | null;
  xp: number;
  hydrated: boolean;
};

type Actions = {
  hydrate: () => void;
  setSession: (session: { token: string; user: AuthUser }) => void;
  updateUser: (user: Partial<AuthUser>) => void;
  logout: () => void;
  addXP: (amount: number) => void;
};

const STORAGE_KEY = "edugamificada_auth";

const persistSession = (session: { token: string | null; user: AuthUser | null }) => {
  if (session.token && session.user) {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ token: session.token, user: session.user })
    );
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
};

export const useSession = create<State & Actions>((set, get) => ({
  user: null,
  token: null,
  xp: 0,
  hydrated: false,
  hydrate: () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        set({
          token: parsed.token,
          user: parsed.user,
          hydrated: true,
        });
        setAuthToken(parsed.token);
        return;
      }
    } catch {
      // ignore
    }
    set({ hydrated: true, token: null, user: null });
    setAuthToken(null);
  },
  setSession: ({ token, user }) => {
    set({ token, user });
    setAuthToken(token);
    persistSession({ token, user });
  },
  updateUser: (payload) => {
    const current = get().user;
    if (!current) return;
    const updated = { ...current, ...payload };
    set({ user: updated });
    persistSession({ token: get().token, user: updated });
  },
  logout: () => {
    set({ token: null, user: null });
    setAuthToken(null);
    localStorage.removeItem(STORAGE_KEY);
  },
  addXP: (amount) =>
    set((state) => ({
      xp: state.xp + amount,
    })),
}));
