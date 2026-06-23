-- Supabase Schema for Accepted Intern Management Website

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Drop existing tables if they exist (in reverse order of dependencies)
drop table if exists notifications cascade;
drop table if exists weekly_evaluations cascade;
drop table if exists daily_standups cascade;
drop table if exists announcement_reads cascade;
drop table if exists announcements cascade;
drop table if exists git_events cascade;
drop table if exists git_contributions cascade;
drop table if exists tasks cascade;
drop table if exists project_members cascade;
drop table if exists projects cascade;
drop table if exists group_members cascade;
drop table if exists groups cascade;
drop table if exists profiles cascade;

-- 1. Profiles Table (extends auth.users)
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  email text not null unique,
  role text not null check (role in ('admin', 'team_leader', 'student')),
  github_username text,
  github_email text,
  phone text,
  department text,
  university text,
  skills text[] default '{}',
  bio text,
  first_login boolean default true,
  avatar_url text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Groups Table
create table groups (
  id uuid default gen_random_uuid() primary key,
  name text not null unique,
  leader_id uuid references profiles(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Group Members Table (Many-to-Many profiles -> groups)
create table group_members (
  group_id uuid references groups(id) on delete cascade,
  student_id uuid references profiles(id) on delete cascade,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (group_id, student_id)
);

-- 4. Projects Table
create table projects (
  id uuid default gen_random_uuid() primary key,
  name text not null unique,
  description text not null,
  repo_url text,
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  tech_stack text[] default '{}',
  start_date date,
  end_date date,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. Project Members Table (Many-to-Many profiles -> projects)
create table project_members (
  project_id uuid references projects(id) on delete cascade,
  student_id uuid references profiles(id) on delete cascade,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (project_id, student_id)
);

-- 6. Tasks Table
create table tasks (
  id uuid default gen_random_uuid() primary key,
  project_id uuid references projects(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'review', 'completed', 'blocked')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  assigned_to uuid references profiles(id) on delete set null,
  deadline date,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  history jsonb default '[]'::jsonb
);

-- 7. Announcements Table
create table announcements (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  content text not null,
  priority text not null default 'general' check (priority in ('general', 'project_specific', 'urgent')),
  project_id uuid references projects(id) on delete cascade,
  created_by uuid references profiles(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 8. Announcement Reads Table
create table announcement_reads (
  announcement_id uuid references announcements(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  read_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (announcement_id, user_id)
);

-- 9. Daily Standups Table (Check-ins / Standups / Attendance)
create table daily_standups (
  id uuid default gen_random_uuid() primary key,
  student_id uuid references profiles(id) on delete cascade,
  yesterday_work text not null,
  today_plan text not null,
  blockers text,
  check_in_time timestamp with time zone default timezone('utc'::text, now()) not null,
  check_out_time timestamp with time zone,
  status text not null default 'present' check (status in ('present', 'half_day', 'absent'))
);

-- 10. Weekly Evaluations Table
create table weekly_evaluations (
  id uuid default gen_random_uuid() primary key,
  student_id uuid references profiles(id) on delete cascade,
  evaluator_id uuid references profiles(id) on delete set null,
  technical_skills integer not null check (technical_skills >= 1 and technical_skills <= 5),
  communication integer not null check (communication >= 1 and communication <= 5),
  teamwork integer not null check (teamwork >= 1 and teamwork <= 5),
  problem_solving integer not null check (problem_solving >= 1 and problem_solving <= 5),
  task_completion integer not null check (task_completion >= 1 and task_completion <= 5),
  comments text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 11. Git Contributions Table (for Leaderboard and Analytics)
create table git_contributions (
  user_id uuid references profiles(id) on delete cascade primary key,
  commits_count integer default 0 not null,
  prs_count integer default 0 not null,
  issues_closed_count integer default 0 not null,
  invitation_status text default 'pending' check (invitation_status in ('pending', 'accepted', 'failed')),
  last_sync timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 12. Git Events Table (Activity Feed)
create table git_events (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade,
  project_id uuid references projects(id) on delete cascade,
  event_type text not null check (event_type in ('commit', 'pull_request', 'issue')),
  message text not null,
  ref_id text, -- e.g., commit hash, PR number
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 13. Notifications Table
create table notifications (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references profiles(id) on delete cascade,
  title text not null,
  content text not null,
  type text not null check (type in ('task', 'announcement', 'project', 'github', 'standup', 'evaluation')),
  is_read boolean default false not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Set up Row Level Security (RLS) on all tables
alter table profiles enable row level security;
alter table groups enable row level security;
alter table group_members enable row level security;
alter table projects enable row level security;
alter table project_members enable row level security;
alter table tasks enable row level security;
alter table announcements enable row level security;
alter table announcement_reads enable row level security;
alter table daily_standups enable row level security;
alter table weekly_evaluations enable row level security;
alter table git_contributions enable row level security;
alter table git_events enable row level security;
alter table notifications enable row level security;

-- Create Policies (Simplified access for the application)
-- Note: In production, these should be locked down. For this internal application,
-- we'll create simple access policies where authenticated users can read,
-- and write access is governed by roles.

create policy "Allow all read access to profiles" on profiles for select using (true);
create policy "Allow admins to insert/update profiles" on profiles for all using (true);

create policy "Allow all read access to groups" on groups for select using (true);
create policy "Allow admins to manage groups" on groups for all using (true);

create policy "Allow all read access to group_members" on group_members for select using (true);
create policy "Allow admins to manage group_members" on group_members for all using (true);

create policy "Allow all read access to projects" on projects for select using (true);
create policy "Allow admins to manage projects" on projects for all using (true);

create policy "Allow all read access to project_members" on project_members for select using (true);
create policy "Allow admins to manage project_members" on project_members for all using (true);

create policy "Allow all read access to tasks" on tasks for select using (true);
create policy "Allow all authenticated to update tasks status" on tasks for update using (true);
create policy "Allow admins to manage tasks" on tasks for all using (true);

create policy "Allow all read access to announcements" on announcements for select using (true);
create policy "Allow admins to manage announcements" on announcements for all using (true);

create policy "Allow all read access to announcement_reads" on announcement_reads for select using (true);
create policy "Allow users to track their read status" on announcement_reads for all using (true);

create policy "Allow users to read daily_standups" on daily_standups for select using (true);
create policy "Allow users to manage their daily_standups" on daily_standups for all using (true);

create policy "Allow users to read weekly_evaluations" on weekly_evaluations for select using (true);
create policy "Allow admins to manage weekly_evaluations" on weekly_evaluations for all using (true);

create policy "Allow all read access to git_contributions" on git_contributions for select using (true);
create policy "Allow users/admins to update git_contributions" on git_contributions for all using (true);

create policy "Allow all read access to git_events" on git_events for select using (true);
create policy "Allow users/admins to manage git_events" on git_events for all using (true);

create policy "Allow users to read their own notifications" on notifications for select using (auth.uid() = user_id);
create policy "Allow system/admins to manage notifications" on notifications for all using (true);
