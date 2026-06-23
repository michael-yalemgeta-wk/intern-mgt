import ChangePasswordForm from '@/app/change-password/ChangePasswordForm';
import { Settings, Shield } from 'lucide-react';

export const metadata = {
  title: 'Account Settings - DreamMore LMS',
};

export default function SettingsPage() {
  return (
    <div className="space-y-6 max-w-xl">
      {/* Header */}
      <div>
        <h1 className="text-xl md:text-2xl font-black text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-gray-400" />
          Account Settings
        </h1>
        <p className="text-xs text-gray-400 mt-1">Configure your login credentials and security options.</p>
      </div>

      {/* Security change password widget */}
      <div className="bg-[#121222] border border-white/5 p-6 rounded-2xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Security & Password</h3>
            <p className="text-[10px] text-gray-400 font-semibold mt-0.5">Ensure your password remains private and secure.</p>
          </div>
        </div>

        <ChangePasswordForm />
      </div>
    </div>
  );
}
