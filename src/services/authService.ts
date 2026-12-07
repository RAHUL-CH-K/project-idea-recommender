import type { AuthError, Session, Subscription, User } from '@supabase/supabase-js';
import { ACADEMIC_YEARS, DIFFICULTY_LEVELS, PROJECT_DOMAINS } from '../data/seedData.ts';
import type {
  AcademicYear,
  DifficultyLevel,
  ProjectDomain,
  SkillProficiency,
  StudentProfile,
} from '../types/index.ts';
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient.ts';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  university: string;
  academicYear: AcademicYear;
  department: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthActionResult {
  user: User | null;
  session: Session | null;
  requiresEmailConfirmation: boolean;
  message: string;
}

function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

function sanitizeStringArray(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return fallback;
  const cleaned = value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim());
  return cleaned.length > 0 ? cleaned : fallback;
}

export function formatSupabaseAuthError(error: unknown): string {
  if (!error) {
    return 'Authentication failed. Please try again.';
  }

  const rawMessage =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as AuthError).message)
      : error instanceof Error
        ? error.message
        : String(error);

  const normalized = rawMessage.toLowerCase();

  if (normalized.includes('invalid login credentials')) {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (normalized.includes('email not confirmed')) {
    return 'Please verify your email address before signing in. Check your inbox for the confirmation link.';
  }
  if (
    normalized.includes('already registered') ||
    normalized.includes('already exists') ||
    normalized.includes('duplicate')
  ) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (normalized.includes('password should be at least') || normalized.includes('weak password')) {
    return 'Password is too weak. Use at least 8 characters with letters and numbers.';
  }
  if (normalized.includes('rate limit') || normalized.includes('too many requests')) {
    return 'Too many authentication attempts. Please wait a moment and try again.';
  }
  if (normalized.includes('provider is not enabled') || normalized.includes('unsupported provider')) {
    return 'Google OAuth is not enabled yet in the Supabase Dashboard. Configure the Google provider under Authentication -> Providers.';
  }
  if (normalized.includes('invalid email') || normalized.includes('unable to validate email')) {
    return 'Please enter a valid email address.';
  }

  return rawMessage || 'Authentication failed. Please try again.';
}

export function mapSupabaseUserToStudentProfile(user: User): StudentProfile {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const email = user.email ?? (typeof meta.email === 'string' ? meta.email : '');
  const fallbackName = email ? email.split('@')[0] : 'Student';

  const name =
    (typeof meta.name === 'string' && meta.name.trim()) ||
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    fallbackName;

  const university =
    typeof meta.university === 'string' ? meta.university.trim() : '';

  const department =
    typeof meta.department === 'string' ? meta.department.trim() : '';

  const academicYear: AcademicYear | '' = isOneOf(meta.academicYear, ACADEMIC_YEARS)
    ? meta.academicYear
    : '';

  const preferredDomain: ProjectDomain | '' = isOneOf(meta.preferredDomain, PROJECT_DOMAINS)
    ? meta.preferredDomain
    : '';

  const difficultyPreference: DifficultyLevel | '' = isOneOf(
    meta.difficultyPreference,
    DIFFICULTY_LEVELS,
  )
    ? meta.difficultyPreference
    : '';

  const skills = sanitizeStringArray(meta.skills, []);
  const rawProfs =
    meta.skillProficiencies && typeof meta.skillProficiencies === 'object'
      ? (meta.skillProficiencies as Record<string, unknown>)
      : {};
  const skillProficiencies: Record<string, SkillProficiency> = {};
  for (const s of skills) {
    const val = rawProfs[s];
    skillProficiencies[s] =
      val === 'Beginner' || val === 'Intermediate' || val === 'Advanced'
        ? val
        : 'Intermediate';
  }
  const interests = sanitizeStringArray(meta.interests, []);

  const bio = typeof meta.bio === 'string' ? meta.bio.trim() : '';
  const openToCollaboration = Boolean(meta.openToCollaboration);

  return {
    id: user.id,
    name,
    email,
    university,
    academicYear,
    department,
    skills,
    skillProficiencies,
    interests,
    preferredDomain,
    difficultyPreference,
    openToCollaboration,
    bio,
    isDemoAccount: false,
  };
}

