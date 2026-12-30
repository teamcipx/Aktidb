import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  Database,
  Search as SearchIcon,
  Phone,
  Download,
  FileJson,
  Send,
  Triangle,
  Facebook,
  Mail,
  ShieldAlert,
  Github,
  ArrowUpRight,
  FileText,
  Image,
  FolderKanban,
  Bookmark,
  Globe,
  Server,
  Smartphone,
  CreditCard,
} from 'lucide-react';
import { logActivity, getActivityLogs, ActivityLog } from '../lib/logger';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import PdfExportModal from '../components/PdfExportModal';
import AccountDistributionChart, { PlatformStat } from '../components/AccountDistributionChart';
import { exportFullVaultPDF } from '../lib/pdfGenerator';
import { cn } from '../lib/utils';

export default function Overview() {
  const [fbCount, setFbCount] = useState<number | null>(null);
  const [gmailCount, setGmailCount] = useState<number | null>(null);
  const [supabaseCount, setSupabaseCount] = useState<number | null>(null);
  const [githubCount, setGithubCount] = useState<number | null>(null);
  const [specialFbCount, setSpecialFbCount] = useState<number | null>(null);
  const [specialGmailCount, setSpecialGmailCount] = useState<number | null>(null);
  const [contactCount, setContactCount] = useState<number | null>(null);
  const [brevoCount, setBrevoCount] = useState<number | null>(null);
  const [vercelCount, setVercelCount] = useState<number | null>(null);
  const [imgbbCount, setImgbbCount] = useState<number | null>(null);
  const [freeimgCount, setFreeimgCount] = useState<number | null>(null);
  const [projectCount, setProjectCount] = useState<number | null>(null);
  const [dataVaultCount, setDataVaultCount] = useState<number | null>(null);
  const [domainsCount, setDomainsCount] = useState<number | null>(null);
  const [serversCount, setServersCount] = useState<number | null>(null);
  const [simCount, setSimCount] = useState<number | null>(null);
  const [creditCardsCount, setCreditCardsCount] = useState<number | null>(null);
  const [recentLogs, setRecentLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState<'all' | 'cloud' | 'accounts'>('all');

  const getCachedCount = (cacheKey: string) => {
    try {
      const raw = localStorage.getItem(cacheKey);
      if (!raw) return 0;
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.length : 0;
    } catch {
      return 0;
    }
  };

  useEffect(() => {
    logActivity('DASHBOARD', 'SYSTEM', 'Overview Command Center Accessed', 'User navigated to Overview Dashboard');

    async function fetchStats() {
      const { count: fb } = await supabase.from('fb_accounts').select('*', { count: 'exact', head: true });
      const { count: gmail } = await supabase.from('gmail_accounts').select('*', { count: 'exact', head: true });
      const { count: sup } = await supabase.from('supabase_accounts').select('*', { count: 'exact', head: true });
      const { count: git } = await supabase.from('github_accounts').select('*', { count: 'exact', head: true });
      const { count: specFb } = await supabase.from('special_fb_accounts').select('*', { count: 'exact', head: true });
      const { count: specGm } = await supabase.from('special_gmail_accounts').select('*', { count: 'exact', head: true });
      const { count: contact } = await supabase.from('contact_numbers').select('*', { count: 'exact', head: true });
      const { count: brevo } = await supabase.from('brevo_accounts').select('*', { count: 'exact', head: true });
      const { count: vercel } = await supabase.from('vercel_accounts').select('*', { count: 'exact', head: true });
      const { count: imgbb } = await supabase.from('imgbb_api_keys').select('*', { count: 'exact', head: true });
      const { count: freeimg } = await supabase.from('freeimg_api_keys').select('*', { count: 'exact', head: true });
      const { count: project } = await supabase.from('projects').select('*', { count: 'exact', head: true });
      const { count: dv } = await supabase.from('data_vault').select('*', { count: 'exact', head: true });
      const { count: dom, error: domErr } = await supabase.from('domains').select('*', { count: 'exact', head: true });
      const { count: srv, error: srvErr } = await supabase.from('servers').select('*', { count: 'exact', head: true });
      const { count: sim, error: simErr } = await supabase.from('sim_records').select('*', { count: 'exact', head: true });
      const { count: cards, error: cardsErr } = await supabase.from('credit_cards').select('*', { count: 'exact', head: true });

      setFbCount(fb || 0);
      setGmailCount(gmail || 0);
      setSupabaseCount(sup || 0);
      setGithubCount(git || 0);
      setSpecialFbCount(specFb || 0);
      setSpecialGmailCount(specGm || 0);
      setContactCount(contact || 0);
      setBrevoCount(brevo || 0);
      setVercelCount(vercel || 0);
      setImgbbCount(imgbb || 0);
      setFreeimgCount(freeimg || 0);
      setProjectCount(project || 0);
      setDataVaultCount(dv || 0);
      setDomainsCount(domErr ? getCachedCount('zxhub_cache_domains') : dom || 0);
      setServersCount(srvErr ? getCachedCount('zxhub_cache_servers') : srv || 0);
      setSimCount(simErr ? getCachedCount('zxhub_cache_sim_records') : sim || 0);
      setCreditCardsCount(cardsErr ? getCachedCount('zxhub_cache_credit_cards') : cards || 0);

      const logs = await getActivityLogs(6);
      setRecentLogs(logs);

      setLoading(false);
    }
    fetchStats();
  }, []);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const exportData = async (formatType: 'json' | 'csv' | 'pdf') => {
    if (formatType === 'pdf') {
      setIsPdfModalOpen(true);
      return;
    }

    setLoading(true);
    try {
      const tables = [
        'data_vault', 'projects', 'domains', 'servers', 'sim_records', 'credit_cards', 'fb_accounts', 'gmail_accounts', 'supabase_accounts',
        'github_accounts', 'special_fb_accounts', 'special_gmail_accounts',
        'contact_numbers', 'brevo_accounts', 'vercel_accounts', 'imgbb_api_keys', 'freeimg_api_keys',
      ];

      const responses = await Promise.all(
        tables.map((table) => supabase.from(table).select('*').order('created_at', { ascending: false }))
      );

      const allData: Record<string, any[]> = {};
      tables.forEach((table, index) => {
        if (responses[index].error && (table === 'domains' || table === 'servers' || table === 'sim_records' || table === 'credit_cards')) {
          try {
            const cached = localStorage.getItem(`zxhub_cache_${table}`);
            allData[table] = cached ? JSON.parse(cached) : [];
          } catch {
            allData[table] = [];
          }
        } else {
          allData[table] = responses[index].data || [];
        }
      });

      const dateStr = format(new Date(), 'yyyy-MM-dd');

      if (formatType === 'json') {
        const blob = new Blob([JSON.stringify(allData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `zxhub_full_backup_${dateStr}.json`;
        link.click();
      } else if (formatType === 'csv') {
        const allKeys = new Set<string>();
        tables.forEach((table) => {
          allData[table].forEach((row) => {
            Object.keys(row).forEach((k) => allKeys.add(k));
          });
        });
        const headers = ['table_source', ...Array.from(allKeys)];

        let csvContent = headers.join(',') + '\n';
        tables.forEach((table) => {
          allData[table].forEach((row) => {
            const rowValues = headers.map((header) => {
              if (header === 'table_source') return `"${table}"`;
              const val = row[header];
              if (val === null || val === undefined) return '';
              return `"${String(val).replace(/"/g, '""')}"`;
            });
            csvContent += rowValues.join(',') + '\n';
          });
        });

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `zxhub_full_backup_${dateStr}.csv`;
        link.click();
      }
    } catch (err) {
      console.error(err);
      alert('Error exporting data.');
    } finally {
      setLoading(false);
    }
  };

  const performPdfExport = async (includePassword: boolean) => {
    setLoading(true);
    try {
      const tables = [
        'data_vault', 'projects', 'domains', 'servers', 'sim_records', 'credit_cards', 'fb_accounts', 'gmail_accounts', 'supabase_accounts',
        'github_accounts', 'special_fb_accounts', 'special_gmail_accounts',
        'contact_numbers', 'brevo_accounts', 'vercel_accounts', 'imgbb_api_keys', 'freeimg_api_keys',
      ];

      const responses = await Promise.all(
        tables.map((table) => supabase.from(table).select('*').order('created_at', { ascending: false }))
      );

      const allData: Record<string, any[]> = {};
      tables.forEach((table, index) => {
        if (responses[index].error && (table === 'domains' || table === 'servers' || table === 'sim_records' || table === 'credit_cards')) {
          try {
            const cached = localStorage.getItem(`zxhub_cache_${table}`);
            allData[table] = cached ? JSON.parse(cached) : [];
          } catch {
            allData[table] = [];
          }
        } else {
          allData[table] = responses[index].data || [];
        }
      });

      exportFullVaultPDF({ allData, tables, includePassword });
    } catch (err) {
      console.error('Error generating PDF:', err);
      alert('Failed to generate PDF export.');
    } finally {
      setLoading(false);
    }
  };

  const totalEntries =
    (dataVaultCount || 0) +
    (domainsCount || 0) +
    (serversCount || 0) +
    (simCount || 0) +
    (creditCardsCount || 0) +
    (fbCount || 0) +
    (gmailCount || 0) +
    (supabaseCount || 0) +
    (githubCount || 0) +
    (specialFbCount || 0) +
    (specialGmailCount || 0) +
    (contactCount || 0) +
    (brevoCount || 0) +
    (vercelCount || 0) +
    (imgbbCount || 0) +
    (freeimgCount || 0) +
    (projectCount || 0);

  const statCards = [
    { label: 'Data Vault', count: dataVaultCount, icon: Bookmark, href: '/data-vault', group: 'cloud' },
    { label: 'Projects', count: projectCount, icon: FolderKanban, href: '/add-project', group: 'cloud' },
    { label: 'Domains', count: domainsCount, icon: Globe, href: '/domains', group: 'cloud' },
    { label: 'Servers', count: serversCount, icon: Server, href: '/servers', group: 'cloud' },
    { label: 'ImgBB Keys', count: imgbbCount, icon: Image, href: '/imgbb', group: 'cloud' },
    { label: 'FreeImg Keys', count: freeimgCount, icon: Image, href: '/freeimg', group: 'cloud' },
    { label: 'Vercel Cloud', count: vercelCount, icon: Triangle, href: '/add-vercel', group: 'cloud' },
    { label: 'Supabase', count: supabaseCount, icon: Database, href: '/add-supabase', group: 'cloud' },
    { label: 'GitHub', count: githubCount, icon: Github, href: '/add-github', group: 'cloud' },
    { label: 'Brevo Mail', count: brevoCount, icon: Send, href: '/add-brevo', group: 'cloud' },
    { label: 'Credit Cards', count: creditCardsCount, icon: CreditCard, href: '/credit-cards', group: 'accounts' },
    { label: 'SIM Records', count: simCount, icon: Smartphone, href: '/sim-records', group: 'accounts' },
    { label: 'Facebook', count: fbCount, icon: Facebook, href: '/add-fb', group: 'accounts' },
    { label: 'Gmail', count: gmailCount, icon: Mail, href: '/add-gmail', group: 'accounts' },
    { label: 'Contacts', count: contactCount, icon: Phone, href: '/add-contact', group: 'accounts' },
    { label: 'Special FB', count: specialFbCount, icon: ShieldAlert, href: '/add-special-fb', group: 'accounts' },
    { label: 'Special Gmail', count: specialGmailCount, icon: ShieldAlert, href: '/add-special-gmail', group: 'accounts' },
  ];

  const filteredCards =
    activeGroup === 'all' ? statCards : statCards.filter((c) => c.group === activeGroup);

  const platformChartStats: PlatformStat[] = [
    { name: 'Data Vault', count: dataVaultCount || 0, color: '#18181B' },
    { name: 'Projects', count: projectCount || 0, color: '#3F3F46' },
    { name: 'Domains', count: domainsCount || 0, color: '#0284C7' },
    { name: 'Servers', count: serversCount || 0, color: '#4F46E5' },
    { name: 'SIM Records', count: simCount || 0, color: '#0D9488' },
    { name: 'Credit Cards', count: creditCardsCount || 0, color: '#1E293B' },
    { name: 'ImgBB Keys', count: imgbbCount || 0, color: '#0F766E' },
    { name: 'FreeImg Keys', count: freeimgCount || 0, color: '#D97706' },
    { name: 'Facebook', count: fbCount || 0, color: '#2563EB' },
    { name: 'Gmail', count: gmailCount || 0, color: '#DC2626' },
    { name: 'Supabase', count: supabaseCount || 0, color: '#16A34A' },
    { name: 'Github', count: githubCount || 0, color: '#52525B' },
    { name: 'Brevo Mail', count: brevoCount || 0, color: '#0284C7' },
    { name: 'Vercel Cloud', count: vercelCount || 0, color: '#71717A' },
    { name: 'Contacts', count: contactCount || 0, color: '#CA8A04' },
    { name: 'Special FB', count: specialFbCount || 0, color: '#BE123C' },
    { name: 'Special Gmail', count: specialGmailCount || 0, color: '#9D174D' },
  ];

  const actionColor = (type: string) => {
    if (type === 'LOGIN') return 'text-[#16A34A]';
    if (type === 'CREATE') return 'text-[#0284C7]';
    if (type === 'UPDATE') return 'text-[#D97706]';
    if (type === 'DELETE') return 'text-[#DC2626]';
    return 'text-[#6B7280]';
  };

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#6B7280]">{getGreeting()}</p>
          <h1 className="text-2xl sm:text-[32px] font-bold tracking-tight text-[#111111] font-display leading-tight mt-0.5">
            ZX Hub Overview
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/search"
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-full bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <SearchIcon className="w-3.5 h-3.5" />
            <span>Search Vault</span>
          </Link>
          <button
            onClick={() => exportData('pdf')}
            disabled={loading}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full bg-white hover:bg-[#EFEFF2] border border-black/[0.06] text-[#111111] text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5 text-[#6B7280]" />
            <span>PDF</span>
          </button>
          <button
            onClick={() => exportData('csv')}
            disabled={loading}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full bg-white hover:bg-[#EFEFF2] border border-black/[0.06] text-[#111111] text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#6B7280]" />
            <span>CSV</span>
          </button>
          <button
            onClick={() => exportData('json')}
            disabled={loading}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-full bg-white hover:bg-[#EFEFF2] border border-black/[0.06] text-[#111111] text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <FileJson className="w-3.5 h-3.5 text-[#6B7280]" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 overflow-x-auto scroll-hide">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'cloud', label: 'Cloud & Keys' },
              { id: 'accounts', label: 'Accounts' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveGroup(tab.id)}
              className={cn(
                'px-4 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap',
                activeGroup === tab.id
                  ? 'bg-[#E2E2E6] text-[#111111]'
                  : 'bg-white text-[#6B7280] hover:text-[#111111]'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <p className="text-xs text-[#6B7280] tabular-nums">
          Total stored:{' '}
          <span className="font-semibold text-[#111111]">
            {loading ? '—' : totalEntries}
          </span>{' '}
          across {statCards.length} collections
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
        <div className="col-span-2 sm:col-span-1 bg-[#18181B] text-white rounded-3xl p-5 flex flex-col justify-between min-h-[132px]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-white/70">Total Vault</span>
            <Database className="w-4 h-4 text-white/60" />
          </div>
          <div>
            <p className="text-4xl font-bold font-display tabular-nums tracking-tight">
              {loading ? '—' : totalEntries}
            </p>
            <p className="text-[11px] text-white/60 mt-1">All saved records</p>
          </div>
        </div>

        {filteredCards.map((card) => (
          <Link
            key={card.label}
            to={card.href}
            className="group bg-white rounded-3xl p-5 surface-card flex flex-col justify-between min-h-[132px] hover:-translate-y-0.5 transition-all duration-150"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#6B7280] truncate pr-2">
                {card.label}
              </span>
              <card.icon className="w-4 h-4 text-[#A1A1AA] group-hover:text-[#111111] transition-colors shrink-0" />
            </div>
            <div className="flex items-end justify-between gap-2">
              <p className="text-3xl font-bold text-[#111111] font-display tabular-nums tracking-tight">
                {loading ? '—' : card.count || 0}
              </p>
              <ArrowUpRight className="w-4 h-4 text-[#D4D4D8] group-hover:text-[#111111] transition-colors mb-1" />
            </div>
          </Link>
        ))}
      </div>

      <AccountDistributionChart stats={platformChartStats} loading={loading} />

      <div className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-[#111111] font-display tracking-tight">
              Recent activity
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Latest actions across your vault
            </p>
          </div>
          <Link
            to="/logs"
            className="text-xs font-semibold text-[#111111] hover:text-[#52525B] flex items-center gap-1 transition-colors"
          >
            <span>View all</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recentLogs.length === 0 ? (
          <p className="text-sm text-[#9CA3AF] py-6 text-center">No activity recorded yet.</p>
        ) : (
          <div className="divide-y divide-black/[0.05]">
            {recentLogs.map((log) => {
              const dateObj = new Date(log.created_at);
              const formattedTime = isNaN(dateObj.getTime())
                ? log.created_at
                : format(dateObj, 'MMM d, HH:mm');
              return (
                <div
                  key={log.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4"
                >
                  <div className="min-w-0 flex items-center gap-2 text-[13px]">
                    <span className={cn('font-semibold text-[11px] uppercase tracking-wide shrink-0', actionColor(log.action_type))}>
                      {log.action_type}
                    </span>
                    <span className="text-[#D4D4D8]">·</span>
                    <span className="text-[#111111] font-medium truncate">{log.title}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#9CA3AF] shrink-0 tabular-nums">
                    <span className="uppercase text-[11px]">{log.category}</span>
                    <span>·</span>
                    <span>{formattedTime}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <PdfExportModal
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        onExport={(includePassword) => performPdfExport(includePassword)}
        title="Full Vault PDF Export"
        subtitle="Select whether to include passwords in the exported vault PDF."
        recordCount={totalEntries}
      />
    </div>
  );
}
