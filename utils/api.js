/**
 * api.js — Central data layer
 *
 * All methods now call Supabase directly from the browser using the anon key +
 * the authenticated session. RLS policies enforce role-based access server-side.
 *
 * The public interface (method signatures and response shapes) is kept identical
 * to the previous fetch-based version so no page components need to change.
 */
import { createClient } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabaseClient';
import { serializeUser, serializeStudent, serializeLocation, serializeVisit, serializeNotification } from '@/lib/serializers';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// ── Internal helpers ─────────────────────────────────────────

/**
 * Read the current auth user from the locally stored session.
 *
 * `supabase.auth.getUser()` performs a network round-trip to the auth server on
 * every call, which added a noticeable delay to every list/get/update. The
 * session is already validated and auto-refreshed by supabase-js, and RLS
 * enforces access server-side, so reading it locally is both safe and instant.
 */
async function getAuthUser() {
  const { data: { session } } = await supabase.auth.getSession();
  return session?.user || null;
}

// Role lookups are cached briefly per user so we don't re-query `profiles`
// before every request. (Client-side scoping only; RLS is the real guard.)
const ROLE_TTL_MS = 5 * 60 * 1000;
const roleCache = new Map();

async function getCurrentRole(userId) {
  if (!userId) return 'student';
  const hit = roleCache.get(userId);
  if (hit && Date.now() - hit.at < ROLE_TTL_MS) return hit.role;

  const { data } = await supabase.from('profiles').select('role').eq('id', userId).single();
  const role = data?.role || 'student';
  if (data?.role) roleCache.set(userId, { role, at: Date.now() });
  return role;
}

/**
 * Check whether a JWT's `exp` claim is missing or within `marginSec` of expiring.
 */
function isJwtExpiringSoon(jwt, marginSec = 30) {
  if (!jwt || typeof jwt !== 'string') return true;
  try {
    const parts = jwt.split('.');
    if (parts.length !== 3) return false;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    if (!payload?.exp) return false;
    return payload.exp * 1000 - Date.now() < marginSec * 1000;
  } catch {
    return false;
  }
}

/**
 * Retrieve a fresh access token, refreshing the Supabase session automatically
 * if the locally cached token is missing or expired (e.g. after tab sleep).
 */
export async function getValidAccessToken({ forceRefresh = false } = {}) {
  if (!forceRefresh) {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.access_token && !isJwtExpiringSoon(session.access_token)) {
      return session.access_token;
    }
  }
  const { data, error } = await supabase.auth.refreshSession();
  if (!error && data?.session?.access_token) {
    return data.session.access_token;
  }
  // Fallback to whatever session exists if offline/transient
  const { data: { session: fallback } } = await supabase.auth.getSession();
  return fallback?.access_token || null;
}

/**
 * Perform an authenticated fetch to internal `/api/*` routes.
 * Automatically refreshes the session and retries once on HTTP 401; if the
 * session was revoked or the logged-in user was deleted, signs out cleanly.
 */
async function fetchWithAuth(url, options = {}) {
  let token = await getValidAccessToken();
  const buildInit = (jwt) => ({
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
      ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}),
    },
  });

  let res = await fetch(url, buildInit(token));
  if (res.status === 401) {
    const refreshedToken = await getValidAccessToken({ forceRefresh: true });
    if (refreshedToken && refreshedToken !== token) {
      res = await fetch(url, buildInit(refreshedToken));
    }
    if (res.status === 401) {
      // Verify whether the auth session itself is dead (e.g. account deleted or token revoked)
      const { data: userCheck, error: userErr } = await supabase.auth.getUser();
      if (userErr || !userCheck?.user) {
        await supabase.auth.signOut();
        const isAr = typeof document !== 'undefined' && document.documentElement?.lang === 'ar';
        throw new Error(
          isAr
            ? 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً'
            : 'Session expired. Please sign in again.'
        );
      }
    }
  }
  return res;
}

/** Get the current authenticated user */
async function getCurrentUser() {
  return getAuthUser();
}

// Explicit column lists avoid pulling sensitive reset tokens over the wire and
// skip large base64 `profile_image` strings whenever avatars are not displayed.
const PROFILE_COLS_NO_AVATAR = 'id, name, email, role, phone, gender, is_active, created_at, updated_at';
const PROFILE_COLS_WITH_AVATAR = 'id, name, email, role, phone, gender, profile_image, is_active, created_at, updated_at';

