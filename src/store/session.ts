import { create } from "zustand";
import { AuthUser, fetchCurrentUser, setAuthToken } from "../lib/api";

type State = {
  user: AuthUser | null;
  token: string | null;
  xp: number;
  hydrated: boolean;
  bootstrapping: boolean;
  sessionExpiredMessage: string | null;
};

type Actions = {
  bootstrapSession: () => Promise<void>;
  setSession: (session: { token: string; user: AuthUser }) => void;
  updateUser: (user: Partial<AuthUser>) => void;
  clearSession: (reason?: string | null) => void;
  dismissSessionNotice: () => void;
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

const resetSession = (
  set: (partial: Partial<State>) => void,
  reason?: string | null
) => {
  setAuthToken(null);
  localStorage.removeItem(STORAGE_KEY);
  set({
    token: null,
    user: null,
    hydrated: true,
    bootstrapping: false,
    sessionExpiredMessage: reason || null,
  });
};

export const useSession = create<State & Actions>((set, get) => ({
  user: null,
  token: null,
  xp: 0,
  hydrated: false,
  bootstrapping: true,
  sessionExpiredMessage: null,
  bootstrapSession: async () => {
    if (get().hydrated && !get().bootstrapping) return;

    set({ bootstrapping: true });

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        resetSession(set, null);
        return;
      }

      const parsed = JSON.parse(raw) as { token?: string; user?: AuthUser };
      if (!parsed?.token) {
        resetSession(set, null);
        return;
      }

      setAuthToken(parsed.token);
      const user = await fetchCurrentUser();
      set({
        token: parsed.token,
        user,
        hydrated: true,
        bootstrapping: false,
        sessionExpiredMessage: null,
      });
      persistSession({ token: parsed.token, user });
    } catch {
      resetSession(set, "Tu sesion ya no es valida. Inicia sesion nuevamente.");
    }
  },
  setSession: ({ token, user }) => {
    set({
      token,
      user,
      hydrated: true,
      bootstrapping: false,
      sessionExpiredMessage: null,
    });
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
  clearSession: (reason) => {
    resetSession(set, reason);
  },
  dismissSessionNotice: () => {
    set({ sessionExpiredMessage: null });
  },
  logout: () => {
    resetSession(set, null);
  },
  addXP: (amount) =>
    set((state) => ({
      xp: state.xp + amount,
    })),
}));
