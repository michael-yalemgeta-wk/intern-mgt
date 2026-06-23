'use client';

import { useState, useTransition } from 'react';
import { createTask, deleteTask } from '@/app/actions/admin';
import { updateTaskStatus } from '@/app/actions/dashboard';
import {
  Search,
  Plus,
  Trash2,
  X,
  Loader2,
  AlertCircle,
  Filter,
  CheckSquare
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import ErrorAlert from '@/components/ErrorAlert';

interface Task {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  assigned_to: string | null;
  deadline: string | null;
  created_at: string;
  projects?: {
    name: string;
  } | null;
  profiles?: {
    name: string;
  } | null;
}

interface Student {
  id: string;
  name: string;
  role: string;
}

interface Project {
  id: string;
  name: string;
}

interface TasksManagerProps {
  tasks: Task[];
  students: Student[];
  projects: Project[];
}

export default function TasksManager({ tasks, students, projects }: TasksManagerProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProject, setSelectedProject] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState('');
  const [creationTechnicalError, setCreationTechnicalError] = useState('');
  const [taskToDelete, setTaskToDelete] = useState<{ id: string; title: string } | null>(null);
  const [deleteErrorMsg, setDeleteErrorMsg] = useState('');
  const [deleteTechnicalError, setDeleteTechnicalError] = useState('');
  const [statusErrorMsg, setStatusErrorMsg] = useState('');
  const [statusTechnicalError, setStatusTechnicalError] = useState('');

  // Create Task Form States
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [deadline, setDeadline] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [projectId, setProjectId] = useState('');

  const filteredTasks = tasks.filter((t) => {
    const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesProject = selectedProject === 'all' || t.project_id === selectedProject;
    const matchesStatus = selectedStatus === 'all' || t.status === selectedStatus;
    return matchesSearch && matchesProject && matchesStatus;
  });

  const getPriorityColor = (pr: string) => {
    switch (pr) {
      case 'high':
        return 'bg-red-500/10 border-red-500/20 text-red-400';
      case 'medium':
        return 'bg-amber-500/10 border-amber-500/20 text-amber-400';
      default:
        return 'bg-blue-500/10 border-blue-500/20 text-blue-400';
    }
  };

  const getStatusColor = (st: string) => {
    switch (st) {
      case 'completed':
        return 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400';
      case 'in_progress':
        return 'bg-amber-500/10 border-amber-500/20 text-amber-400';
      case 'review':
        return 'bg-purple-500/10 border-purple-500/20 text-purple-400';
      case 'blocked':
        return 'bg-red-500/10 border-red-500/20 text-red-400';
      default:
        return 'bg-blue-500/10 border-blue-500/20 text-blue-400';
    }
  };

  const isOverdue = (dl: string | null, st: string) => {
    if (!dl || st === 'completed') return false;
    return new Date(dl) < new Date();
  };

  // Handle Create Task
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setCreationTechnicalError('');

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('priority', priority);
    formData.append('deadline', deadline);
    formData.append('assignedTo', assignedTo);
    formData.append('projectId', projectId);

    startTransition(async () => {
      const result = await createTask(formData);
      if (result.error) {
        setErrorMsg(result.error);
        if (result.technicalError) {
          setCreationTechnicalError(result.technicalError);
        }
      } else {
        setShowCreateModal(false);
        setTitle('');
        setDescription('');
        setPriority('medium');
        setDeadline('');
        setAssignedTo('');
        setProjectId('');
        router.refresh();
      }
    });
  };

  // Handle Delete Task Confirmation Action
  const confirmDeleteTask = () => {
    if (!taskToDelete) return;
    setDeleteErrorMsg('');
    setDeleteTechnicalError('');

    startTransition(async () => {
      const result = await deleteTask(taskToDelete.id);
      if (result.error) {
        setDeleteErrorMsg(result.error);
        if (result.technicalError) {
          setDeleteTechnicalError(result.technicalError);
        }
      } else {
        setTaskToDelete(null);
        router.refresh();
      }
    });
  };

  // Quick confirm / complete review task status (Action toggle)
  const handleToggleStatus = (id: string, curStatus: string) => {
    const nextStatus = curStatus === 'review' ? 'completed' : 'todo';
    setStatusErrorMsg('');
    setStatusTechnicalError('');
    startTransition(async () => {
      const result = await updateTaskStatus(id, nextStatus);
      if (result.error) {
        setStatusErrorMsg(result.error);
        if (result.technicalError) {
          setStatusTechnicalError(result.technicalError);
        }
      } else {
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      {statusErrorMsg && (
        <ErrorAlert error={statusErrorMsg} technicalError={statusTechnicalError} />
      )}
      {/* Search & Filters */}
      <div className="bg-[#121222] border border-white/5 p-4 rounded-2xl flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Search */}
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search tasks..."
            className="w-full pl-10 pr-4 py-2 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3 w-full md:w-auto">
          {/* Project */}
          <div className="flex items-center gap-2 bg-[#0d0d1a]/80 border border-white/10 px-3 py-1.5 rounded-xl min-w-[140px]">
            <Filter className="w-3.5 h-3.5 text-gray-500" />
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="bg-transparent text-xs text-gray-300 focus:outline-none cursor-pointer w-full font-medium"
            >
              <option value="all" className="bg-[#121222] text-white">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#121222] text-white">
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Status */}
          <div className="flex items-center gap-2 bg-[#0d0d1a]/80 border border-white/10 px-3 py-1.5 rounded-xl min-w-[120px]">
            <Filter className="w-3.5 h-3.5 text-gray-500" />
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="bg-transparent text-xs text-gray-300 focus:outline-none cursor-pointer w-full font-medium"
            >
              <option value="all" className="bg-[#121222] text-white">All Statuses</option>
              <option value="todo" className="bg-[#121222] text-white">To Do</option>
              <option value="in_progress" className="bg-[#121222] text-white">In Progress</option>
              <option value="review" className="bg-[#121222] text-white">Review</option>
              <option value="completed" className="bg-[#121222] text-white">Completed</option>
              <option value="blocked" className="bg-[#121222] text-white">Blocked</option>
            </select>
          </div>

          {/* Create Task button */}
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold rounded-xl shadow-md shadow-blue-500/10 transition duration-150 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create Task
          </button>
        </div>
      </div>

      {/* Task List Table */}
      <div className="bg-[#121222] border border-white/5 rounded-2xl overflow-hidden">
        {filteredTasks.length === 0 ? (
          <div className="text-center py-12 text-xs text-gray-500 font-medium">
            No tasks found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 text-[10px] text-gray-500 font-bold uppercase tracking-wider bg-white/[0.01]">
                  <th className="px-6 py-4">Task Details</th>
                  <th className="px-6 py-4">Project Scope</th>
                  <th className="px-6 py-4">Assignee</th>
                  <th className="px-6 py-4">Priority</th>
                  <th className="px-6 py-4">Deadline</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs text-gray-300 font-semibold">
                {filteredTasks.map((t) => (
                  <tr key={t.id} className="hover:bg-white/[0.01] transition duration-150">
                    {/* Details */}
                    <td className="px-6 py-4 max-w-xs">
                      <span className="text-white block font-bold truncate">{t.title}</span>
                      {t.description && (
                        <span className="text-[10px] text-gray-500 block truncate mt-0.5">{t.description}</span>
                      )}
                    </td>

                    {/* Project */}
                    <td className="px-6 py-4">
                      <span className="text-gray-400 font-semibold">{t.projects?.name}</span>
                    </td>

                    {/* Assignee */}
                    <td className="px-6 py-4">
                      <span className="text-white font-bold">{t.profiles?.name}</span>
                    </td>

                    {/* Priority */}
                    <td className="px-6 py-4">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded border uppercase ${getPriorityColor(t.priority)}`}>
                        {t.priority}
                      </span>
                    </td>

                    {/* Deadline */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 font-semibold">
                        {isOverdue(t.deadline, t.status) ? (
                          <span className="text-red-400 flex items-center gap-0.5 font-semibold">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Overdue
                          </span>
                        ) : (
                          <span className="text-gray-400">
                            {t.deadline ? new Date(t.deadline).toLocaleDateString() : 'N/A'}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded border uppercase capitalize ${getStatusColor(t.status)}`}>
                        {t.status.replace('_', ' ')}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {t.status === 'review' && (
                          <button
                            onClick={() => handleToggleStatus(t.id, t.status)}
                            className="px-2 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 hover:text-emerald-300 text-[10px] font-bold rounded-lg transition cursor-pointer"
                            title="Approve & Complete"
                          >
                            Approve
                          </button>
                        )}
                        <button
                          onClick={() => setTaskToDelete({ id: t.id, title: t.title })}
                          className="p-1.5 bg-red-500/5 hover:bg-red-500/10 border border-red-500/10 hover:border-red-500/20 text-red-400 hover:text-red-300 rounded-lg transition duration-150 cursor-pointer"
                          title="Delete Task"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Task Modal */}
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
                <CheckSquare className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Create & Assign Task</h3>
                <p className="text-[10px] text-gray-400 font-medium">Draft a new requirement and delegate it to a developer.</p>
              </div>
            </div>

            {errorMsg && (
              <ErrorAlert error={errorMsg} technicalError={creationTechnicalError} />
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {/* Task Title */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Task Title</label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Design login system API"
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
                  placeholder="Details and implementation requirements..."
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150 resize-none"
                />
              </div>

              {/* Project select */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Project</label>
                <select
                  required
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-gray-300 text-xs focus:outline-none focus:border-indigo-500 transition duration-150 cursor-pointer"
                >
                  <option value="">Select Project</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Assignee select */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Assignee (Intern)</label>
                <select
                  required
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-gray-300 text-xs focus:outline-none focus:border-indigo-500 transition duration-150 cursor-pointer"
                >
                  <option value="">Select Assignee</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.role})
                    </option>
                  ))}
                </select>
              </div>

              {/* Priority & Deadline */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-gray-300 text-xs focus:outline-none focus:border-indigo-500 transition duration-150 cursor-pointer"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Deadline</label>
                  <input
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-gray-300 text-xs focus:outline-none focus:border-indigo-500 transition duration-150 cursor-pointer"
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
                    'Assign Task'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Task Confirmation Modal */}
      {taskToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-sm bg-[#141426] border border-white/10 rounded-2xl p-6 shadow-2xl relative animate-scale-up">
            <h3 className="text-base font-bold text-white mb-2">Delete Task</h3>
            <p className="text-xs text-gray-400 font-medium leading-relaxed mb-6">
              Are you absolutely sure you want to delete the task <span className="text-white font-bold">"{taskToDelete.title}"</span>? This action is permanent.
            </p>

            {deleteErrorMsg && (
              <ErrorAlert error={deleteErrorMsg} technicalError={deleteTechnicalError} />
            )}

            <div className="flex justify-end gap-3 pt-3 border-t border-white/5">
              <button
                type="button"
                onClick={() => {
                  setTaskToDelete(null);
                  setDeleteErrorMsg('');
                  setDeleteTechnicalError('');
                }}
                className="px-4 py-2 text-xs font-semibold text-gray-400 hover:text-white transition duration-150 cursor-pointer"
                disabled={isPending}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteTask}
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
