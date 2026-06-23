'use client';

import { useState, useTransition } from 'react';
import { createStudent, deleteStudent } from '@/app/actions/admin';
import {
  Search,
  Plus,
  Trash2,
  X,
  User,
  Loader2,
  KeyRound
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import ErrorAlert from '@/components/ErrorAlert';

interface Student {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string | null;
  university: string | null;
  phone: string | null;
  first_login: boolean;
  github_username?: string | null;
}

interface StudentsRosterProps {
  students: Student[];
}

export default function StudentsRoster({ students }: StudentsRosterProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState('');
  const [creationTechnicalError, setCreationTechnicalError] = useState('');
  const [studentToDelete, setStudentToDelete] = useState<{ id: string; name: string } | null>(null);
  const [deleteErrorMsg, setDeleteErrorMsg] = useState('');
  const [deleteTechnicalError, setDeleteTechnicalError] = useState('');

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [githubUsername, setGithubUsername] = useState('');

  const filteredStudents = students.filter((s) =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.department && s.department.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Handle Create
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setCreationTechnicalError('');

    const formData = new FormData();
    formData.append('name', name);
    formData.append('email', email);
    formData.append('password', password);
    formData.append('role', role);
    formData.append('github_username', githubUsername);

    startTransition(async () => {
      const result = await createStudent(formData);
      if (result.error) {
        setErrorMsg(result.error);
        if (result.technicalError) {
          setCreationTechnicalError(result.technicalError);
        }
      } else {
        setShowCreateModal(false);
        setName('');
        setEmail('');
        setPassword('');
        setRole('student');
        setGithubUsername('');
        router.refresh();
      }
    });
  };

  // Handle Delete
  const confirmDelete = () => {
    if (!studentToDelete) return;
    setDeleteErrorMsg('');
    setDeleteTechnicalError('');

    startTransition(async () => {
      const result = await deleteStudent(studentToDelete.id);
      if (result.error) {
        setDeleteErrorMsg(result.error);
        if (result.technicalError) {
          setDeleteTechnicalError(result.technicalError);
        }
      } else {
        setStudentToDelete(null);
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Search & Actions Bar */}
      <div className="bg-[#121222] border border-white/5 p-4 rounded-2xl flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Search */}
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search interns by name, email..."
            className="w-full pl-10 pr-4 py-2 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
          />
        </div>

        {/* Add Student button */}
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold rounded-xl shadow-md shadow-blue-500/10 transition duration-150 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create Intern
        </button>
      </div>

      {/* Roster Table */}
      <div className="bg-[#121222] border border-white/5 rounded-2xl overflow-hidden">
        {filteredStudents.length === 0 ? (
          <div className="text-center py-12 text-xs text-gray-500 font-medium">
            No interns found matching the criteria.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 text-[10px] text-gray-500 font-bold uppercase tracking-wider bg-white/[0.01]">
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Academic & Major</th>
                  <th className="px-6 py-4">Contact</th>
                  <th className="px-6 py-4">First Login</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-xs text-gray-300 font-semibold">
                {filteredStudents.map((s) => (
                  <tr key={s.id} className="hover:bg-white/[0.01] transition duration-150">
                    {/* Name */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500/20 to-indigo-600/20 border border-white/10 flex items-center justify-center font-bold text-white text-xs">
                          {s.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <span className="text-white block">{s.name}</span>
                          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                            <span className="text-[10px] text-gray-500 font-medium">{s.email}</span>
                            {s.github_username && (
                              <span className="text-[9.5px] font-bold px-1.5 py-0.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-lg flex items-center gap-1">
                                <svg className="w-3 h-3 text-indigo-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" /></svg>
                                {s.github_username}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="px-6 py-4">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded border uppercase ${
                        s.role === 'team_leader'
                          ? 'bg-purple-500/10 border-purple-500/20 text-purple-400'
                          : 'bg-blue-500/10 border-blue-500/20 text-blue-400'
                      }`}>
                        {s.role.replace('_', ' ')}
                      </span>
                    </td>

                    {/* Academic */}
                    <td className="px-6 py-4">
                      {s.department || s.university ? (
                        <div className="space-y-0.5 leading-tight">
                          <span className="text-white block">{s.department || 'N/A'}</span>
                          <span className="text-[9.5px] text-gray-500 block font-semibold">{s.university || 'N/A'}</span>
                        </div>
                      ) : (
                        <span className="text-gray-600 italic">Not set</span>
                      )}
                    </td>

                    {/* Contact */}
                    <td className="px-6 py-4">
                      <span className="text-gray-400 font-semibold">{s.phone || 'N/A'}</span>
                    </td>

                    {/* First Login Reset */}
                    <td className="px-6 py-4">
                      {s.first_login ? (
                        <span className="flex items-center gap-1 text-[10px] text-amber-400 font-semibold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20 w-fit">
                          <KeyRound className="w-3 h-3" />
                          Pending Change
                        </span>
                      ) : (
                        <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 w-fit">
                          Completed
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => setStudentToDelete({ id: s.id, name: s.name })}
                        className="p-2 bg-red-500/5 hover:bg-red-500/10 border border-red-500/10 hover:border-red-500/20 text-red-400 hover:text-red-300 rounded-xl transition duration-150 cursor-pointer"
                        title="Delete Student"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Student Modal */}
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
                <User className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Create Intern Account</h3>
                <p className="text-[10px] text-gray-400 font-medium">Register credentials for a new platform student.</p>
              </div>
            </div>

            {errorMsg && (
              <ErrorAlert error={errorMsg} technicalError={creationTechnicalError} />
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {/* Name */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Full Name</label>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jane Doe"
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
                />
              </div>

              {/* Email */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Email Address</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jane.doe@dreammore.com"
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
                />
              </div>

              {/* Temp Password */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Temporary Password</label>
                <input
                  required
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="TempPass123!"
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
                />
                <p className="text-[10px] text-gray-500 font-medium">Used for initial login. Student will be forced to change it.</p>
              </div>

              {/* GitHub Username */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">GitHub Username (optional)</label>
                <input
                  type="text"
                  value={githubUsername}
                  onChange={(e) => setGithubUsername(e.target.value)}
                  placeholder="e.g. janedoe"
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
                />
                <p className="text-[10px] text-gray-500 font-medium">Used to sync commits and task progress metrics automatically.</p>
              </div>

              {/* Role Select */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Role</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-gray-300 text-xs focus:outline-none focus:border-indigo-500 transition duration-150 cursor-pointer"
                >
                  <option value="student">Student</option>
                  <option value="team_leader">Team Leader</option>
                </select>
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
                    'Create Account'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {studentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-sm bg-[#141426] border border-white/10 rounded-2xl p-6 shadow-2xl relative animate-scale-up">
            <h3 className="text-base font-bold text-white mb-2">Delete Intern Account</h3>
            <p className="text-xs text-gray-400 font-medium leading-relaxed mb-6">
              Are you absolutely sure you want to delete <span className="text-white font-bold">{studentToDelete.name}</span>? This action is permanent and will delete all their evaluations, tasks, and standups.
            </p>

            {deleteErrorMsg && (
              <ErrorAlert error={deleteErrorMsg} technicalError={deleteTechnicalError} />
            )}

            <div className="flex justify-end gap-3 pt-3 border-t border-white/5">
              <button
                type="button"
                onClick={() => {
                  setStudentToDelete(null);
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
