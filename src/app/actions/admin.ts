'use server';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { revalidatePath } from 'next/cache';

// Helper to assert current user is Admin
async function checkAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { isAdmin: false, error: 'Not authenticated.' };

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (profile?.role !== 'admin') {
    return { isAdmin: false, error: 'Unauthorized. Admin only.' };
  }

  return { isAdmin: true, user };
}

// 1. Create Student Account Action
export async function createStudent(formData: FormData) {
  const adminCheck = await checkAdmin();
  if (!adminCheck.isAdmin) return { error: adminCheck.error };

  const name = formData.get('name') as string;
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const role = formData.get('role') as string || 'student';
  const githubUsername = formData.get('github_username') as string || null;

  if (!name || !email || !password) {
    return { error: 'Please provide name, email, and a temporary password.' };
  }

  const adminClient = createAdminClient();

  // Create auth user
  const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (authError || !authData.user) {
    return { 
      error: 'Failed to create student authentication credentials.',
      technicalError: authError?.message || 'Supabase admin auth createUser returned null user.'
    };
  }

  // Create student profile
  const { error: profileError } = await adminClient
    .from('profiles')
    .insert({
      id: authData.user.id,
      name,
      email,
      role,
      github_username: githubUsername || null,
      first_login: true,
    });

  if (profileError) {
    // If profile insert fails, rollback user creation
    await adminClient.auth.admin.deleteUser(authData.user.id);
    return { 
      error: 'Failed to create student database profile.', 
      technicalError: `profiles table insert failed: ${profileError.message}` 
    };
  }

  // Seed git contributions and events if github_username is provided
  if (githubUsername) {
    try {
      const randomCommits = Math.floor(Math.random() * 20) + 10;
      const randomPrs = Math.floor(Math.random() * 5) + 2;

      const { error: gitContError } = await adminClient.from('git_contributions').insert({
        user_id: authData.user.id,
        commits_count: randomCommits,
        prs_count: randomPrs,
        issues_closed_count: Math.floor(Math.random() * 3) + 1,
        invitation_status: 'accepted',
        last_sync: new Date().toISOString()
      });

      if (gitContError) {
        console.error('[createStudent] Git contributions seeding failed:', gitContError);
      }

      const mockEvents = [
        {
          user_id: authData.user.id,
          event_type: 'commit',
          message: 'initial commit: setup project repository and configure environment',
          ref_id: Math.random().toString(16).substring(2, 9),
        },
        {
          user_id: authData.user.id,
          event_type: 'commit',
          message: 'feat: implement landing page and design layout skeleton',
          ref_id: Math.random().toString(16).substring(2, 9),
        }
      ];

      const { error: gitEvtError } = await adminClient.from('git_events').insert(mockEvents);
      if (gitEvtError) {
        console.error('[createStudent] Git events seeding failed:', gitEvtError);
      }
    } catch (gitErr: any) {
      console.error('[createStudent] Git seed exception:', gitErr);
    }
  }

  revalidatePath('/admin/students');
  return { success: true };
}

// 2. Delete Student Account Action
export async function deleteStudent(studentId: string) {
  try {
    const adminCheck = await checkAdmin();
    if (!adminCheck.isAdmin) return { error: adminCheck.error };

    if (!studentId) return { error: 'Student ID is required.' };

    const adminClient = createAdminClient();

    // Delete profile first (cascades to all other referencing student tables)
    const { error: profileError } = await adminClient
      .from('profiles')
      .delete()
      .eq('id', studentId);

    if (profileError) {
      console.error('[deleteStudent] Profile deletion failed:', profileError);
      return { 
        error: 'Failed to delete student database profile.', 
        technicalError: `profiles table delete failed: ${profileError.message}`
      };
    }

    // Delete auth user
    const { error: authError } = await adminClient.auth.admin.deleteUser(studentId);

    if (authError) {
      console.error('[deleteStudent] Auth user deletion failed:', authError);
      return { 
        error: 'Failed to delete student authentication account.', 
        technicalError: `auth.users delete failed: ${authError.message}`
      };
    }

    revalidatePath('/admin/students');
    return { success: true };
  } catch (err: any) {
    console.error('[deleteStudent] Uncaught error:', err);
    return { 
      error: 'An unexpected server error occurred during student deletion.', 
      technicalError: err.stack || err.message || JSON.stringify(err)
    };
  }
}

