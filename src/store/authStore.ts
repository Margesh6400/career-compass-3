import { create } from 'zustand';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface Profile {
  id: string;
  full_name?: string;
  avatar_url?: string;
}

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  error: string | null;
  isAuthModalOpen: boolean;
  
  setAuthModalOpen: (isOpen: boolean) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  signUp: (email: string, pass: string, fullName: string) => Promise<void>;
  signOut: () => Promise<void>;
  fetchProfile: (userId: string) => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
  setSession: (session: Session | null) => void;
  initializeAuth: () => void;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  session: null,
  profile: null,
  loading: true,
  error: null,
  isAuthModalOpen: false,

  setAuthModalOpen: (isOpen) => set({ isAuthModalOpen: isOpen, error: null }),

  setSession: (session) => {
    set({ session, user: session?.user || null, loading: false });
    if (session?.user) {
      get().fetchProfile(session.user.id);
    } else {
      set({ profile: null });
    }
  },

  initializeAuth: () => {
    set({ loading: true });
    
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      get().setSession(session);
    });
    
    // Listen for auth changes
    supabase.auth.onAuthStateChange((_event, session) => {
      get().setSession(session);
    });
  },

  signInWithGoogle: async () => {
    set({ loading: true, error: null });
    const { error } = await supabase.auth.signInWithOAuth({ 
      provider: 'google',
      options: { redirectTo: window.location.origin }
    });
    if (error) set({ error: error.message, loading: false });
  },

  signInWithEmail: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        set({ error: error.message, loading: false });
      } else {
        set({ isAuthModalOpen: false, loading: false, error: null });
      }
    } catch (err: any) {
      console.error("Auth Error:", err);
      set({ error: "Connection error. Please check your internet or Supabase configuration.", loading: false });
    }
  },

  signUp: async (email, password, fullName) => {
    set({ loading: true, error: null });
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } }
      });
      if (error) {
         set({ error: error.message, loading: false });
      } else {
         set({ isAuthModalOpen: false, loading: false, error: null });
      }
    } catch (err: any) {
      console.error("Auth Error:", err);
      set({ error: "Connection error. Could not reach authentication server.", loading: false });
    }
  },

  signOut: async () => {
    set({ loading: true, error: null });
    const { error } = await supabase.auth.signOut();
    if (error) set({ error: error.message, loading: false });
  },

  fetchProfile: async (userId) => {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .single();
        
      if (data && !error) {
        set({ profile: data });
      }
    } catch (e) {
      console.warn("Could not fetch profile", e);
    }
  },

  updateProfile: async (updates) => {
    const userId = get().user?.id;
    if (!userId) return;
    const { error } = await supabase
      .from('user_profiles')
      .update(updates)
      .eq('id', userId);
      
    if (!error) {
      set((state) => ({ 
        profile: state.profile ? { ...state.profile, ...updates } : null 
      }));
    }
  }
}));
