import React from 'react';
import { MapPin, Bell, Clock, CheckCircle2, Bus } from 'lucide-react';
import LogoSlot from '../components/LogoSlot.jsx';

export default function ParentAppTemplate({ logo }) {
  return (
    <div className="w-full py-4 px-3 bg-[#eceef2] flex items-center justify-center font-sans select-none">
      {/* Phone Device Frame */}
      <div className="w-[260px] bg-white rounded-[22px] border-[5px] border-[#111827] shadow-sb-panel overflow-hidden flex flex-col">
        {/* Status Bar */}
        <div className="h-[18px] bg-sb-primary text-white/90 px-4 flex items-center justify-between text-[9px] font-semibold">
          <span>07:52</span>
          <div className="w-12 h-2.5 bg-black/40 rounded-full" />
          <span>LTE 88%</span>
        </div>

        {/* Parent Header */}
        <div className="h-[44px] bg-white px-3 border-b border-sb-cardBorder flex items-center justify-between">
          <LogoSlot logo={logo} surface="light" className="w-[110px] h-[28px]" />
          <div className="relative text-sb-primary">
            <Bell className="w-4 h-4" />
            <span className="w-2 h-2 rounded-full bg-sb-stop absolute -top-0.5 -right-0.5" />
          </div>
        </div>

        {/* Mini Live Map Preview */}
        <div className="h-[92px] bg-[#dbeafe] relative overflow-hidden border-b border-sb-cardBorder">
          {/* Stylized Route Map Grid */}
          <svg className="w-full h-full" viewBox="0 0 260 92" preserveAspectRatio="none">
            <rect width="260" height="92" fill="#e8f1fb" />
            <path d="M0 30 H260 M0 65 H260 M65 0 V92 M155 0 V92 M220 0 V92" stroke="#d0dfef" strokeWidth="2" />
            <path
              d="M28 72 C 70 68, 95 28, 145 34 C 185 38, 205 22, 232 24"
              fill="none"
              stroke="#1542b7"
              strokeWidth="3.5"
              strokeDasharray="6 3"
            />
            <circle cx="28" cy="72" r="5" fill="#329500" />
            <circle cx="145" cy="34" r="6" fill="#234292" />
            <circle cx="232" cy="24" r="5" fill="#DB8B00" />
          </svg>
          <div className="absolute top-2 left-2 px-2 py-0.5 bg-white/95 border border-sb-cardBorder rounded-[3px] shadow-sm text-[9px] font-bold text-sb-primary inline-flex items-center gap-1">
            <Bus className="w-3 h-3 text-sb-running" /> Bus SB-104 · 34 km/h
          </div>
          <div className="absolute bottom-2 right-2 px-2 py-0.5 bg-sb-running text-white rounded-[3px] text-[9px] font-bold">
            Arriving in 5 min
          </div>
        </div>

        {/* Student Status Card */}
        <div className="p-2.5 bg-[#f5f5f5] flex-1 space-y-2">
          <div className="bg-white border border-sb-cardBorder rounded-[4px] p-2">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-sb-textDark">Aarav Mehta</div>
                <div className="text-[9px] text-sb-textMuted">Grade 5-B · Oakridge Stop</div>
              </div>
              <span className="px-1.5 py-0.5 bg-[#e8f7ee] text-[#27AE60] border border-[#b7e4c7] text-[9px] font-bold rounded-[3px] inline-flex items-center gap-0.5">
                <CheckCircle2 className="w-2.5 h-2.5" /> Boarded
              </span>
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-white border border-sb-cardBorder rounded-[4px] p-2 space-y-1.5">
            <div className="text-[9px] font-bold text-sb-textSecondary uppercase">Today&apos;s Trip</div>
            <div className="flex items-center justify-between text-[9px]">
              <span className="inline-flex items-center gap-1.5 text-sb-textDark">
                <span className="w-2 h-2 rounded-full bg-sb-visited-pin bg-[#329500]" />
                Picked up at Oakridge
              </span>
              <span className="text-sb-textMuted">07:45 AM</span>
            </div>
            <div className="flex items-center justify-between text-[9px]">
              <span className="inline-flex items-center gap-1.5 text-sb-textDark font-semibold">
                <Clock className="w-2.5 h-2.5 text-sb-cobalt" />
                School Campus Arrival
              </span>
              <span className="text-sb-cobalt font-bold">~07:57 AM</span>
            </div>
          </div>
        </div>

        {/* Bottom Action */}
        <div className="px-3 py-2 bg-white border-t border-sb-divider flex items-center justify-between text-[9px]">
          <span className="inline-flex items-center gap-1 text-sb-textSecondary">
            <MapPin className="w-3 h-3 text-sb-primary" /> Live Tracking Active
          </span>
          <span className="font-bold text-sb-cobalt">Notify Absence</span>
        </div>
      </div>
    </div>
  );
}