// 3. Create Group Action
export async function createGroup(formData: FormData) {
  const adminCheck = await checkAdmin();
  if (!adminCheck.isAdmin) return { error: adminCheck.error };

  const name = formData.get('name') as string;
  const leaderId = formData.get('leaderId') as string;

  if (!name) return { error: 'Group name is required.' };

  const supabase = await createClient();

  const { error } = await supabase
    .from('groups')
    .insert({
      name,
      leader_id: leaderId || null,
    });

  if (error) {
    return {
      error: 'Failed to create the group in the database.',
      technicalError: `groups table insert failed: ${error.message}`
    };
  }

  revalidatePath('/admin/groups');
  return { success: true };
}

// 4. Update Group Members Action
export async function updateGroupMembers(groupId: string, studentIds: string[]) {
  const adminCheck = await checkAdmin();
  if (!adminCheck.isAdmin) return { error: adminCheck.error };

  const supabase = await createClient();

  // 1. Delete all current members
  const { error: deleteError } = await supabase.from('group_members').delete().eq('group_id', groupId);
  if (deleteError) {
    return {
      error: 'Failed to clear existing group memberships.',
      technicalError: `group_members table delete failed: ${deleteError.message}`
    };
  }

  // 2. Insert new members
  if (studentIds.length > 0) {
    const memberRows = studentIds.map((id) => ({
      group_id: groupId,
      student_id: id,
    }));

    const { error: insertError } = await supabase.from('group_members').insert(memberRows);
    if (insertError) {
      return {
        error: 'Failed to save new group members.',
        technicalError: `group_members table insert failed: ${insertError.message}`
      };
    }
  }

  revalidatePath('/admin/groups');
  return { success: true };
}

// 5. Create Project Action
export async function createProject(formData: FormData) {
  const adminCheck = await checkAdmin();
  if (!adminCheck.isAdmin) return { error: adminCheck.error };

  const name = formData.get('name') as string;
  const description = formData.get('description') as string;
  const techStackRaw = formData.get('techStack') as string;
  const startDate = formData.get('startDate') as string;
  const endDate = formData.get('endDate') as string;
  const repoUrl = formData.get('repoUrl') as string;
  const backendRepoUrl = formData.get('backendRepoUrl') as string;

  if (!name) return { error: 'Project name is required.' };

  const techStack = techStackRaw
    ? techStackRaw.split(',').map((t) => t.trim()).filter((t) => t.length > 0)
    : [];

  const supabase = await createClient();

  const { error } = await supabase
    .from('projects')
    .insert({
      name,
      description: description || '',
      tech_stack: techStack,
      start_date: startDate || null,
      end_date: endDate || null,
      repo_url: repoUrl || null,
      backend_repo_url: backendRepoUrl || null,
      status: 'active',
    });

  if (error) {
    return {
      error: 'Failed to create the project record.',
      technicalError: `projects table insert failed: ${error.message}`
    };
  }

  revalidatePath('/admin/projects');
  return { success: true };
}

// 6. Update Project Members Action
export async function updateProjectMembers(projectId: string, studentIds: string[]) {
  const adminCheck = await checkAdmin();
  if (!adminCheck.isAdmin) return { error: adminCheck.error };

  const supabase = await createClient();

  // 1. Delete all current members
  const { error: deleteError } = await supabase.from('project_members').delete().eq('project_id', projectId);
  if (deleteError) {
    return {
      error: 'Failed to clear current project membership records.',
      technicalError: `project_members table delete failed: ${deleteError.message}`
    };
  }

  // 2. Insert new members
  if (studentIds.length > 0) {
    const memberRows = studentIds.map((id) => ({
      project_id: projectId,
      student_id: id,
    }));

    const { error: insertError } = await supabase.from('project_members').insert(memberRows);
    if (insertError) {
      return {
        error: 'Failed to assign selected students to the project.',
        technicalError: `project_members table insert failed: ${insertError.message}`
      };
    }
  }

  revalidatePath('/admin/projects');
  return { success: true };
}

