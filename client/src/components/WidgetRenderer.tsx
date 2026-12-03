import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { useSyncStore } from '../store/syncStore';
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

const STAGE_BADGE: Record<string, string> = {
  'Closed Won': 'bg-ok/15 text-ok border border-ok/35',
  Negotiation: 'bg-copper/15 text-copper-ink border border-copper/35',
  Proposal: 'bg-subtle text-ink-muted border border-line-strong',
};

function resolveSeriesColor(
  raw: unknown,
  fallbackDark: string,
  fallbackLight: string,
  isDark: boolean
): string {
  const val = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  // Brass (primary series + legacy indigo/acid fallback)
  if (!val || val === '#6366F1' || val === '#C6F36B' || val === '#C49A5A') {
    return isDark ? fallbackDark : fallbackLight;
  }
  // Burnt Copper (secondary series + legacy cyan/terracotta fallback)
  if (val === '#06B6D4' || val === '#D88B65' || val === '#CB7955') {
    return isDark ? '#CB7955' : '#B55E38';
  }
  // Sage Olive
  if (val === '#93D27A' || val === '#929875') {
    return isDark ? '#929875' : '#586441';
  }
  // Ivory / Charcoal
  if (val === '#E9E8DE' || val === '#E9E1D1') {
    return isDark ? '#E9E1D1' : '#1C1B17';
  }
  // Warm Taupe
  if (val === '#A5A79C' || val === '#B7A990') {
    return isDark ? '#B7A990' : '#5E584B';
  }
  return String(raw);
}

interface Props {
  widget: WidgetItem;
}

