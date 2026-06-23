'use client';

import { useState, useTransition } from 'react';
import { createProject, updateProjectMembers, deleteProject } from '@/app/actions/admin';
import {
  FolderGit2,
  Plus,
  X,
  Loader2,
  Search,
  UserPlus,
  CheckSquare,
  Square,
  Calendar,
  Layers,
  Trash2
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import ErrorAlert from '@/components/ErrorAlert';

interface Project {
  id: string;
  name: string;
  description: string | null;
  status: string;
  tech_stack: string[] | null;
  start_date: string | null;
  end_date: string | null;
  repo_url: string | null;
  backend_repo_url: string | null;
}

interface Student {
  id: string;
  name: string;
  email: string;
}

interface Membership {
  id: string;
  project_id: string;
  student_id: string;
}

interface ProjectsManagerProps {
  projects: Project[];
  students: Student[];
  memberships: Membership[];
}

export default function ProjectsManager({ projects, students, memberships }: ProjectsManagerProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditMembersModal, setShowEditMembersModal] = useState(false);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState('');
  const [creationTechnicalError, setCreationTechnicalError] = useState('');
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [deleteErrorMsg, setDeleteErrorMsg] = useState('');
  const [deleteTechnicalError, setDeleteTechnicalError] = useState('');
  const [editMembersErrorMsg, setEditMembersErrorMsg] = useState('');
  const [editMembersTechnicalError, setEditMembersTechnicalError] = useState('');

  // Handle Delete Project
  const confirmDelete = () => {
    if (!projectToDelete) return;
    setDeleteErrorMsg('');
    setDeleteTechnicalError('');

    startTransition(async () => {
      const result = await deleteProject(projectToDelete.id);
      if (result.error) {
        setDeleteErrorMsg(result.error);
        if (result.technicalError) {
          setDeleteTechnicalError(result.technicalError);
        }
      } else {
        setProjectToDelete(null);
        router.refresh();
      }
    });
  };

  // Create Project Form
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [techStack, setTechStack] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [repoUrl, setRepoUrl] = useState('');
  const [backendRepoUrl, setBackendRepoUrl] = useState('');

  const filteredProjects = projects.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Get members of a specific project
  const getProjectMembers = (projectId: string) => {
    const memberIds = memberships
      .filter((m) => m.project_id === projectId)
      .map((m) => m.student_id);
    return students.filter((s) => memberIds.includes(s.id));
  };

  // Open Edit Members modal
  const openEditMembers = (project: Project) => {
    const currentMemberIds = memberships
      .filter((m) => m.project_id === project.id)
      .map((m) => m.student_id);
    setActiveProject(project);
    setSelectedMembers(currentMemberIds);
    setEditMembersErrorMsg('');
    setEditMembersTechnicalError('');
    setShowEditMembersModal(true);
  };

  // Toggle member selection
  const toggleMember = (id: string) => {
    setSelectedMembers((prev) =>
      prev.includes(id) ? prev.filter((mId) => mId !== id) : [...prev, id]
    );
  };

  // Save Project Members
  const handleSaveMembers = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    setEditMembersErrorMsg('');
    setEditMembersTechnicalError('');

    startTransition(async () => {
      const result = await updateProjectMembers(activeProject.id, selectedMembers);
      if (result.error) {
        setEditMembersErrorMsg(result.error);
        if (result.technicalError) {
          setEditMembersTechnicalError(result.technicalError);
        }
      } else {
        setShowEditMembersModal(false);
        router.refresh();
      }
    });
  };

  // Handle Create Project
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setCreationTechnicalError('');

    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);
    formData.append('techStack', techStack);
    formData.append('startDate', startDate);
    formData.append('endDate', endDate);
    formData.append('repoUrl', repoUrl);
    formData.append('backendRepoUrl', backendRepoUrl);

    startTransition(async () => {
      const result = await createProject(formData);
      if (result.error) {
        setErrorMsg(result.error);
        if (result.technicalError) {
          setCreationTechnicalError(result.technicalError);
        }
      } else {
        setShowCreateModal(false);
        setName('');
        setDescription('');
        setTechStack('');
        setStartDate('');
        setEndDate('');
        setRepoUrl('');
        setBackendRepoUrl('');
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Search & Actions */}
      <div className="bg-[#121222] border border-white/5 p-4 rounded-2xl flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Search */}
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects..."
            className="w-full pl-10 pr-4 py-2 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
          />
        </div>

        {/* Add Project button */}
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold rounded-xl shadow-md shadow-blue-500/10 transition duration-150 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create Project
        </button>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredProjects.length === 0 ? (
          <div className="lg:col-span-2 text-center py-12 text-xs text-gray-500 font-medium bg-[#121222] border border-white/5 rounded-2xl">
            No projects registered.
          </div>
        ) : (
          filteredProjects.map((project) => {
            const projectMembers = getProjectMembers(project.id);
            return (
              <div
                key={project.id}
                className="bg-[#121222] border border-white/5 p-6 rounded-2xl flex flex-col justify-between hover:border-white/10 transition duration-150"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <h3 className="text-sm font-bold text-white truncate max-w-[70%]">{project.name}</h3>
                    <span className="text-[9px] font-bold px-2 py-0.5 rounded-full uppercase bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                      {project.status}
                    </span>
                  </div>

                  <p className="text-xs text-gray-400 leading-relaxed mb-5 line-clamp-2">{project.description}</p>

                  {/* Tech stack */}
                  {project.tech_stack && project.tech_stack.length > 0 && (
                    <div className="mb-4">
                      <div className="flex items-center gap-1 text-[9px] text-gray-500 font-bold uppercase tracking-wider mb-2">
                        <Layers className="w-3.5 h-3.5 text-indigo-400" />
                        Stack
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {project.tech_stack.map((tech: string) => (
                          <span
                            key={tech}
                            className="px-2 py-1 bg-white/5 border border-white/5 text-gray-300 text-[10px] font-semibold rounded-lg"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Project Members List */}
                  <div className="space-y-2 mt-4">
                    <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block">
                      Developers ({projectMembers.length})
                    </span>
                    <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto custom-scrollbar">
                      {projectMembers.length === 0 ? (
                        <span className="text-[10px] text-gray-600 italic">No assigned students.</span>
                      ) : (
                        projectMembers.map((m) => (
                          <span
                            key={m.id}
                            className="px-2 py-1 bg-[#16162a]/50 border border-white/5 text-[10px] text-gray-300 rounded-lg"
                          >
                            {m.name}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/5 mt-5 flex items-center justify-between gap-4 text-xs">
                  <div className="flex items-center gap-1.5 text-gray-500 font-semibold">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      {project.start_date ? new Date(project.start_date).toLocaleDateString() : 'N/A'} -{' '}
                      {project.end_date ? new Date(project.end_date).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {project.repo_url && (
                      <a
                        href={project.repo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 px-2.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] text-gray-400 hover:text-white rounded-xl transition cursor-pointer"
                        title={project.backend_repo_url ? "Frontend Repository" : "GitHub Repository"}
                      >
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" /></svg>
                        <span>{project.backend_repo_url ? 'Frontend' : 'Repo'}</span>
                      </a>
                    )}
                    {project.backend_repo_url && (
                      <a
                        href={project.backend_repo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 px-2.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] text-gray-400 hover:text-white rounded-xl transition cursor-pointer"
                        title="Backend Repository"
                      >
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" /></svg>
                        <span>Backend</span>
                      </a>
                    )}
                    <button
                      onClick={() => openEditMembers(project)}
                      className="px-3.5 py-1.5 bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold rounded-xl transition duration-150 cursor-pointer"
                    >
                      Assign Developers
                    </button>
                    <button
                      onClick={() => setProjectToDelete(project)}
                      className="p-2 bg-red-500/5 hover:bg-red-500/10 border border-red-500/10 hover:border-red-500/20 text-red-400 hover:text-red-300 rounded-xl transition duration-150 cursor-pointer"
                      title="Delete Project"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-md bg-[#141426] border border-white/10 rounded-2xl p-6 shadow-2xl relative animate-scale-up">
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition duration-150 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
                <FolderGit2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Create Project</h3>
                <p className="text-[10px] text-gray-400 font-medium">Create a new development project resource.</p>
              </div>
            </div>

            {errorMsg && (
              <ErrorAlert error={errorMsg} technicalError={creationTechnicalError} />
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {/* Project Name */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Project Name</label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Task Manager API"
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide details about the project requirements..."
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150 resize-none"
                />
              </div>

              {/* Tech Stack */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Tech Stack (comma-separated)</label>
                <input
                  type="text"
                  value={techStack}
                  onChange={(e) => setTechStack(e.target.value)}
                  placeholder="Next.js, TailwindCSS, Supabase"
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
                />
              </div>

              {/* Start/End Dates */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-gray-300 text-xs focus:outline-none focus:border-indigo-500 transition duration-150 cursor-pointer"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-gray-300 text-xs focus:outline-none focus:border-indigo-500 transition duration-150 cursor-pointer"
                  />
                </div>
              </div>

              {/* Repo URLs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Frontend Repo URL</label>
                  <input
                    type="url"
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    placeholder="https://github.com/org/frontend"
                    className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Backend Repo URL</label>
                  <input
                    type="url"
                    value={backendRepoUrl}
                    onChange={(e) => setBackendRepoUrl(e.target.value)}
                    placeholder="https://github.com/org/backend"
                    className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-white/5 mt-6">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white transition duration-150 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex items-center gap-1.5 px-5 py-2 bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-lg shadow-blue-500/10 hover:shadow-blue-500/25 transition duration-200 cursor-pointer"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create Project'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Project Members Modal */}
      {showEditMembersModal && activeProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-md bg-[#141426] border border-white/10 rounded-2xl p-6 shadow-2xl relative animate-scale-up">
            <button
              onClick={() => setShowEditMembersModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition duration-150 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Assign Developers</h3>
                <p className="text-[10px] text-gray-400 font-medium">Select students assigned to: {activeProject.name}</p>
              </div>
            </div>

            <form onSubmit={handleSaveMembers} className="space-y-4">
              {editMembersErrorMsg && (
                <ErrorAlert error={editMembersErrorMsg} technicalError={editMembersTechnicalError} />
              )}
              <div className="space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-1">
                {students.map((student) => {
                  const isChecked = selectedMembers.includes(student.id);
                  return (
                    <div
                      key={student.id}
                      onClick={() => toggleMember(student.id)}
                      className="flex items-center justify-between p-2.5 bg-[#0d0d1a]/50 hover:bg-[#0d0d1a]/80 border border-white/5 rounded-xl cursor-pointer transition duration-150"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-6 h-6 rounded-full bg-white/5 border border-white/10 flex items-center justify-center font-bold text-white text-[10px]">
                          {student.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-semibold text-white block truncate">{student.name}</span>
                          <span className="text-[9px] text-gray-500 block truncate">{student.email}</span>
                        </div>
                      </div>
                      <div className="shrink-0 text-blue-400">
                        {isChecked ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5 text-gray-600" />}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-white/5 mt-6">
                <button
                  type="button"
                  onClick={() => setShowEditMembersModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white transition duration-150 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex items-center gap-1.5 px-5 py-2 bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold rounded-xl shadow-lg shadow-blue-500/10 hover:shadow-blue-500/25 transition duration-200 cursor-pointer"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    'Save Roster'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Project Confirmation Modal */}
      {projectToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-sm bg-[#141426] border border-white/10 rounded-2xl p-6 shadow-2xl relative animate-scale-up">
            <h3 className="text-base font-bold text-white mb-2">Delete Project</h3>
            <p className="text-xs text-gray-400 font-medium leading-relaxed mb-6">
              Are you absolutely sure you want to delete the project <span className="text-white font-bold">{projectToDelete.name}</span>? This action is permanent and will delete all associated tasks, assignments, and repository streams.
            </p>

            {deleteErrorMsg && (
              <ErrorAlert error={deleteErrorMsg} technicalError={deleteTechnicalError} />
            )}

            <div className="flex justify-end gap-3 pt-3 border-t border-white/5">
              <button
                type="button"
                onClick={() => {
                  setProjectToDelete(null);
                  setDeleteErrorMsg('');
                }}
                className="px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white transition duration-150 cursor-pointer"
                disabled={isPending}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isPending}
                className="flex items-center gap-1.5 px-5 py-2 bg-red-500 hover:bg-red-600 text-white text-xs font-bold rounded-xl shadow-lg shadow-red-500/10 hover:shadow-red-500/25 transition duration-200 cursor-pointer"
              >
                {isPending ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  'Delete'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
