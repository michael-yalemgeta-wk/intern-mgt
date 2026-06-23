'use client';

import { useActionState } from 'react';
import { changePassword } from '../actions/auth';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useState } from 'react';

const initialState = {
  error: '',
};

export default function ChangePasswordForm() {
  const [state, formAction, isPending] = useActionState(
    changePassword as unknown as (state: typeof initialState, formData: FormData) => Promise<typeof initialState>,
    initialState
  );
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  return (
    <form action={formAction} className="space-y-5">
      {state?.error && (
        <div className="p-3.5 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl font-medium">
          {state.error}
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="password" className="block text-xs font-semibold text-gray-300 uppercase tracking-wider">
          New Password
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={showPass ? 'text' : 'password'}
            required
            placeholder="••••••••"
            className="w-full pl-4 pr-11 py-3 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-sm focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/80 transition duration-200"
          />
          <button
            type="button"
            onClick={() => setShowPass(!showPass)}
            className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-white transition-colors"
          >
            {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <p className="text-[10px] text-gray-400 font-medium">Password must be at least 6 characters.</p>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="confirmPassword" className="block text-xs font-semibold text-gray-300 uppercase tracking-wider">
          Confirm New Password
        </label>
        <div className="relative">
          <input
            id="confirmPassword"
            name="confirmPassword"
            type={showConfirm ? 'text' : 'password'}
            required
            placeholder="••••••••"
            className="w-full pl-4 pr-11 py-3 bg-[#0d0d1a]/80 border border-white/10 rounded-xl text-white placeholder-gray-500 text-sm focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/80 transition duration-200"
          />
          <button
            type="button"
            onClick={() => setShowConfirm(!showConfirm)}
            className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-white transition-colors"
          >
            {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full flex items-center justify-center py-3.5 px-4 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-755 text-white font-semibold text-sm rounded-xl shadow-lg shadow-amber-500/10 hover:shadow-amber-500/25 transition duration-250 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mt-2"
      >
        {isPending ? (
          <>
            <Loader2 className="w-4 h-4 mr-2.5 animate-spin" />
            Updating Password...
          </>
        ) : (
          'Update Password'
        )}
      </button>
    </form>
  );
}
