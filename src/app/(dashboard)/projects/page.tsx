import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { FolderGit2, Calendar, Layers, ArrowUpRight, BarChart2 } from 'lucide-react';

export const metadata = {
  title: 'My Projects - DreamMore LMS',
};

export default async function ProjectsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // Get project memberships
  const { data: memberships } = await supabase
    .from('project_members')
    .select('project_id')
    .eq('student_id', user.id);

  const projectIds = memberships?.map((m) => m.project_id) || [];

  let projects = [];
  if (projectIds.length > 0) {
    const { data: prjs } = await supabase
      .from('projects')
      .select('*')
      .in('id', projectIds)
      .order('created_at', { ascending: false });
    projects = prjs || [];
  }

  // Fetch task counts for all projects in a single batch query to optimize performance
  let projectsWithStats: any[] = [];
  if (projects.length > 0) {
    const { data: allProjectTasks } = await supabase
      .from('tasks')
      .select('project_id, status')
      .in('project_id', projectIds);

    const tasksByProject = (allProjectTasks || []).reduce((acc: Record<string, any[]>, task) => {
      if (!acc[task.project_id]) {
        acc[task.project_id] = [];
      }
      acc[task.project_id].push(task);
      return acc;
    }, {});

    projectsWithStats = projects.map((project) => {
      const pTasks = tasksByProject[project.id] || [];
      const total = pTasks.length;
      const completed = pTasks.filter((t) => t.status === 'completed').length;
      const progressPercent = total > 0 ? Math.round((completed / total) * 100) : 0;

      return {
        ...project,
        totalTasks: total,
        completedTasks: completed,
        progress: progressPercent,
      };
    });
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
          <FolderGit2 className="w-6 h-6 text-blue-400" />
          My Projects
        </h1>
        <p className="text-xs text-gray-400 mt-1">Projects assigned to you by the platform administrator.</p>
      </div>

      {projectsWithStats.length === 0 ? (
        <div className="bg-[#121222] border border-white/5 p-12 text-center rounded-2xl">
          <div className="p-4 bg-white/5 border border-white/5 text-gray-400 rounded-full w-fit mx-auto mb-4">
            <FolderGit2 className="w-8 h-8" />
          </div>
          <h3 className="text-sm font-bold text-white">No Assigned Projects</h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto mt-1.5 leading-relaxed">
            You are not currently assigned to any development projects. Please contact your coordinator or check back later!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {projectsWithStats.map((project) => (
            <div
              key={project.id}
              className="bg-[#121222] border border-white/5 p-6 rounded-2xl flex flex-col justify-between hover:border-white/10 hover:shadow-xl hover:shadow-indigo-500/[0.01] transition-all duration-200"
            >
              <div>
                {/* Title & Status Badge */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <h3 className="text-base font-bold text-white truncate max-w-[70%]">{project.name}</h3>
                  <span
                    className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase border shrink-0 ${
                      project.status === 'active'
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                        : project.status === 'completed'
                        ? 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                        : 'bg-gray-500/10 border-gray-500/20 text-gray-400'
                    }`}
                  >
                    {project.status}
                  </span>
                </div>

                <p className="text-xs text-gray-400 leading-relaxed mb-5 line-clamp-3">{project.description}</p>

                {/* Tech Stack */}
                {project.tech_stack && project.tech_stack.length > 0 && (
                  <div className="mb-6">
                    <div className="flex items-center gap-1.5 text-[9px] text-gray-500 font-bold uppercase tracking-wider mb-2">
                      <Layers className="w-3.5 h-3.5 text-indigo-400" />
                      Tech Stack
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {project.tech_stack.map((tech: string) => (
                        <span
                          key={tech}
                          className="px-2 py-1 bg-white/5 border border-white/5 text-gray-300 text-[10px] font-medium rounded-lg"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Progress & Repository Details */}
              <div className="pt-5 border-t border-white/5 space-y-4">
                {/* Progress Bar */}
                <div>
                  <div className="flex justify-between text-[10px] text-gray-400 font-bold mb-1.5">
                    <span className="flex items-center gap-1">
                      <BarChart2 className="w-3.5 h-3.5 text-blue-400" />
                      Task Completion
                    </span>
                    <span>
                      {project.completedTasks}/{project.totalTasks} Tasks ({project.progress}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-[#0f0f1b] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-300"
                      style={{ width: `${project.progress}%` }}
                    ></div>
                  </div>
                </div>

                {/* Dates & Repo Link */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs pt-1">
                  <div className="flex items-center gap-1.5 text-gray-400 font-semibold">
                    <Calendar className="w-3.5 h-3.5 text-gray-500" />
                    <span>
                      {project.start_date ? new Date(project.start_date).toLocaleDateString() : 'N/A'} -{' '}
                      {project.end_date ? new Date(project.end_date).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {project.repo_url ? (
                      <a
                        href={project.repo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold rounded-xl transition duration-150 text-[11px]"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" /></svg>
                        {project.backend_repo_url ? 'Frontend Repo' : 'GitHub Repo'}
                        <ArrowUpRight className="w-3 h-3 text-gray-400" />
                      </a>
                    ) : !project.backend_repo_url ? (
                      <span className="text-[10px] text-gray-500 italic font-medium">No Repository Linked</span>
                    ) : null}

                    {project.backend_repo_url && (
                      <a
                        href={project.backend_repo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold rounded-xl transition duration-150 text-[11px]"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" /></svg>
                        Backend Repo
                        <ArrowUpRight className="w-3 h-3 text-gray-400" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
