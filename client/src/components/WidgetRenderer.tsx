import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import type { WidgetItem } from '../types';

const LINE_DATA = [
  { month: 'Jul', value: 84 },
  { month: 'Aug', value: 96 },
  { month: 'Sep', value: 112 },
  { month: 'Oct', value: 108 },
  { month: 'Nov', value: 129 },
  { month: 'Dec', value: 143 },
];

const BAR_DATA = [
  { region: 'NA', sales: 68 },
  { region: 'EMEA', sales: 52 },
  { region: 'APAC', sales: 41 },
  { region: 'LATAM', sales: 24 },
];

const TABLE_ROWS = [
  { account: 'Acme Corp', stage: 'Closed Won', arr: '$48,000' },
  { account: 'Globex Inc', stage: 'Negotiation', arr: '$36,500' },
  { account: 'Initech', stage: 'Proposal', arr: '$29,200' },
  { account: 'Soylent', stage: 'Closed Won', arr: '$22,800' },
];

interface Props {
  widget: WidgetItem;
}

export function WidgetRenderer({ widget }: Props) {
  if (widget.type === 'kpi') {
    const value = String(widget.config.value ?? '$142,850');
    const delta = String(widget.config.delta ?? '+18.2%');
    const subtitle = String(widget.config.subtitle ?? 'vs last month');

    return (
      <div className="h-full flex flex-col justify-between p-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-2xl font-bold tracking-tight text-slate-100">{value}</span>
          <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
            <TrendingUp className="w-3 h-3" />
            {delta}
          </span>
        </div>
        <p className="text-xs text-slate-400">{subtitle}</p>
      </div>
    );
  }

  if (widget.type === 'line') {
    const color = String(widget.config.color ?? '#6366f1');
    return (
      <div className="w-full h-full min-h-[140px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={LINE_DATA} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
            <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} />
            <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0f172a',
                border: '1px solid #334155',
                borderRadius: '0.75rem',
                fontSize: '12px',
              }}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2.5}
              dot={{ r: 3, fill: color }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (widget.type === 'bar') {
    const color = String(widget.config.color ?? '#06b6d4');
    return (
      <div className="w-full h-full min-h-[140px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={BAR_DATA} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
            <XAxis dataKey="region" stroke="#94a3b8" fontSize={11} tickLine={false} />
            <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0f172a',
                border: '1px solid #334155',
                borderRadius: '0.75rem',
                fontSize: '12px',
              }}
            />
            <Bar dataKey="sales" fill={color} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="w-full h-full overflow-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-slate-800 text-slate-400">
            <th className="py-1.5 font-medium">Account</th>
            <th className="py-1.5 font-medium">Stage</th>
            <th className="py-1.5 font-medium text-right">ARR</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/60">
          {TABLE_ROWS.map((row) => (
            <tr key={row.account} className="hover:bg-slate-800/30">
              <td className="py-2 font-medium text-slate-200">{row.account}</td>
              <td className="py-2 text-slate-400">{row.stage}</td>
              <td className="py-2 text-right font-mono text-cyan-300">{row.arr}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
