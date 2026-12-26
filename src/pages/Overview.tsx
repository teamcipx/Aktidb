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
} from 'lucide-react';
import { logActivity, getActivityLogs, ActivityLog } from '../lib/logger';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import PdfExportModal from '../components/PdfExportModal';
import AccountDistributionChart, { PlatformStat } from '../components/AccountDistributionChart';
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
  const [recentLogs, setRecentLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState<'all' | 'cloud' | 'accounts'>('all');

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
        'data_vault', 'projects', 'fb_accounts', 'gmail_accounts', 'supabase_accounts',
        'github_accounts', 'special_fb_accounts', 'special_gmail_accounts',
        'contact_numbers', 'brevo_accounts', 'vercel_accounts', 'imgbb_api_keys', 'freeimg_api_keys',
      ];

      const responses = await Promise.all(
        tables.map((table) => supabase.from(table).select('*').order('created_at', { ascending: false }))
      );

      const allData: Record<string, any[]> = {};
      tables.forEach((table, index) => {
        allData[table] = responses[index].data || [];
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
        'data_vault', 'projects', 'fb_accounts', 'gmail_accounts', 'supabase_accounts',
        'github_accounts', 'special_fb_accounts', 'special_gmail_accounts',
        'contact_numbers', 'brevo_accounts', 'vercel_accounts', 'imgbb_api_keys', 'freeimg_api_keys',
      ];

      const responses = await Promise.all(
        tables.map((table) => supabase.from(table).select('*').order('created_at', { ascending: false }))
      );

      const allData: Record<string, any[]> = {};
      tables.forEach((table, index) => {
        allData[table] = responses[index].data || [];
      });

      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

      doc.setFillColor(24, 24, 27);
      doc.rect(0, 0, 210, 40, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text('ZX HUB - CLOUD & ASSET VAULT REPORT', 14, 18);

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(212, 212, 216);
      doc.text(`Executive Security Report (${includePassword ? 'WITH PASSWORDS' : 'WITHOUT PASSWORDS'})`, 14, 26);
      doc.setTextColor(161, 161, 170);
      doc.text(`Generated: ${format(new Date(), 'PPpp')}`, 14, 33);

      let currentY = 48;
      doc.setFillColor(245, 245, 247);
      doc.setDrawColor(228, 228, 231);
      doc.roundedRect(14, currentY, 182, 20, 3, 3, 'FD');

      doc.setTextColor(17, 17, 17);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('Vault Summary', 20, currentY + 8);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(82, 82, 91);
      const totalCount = Object.values(allData).reduce((sum, arr) => sum + arr.length, 0);
      doc.text(
        `Total Protected Assets: ${totalCount} records. Mode: ${includePassword ? 'Full Credentials' : 'Privacy Safe'}`,
        20,
        currentY + 15
      );

      currentY += 28;

      const tableLabels: Record<string, { label: string; colName: string }> = {
        data_vault: { label: 'Data Vault', colName: 'Name' },
        projects: { label: 'Projects', colName: 'Project Name' },
        fb_accounts: { label: 'Facebook Accounts', colName: 'Account Name / ID' },
        gmail_accounts: { label: 'Gmail Accounts', colName: 'Name / ID' },
        supabase_accounts: { label: 'Supabase DB Projects', colName: 'Project Name' },
        github_accounts: { label: 'Github Accounts', colName: 'Account / User' },
        special_fb_accounts: { label: 'Special FB', colName: 'Account Name / ID' },
        special_gmail_accounts: { label: 'Special Gmail', colName: 'Email / ID' },
        contact_numbers: { label: 'Contact Numbers', colName: 'Contact Name' },
        brevo_accounts: { label: 'Brevo Mail Accounts', colName: 'Account / Email' },
        vercel_accounts: { label: 'Vercel Cloud', colName: 'Team / Project' },
        imgbb_api_keys: { label: 'ImgBB API Keys', colName: 'Note / Identifier' },
        freeimg_api_keys: { label: 'FreeImg API Keys', colName: 'Note / Identifier' },
      };

      tables.forEach((table) => {
        const records = allData[table] || [];
        if (records.length === 0) return;

        const meta = tableLabels[table] || { label: table, colName: 'Primary Identifier' };

        if (currentY > 240) {
          doc.addPage();
          currentY = 20;
        }

        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(24, 24, 27);
        doc.text(`${meta.label} (${records.length})`, 14, currentY);
        currentY += 4;

        const head = [['#', meta.colName, 'Email / Phone', includePassword ? 'Protected Details' : 'Details', 'Status']];
        const body = records.map((r, i) => {
          const idCol = r.name || r.username || r.project_name || r.account_name || 'N/A';
          const emailOrPhone = r.email || r.phone || r.link || '-';

          const detailsArr = [
            r.email ? `Email: ${r.email}` : '',
            includePassword && r.password ? `Pass: ${r.password}` : '',
            r.recovery_email ? `Rec Email: ${r.recovery_email}` : '',
            includePassword && r.master_password ? `Master Pass: ${r.master_password}` : '',
            r.two_fa || r.two_factor_secret ? `2FA: ${r.two_fa || r.two_factor_secret}` : '',
            includePassword && r.db_pass ? `DB Pass: ${r.db_pass}` : '',
            r.api_key ? `API Key: ${r.api_key.substring(0, 15)}...` : '',
            r.smtp_key ? `SMTP Key: ${r.smtp_key.substring(0, 15)}...` : '',
            r.token ? `Token: ${r.token.substring(0, 15)}...` : '',
            r.purpose ? `Purpose: ${r.purpose}` : '',
            r.description ? `Desc: ${String(r.description).substring(0, 40)}` : '',
          ].filter(Boolean);

          const detailsStr = detailsArr.length > 0 ? detailsArr.join(' | ') : 'Standard Record';
          const statusVal = r.status || 'Active';

          return [String(i + 1), String(idCol), String(emailOrPhone), detailsStr, statusVal];
        });

        autoTable(doc, {
          startY: currentY,
          head,
          body,
          theme: 'grid',
          headStyles: {
            fillColor: [24, 24, 27],
            textColor: [255, 255, 255],
            fontSize: 8.5,
            fontStyle: 'bold',
            halign: 'left',
            cellPadding: 2.5,
          },
          bodyStyles: {
            fontSize: 8,
            textColor: [39, 39, 42],
            cellPadding: 2,
          },
          alternateRowStyles: {
            fillColor: [249, 249, 251],
          },
          columnStyles: {
            0: { cellWidth: 8, halign: 'center' },
            1: { cellWidth: 35, fontStyle: 'bold' },
            2: { cellWidth: 45 },
            3: { cellWidth: 70 },
            4: { cellWidth: 24, halign: 'center', fontStyle: 'bold' },
          },
          margin: { left: 14, right: 14 },
          didDrawPage: (data) => {
            const pageCount = (doc as any).internal.getNumberOfPages();
            doc.setFontSize(8);
            doc.setTextColor(148, 163, 184);
            doc.text('ZX Hub Security Report', 14, 287);
            doc.text(`Page ${data.pageNumber} of ${pageCount}`, 175, 287);
          },
        });

        currentY = (doc as any).lastAutoTable.finalY + 10;
      });

      const modeTag = includePassword ? 'full_credentials' : 'no_passwords';
      doc.save(`zxhub_vault_report_${modeTag}_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    } catch (err) {
      console.error('Error generating PDF:', err);
      alert('Failed to generate PDF export.');
    } finally {
      setLoading(false);
    }
  };

  const totalEntries =
    (dataVaultCount || 0) +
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
    { label: 'ImgBB Keys', count: imgbbCount, icon: Image, href: '/imgbb', group: 'cloud' },
    { label: 'FreeImg Keys', count: freeimgCount, icon: Image, href: '/freeimg', group: 'cloud' },
    { label: 'Vercel Cloud', count: vercelCount, icon: Triangle, href: '/add-vercel', group: 'cloud' },
    { label: 'Supabase', count: supabaseCount, icon: Database, href: '/add-supabase', group: 'cloud' },
    { label: 'GitHub', count: githubCount, icon: Github, href: '/add-github', group: 'cloud' },
    { label: 'Brevo Mail', count: brevoCount, icon: Send, href: '/add-brevo', group: 'cloud' },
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
