import React from 'react';
import { ShieldCheck, MapPin, Bell, BarChart3, ArrowRight } from 'lucide-react';
import LogoSlot from '../components/LogoSlot.jsx';

export default function WebsiteTemplate({ logo }) {
  return (
    <div className="w-full bg-white text-sb-textDark font-sans select-none">
      {/* Top Utility Bar */}
      <div className="bg-sb-rail text-white/80 text-[9px] px-4 py-1 flex items-center justify-between">
        <span>24×7 Fleet Support · Enterprise School &amp; Employee Transport Platform</span>
        <div className="flex items-center gap-3">
          <span>Sales: +1 (800) 555-0192</span>
          <span className="text-white font-semibold">Client Portal</span>
        </div>
      </div>

      {/* Website Header / Navbar */}
      <header className="h-[52px] px-4 bg-white border-b border-sb-cardBorder flex items-center justify-between gap-3">
        <LogoSlot logo={logo} surface="light" className="w-[130px] h-[34px]" />

        <nav className="hidden sm:flex items-center gap-4 text-[11px] font-semibold text-sb-textSecondary">
          <span className="text-sb-primary">Solutions</span>
          <span>Live Tracking</span>
          <span>Mobile Apps</span>
          <span>Pricing</span>
          <span>Contact</span>
        </nav>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 text-[10px] font-semibold text-sb-primary border border-sb-primary rounded-[3px]">
            Log In
          </span>
          <span className="px-2.5 py-1 text-[10px] font-semibold text-white bg-sb-cobalt rounded-[3px]">
            Request Demo
          </span>
        </div>
      </header>

      {/* Hero Section */}
      <div className="bg-gradient-to-r from-[#07163d] via-[#17306f] to-[#234292] text-white px-5 py-6">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
          <div className="sm:col-span-7">
            <span className="inline-block px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-[#4d77e4]/30 border border-[#4d77e4]/50 rounded-[2px] mb-2">
              Smart Transport Management Suite
            </span>
            <h3 className="text-[17px] font-bold leading-snug">
              Real-Time Fleet Visibility, Safer Commutes &amp; Automated Dispatch
            </h3>
            <p className="text-[11px] text-white/80 mt-2 leading-relaxed">
              Unify live GPS bus tracking, route optimization, student attendance, and instant parent alerts on one reliable enterprise platform.
            </p>
            <div className="mt-3.5 flex items-center gap-2">
              <span className="px-3 py-1.5 bg-[#27AE60] text-white text-[10px] font-bold rounded-[3px] inline-flex items-center gap-1">
                Start Free Trial <ArrowRight className="w-3 h-3" />
              </span>
              <span className="px-3 py-1.5 bg-white/10 border border-white/25 text-white text-[10px] font-semibold rounded-[3px]">
                Watch Overview
              </span>
            </div>
          </div>

          {/* Mini Dashboard Preview Graphic */}
          <div className="sm:col-span-5 bg-white/10 border border-white/20 rounded-[4px] p-2.5">
            <div className="flex items-center justify-between text-[9px] text-white/80 pb-1.5 border-b border-white/15">
              <span className="font-semibold">Live Operations Snapshot</span>
              <span className="px-1.5 py-0.5 bg-[#76bf2c] text-white font-bold rounded-[2px]">
                99.4% On-Time
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 mt-2">
              <div className="bg-white/10 rounded-[3px] p-1.5 text-center">
                <div className="text-[13px] font-bold">142</div>
                <div className="text-[9px] text-white/75">Active Buses</div>
              </div>
              <div className="bg-white/10 rounded-[3px] p-1.5 text-center">
                <div className="text-[13px] font-bold">4,820</div>
                <div className="text-[9px] text-white/75">Riders Today</div>
              </div>
              <div className="bg-white/10 rounded-[3px] p-1.5 text-center">
                <div className="text-[13px] font-bold">0</div>
                <div className="text-[9px] text-white/75">Missed Stops</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Feature Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-4 py-3 bg-[#f5f5f5] border-t border-sb-cardBorder">
        {[
          { icon: MapPin, label: 'Live GPS Tracking', sub: '10-sec refresh' },
          { icon: ShieldCheck, label: 'RFID Attendance', sub: 'Verified boarding' },
          { icon: Bell, label: 'Instant ETA Alerts', sub: 'Push & SMS' },
          { icon: BarChart3, label: 'Fleet Analytics', sub: 'Fuel & SLA reports' },
        ].map(({ icon: Icon, label, sub }) => (
          <div key={label} className="bg-white border border-sb-cardBorder p-2 rounded-[3px] flex items-center gap-2">
            <div className="w-6 h-6 rounded-[3px] bg-[#edf2ff] text-sb-primary flex items-center justify-center shrink-0">
              <Icon className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-bold text-sb-textDark truncate">{label}</div>
              <div className="text-[9px] text-sb-textMuted truncate">{sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Compact Footer with Brand Logo */}
      <footer className="px-4 py-2 bg-white border-t border-sb-divider flex items-center justify-between text-[9px] text-sb-textMuted">
        <LogoSlot logo={logo} surface="light" className="w-[84px] h-[20px]" />
        <span>© 2026 All Rights Reserved · Privacy · Terms</span>
      </footer>
    </div>
  );
}
