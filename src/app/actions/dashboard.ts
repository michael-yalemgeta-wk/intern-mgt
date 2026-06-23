'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';

// Student Daily Standup Check-In Action
export async function checkIn(formData: FormData) {
  const yesterdayWork = formData.get('yesterdayWork') as string;
  const todayPlan = formData.get('todayPlan') as string;
  const blockers = formData.get('blockers') as string;

  if (!yesterdayWork || !todayPlan) {
    return { error: 'Please fill in yesterday\'s work and today\'s plan.' };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated.' };
  }

  // Double check if already checked in today
  const today = new Date().toISOString().split('T')[0];
  const { data: existingCheckIn } = await supabase
    .from('daily_standups')
    .select('id')
    .eq('student_id', user.id)
    .gte('check_in_time', `${today}T00:00:00Z`)
    .lte('check_in_time', `${today}T23:59:59Z`)
    .maybeSingle();

  if (existingCheckIn) {
    return { error: 'You have already checked in today!' };
  }

  // Insert daily standup check-in
  const { data, error } = await supabase
    .from('daily_standups')
    .insert({
      student_id: user.id,
      yesterday_work: yesterdayWork,
      today_plan: todayPlan,
      blockers: blockers || null,
      status: 'present',
      check_in_time: new Date().toISOString()
    })
    .select()
    .single();

  if (error) {
    return { error: error.message };
  }

  // Create an automatic notification for admin that user has checked in
  // Wait, let's look for admins to notify
  const { data: admins } = await supabase
    .from('profiles')
    .select('id')
    .eq('role', 'admin');

  if (admins && admins.length > 0) {
    const notificationsToInsert = admins.map(admin => ({
      user_id: admin.id,
      title: 'Daily Standup Submitted',
      content: `${user.email} submitted their standup standup for today.`,
      type: 'standup'
    }));
    await supabase.from('notifications').insert(notificationsToInsert);
  }

  revalidatePath('/');
  return { success: true, standup: data };
}

// Student Check-Out Action
export async function checkOut(standupId: string) {
  if (!standupId) {
    return { error: 'Invalid standup ID.' };
  }

  const supabase = await createClient();

  const { data, error } = await supabase
    .from('daily_standups')
    .update({
      check_out_time: new Date().toISOString()
    })
    .eq('id', standupId)
    .select()
    .single();

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/');
  return { success: true, standup: data };
}

// Mark Notification as Read Action
export async function markNotificationRead(notificationId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/');
  return { success: true };
}

// Mark all Notifications as Read Action
export async function markAllNotificationsRead() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated.' };
  }

  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', user.id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath('/');
  return { success: true };
}

// Update Task Status
export async function updateTaskStatus(taskId: string, newStatus: string) {
  if (!taskId || !newStatus) {
    return { error: 'Task ID and status are required.' };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated.' };
  }

  // Fetch current task history, title, and project_id
  const { data: task, error: fetchError } = await supabase
    .from('tasks')
    .select('status, history, title, project_id')
    .eq('id', taskId)
    .single();

  if (fetchError || !task) {
    return {
      error: 'Task not found.',
      technicalError: `tasks select failed: ${fetchError?.message || 'No task record matching ID found'}`
    };
  }

  const oldStatus = task.status;
  const currentHistory = Array.isArray(task.history) ? task.history : [];
  
  // Create history entry
  const historyEntry = {
    updater_id: user.id,
    from_status: oldStatus,
    to_status: newStatus,
    updated_at: new Date().toISOString()
  };

  const updatedHistory = [...currentHistory, historyEntry];

  const { error: updateError } = await supabase
    .from('tasks')
    .update({
      status: newStatus,
      history: updatedHistory
    })
    .eq('id', taskId);

  if (updateError) {
    return {
      error: 'Failed to update task status in the database.',
      technicalError: `tasks update query failed: ${updateError.message}`
    };
  }

  // Notify admins of task status change
  const { data: admins } = await supabase
    .from('profiles')
    .select('id')
    .eq('role', 'admin');

  if (admins && admins.length > 0) {
    const notificationsToInsert = admins.map(admin => ({
      user_id: admin.id,
      title: 'Task Status Updated',
      content: `Task "${task.title}" status changed from ${oldStatus.toUpperCase()} to ${newStatus.toUpperCase()} by user.`,
      type: 'task'
    }));
    await supabase.from('notifications').insert(notificationsToInsert);
  }

  revalidatePath('/tasks');
  revalidatePath('/');
  return { success: true };
}

