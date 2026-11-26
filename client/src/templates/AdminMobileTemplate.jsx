import React from 'react';
import { Bell, Bus, CheckCircle2, AlertTriangle, Navigation, Home, Users, Settings } from 'lucide-react';
import LogoSlot from '../components/LogoSlot.jsx';

export default function AdminMobileTemplate({ logo }) {
  return (
    <div className="w-full py-4 px-3 bg-[#eceef2] flex items-center justify-center font-sans select-none">
      {/* Phone Device Frame */}
      <div className="w-[260px] bg-white rounded-[22px] border-[5px] border-[#111827] shadow-sb-panel overflow-hidden flex flex-col">
        {/* Status Bar */}
        <div className="h-[18px] bg-sb-rail text-white/90 px-4 flex items-center justify-between text-[9px] font-semibold">
          <span>08:12</span>
          <div className="w-12 h-2.5 bg-black/50 rounded-full" />
          <span>5G 94%</span>
        </div>

        {/* App Top Bar */}
        <div className="h-[44px] bg-sb-primary px-3 flex items-center justify-between">
          <LogoSlot logo={logo} surface="dark" className="w-[106px] h-[26px]" />
          <div className="flex items-center gap-2 text-white">
            <span className="text-[9px] font-semibold bg-white/15 px-1.5 py-0.5 rounded-[2px]">Admin</span>
            <Bell className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Fleet KPI Row */}
        <div className="p-2.5 bg-[#f5f5f5] border-b border-sb-divider">
          <div className="text-[10px] font-bold text-sb-textDark mb-1.5">Fleet Overview</div>
          <div className="grid grid-cols-3 gap-1.5">
            <div className="bg-white border border-sb-cardBorder rounded-[4px] p-1.5 text-center">
              <div className="text-[13px] font-bold text-sb-running">38</div>
              <div className="text-[9px] text-sb-textMuted">Running</div>
            </div>
            <div className="bg-white border border-sb-cardBorder rounded-[4px] p-1.5 text-center">
              <div className="text-[13px] font-bold text-sb-amber">9</div>
              <div className="text-[9px] text-sb-textMuted">Idle</div>
            </div>
            <div className="bg-white border border-sb-cardBorder rounded-[4px] p-1.5 text-center">
              <div className="text-[13px] font-bold text-sb-stop">1</div>
              <div className="text-[9px] text-sb-textMuted">Alert</div>
            </div>
          </div>
        </div>

        {/* Active Trips List */}
        <div className="p-2.5 space-y-2 bg-white flex-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-sb-textDark">Active Trips</span>
            <span className="text-[9px] font-semibold text-sb-cobalt">View All</span>
          </div>

          {[
            { id: 'SB-104', route: 'North Campus', students: '34/36', badge: 'On Time', bg: '#2e972e', icon: CheckCircle2 },
            { id: 'SB-118', route: 'Westside Ring', students: '28/30', badge: 'Running', bg: '#1542b7', icon: Bus },
            { id: 'SB-312', route: 'South Valley', students: '22/25', badge: 'Delay 4m', bg: '#ff4545', icon: AlertTriangle },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="p-2 border border-sb-cardBorder rounded-[4px] flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-6 h-6 rounded-[3px] bg-[#edf2ff] text-sb-primary flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold text-sb-textDark truncate">
                      {item.id} · {item.route}
                    </div>
                    <div className="text-[9px] text-sb-textMuted">Boarded: {item.students}</div>
                  </div>
                </div>
                <span
                  className="px-1.5 py-0.5 text-[8px] font-bold text-white rounded-[2px] shrink-0"
                  style={{ backgroundColor: item.bg }}
                >
                  {item.badge}
                </span>
              </div>
            );
          })}
        </div>

        {/* Mobile Bottom Nav */}
        <div className="h-[40px] border-t border-sb-divider bg-white grid grid-cols-4 text-[8px] text-sb-textMuted">
          <div className="flex flex-col items-center justify-center text-sb-cobalt font-bold">
            <Home className="w-3.5 h-3.5 mb-0.5" />
            Home
          </div>
          <div className="flex flex-col items-center justify-center">
            <Navigation className="w-3.5 h-3.5 mb-0.5" />
            Track
          </div>
          <div className="flex flex-col items-center justify-center">
            <Users className="w-3.5 h-3.5 mb-0.5" />
            Drivers
          </div>
          <div className="flex flex-col items-center justify-center">
            <Settings className="w-3.5 h-3.5 mb-0.5" />
            More
          </div>
        </div>
      </div>
    </div>
  );
}
