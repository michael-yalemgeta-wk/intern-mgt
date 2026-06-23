'use client';

import { useState, useTransition } from 'react';
import { updateTaskStatus } from '@/app/actions/dashboard';
import {
  Calendar,
  AlertCircle,
  Search,
  Filter,
  Eye,
  Info,
  Clock,
  X
} from 'lucide-react';

interface TaskHistoryItem {
  from_status: string;
  to_status: string;
  updated_at: string;
}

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
  history: TaskHistoryItem[];
  projects?: {
    name: string;
  } | null;
}

interface Project {
  id: string;
  name: string;
}

interface TasksKanbanProps {
  initialTasks: Task[];
  projects: Project[];
}

const COLUMNS = [
  { id: 'todo', name: 'To Do', color: 'border-t-blue-500 text-blue-400 bg-blue-500/5' },
  { id: 'in_progress', name: 'In Progress', color: 'border-t-amber-500 text-amber-400 bg-amber-500/5' },
  { id: 'review', name: 'Under Review', color: 'border-t-purple-500 text-purple-400 bg-purple-500/5' },
  { id: 'blocked', name: 'Blocked', color: 'border-t-red-500 text-red-400 bg-red-500/5' },
  { id: 'completed', name: 'Completed', color: 'border-t-emerald-500 text-emerald-400 bg-emerald-500/5' }
];