// Mark Announcement as Read Action
export async function markAnnouncementAsRead(announcementId: string) {
  if (!announcementId) {
    return { error: 'Announcement ID is required.' };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated.' };
  }

  const { error } = await supabase
    .from('announcement_reads')
    .insert({
      announcement_id: announcementId,
      user_id: user.id,
      read_at: new Date().toISOString()
    });

  if (error && !error.message.includes('duplicate key')) {
    // If it's a duplicate key, it means already marked read, which is fine
    return { error: error.message };
  }

  revalidatePath('/announcements');
  return { success: true };
}

// Update User Profile Action
export async function updateProfile(formData: FormData) {
  const phone = formData.get('phone') as string;
  const department = formData.get('department') as string;
  const university = formData.get('university') as string;
  const bio = formData.get('bio') as string;
  const skillsRaw = formData.get('skills') as string;
  const githubUsername = formData.get('githubUsername') as string;
  const githubEmail = formData.get('githubEmail') as string;

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: 'Not authenticated.' };
  }

  // Parse skills from comma-separated string
  const skills = skillsRaw
    ? skillsRaw.split(',').map((s) => s.trim()).filter((s) => s.length > 0)
    : [];

  // Update profile
  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      phone: phone || null,
      department: department || null,
      university: university || null,
      bio: bio || null,
      skills,
      github_username: githubUsername || null,
      github_email: githubEmail || null,
    })
    .eq('id', user.id);

  if (profileError) {
    return { error: profileError.message };
  }

  // Simulate GitHub integration if username is provided
  if (githubUsername) {
    // Check if git contributions already exist
    const { data: existingGit } = await supabase
      .from('git_contributions')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!existingGit) {
      // Seed git contributions
      const randomCommits = Math.floor(Math.random() * 20) + 10; // 10 to 30 commits
      const randomPrs = Math.floor(Math.random() * 5) + 2; // 2 to 7 PRs

      await supabase.from('git_contributions').insert({
        user_id: user.id,
        commits_count: randomCommits,
        prs_count: randomPrs,
        issues_closed_count: Math.floor(Math.random() * 3) + 1,
        invitation_status: 'accepted',
        last_sync: new Date().toISOString()
      });

      // Fetch student's assigned project (if any) to tie the events to
      const { data: projectMember } = await supabase
        .from('project_members')
        .select('project_id')
        .eq('student_id', user.id)
        .limit(1)
        .maybeSingle();

      const projectId = projectMember?.project_id || null;

      // Seed git events
      const mockEvents = [
        {
          user_id: user.id,
          project_id: projectId,
          event_type: 'commit',
          message: 'refactor: clean up authentication router and update auth headers',
          ref_id: Math.random().toString(16).substring(2, 9),
        },
        {
          user_id: user.id,
          project_id: projectId,
          event_type: 'pull_request',
          message: 'Merge PR #2: Setup glassmorphic sidebar and navigation components',
          ref_id: '2',
        },
        {
          user_id: user.id,
          project_id: projectId,
          event_type: 'commit',
          message: 'feat: add task status indicators and kanban details modal',
          ref_id: Math.random().toString(16).substring(2, 9),
        }
      ];

      await supabase.from('git_events').insert(mockEvents);

      // Create check-in invitation accepted notification
      await supabase.from('notifications').insert({
        user_id: user.id,
        title: 'GitHub Invitation Accepted',
        content: `Your GitHub account @${githubUsername} has been connected. Repository access verified successfully.`,
        type: 'github'
      });
    }
  }

  revalidatePath('/');
  revalidatePath('/performance');
  revalidatePath('/profile');
  return { success: true };
}



