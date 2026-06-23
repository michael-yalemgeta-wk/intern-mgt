'use server';

import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

export async function login(prevState: unknown, formData: FormData) {
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  if (!email || !password) {
    return { error: 'Email and password are required.' };
  }

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: error.message };
  }

  // Get user profile to check role and first_login status
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, first_login')
    .eq('id', data.user.id)
    .single();

  if (profileError || !profile) {
    // If no profile exists, sign out and error
    await supabase.auth.signOut();
    return { error: 'Failed to retrieve user profile. Please contact an admin.' };
  }

  // Check first login
  if (profile.first_login) {
    redirect('/change-password');
  }

  // Redirect based on role
  if (profile.role === 'admin') {
    redirect('/admin');
  } else {
    redirect('/');
  }
}

export async function changePassword(prevState: unknown, formData: FormData) {
  const password = formData.get('password') as string;
  const confirmPassword = formData.get('confirmPassword') as string;

  if (!password || !confirmPassword) {
    return { error: 'All fields are required.' };
  }

  if (password.length < 6) {
    return { error: 'Password must be at least 6 characters long.' };
  }

  if (password !== confirmPassword) {
    return { error: 'Passwords do not match.' };
  }

  const supabase = await createClient();

  // Update password in auth
  const { error: authError } = await supabase.auth.updateUser({
    password: password,
  });

  if (authError) {
    return { error: authError.message };
  }

  // Get current user id
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: 'User not authenticated.' };
  }

  // Update first_login status in profiles
  const { error: profileError } = await supabase
    .from('profiles')
    .update({ first_login: false })
    .eq('id', user.id);

  if (profileError) {
    return { error: 'Failed to update profile login status: ' + profileError.message };
  }

  // Fetch updated profile to redirect to correct dashboard
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role === 'admin') {
    redirect('/admin');
  } else {
    redirect('/');
  }
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
