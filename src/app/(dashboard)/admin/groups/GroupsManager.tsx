'use client';

import { useState, useTransition } from 'react';
import { createGroup, updateGroupMembers } from '@/app/actions/admin';
import {
  Users,
  Plus,
  X,
  Loader2,
  Search,
  UserCheck,
  CheckSquare,
  Square
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import ErrorAlert from '@/components/ErrorAlert';

interface Group {
  id: string;
  name: string;
  leader_id: string | null;
  profiles?: {
    name: string;
  } | null;
}

interface Student {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface Membership {
  id: string;
  group_id: string;
  student_id: string;
}

interface GroupsManagerProps {
  groups: Group[];
  students: Student[];
  memberships: Membership[];
}

export default function GroupsManager({ groups, students, memberships }: GroupsManagerProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditMembersModal, setShowEditMembersModal] = useState(false);
  const [activeGroup, setActiveGroup] = useState<Group | null>(null);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState('');
  const [creationTechnicalError, setCreationTechnicalError] = useState('');
  const [editMembersErrorMsg, setEditMembersErrorMsg] = useState('');
  const [editMembersTechnicalError, setEditMembersTechnicalError] = useState('');

  // Create Group Form
  const [groupName, setGroupName] = useState('');
  const [leaderId, setLeaderId] = useState('');

  const filteredGroups = groups.filter((g) =>
    g.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Get members of a specific group
  const getGroupMembers = (groupId: string) => {
    const memberIds = memberships
      .filter((m) => m.group_id === groupId)
      .map((m) => m.student_id);
    return students.filter((s) => memberIds.includes(s.id));
  };

  // Open Edit Members modal
  const openEditMembers = (group: Group) => {
    const currentMemberIds = memberships
      .filter((m) => m.group_id === group.id)
      .map((m) => m.student_id);
    setActiveGroup(group);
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

  // Save Group Members
  const handleSaveMembers = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroup) return;
    setEditMembersErrorMsg('');
    setEditMembersTechnicalError('');

    startTransition(async () => {
      const result = await updateGroupMembers(activeGroup.id, selectedMembers);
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

  // Handle Create Group
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setCreationTechnicalError('');

    const formData = new FormData();
    formData.append('name', groupName);
    formData.append('leaderId', leaderId);

    startTransition(async () => {
      const result = await createGroup(formData);
      if (result.error) {
        setErrorMsg(result.error);
        if (result.technicalError) {
          setCreationTechnicalError(result.technicalError);
        }
      } else {
        setShowCreateModal(false);
        setGroupName('');
        setLeaderId('');
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Search & Action Bar */}
      <div className="bg-[#121222] border border-white/5 p-4 rounded-2xl flex flex-col md:flex-row gap-4 justify-between items-center">
        {/* Search */}
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search teams by name..."
            className="w-full pl-10 pr-4 py-2 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
          />
        </div>

        {/* Add Group button */}
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold rounded-xl shadow-md shadow-blue-500/10 transition duration-150 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create Team
        </button>
      </div>

      {/* Groups Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredGroups.length === 0 ? (
          <div className="md:col-span-2 lg:col-span-3 text-center py-12 text-xs text-gray-500 font-medium bg-[#121222] border border-white/5 rounded-2xl">
            No groups created yet.
          </div>
        ) : (
          filteredGroups.map((group) => {
            const groupMembers = getGroupMembers(group.id);
            return (
              <div
                key={group.id}
                className="bg-[#121222] border border-white/5 p-5 rounded-2xl flex flex-col justify-between hover:border-white/10 transition duration-150"
              >
                <div>
                  <h3 className="text-sm font-bold text-white mb-2">{group.name}</h3>

                  {/* Leader */}
                  <div className="mb-4 p-3 bg-[#16162a]/40 border border-white/5 rounded-xl">
                    <span className="text-[9px] text-purple-400 font-bold uppercase tracking-wider block">Group Leader</span>
                    <span className="text-xs font-bold text-white block mt-0.5">
                      {group.profiles?.name || 'Unassigned'}
                    </span>
                  </div>

                  {/* Members */}
                  <div className="space-y-2">
                    <span className="text-[9px] text-gray-500 font-bold uppercase tracking-wider block">
                      Team Members ({groupMembers.length})
                    </span>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto custom-scrollbar pr-1">
                      {groupMembers.map((m) => (
                        <div key={m.id} className="flex items-center gap-2 py-0.5">
                          <div className="w-5 h-5 rounded-full bg-white/5 border border-white/10 flex items-center justify-center font-bold text-white text-[9px]">
                            {m.name.charAt(0).toUpperCase()}
                          </div>
                          <span className="text-[11px] text-gray-300 font-semibold truncate block">{m.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/5 mt-5">
                  <button
                    onClick={() => openEditMembers(group)}
                    className="w-full py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold rounded-xl transition duration-150 cursor-pointer"
                  >
                    Edit Roster
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create Group Modal */}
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
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Create Group</h3>
                <p className="text-[10px] text-gray-400 font-medium">Create a new student project group.</p>
              </div>
            </div>

            {errorMsg && (
              <ErrorAlert error={errorMsg} technicalError={creationTechnicalError} />
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              {/* Group Name */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Group Name</label>
                <input
                  required
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Frontend Titans"
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
                />
              </div>

              {/* Leader Select */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Group Leader</label>
                <select
                  value={leaderId}
                  onChange={(e) => setLeaderId(e.target.value)}
                  className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-gray-300 text-xs focus:outline-none focus:border-indigo-500 transition duration-150 cursor-pointer"
                >
                  <option value="">Unassigned</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.role})
                    </option>
                  ))}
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
                    'Create Group'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Group Members Modal */}
      {showEditMembersModal && activeGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in">
          <div className="w-full max-w-md bg-[#141426] border border-white/10 rounded-2xl p-6 shadow-2xl relative animate-scale-up">
            <button
              onClick={() => setShowEditMembersModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition duration-150 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="p-2.5 bg-purple-500/10 border border-purple-500/20 rounded-xl text-purple-400">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Edit Team Roster</h3>
                <p className="text-[10px] text-gray-400 font-medium">Select students assigned to: {activeGroup.name}</p>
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
                      <div className="shrink-0 text-indigo-400">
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
    </div>
  );
}
