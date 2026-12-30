import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, Search, UserCheck, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';

export interface VaultAccountOption {
  id: string;
  name: string;
  email: string;
  type: string;
  cacheKey: string;
}

const ACCOUNT_SOURCES = [
  { table: 'gmail_accounts', type: 'Gmail', cacheKey: 'zxhub_cache_gmail' },
  { table: 'special_gmail_accounts', type: 'Special Gmail', cacheKey: 'zxhub_cache_special_gmail' },
  { table: 'fb_accounts', type: 'Facebook', cacheKey: 'zxhub_cache_fb' },
  { table: 'special_fb_accounts', type: 'Special FB', cacheKey: 'zxhub_cache_special_fb' },
  { table: 'github_accounts', type: 'GitHub', cacheKey: 'zxhub_cache_github' },
  { table: 'vercel_accounts', type: 'Vercel', cacheKey: 'zxhub_cache_vercel' },
  { table: 'supabase_accounts', type: 'Supabase', cacheKey: 'zxhub_cache_supabase' },
  { table: 'brevo_accounts', type: 'Brevo', cacheKey: 'zxhub_cache_brevo' },
  { table: 'projects', type: 'Project', cacheKey: 'zxhub_cache_projects' },
];

const ACCOUNT_TYPES = [
  'Gmail',
  'Special Gmail',
  'Facebook',
  'Special FB',
  'GitHub',
  'Vercel',
  'Supabase',
  'Brevo',
  'Project',
  'Custom',
];

interface LinkedAccountFieldProps {
  linkedAccount: string;
  linkedAccountType: string;
  linkedAccountEmail: string;
  onChange: (updates: {
    linked_account?: string;
    linked_account_type?: string;
    linked_account_email?: string;
  }) => void;
}

