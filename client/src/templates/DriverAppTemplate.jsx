import React from 'react';
import { Navigation, MapPin, Phone, ShieldAlert, CheckCircle2, Clock } from 'lucide-react';
import LogoSlot from '../components/LogoSlot.jsx';

export default function DriverAppTemplate({ logo }) {
  return (
    <div className="w-full py-4 px-3 bg-[#eceef2] flex items-center justify-center font-sans select-none">
      {/* Phone Device Frame */}
      <div className="w-[260px] bg-white rounded-[22px] border-[5px] border-[#111827] shadow-sb-panel overflow-hidden flex flex-col">
        {/* Status Bar */}
        <div className="h-[18px] bg-sb-rail text-white/90 px-4 flex items-center justify-between text-[9px] font-semibold">
          <span>07:48</span>
          <div className="w-12 h-2.5 bg-black/50 rounded-full" />
          <span>GPS ON</span>
        </div>

        {/* Driver Header */}
        <div className="h-[44px] bg-sb-rail px-3 flex items-center justify-between">
          <LogoSlot logo={logo} surface="dark" className="w-[104px] h-[26px]" />
          <span className="px-1.5 py-0.5 text-[9px] font-bold bg-[#27AE60] text-white rounded-[2px]">
            ON DUTY
          </span>
        </div>

        {/* Active Trip Banner */}
        <div className="bg-sb-ribbon text-white px-3 py-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[9px] uppercase tracking-wider text-white/80 font-semibold">
              Morning Pickup · Route #14
            </span>
            <span className="text-[10px] font-bold">SB-104</span>
          </div>
          <div className="text-[12px] font-bold mt-0.5">Next Stop: Oakridge Plaza</div>
          <div className="flex items-center gap-3 mt-1 text-[9px] text-white/90">
            <span className="inline-flex items-center gap-1">
              <Navigation className="w-2.5 h-2.5" /> 1.4 km
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="w-2.5 h-2.5" /> ETA 4 mins
            </span>
          </div>
        </div>

        {/* Stop Check-In List */}
        <div className="p-2.5 bg-[#f5f5f5] space-y-1.5 flex-1">
          <div className="text-[10px] font-bold text-sb-textDark">Upcoming Checkpoints</div>

          {[
            { stop: 'Maple Avenue Gate', count: '6 Boarded', done: true },
            { stop: 'Oakridge Plaza', count: '5 Scheduled', active: true },
            { stop: 'Greenview Heights', count: '4 Scheduled', done: false },
          ].map((s) => (
            <div
              key={s.stop}
              className={`p-2 rounded-[4px] border flex items-center justify-between ${
                s.active
                  ? 'bg-[#edf2ff] border-sb-cobalt'
                  : 'bg-white border-sb-cardBorder'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {s.done ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-sb-running shrink-0" />
                ) : (
                  <MapPin
                    className={`w-3.5 h-3.5 shrink-0 ${
                      s.active ? 'text-sb-cobalt' : 'text-sb-textMuted'
                    }`}
                  />
                )}
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-sb-textDark truncate">{s.stop}</div>
                  <div className="text-[9px] text-sb-textMuted">{s.count}</div>
                </div>
              </div>
              {s.active && (
                <span className="px-1.5 py-0.5 bg-sb-cobalt text-white text-[8px] font-bold rounded-[2px]">
                  ARRIVING
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Driver Quick Action Footer */}
        <div className="p-2.5 bg-white border-t border-sb-divider grid grid-cols-3 gap-1.5">
          <div className="col-span-2 py-1.5 bg-sb-tripGreen text-white text-[10px] font-bold rounded-[4px] text-center">
            Mark Stop Arrived
          </div>
          <div className="py-1.5 bg-sb-stop text-white text-[10px] font-bold rounded-[4px] inline-flex items-center justify-center gap-1">
            <ShieldAlert className="w-3 h-3" /> SOS
          </div>
        </div>

        <div className="px-3 py-1.5 bg-[#f9fafb] border-t border-sb-divider flex items-center justify-between text-[9px] text-sb-textSecondary">
          <span>Dispatch Desk</span>
          <span className="inline-flex items-center gap-1 text-sb-primary font-semibold">
            <Phone className="w-2.5 h-2.5" /> Call Control
          </span>
        </div>
      </div>
    </div>
  );
}