/** Throw a standardized error from a Supabase query */
function throwError(error, fallback = 'Request failed') {
  throw new Error(error?.message || fallback);
}

// ── Auth ─────────────────────────────────────────────────────

export const api = {
  auth: {
    /**
     * Login: handled entirely by AuthContext (supabase.auth.signInWithPassword).
     * This stub is kept for backward compat with any direct api.auth.login calls.
     */
    login: async (body) => {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: body.email,
        password: body.password,
      });
      if (error) throwError(error, 'Invalid email or password');
      return data;
    },

    /** Registration via client-side signUp */
    /** Registration via server-side to bypass SMTP and verification */
    register: async (body) => {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      return { user: data.user };
    },

    /** Get current user profile from Supabase */
    me: async () => {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error('Unauthorized');
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
      if (error || !profile) throw new Error('User not found');
      return { user: serializeUser(profile) };
    },

    /** Forgot password — delegates to server-side route so token is generated
     *  server-side (not in the browser) and RLS is not involved. */
    forgotPassword: async (body) => {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: body.email }),
      });
      const data = await res.json();
      return { message: data.message || 'If the email exists, a reset token has been generated. Please contact your administrator to retrieve it.' };
    },

    /** Reset password using the token stored in profiles */
    resetPassword: async (body) => {
      const { token, password } = body;
      if (!token || !password) throw new Error('Token and password required');
      if (password.length < 8) throw new Error('Password must be at least 8 characters');

      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Password reset failed');

      return { message: 'Password reset successfully' };
    },
  },

  // ── Users ─────────────────────────────────────────────────

  users: {
    /** List users — admin only (RLS enforces this via is_admin()) */
    list: async (params = {}) => {
      const page = parseInt(params.page) || 1;
      const limit = parseInt(params.limit) || 10;
      const role = params.role;
      const search = params.search || '';

      const cols = params.includeAvatar === false ? PROFILE_COLS_NO_AVATAR : PROFILE_COLS_WITH_AVATAR;

      let query = supabase
        .from('profiles')
        .select(cols, { count: 'exact' })
        .eq('is_active', true);

      if (role) query = query.eq('role', role);
      if (search) query = query.ilike('name', `%${search}%`);

      const { data: profiles, count, error } = await query
        .order('name', { ascending: true })
        .range((page - 1) * limit, page * limit - 1);

      if (error) throwError(error, 'Error fetching users');

      const users = (profiles || []).map(serializeUser);
      const total = count || 0;
      return { users, total, page, totalPages: Math.ceil(total / limit) };
    },

    /** Get a single user by id */
    get: async (id) => {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single();
      if (error || !profile) throw new Error('User not found');
      return { user: serializeUser(profile) };
    },

    /** Create user — admin-only server-side route to bypass email verification */
    create: async (body) => {
      const res = await fetchWithAuth('/api/users', {
        method: 'POST',
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create user');
      }

      return { message: 'User created successfully', user: data.user };
    },


    /** Update user — client-side profile and auth updates */
    update: async (id, body) => {
      const authUser = await getAuthUser();

      // If updating own auth credentials
      if (authUser && authUser.id === id) {
        if (body.password) {
          const { error: authError } = await supabase.auth.updateUser({ password: body.password });
          if (authError) throw new Error(authError.message);
        }
        if (body.email) {
          const { error: authError } = await supabase.auth.updateUser({ email: body.email });
          if (authError) throw new Error(authError.message);
        }
      }

      // Update profiles table fields
      const updateData = {};
      if (body.name !== undefined) updateData.name = body.name;
      if (body.phone !== undefined) updateData.phone = body.phone;
      if (body.gender !== undefined) updateData.gender = body.gender;
      if (body.profileImage !== undefined) updateData.profile_image = body.profileImage;

      if (Object.keys(updateData).length > 0) {
        const { data: profile, error } = await supabase
          .from('profiles')
          .update(updateData)
          .eq('id', id)
          .select()
          .single();
        if (error) throwError(error, 'Profile update failed');
        return { message: 'User updated', user: serializeUser(profile) };
      }

      return { message: 'User updated' };
    },

    /** Delete user — calls the secure backend route to remove them from Supabase Auth and database */
    delete: async (id) => {
      const res = await fetchWithAuth(`/api/users/${id}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete user');
      }
      return { message: 'User deleted successfully' };
    },

    /** Generate a reset token for a user (admin only) — delegates to server-side route
     *  so the token is generated by Node crypto, not in the browser. */
    generateResetToken: async (id) => {
      const res = await fetchWithAuth(`/api/users/${id}/reset-token`, {
        method: 'POST',
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate reset token');

      return {
        message: 'Reset token generated successfully',
        resetToken: data.resetToken,
        resetTokenExpiry: data.resetTokenExpiry,
      };
    },

    /** List all currently active (non-expired) reset tokens (admin only) */
    listResetTokens: async () => {
      const res = await fetchWithAuth('/api/users/reset-tokens', {
        method: 'GET',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load reset tokens');
      return { tokens: data.tokens || [] };
    },

    /** Delete (revoke) a user's active reset token (admin only) */
    revokeResetToken: async (id) => {
      const res = await fetchWithAuth(`/api/users/${id}/reset-token`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete reset token');
      return { message: data.message || 'Reset token deleted successfully' };
    },

    /** Update user details (admin only) — calls the secure backend route */
    adminUpdate: async (id, body) => {
      const res = await fetchWithAuth(`/api/users/${id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update user');
      }
      return data;
    },
  },

  // ── Students ──────────────────────────────────────────────

  students: {
    /** List students with pagination, search, and filters */
    list: async (params = {}) => {
      const page = parseInt(params.page) || 1;
      const limit = parseInt(params.limit) || 10;
      const search = params.search || '';
      const locationId = params.locationId;
      const status = params.status;

      // Fetch current user role to apply client-side role scoping
      const authUser = await getAuthUser();
      const role = await getCurrentRole(authUser?.id);

      const studentProfileCols = params.includeAvatar === false ? PROFILE_COLS_NO_AVATAR : PROFILE_COLS_WITH_AVATAR;

      let query = supabase
        .from('students')
        .select(`
          *,
          profiles!user_id(${studentProfileCols}),
          locations(*),
          teacher:profiles!teacher_id(${PROFILE_COLS_NO_AVATAR})
        `);

      if (locationId) query = query.eq('location_id', locationId);
      if (status) query = query.eq('status', status);
      // RLS handles teacher/student scoping; but we also add it here for
      // explicit query scoping when role is known:
      if (role === 'teacher') query = query.eq('teacher_id', authUser.id);

      // Run the students and visits queries concurrently (one round-trip instead of two)
      const [{ data: rawStudents, error }, { data: rawVisits }] = await Promise.all([
        query,
        supabase.from('visits').select('student_id, visited_at'),
      ]);
      if (error) throwError(error, 'Error fetching students');
      const visits = rawVisits || [];

      // Helper: clear inactive teacher reference
      const cleanStudentTeacher = (student) => {
        const teacherProfile = Array.isArray(student.teacher) ? student.teacher[0] : student.teacher;
        if (teacherProfile && teacherProfile.is_active === false) {
          student.teacher = null;
          student.teacher_id = null;
        }
        return student;
      };

      // Filter out orphaned records & apply search
      let processed = (rawStudents || [])
        .filter(s => {
          const userProfile = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
          return userProfile !== null && userProfile !== undefined;
        })
        .map(cleanStudentTeacher);

      if (search) {
        processed = processed.filter(s => {
          const userProfile = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
          const matchesName = userProfile?.name?.toLowerCase().includes(search.toLowerCase());
          const matchesEmail = role !== 'teacher' && userProfile?.email?.toLowerCase().includes(search.toLowerCase());
          return matchesName || matchesEmail;
        });
      }

      // Sort by name
      processed.sort((a, b) => {
        const aProfile = Array.isArray(a.profiles) ? a.profiles[0] : a.profiles;
        const bProfile = Array.isArray(b.profiles) ? b.profiles[0] : b.profiles;
        return (aProfile?.name || '').localeCompare(bProfile?.name || '', 'ar');
      });

      const total = processed.length;
      const paginated = processed.slice((page - 1) * limit, page * limit);

      const students = paginated.map(s => {
        const userProfile = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
        const locationData = Array.isArray(s.locations) ? s.locations[0] : s.locations;
        const teacherProfile = Array.isArray(s.teacher) ? s.teacher[0] : s.teacher;

        const serialized = serializeStudent(s, userProfile, locationData, teacherProfile);

        // Hide email for teacher role
        if (role === 'teacher' && serialized.userId) {
          delete serialized.userId.email;
        }

        // Enrich with visit info
        const visit = visits.find(v => v.student_id === s.id);
        return {
          ...serialized,
          isVisited: !!visit,
          visitDate: visit ? visit.visited_at : null,
        };
      });

      return { students, total, page, totalPages: Math.ceil(total / limit) };
    },

    /** Get a single student by id */
    get: async (id) => {
      const { data: student, error } = await supabase
        .from('students')
        .select(`
          *,
          profiles!user_id(*),
          locations(*),
          teacher:profiles!teacher_id(*)
        `)
        .eq('id', id)
        .maybeSingle();

      if (error || !student) throw new Error('Student not found');

      const { data: visit } = await supabase
        .from('visits')
        .select('*')
        .eq('student_id', student.id)
        .maybeSingle();

      const userProfile = Array.isArray(student.profiles) ? student.profiles[0] : student.profiles;
      const locationData = Array.isArray(student.locations) ? student.locations[0] : student.locations;
      const teacherProfile = Array.isArray(student.teacher) ? student.teacher[0] : student.teacher;

      const serialized = serializeStudent(student, userProfile, locationData, teacherProfile);
      return {
        student: {
          ...serialized,
          isVisited: !!visit,
          visitDate: visit ? visit.visited_at : null,
        },
      };
    },

    /** Get the current student's own profile */
    my: async () => {
      const authUser = await getAuthUser();
      if (!authUser) throw new Error('Unauthorized');

      const { data: student, error } = await supabase
        .from('students')
        .select(`
          *,
          profiles!user_id(*),
          locations(*),
          teacher:profiles!teacher_id(*)
        `)
        .eq('user_id', authUser.id)
        .maybeSingle();

      if (error || !student) throw new Error('Student profile not found');

      const userProfile = Array.isArray(student.profiles) ? student.profiles[0] : student.profiles;
      const locationData = Array.isArray(student.locations) ? student.locations[0] : student.locations;
      const teacherProfile = Array.isArray(student.teacher) ? student.teacher[0] : student.teacher;

      return { student: serializeStudent(student, userProfile, locationData, teacherProfile) };
    },

    /** Update a student record */
    update: async (id, body) => {
      const { university, pharmacyName, pharmacyNotes, startDate, endDate, locationId, latitude, longitude, teacherId, status, attendanceStart, attendanceEnd, trainingDays } = body;

      // Get current user role to enforce permission logic
      const authUser = await getAuthUser();
      const role = await getCurrentRole(authUser?.id);

      const updateData = {};
      if (university !== undefined) updateData.university = university;
      if (pharmacyName !== undefined) updateData.pharmacy_name = pharmacyName;
      if (startDate !== undefined) updateData.start_date = startDate || null;
      if (endDate !== undefined) updateData.end_date = endDate || null;
      if (locationId !== undefined) updateData.location_id = locationId || null;
      if (latitude !== undefined) updateData.latitude = latitude || null;
      if (longitude !== undefined) updateData.longitude = longitude || null;
      if (teacherId !== undefined) updateData.teacher_id = teacherId || null;
      if (status !== undefined && role === 'admin') updateData.status = status;
      if (attendanceStart !== undefined) updateData.attendance_start = attendanceStart || null;
      if (attendanceEnd !== undefined) updateData.attendance_end = attendanceEnd || null;
      if (pharmacyNotes !== undefined) updateData.pharmacy_notes = pharmacyNotes;
      if (trainingDays !== undefined) {
        // Allowlist of valid training day values; reject unknown entries
        const VALID_DAYS = new Set([
          'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday',
          'saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday',
          'السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة',
        ]);
        const sanitizedDays = Array.isArray(trainingDays)
          ? trainingDays
              .filter(d => typeof d === 'string' && VALID_DAYS.has(d))
              .slice(0, 7)
          : [];
        updateData.training_days = sanitizedDays;
      }

      // Notify student of teacher assignment change
      if (teacherId !== undefined) {
        const { data: existing } = await supabase
          .from('students')
          .select('teacher_id, user_id')
          .eq('id', id)
          .single();

        if (existing && teacherId !== existing.teacher_id) {
          await supabase.from('notifications').insert({
            user_id: existing.user_id,
            message: 'A teacher has been assigned to your profile.',
            type: 'info',
          });
        }
      }

      if (Object.keys(updateData).length > 0) {
        let { error } = await supabase.from('students').update(updateData).eq('id', id);
        // Fallback resilience: if training_days column is not yet present in Supabase cache
        if (error && error.message?.includes('training_days')) {
          console.warn('training_days column missing in Supabase schema cache; retrying update without it...');
          delete updateData.training_days;
          const retry = await supabase.from('students').update(updateData).eq('id', id);
          error = retry.error;
        }
        if (error) throwError(error, 'Update failed');
      }

      const { data: updatedStudent } = await supabase.from('students').select('*').eq('id', id).single();
      return { message: 'Student updated', student: updatedStudent };
    },

    /** Bulk update — set global training end date (admin only) */
    updateBulk: async (body) => {
      const { endDate } = body;

      // 1. Save as global setting
      const { error: settingError } = await supabase
        .from('settings')
        .upsert({ key: 'defaultTrainingEndDate', value: endDate || '' }, { onConflict: 'key' });
      if (settingError) throwError(settingError, 'Error saving global setting');

      // 2. Update all active/completed students
      const { error: updateError } = await supabase
        .from('students')
        .update({ end_date: endDate || null })
        .in('status', ['active', 'completed']);
      if (updateError) throwError(updateError, 'Error updating students');

      return {
        message: 'Global end date saved.',
        defaultTrainingEndDate: endDate || null,
      };
    },

    /** Get the global training end date setting */
    getGlobalEndDate: async () => {
      const { data: setting } = await supabase
        .from('settings')
        .select('value')
        .eq('key', 'defaultTrainingEndDate')
        .maybeSingle();
      return { defaultTrainingEndDate: setting?.value || null };
    },

    /** Get whether student edits are locked */
    getLockStudentEdits: async () => {
      const { data: setting } = await supabase
        .from('settings')
        .select('value')
        .eq('key', 'lockStudentEdits')
        .maybeSingle();
      return { lockStudentEdits: setting?.value === 'true' };
    },

    /** Set whether student edits are locked */
    setLockStudentEdits: async (lockValue) => {
      const { error } = await supabase
        .from('settings')
        .upsert({ key: 'lockStudentEdits', value: lockValue ? 'true' : 'false' }, { onConflict: 'key' });
      if (error) throwError(error, 'Error saving lock setting');
      return { lockStudentEdits: lockValue };
    },
  },

  // ── Teachers ──────────────────────────────────────────────

  teachers: {
    /** List all active teachers */
    list: async () => {
      const { data: rawTeachers, error } = await supabase
        .from('profiles')
        .select(`${PROFILE_COLS_NO_AVATAR}, teachers!user_id(*)`)
        .eq('role', 'teacher')
        .eq('is_active', true)
        .order('name', { ascending: true });

      if (error) throwError(error, 'Error fetching teachers');

      const teachers = (rawTeachers || []).map(p => {
        const userProfile = serializeUser(p);
        const teacherObj = Array.isArray(p.teachers) ? p.teachers[0] : p.teachers;
        return {
          ...userProfile,
          profile: teacherObj ? {
            _id: teacherObj.id,
            department: teacherObj.department || '',
            specialty: teacherObj.specialty || '',
          } : null,
        };
      });

      return { teachers };
    },
  },

  // ── Locations ─────────────────────────────────────────────

  locations: {
    /** List locations, optionally including inactive ones */
    list: async (params = {}) => {
      let query = supabase.from('locations').select('*');
      if (!params.all) {
        query = query.eq('is_active', true);
      }
      const { data: rawLocations, error } = await query
        .order('city', { ascending: true })
        .order('name', { ascending: true });

      if (error) throwError(error, 'Error fetching locations');
      return { locations: (rawLocations || []).map(serializeLocation) };
    },

    /** Create a new location (admin only) */
    create: async (body) => {
      const { name, city, region } = body;
      if (!name || !city) throw new Error('Name and city are required');

      const { data: location, error } = await supabase
        .from('locations')
        .insert({ name, city, region: region || '' })
        .select()
        .single();

      if (error) throwError(error, 'Error creating location');
      return { message: 'Location created', location: serializeLocation(location) };
    },

    /** Update a location (admin only) */
    update: async (id, body) => {
      const { name, city, region, isActive } = body;
      const updateData = {};
      if (name !== undefined) updateData.name = name;
      if (city !== undefined) updateData.city = city;
      if (region !== undefined) updateData.region = region;
      if (isActive !== undefined) updateData.is_active = isActive;

      const { data: location, error } = await supabase
        .from('locations')
        .update(updateData)
        .eq('id', id)
        .select()
        .maybeSingle();

      if (error || !location) throw new Error('Location not found');
      return { message: 'Location updated', location: serializeLocation(location) };
    },

    /** Delete a location permanently (admin only) */
    delete: async (id) => {
      // Unassign this location from all students first
      await supabase
        .from('students')
        .update({ location_id: null })
        .eq('location_id', id);

      const { error } = await supabase
        .from('locations')
        .delete()
        .eq('id', id);

      if (error) throwError(error, 'Delete failed');
      return { message: 'Location deleted' };
    },
  },

  // ── Visits ────────────────────────────────────────────────

  visits: {
    /** Record a new visit (teacher only) */
    create: async (body) => {
      const { studentId, notes } = body;
      if (!studentId) throw new Error('studentId is required');

      const authUser = await getAuthUser();

      // Check if already visited
      const { data: existingVisit } = await supabase
        .from('visits')
        .select('id')
        .eq('student_id', studentId)
        .maybeSingle();

      if (existingVisit) throw new Error('Student has already been visited');

      // Get teacher name
      const { data: teacher } = await supabase
        .from('profiles')
        .select('name')
        .eq('id', authUser.id)
        .single();

      if (!teacher) throw new Error('Teacher not found');

      // Get student info
      const { data: student } = await supabase
        .from('students')
        .select(`*, profiles!user_id(*)`)
        .eq('id', studentId)
        .single();

      if (!student) throw new Error('Student not found');

      const studentProfile = Array.isArray(student.profiles) ? student.profiles[0] : student.profiles;
      const studentName = studentProfile?.name || 'Student';
      const studentUserId = studentProfile?.id;

      // Create visit record
      const { data: visit, error: createError } = await supabase
        .from('visits')
        .insert({
          student_id: studentId,
          teacher_id: authUser.id,
          teacher_name: teacher.name,
          student_name: studentName,
          notes: notes || '',
          visited_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (createError) throwError(createError, 'Error recording visit');

      // Mark student as completed
      await supabase.from('students').update({ status: 'completed' }).eq('id', studentId);

      // Notify student
      if (studentUserId) {
        await supabase.from('notifications').insert({
          user_id: studentUserId,
          message: `Your training site was visited and confirmed.`,
          type: 'success',
        });
      }

      return { message: 'Visit recorded successfully', visit: serializeVisit(visit) };
    },

    /** List visits with optional filters */
    list: async (params = {}) => {
      const { studentId, teacherId } = params;

      const authUser = await getAuthUser();
      const role = await getCurrentRole(authUser?.id);

      let query = supabase.from('visits').select('*');

      if (studentId) query = query.eq('student_id', studentId);
      if (teacherId) query = query.eq('teacher_id', teacherId);

      // Role-based scoping (RLS also enforces this, but explicit is safer)
      if (role === 'teacher' && !studentId) {
        query = query.eq('teacher_id', authUser.id);
      }
      if (role === 'student') {
        const { data: myStudent } = await supabase
          .from('students')
          .select('id')
          .eq('user_id', authUser.id)
          .maybeSingle();

        if (myStudent) {
          query = query.eq('student_id', myStudent.id);
        } else {
          return { visits: [] };
        }
      }

      const { data: rawVisits, error } = await query
        .order('visited_at', { ascending: false })
        .limit(100);

      if (error) throwError(error, 'Error fetching visits');
      return { visits: (rawVisits || []).map(serializeVisit) };
    },
  },

  // ── Reports ───────────────────────────────────────────────

  reports: {
    /** Generate report data */
    get: async (params = {}) => {
      const { type, id: targetId } = params;

      const authUser = await getAuthUser();
      const role = await getCurrentRole(authUser?.id);

      let query = supabase
        .from('students')
        .select(`
          *,
          profile:profiles!user_id(id, name, email, phone, gender, is_active),
          location:locations!location_id(*),
          teacher:profiles!teacher_id(id, name, is_active)
        `);

      let visitsQuery = supabase.from('visits').select('*').order('visited_at', { ascending: false });
      let canFetchVisitsInParallel = true;

      if (role === 'teacher') {
        query = query.eq('teacher_id', authUser.id);
        visitsQuery = visitsQuery.eq('teacher_id', authUser.id);
      } else if (role === 'student') {
        query = query.eq('user_id', authUser.id);
        canFetchVisitsInParallel = false;
      } else if (type === 'teacher' && targetId) {
        query = query.eq('teacher_id', targetId);
        visitsQuery = visitsQuery.eq('teacher_id', targetId);
      } else if (type === 'student' && targetId) {
        query = query.eq('id', targetId);
        visitsQuery = visitsQuery.eq('student_id', targetId);
      }

      let students;
      let studentsError;
      let allVisits = [];

      if (canFetchVisitsInParallel) {
        const [studentsRes, visitsRes] = await Promise.all([query, visitsQuery]);
        students = studentsRes.data;
        studentsError = studentsRes.error;
        allVisits = visitsRes.data || [];
      } else {
        const studentsRes = await query;
        students = studentsRes.data;
        studentsError = studentsRes.error;
      }

      if (studentsError) throwError(studentsError, 'Error fetching students data');

      const validStudents = (students || []).filter(s => s.profile != null);

      if (!canFetchVisitsInParallel && validStudents.length > 0) {
        const studentIds = validStudents.map(s => s.id);
        const { data: visitsData } = await supabase
          .from('visits')
          .select('*')
          .in('student_id', studentIds)
          .order('visited_at', { ascending: false });
        allVisits = visitsData || [];
      }

      const reportsData = validStudents.map(student => {
        const serializedVisits = allVisits
          .filter(v => v.student_id === student.id)
          .map(serializeVisit);

        return {
          student: {
            id: student.id,
            name: student.profile?.name || '',
            email: role === 'teacher' ? undefined : student.profile?.email,
            phone: student.profile?.phone || '',
            gender: student.profile?.gender || '',
            university: student.university || '',
            pharmacyName: student.pharmacy_name || '',
            startDate: student.start_date || null,
            endDate: student.end_date || null,
            status: student.status || 'active',
            location: student.location?.name || null,
            city: student.location?.city || null,
            locationId: student.location?.id || null,
            latitude: student.latitude || null,
            longitude: student.longitude || null,
            teacher: (student.teacher && student.teacher.is_active !== false)
              ? student.teacher.name
              : null,
            trainingDays: student.training_days || [],
            attendanceStart: student.attendance_start || '',
            attendanceEnd: student.attendance_end || '',
            pharmacyNotes: student.pharmacy_notes || '',
          },
          visits: serializedVisits,
          visitCount: serializedVisits.length,
          lastVisit: serializedVisits[0]?.visitedAt || null,
        };
      });

      const stats = {
        totalStudents: reportsData.length,
        totalVisits: reportsData.reduce((acc, r) => acc + r.visitCount, 0),
        activeStudents: reportsData.filter(r => r.student.status === 'active').length,
        completedStudents: reportsData.filter(r => r.student.status === 'completed').length,
      };

      reportsData.sort((a, b) => (a.student.name || '').localeCompare(b.student.name || ''));

      return { reports: reportsData, stats };
    },
  },

  // ── Notifications ─────────────────────────────────────────

  notifications: {
    /** List notifications for the current user */
    list: async () => {
      const authUser = await getAuthUser();
      if (!authUser) throw new Error('Unauthorized');

      const [
        { data: notificationsData, error: fetchError },
        { count, error: countError },
      ] = await Promise.all([
        supabase
          .from('notifications')
          .select('*')
          .eq('user_id', authUser.id)
          .order('created_at', { ascending: false })
          .limit(20),
        supabase
          .from('notifications')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', authUser.id)
          .eq('is_read', false),
      ]);

      if (fetchError) throwError(fetchError, 'Error fetching notifications');
      if (countError) throwError(countError, 'Error fetching notifications count');

      return {
        notifications: (notificationsData || []).map(serializeNotification),
        unreadCount: count || 0,
      };
    },

    /** Mark all notifications as read */
    markAllRead: async () => {
      const authUser = await getAuthUser();
      if (!authUser) throw new Error('Unauthorized');

      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', authUser.id);

      if (error) throwError(error, 'Error updating notifications');
      return { message: 'All notifications marked as read' };
    },
  },
};

// Token generation has been moved to the server side.
// See: app/api/users/[id]/reset-token/route.js and app/api/auth/forgot-password/route.js