export default function TasksKanban({ initialTasks, projects }: TasksKanbanProps) {
  const [tasks, setTasks] = useState(initialTasks);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProject, setSelectedProject] = useState('all');
  const [selectedPriority, setSelectedPriority] = useState('all');
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [isPending, startTransition] = useTransition();

  // Filter tasks based on filters
  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (task.description && task.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesProject = selectedProject === 'all' || task.project_id === selectedProject;
    const matchesPriority = selectedPriority === 'all' || task.priority === selectedPriority;
    return matchesSearch && matchesProject && matchesPriority;
  });

  // Handle task status update
  const handleStatusChange = (taskId: string, newStatus: string) => {
    startTransition(async () => {
      // Optimistic update
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
      );

      const result = await updateTaskStatus(taskId, newStatus);
      if (result.error) {
        // Rollback on error
        setTasks(initialTasks);
        alert('Failed to update task status: ' + result.error);
      }
    });
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-500/10 border-red-500/20 text-red-400';
      case 'medium':
        return 'bg-amber-500/10 border-amber-500/20 text-amber-400';
      default:
        return 'bg-blue-500/10 border-blue-500/20 text-blue-400';
    }
  };

  const isOverdue = (deadline: string | null, status: string) => {
    if (!deadline || status === 'completed') return false;
    return new Date(deadline) < new Date();
  };

  return (
    <div className="space-y-6 flex flex-col h-full">
      {/* Filters Bar */}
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

        {/* Dropdowns */}
        <div className="flex flex-wrap gap-3 w-full md:w-auto">
          {/* Project filter */}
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

          {/* Priority filter */}
          <div className="flex items-center gap-2 bg-[#0d0d1a]/80 border border-white/10 px-3 py-1.5 rounded-xl min-w-[120px]">
            <Filter className="w-3.5 h-3.5 text-gray-500" />
            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="bg-transparent text-xs text-gray-300 focus:outline-none cursor-pointer w-full font-medium"
            >
              <option value="all" className="bg-[#121222] text-white">All Priorities</option>
              <option value="high" className="bg-[#121222] text-white">High</option>
              <option value="medium" className="bg-[#121222] text-white">Medium</option>
              <option value="low" className="bg-[#121222] text-white">Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Board Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-5 overflow-x-auto pb-4">
        {COLUMNS.map((column) => {
          const columnTasks = filteredTasks.filter((t) => t.status === column.id);

          return (
            <div
              key={column.id}
              className="flex flex-col min-w-[220px] bg-[#121222]/40 border border-white/5 rounded-2xl p-4 h-[calc(100vh-270px)] min-h-[450px]"
            >
              {/* Column Header */}
              <div className={`pb-3.5 border-t-2 ${column.color} flex justify-between items-center mb-4`}>
                <span className="text-xs font-bold pt-2">{column.name}</span>
                <span className="px-2 py-0.5 bg-white/5 text-gray-400 text-[10px] font-bold rounded-lg mt-2 shrink-0">
                  {columnTasks.length}
                </span>
              </div>

              {/* Column Card List */}
              <div className="flex-1 overflow-y-auto space-y-3.5 custom-scrollbar pr-1">
                {columnTasks.length === 0 ? (
                  <div className="h-full flex items-center justify-center border border-dashed border-white/5 rounded-xl py-12 text-[10px] text-gray-600 font-medium">
                    No tasks
                  </div>
                ) : (
                  columnTasks.map((task) => (
                    <div
                      key={task.id}
                      className="bg-[#121222] border border-white/5 hover:border-white/10 p-4 rounded-xl shadow-lg relative group transition-all duration-150"
                    >
                      {/* Priority */}
                      <div className="flex justify-between items-center gap-2 mb-2">
                        <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded uppercase border ${getPriorityColor(task.priority)}`}>
                          {task.priority}
                        </span>
                        <button
                          onClick={() => setSelectedTask(task)}
                          className="opacity-0 group-hover:opacity-100 p-1 bg-white/5 text-gray-400 hover:text-white rounded-lg transition duration-150 cursor-pointer"
                          title="View Details"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Title & Desc */}
                      <h4 className="text-xs font-bold text-white line-clamp-1 leading-tight">{task.title}</h4>
                      {task.description && (
                        <p className="text-[10px] text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                          {task.description}
                        </p>
                      )}

                      {/* Project Tag */}
                      <span className="text-[9px] text-gray-500 font-bold block mt-3 truncate">
                        📁 {task.projects?.name}
                      </span>

                      {/* Footer Info */}
                      <div className="flex items-center justify-between border-t border-white/5 pt-3 mt-3 gap-2">
                        {/* Deadline */}
                        <div className="flex items-center gap-1 min-w-0">
                          {isOverdue(task.deadline, task.status) ? (
                            <span className="text-[9px] font-semibold text-red-400 flex items-center gap-0.5 animate-pulse shrink-0">
                              <AlertCircle className="w-3.5 h-3.5" />
                              Overdue
                            </span>
                          ) : (
                            <span className="text-[9px] text-gray-500 font-semibold flex items-center gap-1 truncate">
                              <Calendar className="w-3 h-3 shrink-0" />
                              {task.deadline ? new Date(task.deadline).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 'No due date'}
                            </span>
                          )}
                        </div>

                        {/* Status Change Dropdown */}
                        <div className="relative">
                          <select
                            value={task.status}
                            disabled={isPending}
                            onChange={(e) => handleStatusChange(task.id, e.target.value)}
                            className="bg-[#16162a]/90 text-[9px] font-bold text-gray-300 hover:text-white border border-white/10 rounded-lg px-2 py-1 focus:outline-none cursor-pointer disabled:opacity-50"
                          >
                            <option value="todo" className="bg-[#121222]">To Do</option>
                            <option value="in_progress" className="bg-[#121222]">In Progress</option>
                            <option value="review" className="bg-[#121222]">In Review</option>
                            <option value="blocked" className="bg-[#121222]">Blocked</option>
                            <option value="completed" className="bg-[#121222]">Completed</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Task Details Modal */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-lg bg-[#141426] border border-white/10 rounded-2xl p-6 shadow-2xl relative animate-scale-up">
            <button
              onClick={() => setSelectedTask(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition duration-150 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400">
                <Info className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">{selectedTask.title}</h3>
                <p className="text-[10px] text-gray-400 font-semibold mt-0.5">📁 {selectedTask.projects?.name}</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Description */}
              <div>
                <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block">Description</span>
                <p className="text-xs text-gray-300 mt-1 leading-relaxed bg-[#0d0d1a]/50 p-3 border border-white/5 rounded-xl whitespace-pre-line">
                  {selectedTask.description || 'No description provided.'}
                </p>
              </div>

              {/* Status and Priority Meta */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block">Priority</span>
                  <span className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-lg uppercase mt-1 border ${getPriorityColor(selectedTask.priority)}`}>
                    {selectedTask.priority}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block">Status</span>
                  <span className="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-lg uppercase mt-1 bg-white/5 text-white border border-white/10 capitalize">
                    {selectedTask.status.replace('_', ' ')}
                  </span>
                </div>
              </div>

              {/* Deadline */}
              <div>
                <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block">Deadline</span>
                <div className="flex items-center gap-1.5 mt-1 text-xs text-gray-300 font-semibold">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  {selectedTask.deadline ? (
                    <span>
                      {new Date(selectedTask.deadline).toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </span>
                  ) : (
                    <span className="text-gray-500 italic">No deadline set</span>
                  )}
                </div>
              </div>

              {/* History Timeline */}
              {selectedTask.history && selectedTask.history.length > 0 && (
                <div>
                  <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block mb-2.5">Activity History</span>
                  <div className="space-y-3.5 max-h-36 overflow-y-auto custom-scrollbar p-1">
                    {selectedTask.history.map((h: TaskHistoryItem, i: number) => (
                      <div key={i} className="flex gap-3 text-[10px]">
                        <Clock className="w-3.5 h-3.5 text-gray-500 shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1 text-gray-400 leading-normal">
                          Status changed from <span className="text-gray-300 font-bold uppercase">{h.from_status}</span> to <span className="text-gray-300 font-bold uppercase">{h.to_status}</span>
                          <span className="text-[8px] text-gray-500 block mt-0.5">
                            {new Date(h.updated_at).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-white/5 mt-6">
              <button
                type="button"
                onClick={() => setSelectedTask(null)}
                className="px-4 py-2 bg-white/5 border border-white/10 hover:bg-white/10 text-white text-xs font-semibold rounded-xl transition duration-150 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
