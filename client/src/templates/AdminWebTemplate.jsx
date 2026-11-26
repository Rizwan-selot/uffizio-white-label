import React from 'react';
import { LayoutDashboard, Map, Route, FileText, Settings, Bell, User } from 'lucide-react';
import LogoSlot from '../components/LogoSlot.jsx';

const TRIPS = [
  { bus: 'SB-104 (GJ-05-BX-4412)', route: 'North Campus Express', driver: 'R. Patel', status: 'Running', color: '#2e972e', eta: '08:14 AM' },
  { bus: 'SB-118 (GJ-05-BX-9021)', route: 'Westside Ring Loop', driver: 'M. Desai', status: 'Running', color: '#2e972e', eta: '08:19 AM' },
  { bus: 'SB-207 (GJ-05-BX-3318)', route: 'East Gate Shuttle', driver: 'A. Sharma', status: 'Upcoming', color: '#ce9a00', eta: '08:30 AM' },
  { bus: 'SB-312 (GJ-05-BX-7740)', route: 'South Valley Direct', driver: 'K. Verma', status: 'Stop', color: '#ff4545', eta: 'Delayed 4m' },
];

export default function AdminWebTemplate({ logo }) {
  return (
    <div className="w-full bg-sb-canvas flex font-sans select-none min-h-[300px]">
      {/* Fixed Uffizio Left Rail (#07163d) */}
      <aside className="w-[62px] bg-sb-rail text-white flex flex-col items-center py-2.5 shrink-0">
        <LogoSlot logo={logo} surface="circle-dark" className="w-[44px] h-[44px] mb-2" />

        <div className="flex items-center gap-2 mb-2.5 text-white/80">
          <User className="w-3 h-3" />
          <div className="relative">
            <Bell className="w-3 h-3" />
            <span className="w-1.5 h-1.5 rounded-full bg-sb-stop absolute -top-0.5 -right-0.5" />
          </div>
        </div>

        <div className="w-full flex flex-col">
          {[
            { icon: LayoutDashboard, label: 'Dashboard', active: false },
            { icon: Map, label: 'Tracking', active: true },
            { icon: Route, label: 'Trips', active: false },
            { icon: FileText, label: 'Reports', active: false },
            { icon: Settings, label: 'Settings', active: false },
          ].map(({ icon: Icon, label, active }) => (
            <div
              key={label}
              className={`w-full py-2 flex flex-col items-center gap-0.5 text-[9px] ${
                active ? 'bg-sb-cobalt text-white font-semibold' : 'text-white/80'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </aside>

      {/* Main Content Area with 10px Canvas Frame */}
      <div className="flex-1 p-2.5 min-w-0 flex flex-col">
        <div className="bg-white border border-sb-cardBorder flex-1 flex flex-col overflow-hidden">
          {/* Top #234292 Header Bar */}
          <div className="h-[34px] bg-sb-primary px-3 flex items-center justify-between text-white">
            <span className="text-[12px] font-semibold">Live Fleet &amp; Trip Operations</span>
            <div className="flex items-center gap-2 text-[10px]">
              <span className="px-2 py-0.5 bg-sb-headerBtn rounded-[3px] font-semibold">+ Create Trip</span>
            </div>
          </div>

          {/* KPI Summary Tiles */}
          <div className="grid grid-cols-5 gap-1.5 p-2 bg-[#f5f5f5] border-b border-sb-divider">
            {[
              { label: 'Running', value: '38', color: '#2e972e' },
              { label: 'Completed', value: '14', color: '#234292' },
              { label: 'Upcoming', value: '9', color: '#ce9a00' },
              { label: 'Fail', value: '1', color: '#ff4545' },
              { label: 'Total', value: '62', color: '#111111' },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="bg-white border border-sb-cardBorder px-2 py-1.5 text-center"
              >
                <div className="text-[12px] font-bold" style={{ color: kpi.color }}>
                  {kpi.value}
                </div>
                <div className="text-[9px] text-sb-textMuted">{kpi.label}</div>
              </div>
            ))}
          </div>

          {/* Sticky Data Grid (#E0E0E3 header) */}
          <div className="flex-1 overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-sb-tableHeader text-sb-textHeader text-[10px] font-bold border-b border-[#ACACAC]">
                  <th className="py-1.5 px-2 border-r border-[#abadb7]">Vehicle</th>
                  <th className="py-1.5 px-2 border-r border-[#abadb7]">Route</th>
                  <th className="py-1.5 px-2 border-r border-[#abadb7]">Driver</th>
                  <th className="py-1.5 px-2 border-r border-[#abadb7]">Status</th>
                  <th className="py-1.5 px-2">Next ETA</th>
                </tr>
              </thead>
              <tbody className="text-[10px] text-black">
                {TRIPS.map((row) => (
                  <tr key={row.bus} className="border-b border-sb-cellBorder">
                    <td className="py-1.5 px-2 font-semibold border-r border-sb-cellBorder whitespace-nowrap">
                      {row.bus}
                    </td>
                    <td className="py-1.5 px-2 border-r border-sb-cellBorder whitespace-nowrap">
                      {row.route}
                    </td>
                    <td className="py-1.5 px-2 border-r border-sb-cellBorder whitespace-nowrap">
                      {row.driver}
                    </td>
                    <td className="py-1.5 px-2 border-r border-sb-cellBorder">
                      <span
                        className="inline-block px-1.5 py-0.5 text-[9px] font-bold text-white rounded-[2px]"
                        style={{ backgroundColor: row.color }}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-1.5 px-2 whitespace-nowrap">{row.eta}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pinned Bottom Toolbar */}
          <div className="h-[26px] px-2.5 bg-white border-t border-sb-divider flex items-center justify-between text-[9px] text-sb-textSecondary">
            <span>Showing active school fleet</span>
            <span className="font-semibold">1–4 (62)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