// 6.5 Delete Project Action
export async function deleteProject(projectId: string) {
  try {
    const adminCheck = await checkAdmin();
    if (!adminCheck.isAdmin) return { error: adminCheck.error };

    if (!projectId) return { error: 'Project ID is required.' };

    const supabase = await createClient();

    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', projectId);

    if (error) {
      console.error('[deleteProject] Error:', error);
      return {
        error: 'Failed to delete the project from the database.',
        technicalError: `projects table delete query failed: ${error.message}`
      };
    }

    revalidatePath('/admin/projects');
    revalidatePath('/projects');
    revalidatePath('/');
    return { success: true };
  } catch (err: any) {
    console.error('[deleteProject] Uncaught error:', err);
    return {
      error: 'An unexpected system error occurred while deleting the project.',
      technicalError: err.stack || err.message || JSON.stringify(err)
    };
  }
}

// 7. Create Task Action
export async function createTask(formData: FormData) {
  const adminCheck = await checkAdmin();
  if (!adminCheck.isAdmin) return { error: adminCheck.error };

  const title = formData.get('title') as string;
  const description = formData.get('description') as string;
  const priority = formData.get('priority') as string || 'medium';
  const deadline = formData.get('deadline') as string;
  const assignedTo = formData.get('assignedTo') as string;
  const projectId = formData.get('projectId') as string;

  if (!title || !assignedTo || !projectId) {
    return { error: 'Please provide task title, project, and assignee.' };
  }

  const supabase = await createClient();

  const { error } = await supabase
    .from('tasks')
    .insert({
      title,
      description: description || null,
      priority,
      deadline: deadline || null,
      assigned_to: assignedTo,
      project_id: projectId,
      status: 'todo',
      history: []
    });

  if (error) {
    return {
      error: 'Failed to record the task in the database.',
      technicalError: `tasks table insert query failed: ${error.message}`
    };
  }

  // Notify student
  try {
    const { error: notifyError } = await supabase.from('notifications').insert({
      user_id: assignedTo,
      title: 'New Task Assigned',
      content: `You have been assigned a new task: "${title}". Check your Kanban board.`,
      type: 'task'
    });
    if (notifyError) {
      console.error('[createTask] notification error:', notifyError);
    }
  } catch (notifyErr) {
    console.error('[createTask] notification exception:', notifyErr);
  }

  revalidatePath('/admin/tasks');
  return { success: true };
}

// 8. Delete Task Action
export async function deleteTask(taskId: string) {
  const adminCheck = await checkAdmin();
  if (!adminCheck.isAdmin) return { error: adminCheck.error };

  const supabase = await createClient();
  const { error } = await supabase.from('tasks').delete().eq('id', taskId);

  if (error) {
    return {
      error: 'Failed to remove the task from the database.',
      technicalError: `tasks table delete query failed: ${error.message}`
    };
  }

  revalidatePath('/admin/tasks');
  return { success: true };
}

// 9. Create Announcement Action
export async function createAnnouncement(formData: FormData) {
  const adminCheck = await checkAdmin();
  if (!adminCheck.isAdmin) return { error: adminCheck.error };

  const title = formData.get('title') as string;
  const content = formData.get('content') as string;
  const priority = formData.get('priority') as string || 'general';
  const projectId = formData.get('projectId') as string;

  if (!title || !content) return { error: 'Title and content are required.' };

  const supabase = await createClient();

  const { error } = await supabase
    .from('announcements')
    .insert({
      title,
      content,
      priority,
      project_id: projectId || null,
      created_by: adminCheck.user!.id
    });

  if (error) {
    return {
      error: 'Failed to broadcast the announcement.',
      technicalError: `announcements table insert query failed: ${error.message}`
    };
  }

  revalidatePath('/admin/announcements');
  return { success: true };
}

