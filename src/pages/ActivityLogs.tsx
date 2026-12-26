import { useState, useEffect } from 'react';
import {
  RefreshCw,
  Trash2,
  Download,
  Search,
  Clock,
  Activity,
  CheckCircle2,
  Shield,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { getActivityLogs, clearActivityLogs, logActivity, ActivityLog } from '../lib/logger';
import { format } from 'date-fns';
import { cn } from '../lib/utils';

export default function ActivityLogs() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterAction, setFilterAction] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchLogs = async () => {
    setLoading(true);
    const data = await getActivityLogs(200);
    setLogs(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchLogs();

    const interval = setInterval(() => {
      if (autoRefresh) {
        getActivityLogs(200).then((data) => setLogs(data));
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [autoRefresh]);

  const handleClearLogs = async () => {
    if (window.confirm('Are you sure you want to clear all activity logs?')) {
      await clearActivityLogs();
      await logActivity('DELETE', 'SYSTEM', 'Activity Logs Cleared', 'User reset activity history');
      await fetchLogs();
    }
  };

  const handleExportTxt = () => {
    const txtContent = logs
      .map(
        (l) =>
          `[${format(new Date(l.created_at), 'yyyy-MM-dd HH:mm:ss')}] [${l.action_type}] [${l.category}] ${l.title} ${l.details ? `| Details: ${l.details}` : ''}`
      )
      .join('\n');

    const blob = new Blob([txtContent], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `zx_hub_activity_logs_${format(new Date(), 'yyyyMMdd_HHmmss')}.log`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredLogs = logs.filter((log) => {
    const matchesAction = filterAction === 'ALL' || log.action_type === filterAction;
    const matchesSearch =
      log.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (log.details && log.details.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesAction && matchesSearch;
  });

  const getActionColor = (action: ActivityLog['action_type']) => {
    switch (action) {
      case 'LOGIN':
        return 'text-[#16A34A]';
      case 'CREATE':
        return 'text-[#0284C7]';
      case 'UPDATE':
        return 'text-[#D97706]';
      case 'DELETE':
        return 'text-[#DC2626]';
      case 'STATUS_CHANGE':
        return 'text-[#7C3AED]';
      case 'EXPORT':
        return 'text-[#0F766E]';
      default:
        return 'text-[#52525B]';
    }
  };

  const lastLogin = logs.find((l) => l.action_type === 'LOGIN');
  const totalCreates = logs.filter((l) => l.action_type === 'CREATE').length;
  const totalUpdates = logs.filter((l) => l.action_type === 'UPDATE').length;

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#6B7280]">Audit trail</p>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111111] font-display mt-0.5">
            Activity Logs
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={cn(
              'inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 text-xs font-semibold rounded-full transition-colors border',
              autoRefresh
                ? 'bg-[#18181B] text-white border-[#18181B]'
                : 'bg-white text-[#52525B] border-black/[0.06] hover:bg-[#EFEFF2]'
            )}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>{autoRefresh ? 'Auto-refresh on' : 'Paused'}</span>
          </button>

          <button
            onClick={fetchLogs}
            disabled={loading}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 text-xs font-semibold text-[#111111] bg-white hover:bg-[#EFEFF2] border border-black/[0.06] rounded-full transition-colors"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleExportTxt}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 text-xs font-semibold text-[#111111] bg-white hover:bg-[#EFEFF2] border border-black/[0.06] rounded-full transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>

          <button
            onClick={handleClearLogs}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 text-xs font-semibold text-[#DC2626] bg-white hover:bg-[#FEF2F2] border border-black/[0.06] rounded-full transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-white rounded-3xl p-5 surface-card flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-[#F5F5F7] flex items-center justify-center text-[#111111] shrink-0">
            <Shield className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-[#6B7280]">Last sign-in</p>
            <p className="text-sm font-semibold text-[#111111] tabular-nums truncate mt-0.5">
              {lastLogin ? format(new Date(lastLogin.created_at), 'MMM d, HH:mm') : 'No record'}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 surface-card flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-[#F5F5F7] flex items-center justify-center text-[#111111] shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs text-[#6B7280]">Created records</p>
            <p className="text-xl font-bold text-[#111111] font-display tabular-nums leading-tight">
              {totalCreates}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 surface-card flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-[#F5F5F7] flex items-center justify-center text-[#111111] shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs text-[#6B7280]">Modified records</p>
            <p className="text-xl font-bold text-[#111111] font-display tabular-nums leading-tight">
              {totalUpdates}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-5 surface-card space-y-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search activity by title, category, or details..."
              className="w-full min-h-[42px] pl-10 pr-4 py-2 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-xs text-[#111111] placeholder-[#9CA3AF] focus:outline-none transition-all"
            />
          </div>
          <span className="text-xs text-[#6B7280] tabular-nums shrink-0">
            {filteredLogs.length} of {logs.length} events
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto scroll-hide pb-0.5">
          {['ALL', 'LOGIN', 'DASHBOARD', 'CREATE', 'UPDATE', 'DELETE', 'STATUS_CHANGE'].map((act) => (
            <button
              key={act}
              onClick={() => setFilterAction(act)}
              className={cn(
                'px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap',
                filterAction === act
                  ? 'bg-[#18181B] text-white'
                  : 'bg-[#F5F5F7] text-[#52525B] hover:bg-[#E5E5EA]'
              )}
            >
              {act === 'ALL' ? 'All' : act.replace('_', ' ')}
            </button>
          ))}
        </div>

        {loading && logs.length === 0 ? (
          <div className="py-12 text-center text-[#9CA3AF] text-sm">Loading activity...</div>
        ) : filteredLogs.length === 0 ? (
          <div className="py-12 text-center text-[#9CA3AF] text-sm">
            No events match your current filters.
          </div>
        ) : (
          <div className="divide-y divide-black/[0.05] max-h-[600px] overflow-y-auto pr-1">
            {filteredLogs.map((log) => {
              const isExpanded = expandedId === log.id;
              const dateObj = new Date(log.created_at);
              const formattedDate = isNaN(dateObj.getTime())
                ? log.created_at
                : format(dateObj, 'MMM d, HH:mm:ss');

              return (
                <div
                  key={log.id}
                  onClick={() => log.details && setExpandedId(isExpanded ? null : log.id)}
                  className={cn(
                    'py-3.5 transition-colors',
                    log.details && 'cursor-pointer hover:bg-[#FAFAFB] -mx-2 px-2 rounded-xl'
                  )}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4">
                    <div className="flex items-center gap-2 min-w-0 text-[13px]">
                      <span
                        className={cn(
                          'text-[11px] font-semibold uppercase tracking-wide shrink-0',
                          getActionColor(log.action_type)
                        )}
                      >
                        {log.action_type}
                      </span>
                      <span className="text-[#D4D4D8]">·</span>
                      <span className="font-medium text-[#111111] truncate">{log.title}</span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-[#9CA3AF] shrink-0 tabular-nums">
                      <span className="uppercase text-[11px]">{log.category}</span>
                      <span>·</span>
                      <span>{formattedDate}</span>
                      {log.details &&
                        (isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5 text-[#52525B]" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ))}
                    </div>
                  </div>

                  {log.details && isExpanded && (
                    <div className="mt-2.5 p-3 rounded-2xl bg-[#F5F5F7] text-xs text-[#3F3F46] space-y-1 font-mono">
                      <p className="whitespace-pre-wrap">{log.details}</p>
                      <p className="text-[11px] text-[#9CA3AF]">
                        Actor: {log.user_email || 'Administrator'} · ID: {log.id}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