export async function registerWithEmail(
  payload: RegisterPayload,
): Promise<AuthActionResult> {
  const supabase = getSupabaseClient();
  const cleanEmail = payload.email.trim().toLowerCase();
  const cleanName = payload.name.trim();
  const cleanUniversity = payload.university.trim();
  const cleanDepartment = payload.department.trim() || 'Computer Science';

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password: payload.password,
    options: {
      emailRedirectTo:
        typeof window !== 'undefined' ? window.location.origin : undefined,
      data: {
        name: cleanName,
        full_name: cleanName,
        university: cleanUniversity,
        academicYear: payload.academicYear,
        department: cleanDepartment,
        preferredDomain: '',
        difficultyPreference: '',
        skills: [],
        interests: [],
        openToCollaboration: false,
        bio: `${payload.academicYear} ${cleanDepartment} undergraduate at ${cleanUniversity}.`,
      },
    },
  });

  if (error) {
    throw new Error(formatSupabaseAuthError(error));
  }

  // Supabase returns a user with empty identities when email confirmation is enabled
  // and the email already belongs to an existing account.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw new Error(
      'An account with this email already exists. Please sign in instead.',
    );
  }

  if (!data.session) {
    return {
      user: data.user,
      session: null,
      requiresEmailConfirmation: true,
      message:
        'Account created. Check your email inbox to confirm your address, then sign in.',
    };
  }

  return {
    user: data.user,
    session: data.session,
    requiresEmailConfirmation: false,
    message: 'Account created and signed in with Supabase Auth.',
  };
}

export async function loginWithEmail(payload: LoginPayload): Promise<AuthActionResult> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: payload.email.trim().toLowerCase(),
    password: payload.password,
  });

  if (error) {
    throw new Error(formatSupabaseAuthError(error));
  }

  return {
    user: data.user,
    session: data.session,
    requiresEmailConfirmation: false,
    message: 'Signed in successfully.',
  };
}

export async function loginWithGoogle(): Promise<void> {
  const supabase = getSupabaseClient();
  const redirectTo =
    typeof window !== 'undefined' ? window.location.origin : undefined;

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        access_type: 'offline',
        prompt: 'select_account',
      },
    },
  });

  if (error) {
    throw new Error(formatSupabaseAuthError(error));
  }
}

export async function sendPasswordResetEmail(email: string): Promise<void> {
  const supabase = getSupabaseClient();
  const redirectTo =
    typeof window !== 'undefined' ? window.location.origin : undefined;

  const { error } = await supabase.auth.resetPasswordForEmail(
    email.trim().toLowerCase(),
    { redirectTo },
  );

  if (error) {
    throw new Error(formatSupabaseAuthError(error));
  }
}

export async function logoutUser(): Promise<void> {
  if (!isSupabaseConfigured) return;
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(formatSupabaseAuthError(error));
  }
}

export async function getCurrentSession(): Promise<Session | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new Error(formatSupabaseAuthError(error));
  }
  return data.session;
}

export function onAuthSessionChange(
  callback: (event: string, session: Session | null) => void,
): Subscription | null {
  if (!isSupabaseConfigured) return null;
  const supabase = getSupabaseClient();
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session);
  });
  return data.subscription;
}

export async function updateStudentProfileMetadata(
  profile: Omit<StudentProfile, 'id' | 'isDemoAccount'>,
): Promise<User> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.updateUser({
    data: {
      name: profile.name,
      full_name: profile.name,
      university: profile.university,
      academicYear: profile.academicYear,
      department: profile.department,
      preferredDomain: profile.preferredDomain,
      difficultyPreference: profile.difficultyPreference,
      skills: profile.skills,
      skillProficiencies: profile.skillProficiencies ?? {},
      interests: profile.interests,
      openToCollaboration: Boolean(profile.openToCollaboration),
      bio: profile.bio,
    },
  });

  if (error || !data.user) {
    throw new Error(
      error
        ? formatSupabaseAuthError(error)
        : 'Unable to save profile changes to Supabase Auth.',
    );
  }

  return data.user;
}
