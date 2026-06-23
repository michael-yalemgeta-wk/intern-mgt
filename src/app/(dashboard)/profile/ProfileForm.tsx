'use client';

import { useState, useTransition } from 'react';
import { updateProfile } from '@/app/actions/dashboard';
import {
  User,
  Mail,
  Phone,
  Building2,
  GraduationCap,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Edit2,
  Save,
  X
} from 'lucide-react';
import { useRouter } from 'next/navigation';

interface Profile {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string | null;
  department: string | null;
  university: string | null;
  bio: string | null;
  skills: string[] | null;
  github_username: string | null;
  github_email: string | null;
  avatar_url: string | null;
}

interface GitStats {
  commits_count: number;
  prs_count: number;
  issues_closed_count: number;
  last_sync: string;
}

interface ProfileFormProps {
  profile: Profile;
  gitStats: GitStats | null;
}

export default function ProfileForm({ profile, gitStats }: ProfileFormProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Form states
  const [phone, setPhone] = useState(profile.phone || '');
  const [department, setDepartment] = useState(profile.department || '');
  const [university, setUniversity] = useState(profile.university || '');
  const [bio, setBio] = useState(profile.bio || '');
  const [skills, setSkills] = useState(profile.skills ? profile.skills.join(', ') : '');
  const [githubUsername, setGithubUsername] = useState(profile.github_username || '');
  const [githubEmail, setGithubEmail] = useState(profile.github_email || '');

  // Handle Save
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    const formData = new FormData();
    formData.append('phone', phone);
    formData.append('department', department);
    formData.append('university', university);
    formData.append('bio', bio);
    formData.append('skills', skills);
    formData.append('githubUsername', githubUsername);
    formData.append('githubEmail', githubEmail);

    startTransition(async () => {
      const result = await updateProfile(formData);
      if (result.error) {
        setErrorMsg(result.error);
      } else {
        setSuccessMsg('Profile updated successfully!');
        setIsEditing(false);
        router.refresh();
      }
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Card - Quick Bio & Git Status */}
      <div className="space-y-6">
        <div className="bg-[#121222] border border-white/5 p-6 rounded-2xl text-center">
          <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center font-bold text-white text-3xl shadow-xl shadow-indigo-500/10 mx-auto mb-4 border border-white/10">
            {profile.name.charAt(0).toUpperCase()}
          </div>
          <h2 className="text-base font-bold text-white">{profile.name}</h2>
          <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mt-1">{profile.role}</p>
          <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-gray-400">
            <Mail className="w-3.5 h-3.5" />
            <span>{profile.email}</span>
          </div>

          {/* View mode biography */}
          {profile.bio && (
            <p className="text-xs text-gray-400 mt-6 pt-5 border-t border-white/5 italic leading-relaxed font-semibold">
              &ldquo;{profile.bio}&rdquo;
            </p>
          )}
        </div>

        {/* GitHub Integration details card */}
        <div className="bg-[#121222] border border-white/5 p-6 rounded-2xl space-y-4">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-white/5 pb-2 flex items-center gap-2">
            <svg className="w-4 h-4 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" /></svg>
            GitHub Connection
          </h3>

          {gitStats ? (
            <div className="space-y-3.5">
              <div className="flex items-center gap-2 text-xs text-emerald-400 font-bold bg-emerald-500/5 border border-emerald-500/10 px-3 py-2 rounded-xl">
                <CheckCircle2 className="w-4 h-4" />
                <span>Connected as @{profile.github_username}</span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center bg-[#0d0d1a]/50 p-2.5 border border-white/5 rounded-xl">
                <div>
                  <span className="text-[9px] text-gray-500 font-bold block">Commits</span>
                  <span className="text-xs font-black text-white block mt-0.5">{gitStats.commits_count}</span>
                </div>
                <div>
                  <span className="text-[9px] text-gray-500 font-bold block">PRs</span>
                  <span className="text-xs font-black text-white block mt-0.5">{gitStats.prs_count}</span>
                </div>
                <div>
                  <span className="text-[9px] text-gray-500 font-bold block">Issues</span>
                  <span className="text-xs font-black text-white block mt-0.5">{gitStats.issues_closed_count}</span>
                </div>
              </div>

              <span className="text-[8px] text-gray-500 block text-right">
                Last Synced: {new Date(gitStats.last_sync).toLocaleString()}
              </span>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-start gap-2 text-xs text-amber-400 bg-amber-500/5 border border-amber-500/10 p-3 rounded-xl">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="leading-normal font-semibold">
                  GitHub account not connected. Enter your details in edit mode to connect and track your commits.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Form - Detailed information */}
      <div className="lg:col-span-2">
        <div className="bg-[#121222] border border-white/5 rounded-2xl p-6 relative">
          {/* View/Edit Toggle */}
          <div className="absolute top-6 right-6">
            {!isEditing ? (
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white/5 border border-white/10 hover:bg-white/10 text-white text-xs font-bold rounded-xl transition duration-150 cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5" />
                Edit Profile
              </button>
            ) : (
              <button
                onClick={() => {
                  setIsEditing(false);
                  setPhone(profile.phone || '');
                  setDepartment(profile.department || '');
                  setUniversity(profile.university || '');
                  setBio(profile.bio || '');
                  setSkills(profile.skills ? profile.skills.join(', ') : '');
                  setGithubUsername(profile.github_username || '');
                  setGithubEmail(profile.github_email || '');
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 text-xs font-bold rounded-xl transition duration-150 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Cancel
              </button>
            )}
          </div>

          <h3 className="text-sm font-bold text-white pb-3 border-b border-white/5 mb-6 flex items-center gap-2">
            <User className="w-4 h-4 text-indigo-400" />
            Profile Details
          </h3>

          {successMsg && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl font-semibold mb-6">
              {successMsg}
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl font-semibold mb-6">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-5">
            {/* View Mode Fields */}
            {!isEditing ? (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Phone */}
                  <div>
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">Phone Number</span>
                    <div className="flex items-center gap-2 text-xs text-white mt-1.5 font-bold">
                      <Phone className="w-4 h-4 text-gray-500 shrink-0" />
                      <span>{profile.phone || 'Not provided'}</span>
                    </div>
                  </div>

                  {/* University */}
                  <div>
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">University</span>
                    <div className="flex items-center gap-2 text-xs text-white mt-1.5 font-bold">
                      <GraduationCap className="w-4 h-4 text-gray-500 shrink-0" />
                      <span>{profile.university || 'Not provided'}</span>
                    </div>
                  </div>

                  {/* Department */}
                  <div>
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">Department / Major</span>
                    <div className="flex items-center gap-2 text-xs text-white mt-1.5 font-bold">
                      <Building2 className="w-4 h-4 text-gray-500 shrink-0" />
                      <span>{profile.department || 'Not provided'}</span>
                    </div>
                  </div>

                  {/* GitHub details */}
                  <div>
                    <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block">GitHub Email</span>
                    <div className="flex items-center gap-2 text-xs text-white mt-1.5 font-bold">
                      <svg className="w-4 h-4 text-gray-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" /><path d="M9 18c-4.51 2-5-2-7-2" /></svg>
                      <span>{profile.github_email || 'Not connected'}</span>
                    </div>
                  </div>
                </div>

                {/* Skills tags view */}
                <div>
                  <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider block mb-2.5">Academic & Technical Skills</span>
                  {profile.skills && profile.skills.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {profile.skills.map((skill: string) => (
                        <span
                          key={skill}
                          className="px-3 py-1.5 bg-white/5 border border-white/5 text-gray-300 text-xs font-semibold rounded-xl"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-gray-500 italic">No skills listed yet. Click edit to add skills.</span>
                  )}
                </div>
              </div>
            ) : (
              // Edit Mode Fields
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Phone Input */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Phone Number</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 019-2834"
                      className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
                    />
                  </div>

                  {/* University Input */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">University</label>
                    <input
                      type="text"
                      value={university}
                      onChange={(e) => setUniversity(e.target.value)}
                      placeholder="Stanford University"
                      className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
                    />
                  </div>

                  {/* Department Input */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Department / Major</label>
                    <input
                      type="text"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      placeholder="Computer Science"
                      className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
                    />
                  </div>

                  {/* GitHub username Input */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">GitHub Username</label>
                    <input
                      type="text"
                      value={githubUsername}
                      onChange={(e) => setGithubUsername(e.target.value)}
                      placeholder="octocat"
                      className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
                    />
                  </div>

                  {/* GitHub email Input */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">GitHub Email</label>
                    <input
                      type="email"
                      value={githubEmail}
                      onChange={(e) => setGithubEmail(e.target.value)}
                      placeholder="octocat@github.com"
                      className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
                    />
                  </div>
                </div>

                {/* Skills Input */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Skills (Comma-separated)</label>
                  <input
                    type="text"
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    placeholder="React, TypeScript, Next.js, Node.js, PostgreSQL"
                    className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150"
                  />
                  <p className="text-[10px] text-gray-500 font-medium">Separate skills with commas (e.g. Python, SQL, Git).</p>
                </div>

                {/* Bio Input */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider">Biography / About Me</label>
                  <textarea
                    rows={4}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Tell us about yourself, your interests, and what you want to achieve during this internship..."
                    className="w-full px-4 py-2.5 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-xs focus:outline-none focus:border-indigo-500 transition duration-150 resize-none"
                  />
                </div>

                {/* Save Button */}
                <div className="flex justify-end pt-3.5 border-t border-white/5">
                  <button
                    type="submit"
                    disabled={isPending}
                    className="flex items-center gap-1.5 px-5 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-500/10 hover:shadow-indigo-500/25 transition duration-200 cursor-pointer disabled:opacity-50"
                  >
                    {isPending ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Saving changes...
                      </>
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
