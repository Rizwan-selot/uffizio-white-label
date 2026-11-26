import React from 'react';
import { Lock, User, ShieldCheck } from 'lucide-react';
import LogoSlot from '../components/LogoSlot.jsx';

export default function LoginScreenTemplate({ logo }) {
  return (
    <div className="w-full min-h-[300px] bg-sb-canvas grid grid-cols-1 sm:grid-cols-12 font-sans select-none">
      {/* Left Brand Showcase Panel */}
      <div className="sm:col-span-5 bg-gradient-to-b from-[#07163d] to-[#234292] text-white p-5 flex flex-col justify-between">
        <div>
          <LogoSlot logo={logo} surface="dark" className="w-[136px] h-[38px]" />
          <h3 className="text-[14px] font-bold mt-5 leading-snug">
            Enterprise Fleet &amp; Transport Control Portal
          </h3>
          <p className="text-[10px] text-white/75 mt-2 leading-relaxed">
            Monitor live vehicle telemetry, scheduled routes, driver compliance, and automated alerts from one unified command center.
          </p>
        </div>

        <div className="mt-4 pt-3 border-t border-white/15 flex items-center gap-2 text-[9px] text-white/80">
          <ShieldCheck className="w-3.5 h-3.5 text-[#76bf2c] shrink-0" />
          <span>256-bit TLS Encrypted · Role-Based Access</span>
        </div>
      </div>

      {/* Right Sign-In Form Panel */}
      <div className="sm:col-span-7 bg-white p-5 flex items-center justify-center">
        <div className="w-full max-w-[260px]">
          <div className="mb-3 flex justify-center sm:justify-start">
            <LogoSlot logo={logo} surface="light" className="w-[120px] h-[30px]" />
          </div>

          <h4 className="text-[14px] font-bold text-sb-textHeader">Sign in to your account</h4>
          <p className="text-[10px] text-sb-textMuted mt-0.5 mb-3">
            Enter your credentials to access the dashboard
          </p>

          <div className="space-y-2.5">
            <div>
              <label className="block text-[10px] font-semibold text-sb-textSecondary mb-1">
                Username / Email
              </label>
              <div className="h-[28px] border border-sb-inputBorder bg-white px-2 flex items-center gap-1.5 text-[11px] text-sb-textDark">
                <User className="w-3 h-3 text-sb-textMuted shrink-0" />
                <span className="truncate">admin@fleet-ops.com</span>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-sb-textSecondary mb-1">
                Password
              </label>
              <div className="h-[28px] border border-sb-inputBorder bg-white px-2 flex items-center gap-1.5 text-[11px] text-sb-textDark">
                <Lock className="w-3 h-3 text-sb-textMuted shrink-0" />
                <span>••••••••••••</span>
              </div>
            </div>

            <div className="flex items-center justify-between text-[10px]">
              <span className="inline-flex items-center gap-1.5 text-sb-textSecondary">
                <span className="w-3 h-3 border border-sb-cobalt bg-sb-cobalt inline-block rounded-[1px]" />
                Remember me
              </span>
              <span className="text-sb-cobalt font-semibold">Forgot Password?</span>
            </div>

            <div className="w-full h-[30px] bg-sb-cobalt text-white text-[11px] font-semibold rounded-[4px] flex items-center justify-center">
              Sign In
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
