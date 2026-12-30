import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import {
  Search as SearchIcon,
  Download,
  Eye,
  EyeOff,
  FileText,
  Trash2,
  Edit2,
  Check,
  Clock,
  CheckCircle2,
  QrCode,
  ExternalLink,
  Copy,
  RefreshCw,
  LayoutGrid,
  List,
  ArrowUpRight,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';
import EditRecordModal from '../components/EditRecordModal';
import PdfExportModal from '../components/PdfExportModal';
import QRCodeModal from '../components/QRCodeModal';
import { logActivity } from '../lib/logger';
import { VAULT_CATEGORIES, VaultCategory } from '../lib/vaultConfig';
import { exportSearchResultsPDF } from '../lib/pdfGenerator';

const CATEGORIES = VAULT_CATEGORIES;

export default function Search() {
  const [activeTab, setActiveTab] = useState<VaultCategory>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<'ALL' | 'Complete' | 'Uncompleted'>('ALL');
  const [viewLayout, setViewLayout] = useState<'grid' | 'table'>('grid');

  const [vaultData, setVaultData] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const navigate = useNavigate();
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [qrModalItem, setQrModalItem] = useState<any | null>(null);
  const [editingAccount, setEditingAccount] = useState<any>(null);

  const openDetails = (item: any, category: VaultCategory) => {
    navigate(`/vault/${category}/${item.id}`, {
      state: { account: item, category },
    });
  };

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) &&
        document.activeElement !== searchInputRef.current
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const fetchAllVaults = async () => {
    setLoading(true);
    const tables = CATEGORIES.filter((c) => c.id !== 'all').map((c) => ({ id: c.id, table: c.table }));
    const result: Record<string, any[]> = {};

    await Promise.all(
      tables.map(async ({ id, table }) => {
        try {
          const { data, error } = await supabase.from(table).select('*').order('created_at', { ascending: false });
          if (!error && data) {
            result[id] = data;
            localStorage.setItem(`zxhub_cache_${id}`, JSON.stringify(data));
          } else {
            const cached = localStorage.getItem(`zxhub_cache_${id}`) || localStorage.getItem(`zxhub_${id}_cache`);
            result[id] = cached ? JSON.parse(cached) : [];
          }
        } catch {
          const cached = localStorage.getItem(`zxhub_cache_${id}`) || localStorage.getItem(`zxhub_${id}_cache`);
          result[id] = cached ? JSON.parse(cached) : [];
        }
      })
    );

    setVaultData(result);
    setLoading(false);
  };

  useEffect(() => {
    fetchAllVaults();
  }, []);

  const handleToggleStatus = async (item: any, category: string) => {
    const newStatus = item.status === 'Complete' ? 'Uncompleted' : 'Complete';
    const config = CATEGORIES.find((c) => c.id === category);
    if (!config || !config.table) return;

    try {
      if (item.id && !String(item.id).startsWith('local-')) {
        await supabase.from(config.table).update({ status: newStatus }).eq('id', item.id);
      }

      const currentList = vaultData[category] || [];
      const updatedList = currentList.map((d) => (d.id === item.id ? { ...d, status: newStatus } : d));

      setVaultData((prev) => ({ ...prev, [category]: updatedList }));
      localStorage.setItem(`zxhub_cache_${category}`, JSON.stringify(updatedList));

      logActivity(
        'STATUS_CHANGE',
        category.toUpperCase(),
        `Changed status to "${newStatus}" for ${item.name || item.email || item.title || item.id}`,
        `Table: ${config.table}`
      );
    } catch (err) {
      console.warn('Status toggle error:', err);
    }
  };

  const handleDeleteItem = async (item: any, category: string) => {
    const name = item.name || item.email || item.title || item.api_key || item.id;
    if (!confirm(`Are you sure you want to delete "${name}" from ${category}?`)) return;

    const config = CATEGORIES.find((c) => c.id === category);
    if (!config || !config.table) return;

    try {
      if (item.id && !String(item.id).startsWith('local-')) {
        await supabase.from(config.table).delete().eq('id', item.id);
      }

      const currentList = vaultData[category] || [];
      const updatedList = currentList.filter((d) => d.id !== item.id);

      setVaultData((prev) => ({ ...prev, [category]: updatedList }));
      localStorage.setItem(`zxhub_cache_${category}`, JSON.stringify(updatedList));

      logActivity('DELETE', category.toUpperCase(), `Deleted record "${name}"`, `Table: ${config.table}`);
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const togglePassword = (id: string) => {
    setRevealedPasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const searchLower = searchTerm.toLowerCase().trim();

  const filterItem = (item: any) => {
    if (selectedStatus !== 'ALL') {
      if (selectedStatus === 'Complete' && item.status !== 'Complete') return false;
      if (selectedStatus === 'Uncompleted' && item.status === 'Complete') return false;
    }

    if (!searchLower) return true;

    return Object.values(item).some((val) => {
      if (val === null || val === undefined) return false;
      if (typeof val === 'string' || typeof val === 'number') {
        return String(val).toLowerCase().includes(searchLower);
      }
      return false;
    });
  };

  const visibleItems: { item: any; category: VaultCategory }[] = [];

  if (activeTab === 'all') {
    Object.entries(vaultData).forEach(([cat, list]: [string, any[]]) => {
      if (Array.isArray(list)) {
        list.forEach((item) => {
          if (filterItem(item)) {
            visibleItems.push({ item, category: cat as VaultCategory });
          }
        });
      }
    });
  } else {
    const list = vaultData[activeTab] || [];
    if (Array.isArray(list)) {
      list.forEach((item) => {
        if (filterItem(item)) {
          visibleItems.push({ item, category: activeTab });
        }
      });
    }
  }

  const highlightMatch = (text: string | undefined | null) => {
    if (!text) return '';
    if (!searchLower) return text;
    const str = String(text);
    const index = str.toLowerCase().indexOf(searchLower);
    if (index === -1) return str;

    return (
      <>
        {str.substring(0, index)}
        <mark className="bg-[#FEF08A] text-[#111111] px-0.5 rounded font-semibold">
          {str.substring(index, index + searchLower.length)}
        </mark>
        {str.substring(index + searchLower.length)}
      </>
    );
  };

  const handleExportCSV = () => {
    if (visibleItems.length === 0) return;

    const rows = visibleItems.map(({ item, category }) => {
      const copy = { ...item, _vault_category: category };
      delete copy.id;
      return copy;
    });

    const headers = Object.keys(rows[0] || {});
    const csvContent = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => `"${String(r[h] || '').replace(/"/g, '""')}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `zxhub_${activeTab}_export_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const performExportPDF = (includePassword: boolean) => {
    if (visibleItems.length === 0) return;
    const catLabel = CATEGORIES.find((c) => c.id === activeTab)?.label || activeTab;
    exportSearchResultsPDF({
      items: visibleItems,
      categoryLabel: catLabel,
      searchTerm: searchTerm.trim(),
      statusFilter: selectedStatus,
      includePassword,
    });
    setIsPdfModalOpen(false);
  };

  const getCategoryCount = (catId: VaultCategory) => {
    if (catId === 'all') {
      return (Object.values(vaultData) as any[][]).reduce(
        (acc: number, curr: any[]) => acc + (Array.isArray(curr) ? curr.length : 0),
        0
      );
    }
    return vaultData[catId]?.length || 0;
  };

  return (
    <div className="space-y-5 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#6B7280]">Global lookup</p>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111111] font-display mt-0.5">
            Universal Search
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-full bg-white hover:bg-[#EFEFF2] border border-black/[0.06] text-[#111111] text-xs font-semibold transition-colors"
            title="Export CSV"
          >
            <Download className="w-3.5 h-3.5 text-[#6B7280]" />
            <span>CSV</span>
          </button>
          <button
            onClick={() => setIsPdfModalOpen(true)}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-full bg-white hover:bg-[#EFEFF2] border border-black/[0.06] text-[#111111] text-xs font-semibold transition-colors"
            title="Export PDF"
          >
            <FileText className="w-3.5 h-3.5 text-[#6B7280]" />
            <span>PDF</span>
          </button>
          <button
            onClick={fetchAllVaults}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full bg-white hover:bg-[#EFEFF2] border border-black/[0.06] text-[#111111] transition-colors"
            title="Refresh"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-4 sm:p-5 surface-card space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="relative flex-1">
            <SearchIcon className="w-4 h-4 text-[#9CA3AF] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search names, emails, keys, URLs, or notes..."
              className="w-full min-h-[44px] bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-2xl pl-10 pr-20 py-2.5 text-sm text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#18181B]/10 transition-all"
            />
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center gap-1.5">
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="text-xs font-semibold text-[#6B7280] hover:text-[#111111] px-1.5 py-0.5"
                >
                  Clear
                </button>
              )}
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 text-[10px] font-mono text-[#6B7280] bg-white rounded-md border border-black/[0.06]">
                ⌘K
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between md:justify-end gap-2">
            <div className="inline-flex items-center bg-[#F5F5F7] p-1 rounded-full shrink-0">
              {(['ALL', 'Uncompleted', 'Complete'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setSelectedStatus(st)}
                  className={cn(
                    'px-3 py-1.5 text-xs font-semibold rounded-full transition-all whitespace-nowrap',
                    selectedStatus === st
                      ? 'bg-white text-[#111111] shadow-2xs'
                      : 'text-[#6B7280] hover:text-[#111111]'
                  )}
                >
                  {st === 'ALL' ? 'All' : st === 'Uncompleted' ? 'Pending' : 'Done'}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center bg-[#F5F5F7] p-1 rounded-full shrink-0">
              <button
                onClick={() => setViewLayout('grid')}
                className={cn(
                  'p-2 rounded-full transition-all',
                  viewLayout === 'grid' ? 'bg-white text-[#111111] shadow-2xs' : 'text-[#6B7280] hover:text-[#111111]'
                )}
                title="Grid view"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewLayout('table')}
                className={cn(
                  'p-2 rounded-full transition-all',
                  viewLayout === 'table' ? 'bg-white text-[#111111] shadow-2xs' : 'text-[#6B7280] hover:text-[#111111]'
                )}
                title="Table view"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto scroll-hide pb-0.5">
          {CATEGORIES.map((cat) => {
            const count = getCategoryCount(cat.id);
            const isActive = activeTab === cat.id;

            return (
              <button
                key={cat.id}
                onClick={() => setActiveTab(cat.id)}
                className={cn(
                  'px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors whitespace-nowrap',
                  isActive
                    ? 'bg-[#18181B] text-white'
                    : 'bg-[#F5F5F7] text-[#52525B] hover:bg-[#E5E5EA] hover:text-[#111111]'
                )}
              >
                <span>{cat.label}</span>
                <span
                  className={cn(
                    'tabular-nums text-[11px]',
                    isActive ? 'text-white/70' : 'text-[#9CA3AF]'
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-[#6B7280] px-1">
        <span className="tabular-nums">
          <span className="font-semibold text-[#111111]">{visibleItems.length}</span> results
          {searchTerm ? ` for "${searchTerm}"` : ''}
        </span>
        {activeTab !== 'all' && (
          <button
            onClick={() => setActiveTab('all')}
            className="text-[#111111] font-semibold hover:underline"
          >
            Show all categories
          </button>
        )}
      </div>

      {loading ? (
        <div className="bg-white rounded-3xl p-16 text-center text-[#9CA3AF] text-sm surface-card">
          Loading vault records...
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="bg-white rounded-3xl p-16 text-center space-y-2 surface-card">
          <SearchIcon className="w-8 h-8 text-[#D4D4D8] mx-auto mb-2" />
          <p className="font-semibold text-base text-[#111111]">No matching entries</p>
          <p className="text-xs text-[#6B7280] max-w-sm mx-auto">
            Try clearing your search term or switching to another category.
          </p>
        </div>
      ) : viewLayout === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleItems.map(({ item, category }) => {
            const isComplete = item.status === 'Complete';
            const catConfig = CATEGORIES.find((c) => c.id === category) || CATEGORIES[1];
            const idKey = `${category}-${item.id}`;

            const name = item.name || item.title || item.first_channel_name || 'Unnamed Resource';
            const email = item.email || item.username || item.phone || item.admin_email || '';
            const password = item.password || item.admin_password || item.api_key || item.token || item.anon_key || '';
            const link = item.link || item.url || item.profile_link || '';
            const desc = item.description || item.note || item.purpose || '';

            return (
              <div
                key={idKey}
                className="bg-white rounded-3xl p-5 surface-card flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-all duration-150"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#6B7280] font-medium flex items-center gap-1.5 truncate">
                      <span>{catConfig.label}</span>
                      {item.created_at && (
                        <>
                          <span className="text-[#D4D4D8]">·</span>
                          <span className="tabular-nums text-[#9CA3AF]">
                            {format(new Date(item.created_at), 'MMM d, yyyy')}
                          </span>
                        </>
                      )}
                    </span>

                    <button
                      onClick={() => handleToggleStatus(item, category)}
                      className={cn(
                        'inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 transition-colors',
                        isComplete ? 'text-[#16A34A]' : 'text-[#D97706]'
                      )}
                    >
                      {isComplete ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5" />
                      )}
                      <span>{isComplete ? 'Done' : 'Pending'}</span>
                    </button>
                  </div>

                  <button
                    onClick={() => openDetails(item, category)}
                    className="block w-full text-left font-semibold text-[15px] text-[#111111] hover:text-[#3F3F46] truncate font-display transition-colors"
                  >
                    {highlightMatch(name)}
                  </button>
                  {desc && (
                    <p className="text-xs text-[#6B7280] line-clamp-2 leading-relaxed">
                      {highlightMatch(desc)}
                    </p>
                  )}
                </div>

                <div className="space-y-2 text-xs divide-y divide-black/[0.05]">
                  {(item.linked_account || item.linked_account_email) && (
                    <div className="flex items-center justify-between pt-2 gap-2">
                      <span className="text-[#9CA3AF] shrink-0">Account</span>
                      <span className="text-[#111111] font-medium text-[11px] truncate">
                        {highlightMatch(item.linked_account || item.linked_account_email)}
                      </span>
                    </div>
                  )}

                  {item.nid_holder_name && (
                    <div className="flex items-center justify-between pt-2 gap-2">
                      <span className="text-[#9CA3AF] shrink-0">NID Owner</span>
                      <span className="text-[#111111] font-medium text-[11px] truncate">
                        {highlightMatch(item.nid_holder_name)}
                        {item.nid_relation ? ` (${item.nid_relation})` : ''}
                      </span>
                    </div>
                  )}

                  {item.card_number && (
                    <div className="flex items-center justify-between pt-2 gap-2">
                      <span className="text-[#9CA3AF] shrink-0">Card</span>
                      <span className="text-[#111111] font-mono text-[11px] truncate">
                        {item.card_brand ? `${item.card_brand} · ` : ''}•••• {String(item.card_number).replace(/\D/g, '').slice(-4)}
                        {item.expiry_mm_yy ? ` (${item.expiry_mm_yy})` : ''}
                      </span>
                    </div>
                  )}

                  {(item.provider_email || item.provider_username) && (
                    <div className="flex items-center justify-between pt-2 gap-2">
                      <span className="text-[#9CA3AF] shrink-0">Provider</span>
                      <span className="text-[#111111] font-mono text-[11px] truncate">
                        {highlightMatch(item.provider_email || item.provider_username)}
                      </span>
                    </div>
                  )}

                  {item.ip_address && (
                    <div className="flex items-center justify-between pt-2 gap-2">
                      <span className="text-[#9CA3AF] shrink-0">IP</span>
                      <span className="text-[#111111] font-mono text-[11px] truncate">
                        {highlightMatch(item.ip_address)}
                      </span>
                    </div>
                  )}

                  {email && (
                    <div className="flex items-center justify-between pt-2 gap-2">
                      <span className="text-[#9CA3AF] shrink-0">User</span>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[#111111] font-mono text-[11px] truncate">
                          {highlightMatch(email)}
                        </span>
                        <button
                          onClick={() => handleCopy(email, `email-${idKey}`)}
                          className="p-1 text-[#9CA3AF] hover:text-[#111111] shrink-0"
                          title="Copy user/email"
                        >
                          {copiedKey === `email-${idKey}` ? (
                            <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {password && (
                    <div className="flex items-center justify-between pt-2 gap-2">
                      <span className="text-[#9CA3AF] shrink-0">Secret</span>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-[11px] text-[#111111] truncate">
                          {revealedPasswords[idKey] ? highlightMatch(password) : '••••••••••'}
                        </span>
                        <button
                          onClick={() => togglePassword(idKey)}
                          className="p-1 text-[#9CA3AF] hover:text-[#111111] shrink-0"
                          title="Toggle visibility"
                        >
                          {revealedPasswords[idKey] ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          onClick={() => handleCopy(password, `pass-${idKey}`)}
                          className="p-1 text-[#9CA3AF] hover:text-[#111111] shrink-0"
                          title="Copy secret"
                        >
                          {copiedKey === `pass-${idKey}` ? (
                            <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {link && (
                    <div className="flex items-center justify-between pt-2 gap-2">
                      <span className="text-[#9CA3AF] shrink-0">Link</span>
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-[11px] text-[#52525B] truncate">
                          {highlightMatch(link)}
                        </span>
                        <button
                          onClick={() => handleCopy(link, `link-${idKey}`)}
                          className="p-1 text-[#9CA3AF] hover:text-[#111111] shrink-0"
                          title="Copy link"
                        >
                          {copiedKey === `link-${idKey}` ? (
                            <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <a
                          href={link.startsWith('http') ? link : `https://${link}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1 text-[#52525B] hover:text-[#111111] shrink-0"
                          title="Open link"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-black/[0.05] flex items-center justify-between gap-2">
                  <button
                    onClick={() => openDetails(item, category)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#111111] hover:text-[#52525B] transition-colors"
                  >
                    <span>View details</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        setQrModalItem({
                          title: `QR Code: ${name}`,
                          subtitle: `${catConfig.label} Credential & Link`,
                          data: item,
                          value: link || email || password || name,
                        })
                      }
                      className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl bg-[#F5F5F7] hover:bg-[#E5E5EA] text-[#111111] transition-colors"
                      title="Generate QR Code"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setEditingAccount({ account: item, type: category })}
                      className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl bg-[#F5F5F7] hover:bg-[#E5E5EA] text-[#111111] transition-colors"
                      title="Edit record"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteItem(item, category)}
                      className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl bg-[#F5F5F7] hover:bg-[#FEE2E2] text-[#6B7280] hover:text-[#DC2626] transition-colors"
                      title="Delete record"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-3xl overflow-hidden surface-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAFAFB] text-[11px] font-semibold text-[#6B7280] border-b border-black/[0.06]">
                <tr>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">User / Email</th>
                  <th className="py-3 px-4">Secret / Key</th>
                  <th className="py-3 px-4">Link</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05]">
                {visibleItems.map(({ item, category }) => {
                  const isComplete = item.status === 'Complete';
                  const catConfig = CATEGORIES.find((c) => c.id === category) || CATEGORIES[1];
                  const idKey = `${category}-${item.id}`;

                  const name = item.name || item.title || item.first_channel_name || 'Unnamed';
                  const email = item.email || item.username || item.phone || item.admin_email || '—';
                  const password = item.password || item.admin_password || item.api_key || item.token || '';
                  const link = item.link || item.url || item.profile_link || '';

                  return (
                    <tr key={idKey} className="hover:bg-[#FAFAFB] transition-colors">
                      <td className="py-3 px-4 text-[#6B7280] whitespace-nowrap">{catConfig.label}</td>
                      <td className="py-3 px-4 font-semibold text-[#111111] max-w-[180px] truncate">
                        <button
                          onClick={() => openDetails(item, category)}
                          className="hover:underline text-left truncate max-w-full"
                        >
                          {highlightMatch(name)}
                        </button>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-[#3F3F46] max-w-[180px] truncate">
                        {highlightMatch(email)}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-[#3F3F46]">
                        {password ? (
                          <div className="flex items-center gap-1.5">
                            <span className="max-w-[130px] truncate">
                              {revealedPasswords[idKey] ? highlightMatch(password) : '••••••••'}
                            </span>
                            <button
                              onClick={() => togglePassword(idKey)}
                              className="p-0.5 text-[#9CA3AF] hover:text-[#111111]"
                            >
                              {revealedPasswords[idKey] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-[#52525B] max-w-[180px] truncate">
                        {link ? (
                          <a
                            href={link.startsWith('http') ? link : `https://${link}`}
                            target="_blank"
                            rel="noreferrer"
                            className="hover:text-[#111111] hover:underline inline-flex items-center gap-1"
                          >
                            <span className="truncate max-w-[150px]">{link}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          onClick={() => handleToggleStatus(item, category)}
                          className={cn(
                            'text-[11px] font-semibold',
                            isComplete ? 'text-[#16A34A]' : 'text-[#D97706]'
                          )}
                        >
                          {isComplete ? 'Done' : 'Pending'}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => openDetails(item, category)}
                            className="p-1.5 rounded-lg hover:bg-[#EFEFF2] text-[#52525B] hover:text-[#111111]"
                            title="View full details"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() =>
                              setQrModalItem({
                                title: `QR Code: ${name}`,
                                subtitle: `${catConfig.label}`,
                                data: item,
                                value: link || email || password || name,
                              })
                            }
                            className="p-1.5 rounded-lg hover:bg-[#EFEFF2] text-[#52525B] hover:text-[#111111]"
                            title="QR Code"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditingAccount({ account: item, type: category })}
                            className="p-1.5 rounded-lg hover:bg-[#EFEFF2] text-[#52525B] hover:text-[#111111]"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item, category)}
                            className="p-1.5 rounded-lg hover:bg-[#FEE2E2] text-[#9CA3AF] hover:text-[#DC2626]"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}



      {editingAccount && (
        <EditRecordModal
          account={editingAccount.account}
          type={editingAccount.type}
          onClose={() => setEditingAccount(null)}
          onSave={(updatedData: any) => {
            const cat = editingAccount.type;
            const currentList = vaultData[cat] || [];
            const updated = currentList.map((d) =>
              d.id === editingAccount.account.id ? { ...d, ...updatedData } : d
            );
            setVaultData((prev) => ({ ...prev, [cat]: updated }));
            localStorage.setItem(`zxhub_cache_${cat}`, JSON.stringify(updated));
            setEditingAccount(null);
          }}
        />
      )}

      <PdfExportModal
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        onExport={performExportPDF}
      />

      {qrModalItem && (
        <QRCodeModal
          title={qrModalItem.title}
          subtitle={qrModalItem.subtitle}
          data={qrModalItem.data}
          value={qrModalItem.value}
          onClose={() => setQrModalItem(null)}
        />
      )}
    </div>
  );
}
