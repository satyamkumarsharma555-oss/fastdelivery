import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [partnerProfile, setPartnerProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const ensureAndLoadProfile = useCallback(async (authUser) => {
    if (!supabase || !authUser) {
      setProfile(null);
      setPartnerProfile(null);
      return;
    }

    const { data: existing, error } = await supabase
      .from('fd_profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    let activeProfile = existing;
    if (!existing && !error) {
      const fullName =
        authUser.user_metadata?.full_name ||
        authUser.email?.split('@')[0] ||
        'FastDelivery User';
      const phone = authUser.user_metadata?.phone || '';
      const { data: inserted } = await supabase
        .from('fd_profiles')
        .upsert(
          {
            id: authUser.id,
            full_name: fullName,
            email: authUser.email,
            phone,
            role: 'customer',
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single();
      activeProfile = inserted;
    }

    setProfile(activeProfile || null);

    if (activeProfile) {
      const { data: partner } = await supabase
        .from('fd_partners')
        .select('*')
        .eq('user_id', authUser.id)
        .maybeSingle();
      setPartnerProfile(partner || null);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!mounted) return;
      const authUser = session?.user ?? null;
      setUser(authUser);
      if (authUser) {
        await ensureAndLoadProfile(authUser);
      }
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const authUser = session?.user ?? null;
      setUser(authUser);
      if (authUser) {
        await ensureAndLoadProfile(authUser);
      } else {
        setProfile(null);
        setPartnerProfile(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [ensureAndLoadProfile]);

  const refreshProfile = useCallback(async () => {
    if (user) {
      await ensureAndLoadProfile(user);
    }
  }, [user, ensureAndLoadProfile]);

const signOut = async () => {
  try {
    if (supabase) {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) console.error('Supabase signOut error:', error);
    }
  } catch (err) {
    console.error('Logout failed:', err);
  } finally {
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith('sb-') && key.endsWith('-auth-token')) {
        localStorage.removeItem(key);
      }
    });
    sessionStorage.clear();
    setUser(null);
    setProfile(null);
    setPartnerProfile(null);
  }
};
  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        partnerProfile,
        loading,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