export function WidgetRenderer({ widget }: Props) {
  const theme = useSyncStore((s) => s.theme);
  const isDark = theme === 'dark';

  const axisColor = isDark ? '#B2A48B' : '#5E584B';
  const gridColor = isDark ? 'rgba(183, 169, 144, 0.13)' : 'rgba(94, 88, 75, 0.15)';
  const tooltipStyle = {
    backgroundColor: isDark ? '#25261F' : '#FCFBF7',
    border: isDark ? '1px solid #525244' : '1px solid #BFB7A4',
    color: isDark ? '#E9E1D1' : '#1C1B17',
    borderRadius: '8px',
    fontSize: '11px',
    fontFamily: 'IBM Plex Mono, ui-monospace, SFMono-Regular, monospace',
    padding: '6px 10px',
    boxShadow: isDark
      ? '0 10px 24px -6px rgba(6, 6, 4, 0.65)'
      : '0 8px 20px -6px rgba(28, 27, 23, 0.16)',
  };

  if (widget.type === 'kpi') {
    const value = String(widget.config.value ?? '$142,850');
    const delta = String(widget.config.delta ?? '+18.2%');
    const subtitle = String(widget.config.subtitle ?? 'vs last month');

    return (
      <div className="h-full flex flex-col justify-between gap-2.5">
        <div className="space-y-2 pt-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-ink-subtle whitespace-nowrap">
              Readout
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono font-medium tabular-nums px-2 py-0.5 rounded border border-ok/35 bg-ok/15 text-ok whitespace-nowrap shrink-0">
              <TrendingUp className="w-3 h-3" aria-hidden="true" />
              <span>{delta}</span>
            </span>
          </div>
          <div className="font-sans text-[28px] sm:text-[30px] leading-none font-semibold tracking-[-0.025em] tabular-nums text-ink truncate">
            {value}
          </div>
        </div>

        <div className="pt-2 border-t border-line flex items-center justify-between gap-2 text-[11px] font-mono text-ink-muted">
          <span className="truncate">{subtitle}</span>
          <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.08em] text-ink-subtle shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-accent" aria-hidden="true" />
            <span>LIVE</span>
          </span>
        </div>
      </div>
    );
  }

  if (widget.type === 'line') {
    const color = resolveSeriesColor(widget.config.color, '#C49A5A', '#8A6427', isDark);
    const showGrid = widget.config.showGrid !== false;
    const areaGradId = `lineGrad-${widget.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
    return (
      <div className="w-full h-full min-h-[148px]" role="img" aria-label={`${widget.title} line chart`}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={LINE_DATA} margin={{ top: 10, right: 10, left: -4, bottom: 2 }}>
            <defs>
              <linearGradient id={areaGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={isDark ? 0.22 : 0.16} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
            </defs>
            {showGrid && <CartesianGrid strokeDasharray="2 4" stroke={gridColor} vertical={false} />}
            <XAxis
              dataKey="month"
              stroke={axisColor}
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: gridColor }}
              dy={4}
              style={{ fontFamily: 'IBM Plex Mono, ui-monospace, monospace' }}
            />
            <YAxis
              width={36}
              stroke={axisColor}
              fontSize={11}
              tickLine={false}
              axisLine={false}
              style={{ fontFamily: 'IBM Plex Mono, ui-monospace, monospace' }}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              labelStyle={{ color: isDark ? '#B7A990' : '#5E584B', marginBottom: '2px' }}
              cursor={{
                stroke: isDark ? 'rgba(196, 154, 90, 0.42)' : 'rgba(138, 100, 39, 0.35)',
                strokeWidth: 1,
                strokeDasharray: '3 3',
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              fill={`url(#${areaGradId})`}
              stroke="none"
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke={color}
              strokeWidth={2.25}
              dot={{ r: 2.5, fill: color, stroke: isDark ? '#171814' : '#FCFBF7', strokeWidth: 1 }}
              activeDot={{
                r: 4.5,
                fill: color,
                stroke: isDark ? '#171814' : '#FCFBF7',
                strokeWidth: 2,
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (widget.type === 'bar') {
    const color = resolveSeriesColor(widget.config.color, '#CB7955', '#B55E38', isDark);
    const showGrid = widget.config.showGrid !== false;
    const gradId = `barGrad-${widget.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
    return (
      <div className="w-full h-full min-h-[148px]" role="img" aria-label={`${widget.title} bar chart`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={BAR_DATA} margin={{ top: 10, right: 10, left: -4, bottom: 2 }}>
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.96} />
                <stop offset="100%" stopColor={color} stopOpacity={0.65} />
              </linearGradient>
            </defs>
            {showGrid && <CartesianGrid strokeDasharray="2 4" stroke={gridColor} vertical={false} />}
            <XAxis
              dataKey="region"
              stroke={axisColor}
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: gridColor }}
              dy={4}
              style={{ fontFamily: 'IBM Plex Mono, ui-monospace, monospace' }}
            />
            <YAxis
              width={36}
              stroke={axisColor}
              fontSize={11}
              tickLine={false}
              axisLine={false}
              style={{ fontFamily: 'IBM Plex Mono, ui-monospace, monospace' }}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              labelStyle={{ color: isDark ? '#B7A990' : '#5E584B', marginBottom: '2px' }}
              cursor={{
                fill: isDark ? 'rgba(233, 225, 209, 0.05)' : 'rgba(28, 27, 23, 0.045)',
              }}
            />
            <Bar dataKey="sales" fill={`url(#${gradId})`} maxBarSize={40} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  const limitRaw = Number(widget.config.limit ?? TABLE_ROWS.length);
  const visibleRows = TABLE_ROWS.slice(
    0,
    Number.isFinite(limitRaw) ? Math.min(TABLE_ROWS.length, Math.max(1, limitRaw)) : TABLE_ROWS.length
  );

  return (
    <div className="w-full h-full overflow-y-auto overflow-x-hidden thin-scrollbar rounded-md bg-recessed/80 border border-line">
      <table className="w-full table-fixed border-collapse text-left text-xs">
        <caption className="sr-only">{widget.title}</caption>
        <colgroup>
          <col className="w-[35%]" />
          <col className="w-[40%]" />
          <col className="w-[25%]" />
        </colgroup>
        <thead className="sticky top-0 z-10 bg-surface border-b border-line">
          <tr className="text-[10px] font-mono uppercase tracking-[0.08em] text-ink-subtle">
            <th scope="col" className="py-2 pl-2.5 pr-1.5 font-medium">
              Account
            </th>
            <th scope="col" className="py-2 px-1.5 font-medium">
              Stage
            </th>
            <th scope="col" className="py-2 pl-1.5 pr-2.5 font-medium text-right">
              ARR
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/80">
          {visibleRows.map((row) => (
            <tr
              key={row.account}
              className="even:bg-surface/30 hover:bg-subtle/50 transition-colors duration-150"
            >
              <td className="py-2 pl-2.5 pr-1.5 font-medium text-ink">
                <span className="block truncate">{row.account}</span>
              </td>
              <td className="py-2 px-1.5">
                <span
                  className={`inline-flex items-center max-w-full truncate px-1.5 py-0.5 rounded font-mono text-[10px] font-medium leading-tight ${
                    STAGE_BADGE[row.stage] ?? 'bg-subtle text-ink-muted border border-line'
                  }`}
                >
                  {row.stage}
                </span>
              </td>
              <td className="py-2 pl-1.5 pr-2.5 text-right font-mono text-[11px] font-medium tabular-nums text-accent-ink whitespace-nowrap">
                {row.arr}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
