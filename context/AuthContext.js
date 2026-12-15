'use client';
import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { getValidAccessToken } from '@/utils/api';

const AuthContext = createContext(null);

const PROFILE_CACHE_KEY = 'ptms_profile_cache';

/** Last known profile for instant first paint (always re-validated in the background). */
function readCachedProfile(userId) {
  try {
    const raw = localStorage.getItem(PROFILE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed._id === userId ? parsed : null;
  } catch {
    return null;
  }
}

function writeCachedProfile(profile) {
  try {
    if (profile) localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(profile));
    else localStorage.removeItem(PROFILE_CACHE_KEY);
  } catch {}
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const userRef = useRef(null);
  const inflight = useRef(new Map());

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // De-duplicated profile fetch: login(), the SIGNED_IN event and the initial
  // session restore often ask for the same profile at the same moment.
  const fetchProfile = useCallback((authUser) => {
    if (!authUser) return Promise.resolve(null);
    const pending = inflight.current.get(authUser.id);
    if (pending) return pending;

    const request = (async () => {
      try {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', authUser.id)
          .single();
        if (error || !profile || profile.is_active === false) return null;
        return serializeProfile(profile);
      } catch {
        return null;
      }
    })().finally(() => {
      inflight.current.delete(authUser.id);
    });

    inflight.current.set(authUser.id, request);
    return request;
  }, []);

  useEffect(() => {
    let mounted = true;

    // 1. Restore session on first load.
    //    If we have a cached profile for this session, paint the app immediately
    //    and re-validate in the background (stale-while-revalidate).
    supabase.auth.getSession()
      .then(async ({ data: { session } }) => {
        if (!mounted) return;
        if (session?.user) {
          const cached = readCachedProfile(session.user.id);
          if (cached) {
            setUser(cached);
            setLoading(false);
          }
          const profile = await fetchProfile(session.user);
          if (mounted) {
            if (!profile) {
              // If the user account was deleted or deactivated, clear stale session tokens
              const { data: check, error: authErr } = await supabase.auth.getUser();
              if (authErr || !check?.user || !(await fetchProfile(check.user))) {
                writeCachedProfile(null);
                setUser(null);
                await supabase.auth.signOut();
              }
            } else {
              setUser(profile);
              writeCachedProfile(profile);
            }
          }
        }
        if (mounted) setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to restore auth session (network offline or blocked by ad-blocker):', err);
        if (mounted) setLoading(false);
      });

    // 2. Listen for auth events — callback MUST be synchronous for Supabase.
    //    Use setTimeout(0) to escape the internal Supabase lock before doing
    //    async work (fetchProfile) or navigation (window.location.href).
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!mounted) return;

        if (event === 'SIGNED_IN' && session?.user) {
          // supabase-js re-emits SIGNED_IN when the tab regains focus. If this
          // user is already loaded there is nothing to do — skip the refetch.
          if (userRef.current?._id === session.user.id) return;

          // Defer async profile fetch outside the Supabase lock
          setTimeout(async () => {
            if (!mounted) return;
            const profile = await fetchProfile(session.user);
            if (mounted) {
              setUser(profile);
              writeCachedProfile(profile);
              setLoading(false);
            }
          }, 0);
        } else if (event === 'SIGNED_OUT') {
          // Clear state synchronously, then redirect after the lock releases
          writeCachedProfile(null);
          setUser(null);
          setLoading(false);
          setTimeout(() => {
            if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
              window.location.href = '/login';
            }
          }, 0);
        } else if (event === 'TOKEN_REFRESHED' && session?.user) {
          setTimeout(async () => {
            if (!mounted) return;
            const profile = await fetchProfile(session.user);
            if (mounted) {
              setUser(profile);
              writeCachedProfile(profile);
            }
          }, 0);
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      if (error.message === 'Invalid login credentials') {
        throw new Error('Invalid email or password');
      }
      throw new Error(error.message);
    }
    const profile = await fetchProfile(data.user);
    if (!profile) {
      await supabase.auth.signOut();
      throw new Error('No account found with this email or it has been deactivated.');
    }
    setUser(profile);
    writeCachedProfile(profile);
    return profile;
  };

  const register = async (payload) => {
    const { email, password } = payload;
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    return await login(email, password);
  };

  const logout = () => {
    // Just call signOut — the SIGNED_OUT event handler above
    // clears state and redirects to /login.
    supabase.auth.signOut();
  };

  const updateUser = (updates) => setUser((prev) => ({ ...prev, ...updates }));

  const getToken = async () => {
    return await getValidAccessToken();
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser, getToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

function serializeProfile(profile) {
  if (!profile) return null;
  return {
    _id: profile.id,
    name: profile.name || '',
    email: profile.email || '',
    role: profile.role || 'student',
    phone: profile.phone || '',
    gender: profile.gender || '',
    profileImage: profile.profile_image || '',
    // reset_token and reset_token_expiry are intentionally omitted from
    // the client-side session object. Tokens are only returned by the
    // server-side generateResetToken endpoint to the requesting admin.
    isActive: profile.is_active !== false,
    createdAt: profile.created_at,
    updatedAt: profile.updated_at,
  };
}