export default function LinkedAccountField({
  linkedAccount,
  linkedAccountType,
  linkedAccountEmail,
  onChange,
}: LinkedAccountFieldProps) {
  const [options, setOptions] = useState<VaultAccountOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadAccounts() {
      setLoading(true);
      const collected: VaultAccountOption[] = [];

      await Promise.all(
        ACCOUNT_SOURCES.map(async (src) => {
          let rows: any[] = [];
          try {
            const { data, error } = await supabase
              .from(src.table)
              .select('*')
              .order('created_at', { ascending: false })
              .limit(100);
            if (!error && Array.isArray(data)) {
              rows = data;
              localStorage.setItem(src.cacheKey, JSON.stringify(data));
            } else {
              const cached = localStorage.getItem(src.cacheKey);
              if (cached) rows = JSON.parse(cached);
            }
          } catch {
            try {
              const cached = localStorage.getItem(src.cacheKey);
              if (cached) rows = JSON.parse(cached);
            } catch {
              rows = [];
            }
          }

          if (Array.isArray(rows)) {
            rows.forEach((r) => {
              const name = String(r.name || r.username || r.email || r.admin_email || '').trim();
              const email = String(r.email || r.admin_email || r.username || r.phone || '').trim();
              if (name || email) {
                collected.push({
                  id: `${src.table}-${r.id || name}`,
                  name: name || email,
                  email,
                  type: src.type,
                  cacheKey: src.cacheKey,
                });
              }
            });
          }
        })
      );

      if (!cancelled) {
        setOptions(collected);
        setLoading(false);
      }
    }

    loadAccounts();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.name.toLowerCase().includes(q) ||
        opt.email.toLowerCase().includes(q) ||
        opt.type.toLowerCase().includes(q)
    );
  }, [options, query]);

  const handleSelectOption = (opt: VaultAccountOption) => {
    onChange({
      linked_account: opt.name,
      linked_account_type: opt.type,
      linked_account_email: opt.email,
    });
    setPickerOpen(false);
    setQuery('');
  };

  const handleClear = () => {
    onChange({
      linked_account: '',
      linked_account_type: 'Gmail',
      linked_account_email: '',
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-[#52525B]" />
          <span className="text-xs font-semibold text-[#111111]">
            Which account is this kept under?
          </span>
        </div>

        <button
          type="button"
          onClick={() => setPickerOpen((v) => !v)}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold transition-colors self-start sm:self-auto"
        >
          <span>{pickerOpen ? 'Close Picker' : 'Pick from Vault Accounts'}</span>
          <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', pickerOpen && 'rotate-180')} />
        </button>
      </div>

      {pickerOpen && (
        <div className="bg-[#FAFAFB] border border-black/[0.08] rounded-2xl p-3 space-y-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Gmail, GitHub, Vercel, Facebook, Projects..."
              className="w-full min-h-[38px] bg-white border border-black/[0.08] rounded-xl pl-9 pr-3 py-2 text-xs text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#18181B]/10"
            />
          </div>

          <div className="max-h-56 overflow-y-auto divide-y divide-black/[0.05] bg-white rounded-xl border border-black/[0.06]">
            {loading ? (
              <p className="p-4 text-xs text-[#9CA3AF] text-center">Loading saved accounts...</p>
            ) : filtered.length === 0 ? (
              <p className="p-4 text-xs text-[#9CA3AF] text-center">
                No matching saved accounts. Type manually in the fields below.
              </p>
            ) : (
              filtered.map((opt) => {
                const isSelected =
                  linkedAccount === opt.name &&
                  linkedAccountEmail === opt.email &&
                  linkedAccountType === opt.type;
                return (
                  <button
                    type="button"
                    key={opt.id}
                    onClick={() => handleSelectOption(opt)}
                    className={cn(
                      'w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F5F5F7] transition-colors',
                      isSelected && 'bg-[#F5F5F7]'
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-[#52525B] shrink-0">
                          {opt.type}
                        </span>
                        <span className="text-[#D4D4D8]">·</span>
                        <span className="text-xs font-semibold text-[#111111] truncate">
                          {opt.name}
                        </span>
                      </div>
                      {opt.email && (
                        <p className="text-[11px] font-mono text-[#71717A] truncate mt-0.5">
                          {opt.email}
                        </p>
                      )}
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-[#16A34A] shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {(linkedAccount || linkedAccountEmail) && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-[#F5F5F7] border border-black/[0.05]">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-[#71717A]">
              Selected account · <span className="font-semibold text-[#111111]">{linkedAccountType || 'Custom'}</span>
            </p>
            <p className="text-xs font-semibold text-[#111111] truncate">
              {linkedAccount || linkedAccountEmail}
              {linkedAccount && linkedAccountEmail && linkedAccount !== linkedAccountEmail ? (
                <span className="font-mono font-normal text-[#52525B] ml-2">
                  ({linkedAccountEmail})
                </span>
              ) : null}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClear}
            className="p-1.5 rounded-full text-[#71717A] hover:text-[#111111] hover:bg-white transition-colors shrink-0"
            title="Clear linked account"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#3F3F46] block">Account Type</label>
          <select
            value={linkedAccountType || 'Gmail'}
            onChange={(e) => onChange({ linked_account_type: e.target.value })}
            className="w-full min-h-[42px] bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl px-3 py-2 text-xs text-[#111111] focus:outline-none"
          >
            {ACCOUNT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#3F3F46] block">Account Name / Label</label>
          <input
            type="text"
            value={linkedAccount}
            onChange={(e) => onChange({ linked_account: e.target.value })}
            placeholder="e.g. Main Business Gmail"
            className="w-full min-h-[42px] bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl px-3.5 py-2 text-xs text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#18181B]/10"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#3F3F46] block">Account Email / Username</label>
          <input
            type="text"
            value={linkedAccountEmail}
            onChange={(e) => onChange({ linked_account_email: e.target.value })}
            placeholder="owner@gmail.com"
            className="w-full min-h-[42px] bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl px-3.5 py-2 text-xs font-mono text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#18181B]/10"
          />
        </div>
      </div>
    </div>
  );
}
