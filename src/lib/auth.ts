import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';

/**
 * Retrieves the currently authenticated Supabase Auth user.
 * Memoized per-request lifecycle to prevent redundant network requests.
 */
export const getSessionUser = cache(async () => {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return null;
    return user;
  } catch (err) {
    console.error('[getSessionUser] Error fetching user:', err);
    return null;
  }
});

/**
 * Retrieves the profile database record of the currently logged-in user.
 * Memoized per-request lifecycle to prevent redundant database queries.
 */
export const getSessionProfile = cache(async () => {
  const user = await getSessionUser();
  if (!user) return null;

  try {
    const supabase = await createClient();
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (error) {
      console.error('[getSessionProfile] Error querying profile:', error);
      return null;
    }
    return profile;
  } catch (err) {
    console.error('[getSessionProfile] Exception querying profile:', err);
    return null;
  }
});
