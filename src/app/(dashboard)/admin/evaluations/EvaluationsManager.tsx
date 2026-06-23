'use client';

import { useState, useTransition } from 'react';
import { createWeeklyEvaluation } from '@/app/actions/admin';
import {
  ClipboardList,
  Plus,
  X,
  Loader2,
  Calendar,
  Search
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import ErrorAlert from '@/components/ErrorAlert';

interface Student {
  id: string;
  name: string;
  email: string;
}

interface Evaluation {
  id: string;
  student_id: string;
  technical_skills: number;
  communication: number;
  teamwork: number;
  problem_solving: number;
  task_completion: number;
  comments: string | null;
  created_at: string;
  profiles?: {
    name: string;
    email: string;
  } | null;
  evaluator?: {
    name: string;
  } | null;
}

interface EvaluationsManagerProps {
  students: Student[];
  evaluations: Evaluation[];
}

export default function EvaluationsManager({ students, evaluations }: EvaluationsManagerProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState('');
  const [creationTechnicalError, setCreationTechnicalError] = useState('');

  // Create Evaluation Form States
  const [studentId, setStudentId] = useState('');
  const [technical, setTechnical] = useState(4);
  const [communication, setCommunication] = useState(4);
  const [teamwork, setTeamwork] = useState(4);
  const [problemSolving, setProblemSolving] = useState(4);
  const [taskCompletion, setTaskCompletion] = useState(4);
  const [comments, setComments] = useState('');

  const filteredEvaluations = evaluations.filter((ev) =>
    ev.profiles?.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Handle Post
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setCreationTechnicalError('');

    const formData = new FormData();
    formData.append('studentId', studentId);
    formData.append('technical', technical.toString());
    formData.append('communication', communication.toString());
    formData.append('teamwork', teamwork.toString());
    formData.append('problemSolving', problemSolving.toString());
    formData.append('taskCompletion', taskCompletion.toString());
    formData.append('comments', comments);

    startTransition(async () => {
      const result = await createWeeklyEvaluation(formData);
      if (result.error) {
        setErrorMsg(result.error);
        if (result.technicalError) {
          setCreationTechnicalError(result.technicalError);
        }
      } else {
        setShowCreateModal(false);
        setStudentId('');
        setTechnical(4);
        setCommunication(4);
        setTeamwork(4);
        setProblemSolving(4);
        setTaskCompletion(4);
        setComments('');
        router.refresh();
      }
    });
  };

  const getRatingSummary = (ev: Evaluation) => {
    const totalPoints = ev.technical_skills + ev.communication + ev.teamwork + ev.problem_solving + ev.task_completion;
    const avg = totalPoints / 5;
    return {
      points: totalPoints,
      avg: Math.round(avg * 10) / 10,
      percent: Math.round((totalPoints / 25) * 100),
    };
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
            placeholder="Search evaluation reports..."
            className="w-full pl-10 pr-4 py-2 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
          />
        </div>

        {/* Post Evaluation button */}
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold rounded-xl shadow-md shadow-blue-500/10 transition duration-150 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Log Weekly Evaluation
        </button>
      </div>

      {/* Evaluations Feed */}
      <div className="space-y-5">
        {filteredEvaluations.length === 0 ? (
          <div className="bg-[#121222] border border-white/5 p-12 text-center rounded-2xl text-xs text-gray-500 font-medium">
            No weekly evaluations issued yet.
          </div>
        ) : (
          filteredEvaluations.map((ev) => {
            const summary = getRatingSummary(ev);
            return (
              <div
                key={ev.id}
                className="bg-[#121222] border border-white/5 p-5 rounded-2xl space-y-4 hover:border-white/10 transition duration-150"
              >
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-3">
                  <div className="min-w-0">
                    <span className="text-sm font-bold text-white block truncate">{ev.profiles?.name}</span>
                    <span className="text-[10px] text-gray-500 flex items-center gap-1 mt-1 font-semibold">
                      <Calendar className="w-3.5 h-3.5 text-gray-500" />
                      Evaluated on: {new Date(ev.created_at).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 text-xs">
                    <span className="font-extrabold text-white">Average: {summary.avg}/5</span>
                    <span className="font-black text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-lg border border-indigo-500/20">
                      {summary.percent}% Score
                    </span>
                  </div>
                </div>

                {/* Score Grid details */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5 text-center bg-[#0d0d1a]/50 p-3 rounded-xl border border-white/5">
                  <div>
                    <span className="text-[9px] text-gray-500 font-bold block">Technical</span>
                    <span className="text-xs font-black text-white block mt-0.5">{ev.technical_skills}/5</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-500 font-bold block">Tasks Done</span>
                    <span className="text-xs font-black text-white block mt-0.5">{ev.task_completion}/5</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-500 font-bold block">Problem Solve</span>
                    <span className="text-xs font-black text-white block mt-0.5">{ev.problem_solving}/5</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-500 font-bold block">Communication</span>
                    <span className="text-xs font-black text-white block mt-0.5">{ev.communication}/5</span>
                  </div>
                  <div>
                    <span className="text-[9px] text-gray-500 font-bold block">Teamwork</span>
                    <span className="text-xs font-black text-white block mt-0.5">{ev.teamwork}/5</span>
                  </div>
                </div>

                {/* Comments */}
                {ev.comments && (
                  <div className="space-y-1">
                    <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block">Comments & Remarks</span>
                    <p className="text-xs text-gray-300 leading-relaxed bg-[#0d0d1a]/30 p-3.5 border border-white/5 rounded-xl font-semibold">
                      &ldquo;{ev.comments}&rdquo;
                    </p>
                  </div>
                )}

                <div className="flex justify-between items-center text-[10px] text-gray-500 font-bold pt-1">
                  <span>Student ID: {ev.profiles?.email}</span>
                  <span>Evaluator: {ev.evaluator?.name || 'Administrator'}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create Evaluation Modal */}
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
                <ClipboardList className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Create Weekly Evaluation</h3>
                <p className="text-[10px] text-gray-400 font-medium">Log score review parameters for a student.</p>
              </div>
            </div>

            {errorMsg && (
              <ErrorAlert error={errorMsg} technicalError={creationTechnicalError} />
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {/* Select Student */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Select Student</label>
                <select
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-gray-300 text-xs focus:outline-none focus:border-indigo-500 transition duration-150 cursor-pointer"
                >
                  <option value="">Choose Student</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.email})
                    </option>
                  ))}
                </select>
              </div>

              {/* Sliders Grid */}
              <div className="space-y-3.5 max-h-56 overflow-y-auto custom-scrollbar pr-1">
                {/* Tech capability */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-gray-300">
                    <span>Technical Capability</span>
                    <span className="text-blue-400 font-black">{technical} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={technical}
                    onChange={(e) => setTechnical(parseInt(e.target.value))}
                    className="w-full h-1 bg-[#0d0d1a] border border-white/5 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </div>

                {/* Task completion */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-gray-300">
                    <span>Task Completion Rate</span>
                    <span className="text-blue-400 font-black">{taskCompletion} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={taskCompletion}
                    onChange={(e) => setTaskCompletion(parseInt(e.target.value))}
                    className="w-full h-1 bg-[#0d0d1a] border border-white/5 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </div>

                {/* Problem solving */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-gray-300">
                    <span>Problem Solving Capability</span>
                    <span className="text-blue-400 font-black">{problemSolving} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={problemSolving}
                    onChange={(e) => setProblemSolving(parseInt(e.target.value))}
                    className="w-full h-1 bg-[#0d0d1a] border border-white/5 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </div>

                {/* Communication */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-gray-300">
                    <span>Communication skills</span>
                    <span className="text-blue-400 font-black">{communication} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={communication}
                    onChange={(e) => setCommunication(parseInt(e.target.value))}
                    className="w-full h-1 bg-[#0d0d1a] border border-white/5 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </div>

                {/* Teamwork */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-gray-300">
                    <span>Team Collaboration</span>
                    <span className="text-blue-400 font-black">{teamwork} / 5</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={teamwork}
                    onChange={(e) => setTeamwork(parseInt(e.target.value))}
                    className="w-full h-1 bg-[#0d0d1a] border border-white/5 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </div>
              </div>

              {/* Written review remarks */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Comments / Remarks</label>
                <textarea
                  rows={2}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Excellent technical execution, could improve communication in weekly standup updates..."
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150 resize-none"
                />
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
                      Publishing...
                    </>
                  ) : (
                    'Publish Grades'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