// 10. Delete Announcement Action
export async function deleteAnnouncement(annId: string) {
  const adminCheck = await checkAdmin();
  if (!adminCheck.isAdmin) return { error: adminCheck.error };

  const supabase = await createClient();
  const { error } = await supabase.from('announcements').delete().eq('id', annId);

  if (error) {
    return {
      error: 'Failed to delete the announcement.',
      technicalError: `announcements table delete failed: ${error.message}`
    };
  }

  revalidatePath('/admin/announcements');
  return { success: true };
}

// 11. Create Weekly Evaluation Action
export async function createWeeklyEvaluation(formData: FormData) {
  const adminCheck = await checkAdmin();
  if (!adminCheck.isAdmin) return { error: adminCheck.error };

  const studentId = formData.get('studentId') as string;
  const technical = parseInt(formData.get('technical') as string) || 5;
  const communication = parseInt(formData.get('communication') as string) || 5;
  const teamwork = parseInt(formData.get('teamwork') as string) || 5;
  const problemSolving = parseInt(formData.get('problemSolving') as string) || 5;
  const taskCompletion = parseInt(formData.get('taskCompletion') as string) || 5;
  const comments = formData.get('comments') as string;

  if (!studentId) return { error: 'Student select is required.' };

  const supabase = await createClient();

  const { error } = await supabase
    .from('weekly_evaluations')
    .insert({
      student_id: studentId,
      evaluator_id: adminCheck.user!.id,
      technical_skills: technical,
      communication,
      teamwork,
      problem_solving: problemSolving,
      task_completion: taskCompletion,
      comments: comments || null,
    });

  if (error) {
    return {
      error: 'Failed to record the evaluation in the database.',
      technicalError: `weekly_evaluations table insert failed: ${error.message}`
    };
  }

  // Notify student
  try {
    const { error: notifyError } = await supabase.from('notifications').insert({
      user_id: studentId,
      title: 'New Evaluation Released',
      content: 'Your weekly performance evaluation grades have been published by the admin.',
      type: 'evaluation'
    });
    if (notifyError) {
      console.error('[createWeeklyEvaluation] notification error:', notifyError);
    }
  } catch (notifyErr) {
    console.error('[createWeeklyEvaluation] notification exception:', notifyErr);
  }

  revalidatePath('/admin/evaluations');
  return { success: true };
}

// 12. Simulate GitHub Sync Action
export async function syncGithubCommits() {
  const adminCheck = await checkAdmin();
  if (!adminCheck.isAdmin) return { error: adminCheck.error };

  const supabase = await createClient();

  // Load all students with git contributions
  const { data: contributions } = await supabase
    .from('git_contributions')
    .select('user_id, commits_count');

  if (!contributions || contributions.length === 0) {
    return { success: true, message: 'No connected student GitHub accounts to sync.' };
  }

  for (const git of contributions) {
    const additionalCommits = Math.floor(Math.random() * 3) + 1; // Add 1-3 commits
    const newCount = git.commits_count + additionalCommits;

    await supabase
      .from('git_contributions')
      .update({
        commits_count: newCount,
        last_sync: new Date().toISOString()
      })
      .eq('user_id', git.user_id);


    // Log git event
    await supabase.from('git_events').insert({
      user_id: git.user_id,
      event_type: 'commit',
      message: `commit: simulated ${additionalCommits} new commits synced by administrator`,
      ref_id: Math.random().toString(16).substring(2, 9),
    });

    // Notify student
    await supabase.from('notifications').insert({
      user_id: git.user_id,
      title: 'GitHub Synced',
      content: `Your repository commits have been synced. +${additionalCommits} commits added.`,
      type: 'github'
    });
  }

  revalidatePath('/admin/github');
  revalidatePath('/performance');
  revalidatePath('/');
  return { success: true, message: `Successfully synced commits for ${contributions.length} users.` };
}
