import { useState } from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { PieChart as PieIcon, BarChart3 } from 'lucide-react';
import { cn } from '../lib/utils';

export interface PlatformStat {
  name: string;
  count: number;
  color: string;
  icon?: any;
}

interface AccountDistributionChartProps {
  stats: PlatformStat[];
  loading?: boolean;
}

const CHART_PALETTE: Record<string, string> = {
  'Data Vault': '#18181B',
  'Projects': '#3F3F46',
  'Domains': '#0284C7',
  'Servers': '#4F46E5',
  'SIM Records': '#0D9488',
  'Credit Cards': '#1E293B',
  'ImgBB Keys': '#0F766E',
  'FreeImg Keys': '#D97706',
  'Facebook': '#2563EB',
  'Gmail': '#DC2626',
  'Supabase': '#16A34A',
  'Github': '#52525B',
  'Brevo Mail': '#0284C7',
  'Vercel Cloud': '#71717A',
  'Contacts': '#CA8A04',
  'Special FB': '#BE123C',
  'Special Gmail': '#9D174D',
};

export default function AccountDistributionChart({ stats, loading }: AccountDistributionChartProps) {
  const [chartType, setChartType] = useState<'donut' | 'bar'>('donut');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const totalAccounts = stats.reduce((sum, item) => sum + item.count, 0);

  const chartData = stats
    .map((item) => ({
      name: item.name,
      value: item.count,
      color: CHART_PALETTE[item.name] || '#52525B',
      percentage: totalAccounts > 0 ? ((item.count / totalAccounts) * 100).toFixed(1) : '0',
    }))
    .sort((a, b) => b.value - a.value);

  const visibleData = chartData.filter((d) => d.value > 0);
  const topPlatform = visibleData.length > 0 ? visibleData[0] : null;

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white border border-black/[0.08] px-3.5 py-2.5 rounded-2xl shadow-lg text-xs font-sans">
          <div className="flex items-center gap-2 font-semibold text-[#111111] mb-1">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: data.color }}
            />
            <span>{data.name}</span>
          </div>
          <div className="flex items-center justify-between gap-4 text-[#6B7280] tabular-nums">
            <span>{data.value} records</span>
            <span className="font-semibold text-[#111111]">{data.percentage}%</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-semibold text-[#111111] font-display tracking-tight">
            Platform distribution
          </h2>
          <p className="text-xs text-[#6B7280] mt-0.5">
            {topPlatform
              ? `${topPlatform.name} holds the largest share at ${topPlatform.percentage}%`
              : 'Breakdown of stored accounts across your vault'}
          </p>
        </div>

        <div className="inline-flex items-center bg-[#F5F5F7] p-1 rounded-full self-start sm:self-auto">
          <button
            onClick={() => setChartType('donut')}
            className={cn(
              'flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all',
              chartType === 'donut'
                ? 'bg-white text-[#111111] shadow-2xs'
                : 'text-[#6B7280] hover:text-[#111111]'
            )}
          >
            <PieIcon className="w-3.5 h-3.5" />
            <span>Donut</span>
          </button>
          <button
            onClick={() => setChartType('bar')}
            className={cn(
              'flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all',
              chartType === 'bar'
                ? 'bg-white text-[#111111] shadow-2xs'
                : 'text-[#6B7280] hover:text-[#111111]'
            )}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Bars</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="h-64 flex items-center justify-center text-[#9CA3AF] text-sm">
          Loading breakdown...
        </div>
      ) : totalAccounts === 0 ? (
        <div className="h-56 flex items-center justify-center text-[#9CA3AF] text-sm">
          No records stored yet. Add an account to see the distribution.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 h-72 w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'donut' ? (
                <PieChart>
                  <Tooltip content={<CustomTooltip />} />
                  <Pie
                    data={visibleData}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={106}
                    paddingAngle={2}
                    dataKey="value"
                    onMouseEnter={(_, index) => setActiveIndex(index)}
                    onMouseLeave={() => setActiveIndex(null)}
                  >
                    {visibleData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.color}
                        stroke="#FFFFFF"
                        strokeWidth={2}
                        style={{
                          opacity: activeIndex === null || activeIndex === index ? 1 : 0.45,
                          transition: 'opacity 180ms ease',
                        }}
                      />
                    ))}
                  </Pie>
                </PieChart>
              ) : (
                <BarChart data={visibleData} margin={{ top: 8, right: 8, left: -24, bottom: 28 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F2" vertical={false} />
                  <XAxis
                    dataKey="name"
                    stroke="#9CA3AF"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    interval={0}
                    angle={-28}
                    textAnchor="end"
                  />
                  <YAxis
                    stroke="#9CA3AF"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F5F5F7' }} />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]} maxBarSize={38}>
                    {visibleData.map((entry, index) => (
                      <Cell key={`bar-cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>

            {chartType === 'donut' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-3xl font-bold text-[#111111] font-display tabular-nums tracking-tight">
                  {totalAccounts}
                </span>
                <span className="text-[11px] font-medium text-[#6B7280]">
                  Total records
                </span>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 divide-y divide-black/[0.05] max-h-72 overflow-y-auto pr-1">
            {chartData.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between py-2.5 text-[13px]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-[#27272A] truncate font-medium">{item.name}</span>
                </div>
                <div className="flex items-center gap-3 tabular-nums shrink-0">
                  <span className="font-semibold text-[#111111]">{item.value}</span>
                  <span className="text-[#9CA3AF] text-xs w-11 text-right">{item.percentage}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
