import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Edit2,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Plus,
  QrCode,
  RefreshCw,
  Search as SearchIcon,
  Server,
  Shield,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';
import { logActivity } from '../lib/logger';
import LinkedAccountField from '../components/LinkedAccountField';
import EditRecordModal from '../components/EditRecordModal';
import QRCodeModal from '../components/QRCodeModal';

export interface DomainRecord {
  id?: string;
  name: string;
  registrar: string;
  linked_account: string;
  linked_account_type: string;
  linked_account_email: string;
  project_name: string;
  purpose: string;
  domain_state: string;
  auto_renew: string;
  registrar_url: string;
  registrar_username: string;
  registrar_password: string;
  registrar_two_fa: string;
  purchase_date: string;
  expiry_date: string;
  renewal_price: string;
  currency: string;
  payment_method: string;
  billing_email: string;
  epp_auth_code: string;
  order_id: string;
  dns_provider: string;
  dns_account: string;
  cloudflare_email: string;
  cloudflare_api_key: string;
  nameserver_1: string;
  nameserver_2: string;
  nameserver_3: string;
  nameserver_4: string;
  ip_address: string;
  cname_record: string;
  mx_record: string;
  txt_record: string;
  hosting_server: string;
  subdomains: string;
  ssl_provider: string;
  ssl_expiry: string;
  domain_lock: string;
  whois_privacy: string;
  creation_date: string;
  update_date: string;
  status: string;
  note: string;
  created_at?: string;
}

const INITIAL_FORM: DomainRecord = {
  name: '',
  registrar: '',
  linked_account: '',
  linked_account_type: 'Gmail',
  linked_account_email: '',
  project_name: '',
  purpose: '',
  domain_state: 'Active',
  auto_renew: 'No',
  registrar_url: '',
  registrar_username: '',
  registrar_password: '',
  registrar_two_fa: '',
  purchase_date: '',
  expiry_date: '',
  renewal_price: '',
  currency: 'USD',
  payment_method: '',
  billing_email: '',
  epp_auth_code: '',
  order_id: '',
  dns_provider: '',
  dns_account: '',
  cloudflare_email: '',
  cloudflare_api_key: '',
  nameserver_1: '',
  nameserver_2: '',
  nameserver_3: '',
  nameserver_4: '',
  ip_address: '',
  cname_record: '',
  mx_record: '',
  txt_record: '',
  hosting_server: '',
  subdomains: '',
  ssl_provider: '',
  ssl_expiry: '',
  domain_lock: 'Locked',
  whois_privacy: 'Enabled',
  creation_date: new Date().toISOString().split('T')[0],
  update_date: '',
  status: 'Uncompleted',
  note: '',
};

const REGISTRAR_SUGGESTIONS = [
  'Namecheap',
  'Cloudflare Registrar',
  'GoDaddy',
  'Porkbun',
  'Hostinger',
  'Dynadot',
  'Spaceship',
  'Google / Squarespace',
  'NameSilo',
];

const DNS_SUGGESTIONS = ['Cloudflare', 'Registrar Default', 'AWS Route53', 'DigitalOcean DNS', 'Vercel DNS', 'Hostinger DNS'];

const CACHE_KEY = 'zxhub_cache_domains';

const inputCls =
  'w-full min-h-[42px] bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl px-3.5 py-2 text-xs text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#18181B]/10 transition-all';
const monoInputCls = `${inputCls} font-mono`;
const labelCls = 'text-xs font-semibold text-[#3F3F46] block';

function getExpiryMeta(dateStr?: string) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  const days = differenceInDays(d, new Date());
  if (days < 0) return { label: `Expired ${Math.abs(days)}d ago`, tone: 'text-[#DC2626]', formatted: format(d, 'MMM d, yyyy') };
  if (days <= 30) return { label: `Expires in ${days}d`, tone: 'text-[#D97706]', formatted: format(d, 'MMM d, yyyy') };
  return { label: `${days}d left`, tone: 'text-[#16A34A]', formatted: format(d, 'MMM d, yyyy') };
}

export default function AddDomain() {
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState<'list' | 'form'>('list');
  const [items, setItems] = useState<DomainRecord[]>([]);
  const [serverSuggestions, setServerSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [usingLocalOnly, setUsingLocalOnly] = useState(false);

  const [formData, setFormData] = useState<DomainRecord>(INITIAL_FORM);
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [accountFilter, setAccountFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Uncompleted' | 'Complete'>('ALL');
  const [editingItem, setEditingItem] = useState<DomainRecord | null>(null);
  const [qrModalItem, setQrModalItem] = useState<any | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const fetchItems = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('domains')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        setUsingLocalOnly(true);
        const local = localStorage.getItem(CACHE_KEY);
        setItems(local ? JSON.parse(local) : []);
      } else if (data) {
        setUsingLocalOnly(false);
        setItems(data);
        localStorage.setItem(CACHE_KEY, JSON.stringify(data));
      }
    } catch {
      setUsingLocalOnly(true);
      const local = localStorage.getItem(CACHE_KEY);
      setItems(local ? JSON.parse(local) : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
    // Load server names/IPs for optional hosting_server suggestions
    const loadServers = async () => {
      try {
        const { data, error } = await supabase.from('servers').select('name, ip_address');
        const rows = !error && Array.isArray(data)
          ? data
          : JSON.parse(localStorage.getItem('zxhub_cache_servers') || '[]');
        if (Array.isArray(rows)) {
          setServerSuggestions(
            rows.map((s: any) => [s.name, s.ip_address].filter(Boolean).join(' · ')).filter(Boolean)
          );
        }
      } catch {
        setServerSuggestions([]);
      }
    };
    loadServers();
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const toggleSecret = (field: string) => {
    setRevealedSecrets((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleCopy = (val: string, key: string) => {
    navigator.clipboard.writeText(val);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const cleanPayload = (raw: DomainRecord) => {
    const out: Record<string, any> = { ...raw };
    ['purchase_date', 'expiry_date', 'ssl_expiry', 'creation_date', 'update_date'].forEach((k) => {
      if (!out[k]) out[k] = null;
    });
    if (out.registrar_url && !String(out.registrar_url).startsWith('http')) {
      out.registrar_url = `https://${String(out.registrar_url).trim()}`;
    }
    return out;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    setSubmitting(true);

    const payload = {
      ...cleanPayload(formData),
      name: formData.name.trim(),
      created_at: new Date().toISOString(),
    };

    try {
      const { data, error } = await supabase.from('domains').insert([payload]).select();
      if (error) {
        const localItem: DomainRecord = {
          ...(payload as DomainRecord),
          id: `local-${Date.now()}`,
        };
        const updated = [localItem, ...items];
        setItems(updated);
        localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
        setUsingLocalOnly(true);
        showToast('Domain saved locally (run SQL schema for cloud sync).');
      } else if (data && data[0]) {
        const updated = [data[0], ...items];
        setItems(updated);
        localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
        showToast(`Domain "${formData.name}" saved.`);
      }

      logActivity(
        'CREATE',
        'DOMAINS',
        `Added domain "${formData.name}"`,
        `Registrar: ${formData.registrar || 'N/A'} | Account: ${formData.linked_account || formData.linked_account_email || 'N/A'}`
      );

      setFormData({
        ...INITIAL_FORM,
        creation_date: new Date().toISOString().split('T')[0],
      });
      setActiveView('list');
    } catch (err) {
      console.error('Error saving domain:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: DomainRecord) => {
    if (!item.id) return;
    if (!confirm(`Delete domain "${item.name}"?`)) return;
    try {
      if (!String(item.id).startsWith('local-')) {
        await supabase.from('domains').delete().eq('id', item.id);
      }
      const updated = items.filter((d) => d.id !== item.id);
      setItems(updated);
      localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
      logActivity('DELETE', 'DOMAINS', `Deleted domain "${item.name}"`, `ID: ${item.id}`);
      showToast(`Deleted "${item.name}".`);
    } catch (err) {
      console.error('Delete domain error:', err);
    }
  };

  const handleToggleStatus = async (item: DomainRecord) => {
    const newStatus = item.status === 'Complete' ? 'Uncompleted' : 'Complete';
    try {
      if (item.id && !String(item.id).startsWith('local-')) {
        await supabase.from('domains').update({ status: newStatus }).eq('id', item.id);
      }
      const updated = items.map((d) => (d.id === item.id ? { ...d, status: newStatus } : d));
      setItems(updated);
      localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.error(err);
    }
  };

  const uniqueAccounts = useMemo(() => {
    const set = new Set<string>();
    items.forEach((d) => {
      const label = d.linked_account || d.linked_account_email;
      if (label) set.add(label);
    });
    return Array.from(set).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return items.filter((d) => {
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'Complete' && d.status !== 'Complete') return false;
        if (statusFilter === 'Uncompleted' && d.status === 'Complete') return false;
      }
      if (accountFilter !== 'ALL') {
        const label = d.linked_account || d.linked_account_email || '';
        if (label !== accountFilter) return false;
      }
      if (!q) return true;
      return Object.values(d).some(
        (v) => v !== null && v !== undefined && String(v).toLowerCase().includes(q)
      );
    });
  }, [items, searchTerm, accountFilter, statusFilter]);

  const expiringSoonCount = useMemo(
    () =>
      items.filter((d) => {
        if (!d.expiry_date) return false;
        const days = differenceInDays(new Date(d.expiry_date), new Date());
        return days <= 30;
      }).length,
    [items]
  );

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#6B7280]">Infrastructure & DNS</p>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111111] font-display mt-0.5">
            Domain Records
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center bg-white border border-black/[0.06] p-1 rounded-full">
            <button
              onClick={() => setActiveView('list')}
              className={cn(
                'px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors',
                activeView === 'list' ? 'bg-[#18181B] text-white' : 'text-[#52525B] hover:text-[#111111]'
              )}
            >
              Saved ({items.length})
            </button>
            <button
              onClick={() => setActiveView('form')}
              className={cn(
                'inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors',
                activeView === 'form' ? 'bg-[#18181B] text-white' : 'text-[#52525B] hover:text-[#111111]'
              )}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Domain</span>
            </button>
          </div>
          <button
            onClick={fetchItems}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center bg-white hover:bg-[#EFEFF2] border border-black/[0.06] text-[#111111] rounded-full transition-colors"
            title="Refresh"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {toastMsg && (
        <div className="bg-[#18181B] text-white px-4 py-2.5 rounded-2xl text-xs font-medium inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {usingLocalOnly && (
        <div className="bg-white border border-[#D97706]/30 rounded-2xl px-4 py-3 text-xs text-[#92400E]">
          Saved locally on this device right now. Run the updated <code className="font-mono font-semibold">domains</code> table in <code className="font-mono font-semibold">supabase_schema.sql</code> to sync with Supabase cloud.
        </div>
      )}

      {activeView === 'form' ? (
        <form onSubmit={handleSubmit} className="space-y-5 max-w-5xl">
          {/* 1. Core & Linked Account */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <Globe className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">Core Identity & Linked Account</h2>
                <p className="text-[11px] text-[#71717A]">Domain name, registrar, and which account owns it</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                <label className={labelCls}>Domain Name *</label>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="example.com"
                  className={monoInputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Registrar</label>
                <input
                  type="text"
                  name="registrar"
                  list="registrar-options"
                  value={formData.registrar}
                  onChange={handleChange}
                  placeholder="Namecheap / Cloudflare"
                  className={inputCls}
                />
                <datalist id="registrar-options">
                  {REGISTRAR_SUGGESTIONS.map((r) => (
                    <option key={r} value={r} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Project Name</label>
                <input
                  type="text"
                  name="project_name"
                  value={formData.project_name}
                  onChange={handleChange}
                  placeholder="Associated project"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Domain State</label>
                <select name="domain_state" value={formData.domain_state} onChange={handleChange} className={inputCls}>
                  <option value="Active">Active</option>
                  <option value="Expiring Soon">Expiring Soon</option>
                  <option value="Parked">Parked</option>
                  <option value="Expired">Expired</option>
                  <option value="Transferred">Transferred</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Auto-Renew</label>
                <select name="auto_renew" value={formData.auto_renew} onChange={handleChange} className={inputCls}>
                  <option value="No">No (Manual)</option>
                  <option value="Yes">Yes (Auto-Renew)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Record Status</label>
                <select name="status" value={formData.status} onChange={handleChange} className={inputCls}>
                  <option value="Uncompleted">Pending</option>
                  <option value="Complete">Complete</option>
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                <label className={labelCls}>Purpose / Usage</label>
                <input
                  type="text"
                  name="purpose"
                  value={formData.purpose}
                  onChange={handleChange}
                  placeholder="Primary SaaS landing page, API endpoint, email domain..."
                  className={inputCls}
                />
              </div>
            </div>

            <div className="pt-4 border-t border-black/[0.06]">
              <LinkedAccountField
                linkedAccount={formData.linked_account}
                linkedAccountType={formData.linked_account_type}
                linkedAccountEmail={formData.linked_account_email}
                onChange={(updates) => setFormData((prev) => ({ ...prev, ...updates }))}
              />
            </div>
          </section>

          {/* 2. Registrar Login & Billing */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <CreditCard className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">Registrar Login & Billing</h2>
                <p className="text-[11px] text-[#71717A]">Credentials, renewal dates, pricing, and transfer EPP code</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label className={labelCls}>Registrar Login URL</label>
                <input
                  type="text"
                  name="registrar_url"
                  value={formData.registrar_url}
                  onChange={handleChange}
                  placeholder="https://ap.www.namecheap.com"
                  className={monoInputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Registrar Username / Email</label>
                <input
                  type="text"
                  name="registrar_username"
                  value={formData.registrar_username}
                  onChange={handleChange}
                  placeholder="username or email"
                  className={monoInputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Registrar Password</label>
                <div className="relative">
                  <input
                    type={revealedSecrets.registrar_password ? 'text' : 'password'}
                    name="registrar_password"
                    value={formData.registrar_password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    className={`${monoInputCls} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => toggleSecret('registrar_password')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#111111]"
                  >
                    {revealedSecrets.registrar_password ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Registrar 2FA / Backup Code</label>
                <div className="relative">
                  <input
                    type={revealedSecrets.registrar_two_fa ? 'text' : 'password'}
                    name="registrar_two_fa"
                    value={formData.registrar_two_fa}
                    onChange={handleChange}
                    placeholder="Secret or recovery code"
                    className={`${monoInputCls} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => toggleSecret('registrar_two_fa')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#111111]"
                  >
                    {revealedSecrets.registrar_two_fa ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>EPP / Transfer Auth Code</label>
                <div className="relative">
                  <input
                    type={revealedSecrets.epp_auth_code ? 'text' : 'password'}
                    name="epp_auth_code"
                    value={formData.epp_auth_code}
                    onChange={handleChange}
                    placeholder="EPP code"
                    className={`${monoInputCls} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => toggleSecret('epp_auth_code')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#111111]"
                  >
                    {revealedSecrets.epp_auth_code ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Purchase Date</label>
                <input type="date" name="purchase_date" value={formData.purchase_date} onChange={handleChange} className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Expiry Date</label>
                <input type="date" name="expiry_date" value={formData.expiry_date} onChange={handleChange} className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Renewal Price & Currency</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    name="renewal_price"
                    value={formData.renewal_price}
                    onChange={handleChange}
                    placeholder="10.98"
                    className={monoInputCls}
                  />
                  <select name="currency" value={formData.currency} onChange={handleChange} className={`${inputCls} w-24 shrink-0`}>
                    <option value="USD">USD</option>
                    <option value="BDT">BDT</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="INR">INR</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Payment Method</label>
                <input
                  type="text"
                  name="payment_method"
                  value={formData.payment_method}
                  onChange={handleChange}
                  placeholder="Visa *4242, PayPal, RedotPay..."
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Billing Email</label>
                <input
                  type="email"
                  name="billing_email"
                  value={formData.billing_email}
                  onChange={handleChange}
                  placeholder="billing@example.com"
                  className={monoInputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Order / Invoice ID</label>
                <input
                  type="text"
                  name="order_id"
                  value={formData.order_id}
                  onChange={handleChange}
                  placeholder="INV-2026-001"
                  className={monoInputCls}
                />
              </div>
            </div>
          </section>

          {/* 3. DNS, Nameservers & Hosting */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <Server className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">DNS, Nameservers & Hosting</h2>
                <p className="text-[11px] text-[#71717A]">Cloudflare keys, nameservers, DNS records, and connected server</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className={labelCls}>DNS Provider</label>
                <input
                  type="text"
                  name="dns_provider"
                  list="dns-options"
                  value={formData.dns_provider}
                  onChange={handleChange}
                  placeholder="Cloudflare"
                  className={inputCls}
                />
                <datalist id="dns-options">
                  {DNS_SUGGESTIONS.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>DNS / Cloudflare Account</label>
                <input
                  type="text"
                  name="dns_account"
                  value={formData.dns_account}
                  onChange={handleChange}
                  placeholder="Account label"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Cloudflare Email</label>
                <input
                  type="email"
                  name="cloudflare_email"
                  value={formData.cloudflare_email}
                  onChange={handleChange}
                  placeholder="cf@gmail.com"
                  className={monoInputCls}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className={labelCls}>Cloudflare / DNS API Key</label>
                <div className="relative">
                  <input
                    type={revealedSecrets.cloudflare_api_key ? 'text' : 'password'}
                    name="cloudflare_api_key"
                    value={formData.cloudflare_api_key}
                    onChange={handleChange}
                    placeholder="API token or global key"
                    className={`${monoInputCls} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => toggleSecret('cloudflare_api_key')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#111111]"
                  >
                    {revealedSecrets.cloudflare_api_key ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Pointed Server / Hosting</label>
                <input
                  type="text"
                  name="hosting_server"
                  list="server-suggestions"
                  value={formData.hosting_server}
                  onChange={handleChange}
                  placeholder="Server name, Vercel, etc."
                  className={inputCls}
                />
                <datalist id="server-suggestions">
                  {serverSuggestions.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Nameserver 1</label>
                <input type="text" name="nameserver_1" value={formData.nameserver_1} onChange={handleChange} placeholder="ns1.cloudflare.com" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Nameserver 2</label>
                <input type="text" name="nameserver_2" value={formData.nameserver_2} onChange={handleChange} placeholder="ns2.cloudflare.com" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Nameserver 3</label>
                <input type="text" name="nameserver_3" value={formData.nameserver_3} onChange={handleChange} placeholder="Optional" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Nameserver 4</label>
                <input type="text" name="nameserver_4" value={formData.nameserver_4} onChange={handleChange} placeholder="Optional" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>A Record / IP Address</label>
                <input type="text" name="ip_address" value={formData.ip_address} onChange={handleChange} placeholder="123.45.67.89" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>CNAME Record</label>
                <input type="text" name="cname_record" value={formData.cname_record} onChange={handleChange} placeholder="cname.vercel-dns.com" className={monoInputCls} />
              </div>

              <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                <label className={labelCls}>MX Record</label>
                <input type="text" name="mx_record" value={formData.mx_record} onChange={handleChange} placeholder="mail.example.com" className={monoInputCls} />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className={labelCls}>TXT Records (SPF / DKIM / Verification)</label>
                <textarea
                  name="txt_record"
                  rows={2}
                  value={formData.txt_record}
                  onChange={handleChange}
                  placeholder="v=spf1 include:... / google-site-verification=..."
                  className={`${monoInputCls} py-2.5 resize-y`}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                <label className={labelCls}>Subdomains</label>
                <textarea
                  name="subdomains"
                  rows={2}
                  value={formData.subdomains}
                  onChange={handleChange}
                  placeholder="api.example.com -> 1.2.3.4, app.example.com -> Vercel, mail.example.com"
                  className={`${monoInputCls} py-2.5 resize-y`}
                />
              </div>
            </div>
          </section>

          {/* 4. SSL, Security & Notes */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <Shield className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">SSL, Privacy & Notes</h2>
                <p className="text-[11px] text-[#71717A]">Certificate details, domain lock, WHOIS privacy, and notes</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className={labelCls}>SSL Provider</label>
                <input type="text" name="ssl_provider" value={formData.ssl_provider} onChange={handleChange} placeholder="Cloudflare / Let's Encrypt" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>SSL Expiry Date</label>
                <input type="date" name="ssl_expiry" value={formData.ssl_expiry} onChange={handleChange} className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Domain Lock</label>
                <select name="domain_lock" value={formData.domain_lock} onChange={handleChange} className={inputCls}>
                  <option value="Locked">Locked</option>
                  <option value="Unlocked">Unlocked</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>WHOIS Privacy</label>
                <select name="whois_privacy" value={formData.whois_privacy} onChange={handleChange} className={inputCls}>
                  <option value="Enabled">Enabled</option>
                  <option value="Disabled">Disabled</option>
                </select>
              </div>

              <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
                <label className={labelCls}>Notes & History</label>
                <textarea
                  name="note"
                  rows={3}
                  value={formData.note}
                  onChange={handleChange}
                  placeholder="Transfer notes, backup codes, renewal reminders, or configuration notes..."
                  className={`${inputCls} py-2.5 resize-y`}
                />
              </div>
            </div>
          </section>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pb-4">
            <button
              type="button"
              onClick={() => setActiveView('list')}
              className="px-5 py-3 rounded-full bg-white hover:bg-[#EFEFF2] border border-black/[0.06] text-xs font-semibold text-[#111111] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold transition-colors disabled:opacity-50"
            >
              {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              <span>{submitting ? 'Saving Domain...' : 'Save Domain Record'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          {/* Summary KPI strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl p-4 surface-card">
              <p className="text-[11px] font-medium text-[#71717A]">Total Domains</p>
              <p className="text-2xl font-bold font-display text-[#111111] tabular-nums mt-1">{items.length}</p>
            </div>
            <div className="bg-white rounded-2xl p-4 surface-card">
              <p className="text-[11px] font-medium text-[#71717A]">Active</p>
              <p className="text-2xl font-bold font-display text-[#16A34A] tabular-nums mt-1">
                {items.filter((d) => (d.domain_state || 'Active') === 'Active').length}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-4 surface-card">
              <p className="text-[11px] font-medium text-[#71717A]">Expiring / Expired</p>
              <p className="text-2xl font-bold font-display text-[#D97706] tabular-nums mt-1">{expiringSoonCount}</p>
            </div>
            <div className="bg-white rounded-2xl p-4 surface-card">
              <p className="text-[11px] font-medium text-[#71717A]">Owner Accounts</p>
              <p className="text-2xl font-bold font-display text-[#111111] tabular-nums mt-1">{uniqueAccounts.length}</p>
            </div>
          </div>

          {/* Search & filters */}
          <div className="bg-white rounded-3xl p-4 surface-card flex flex-col md:flex-row gap-3 md:items-center">
            <div className="relative flex-1">
              <SearchIcon className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search domain, registrar, IP, DNS, owner account..."
                className="w-full min-h-[40px] bg-[#F5F5F7] rounded-xl pl-10 pr-8 py-2 text-xs text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#18181B]/10"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#111111]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={accountFilter}
              onChange={(e) => setAccountFilter(e.target.value)}
              className="min-h-[40px] bg-[#F5F5F7] rounded-xl px-3 py-2 text-xs font-medium text-[#111111] focus:outline-none md:max-w-[220px]"
            >
              <option value="ALL">All Accounts ({uniqueAccounts.length})</option>
              {uniqueAccounts.map((acc) => (
                <option key={acc} value={acc}>
                  {acc}
                </option>
              ))}
            </select>

            <div className="inline-flex items-center bg-[#F5F5F7] p-1 rounded-full shrink-0 self-start md:self-auto">
              {(['ALL', 'Uncompleted', 'Complete'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    'px-3 py-1.5 text-xs font-semibold rounded-full transition-all',
                    statusFilter === st ? 'bg-white text-[#111111] shadow-2xs' : 'text-[#6B7280] hover:text-[#111111]'
                  )}
                >
                  {st === 'ALL' ? 'All' : st === 'Uncompleted' ? 'Pending' : 'Done'}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="bg-white rounded-3xl p-12 text-center text-[#9CA3AF] text-sm surface-card">
              Loading domains...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-white rounded-3xl p-14 text-center space-y-3 surface-card">
              <Globe className="w-8 h-8 text-[#D4D4D8] mx-auto" />
              <p className="font-semibold text-base text-[#111111]">No domain records found</p>
              <p className="text-xs text-[#6B7280] max-w-sm mx-auto">
                Add your first domain with registrar credentials, DNS, SSL, renewal dates, and the exact account it belongs to.
              </p>
              <button
                onClick={() => setActiveView('form')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Domain</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredItems.map((item) => {
                const isComplete = item.status === 'Complete';
                const expiry = getExpiryMeta(item.expiry_date);
                const ownerLabel = item.linked_account || item.linked_account_email || '';

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-3xl p-5 surface-card flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-all duration-150"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[#6B7280] truncate">
                          {item.registrar || 'Domain'}
                          {item.domain_state ? ` · ${item.domain_state}` : ''}
                        </span>
                        <button
                          onClick={() => handleToggleStatus(item)}
                          className={cn(
                            'inline-flex items-center gap-1 text-[11px] font-semibold shrink-0',
                            isComplete ? 'text-[#16A34A]' : 'text-[#D97706]'
                          )}
                        >
                          {isComplete ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                          <span>{isComplete ? 'Done' : 'Pending'}</span>
                        </button>
                      </div>

                      <div>
                        <button
                          onClick={() =>
                            navigate(`/vault/domains/${item.id}`, { state: { account: item, category: 'domains' } })
                          }
                          className="text-left font-bold text-base font-display text-[#111111] hover:text-[#0284C7] break-all transition-colors flex items-center gap-1.5"
                        >
                          <span>{item.name}</span>
                        </button>
                        {item.purpose && (
                          <p className="text-xs text-[#6B7280] line-clamp-1 mt-0.5">{item.purpose}</p>
                        )}
                      </div>

                      {/* Kept under account highlight */}
                      <div className="bg-[#F5F5F7] rounded-2xl px-3.5 py-2.5 flex items-start gap-2.5">
                        <UserCheck className="w-3.5 h-3.5 text-[#52525B] shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-semibold text-[#71717A] uppercase tracking-wider">
                            Kept under · {item.linked_account_type || 'Account'}
                          </p>
                          <p className="text-xs font-semibold text-[#111111] truncate">
                            {ownerLabel || 'Not specified'}
                          </p>
                          {item.linked_account && item.linked_account_email && item.linked_account !== item.linked_account_email && (
                            <p className="text-[11px] font-mono text-[#52525B] truncate">{item.linked_account_email}</p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1.5 text-xs divide-y divide-black/[0.05]">
                        {item.dns_provider && (
                          <div className="flex items-center justify-between pt-1.5 gap-2">
                            <span className="text-[#9CA3AF]">DNS</span>
                            <span className="font-medium text-[#111111] truncate">{item.dns_provider}</span>
                          </div>
                        )}
                        {item.ip_address && (
                          <div className="flex items-center justify-between pt-1.5 gap-2">
                            <span className="text-[#9CA3AF]">IP</span>
                            <div className="flex items-center gap-1 min-w-0">
                              <span className="font-mono text-[11px] text-[#111111] truncate">{item.ip_address}</span>
                              <button
                                onClick={() => handleCopy(item.ip_address, `ip-${item.id}`)}
                                className="p-0.5 text-[#9CA3AF] hover:text-[#111111]"
                              >
                                {copiedId === `ip-${item.id}` ? <Check className="w-3 h-3 text-[#16A34A]" /> : <Copy className="w-3 h-3" />}
                              </button>
                            </div>
                          </div>
                        )}
                        {item.hosting_server && (
                          <div className="flex items-center justify-between pt-1.5 gap-2">
                            <span className="text-[#9CA3AF]">Server</span>
                            <span className="font-medium text-[#111111] truncate">{item.hosting_server}</span>
                          </div>
                        )}
                        {expiry && (
                          <div className="flex items-center justify-between pt-1.5 gap-2">
                            <span className="text-[#9CA3AF] inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" /> Expiry
                            </span>
                            <span className={cn('font-semibold tabular-nums', expiry.tone)}>
                              {expiry.formatted} ({expiry.label})
                            </span>
                          </div>
                        )}
                        {item.renewal_price && (
                          <div className="flex items-center justify-between pt-1.5 gap-2">
                            <span className="text-[#9CA3AF]">Renewal</span>
                            <span className="font-medium text-[#111111] tabular-nums">
                              {item.renewal_price} {item.currency || 'USD'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-black/[0.05] flex items-center justify-between gap-2">
                      <button
                        onClick={() =>
                          navigate(`/vault/domains/${item.id}`, { state: { account: item, category: 'domains' } })
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#111111] hover:text-[#52525B]"
                      >
                        <span>View details</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>

                      <div className="flex items-center gap-1">
                        <a
                          href={`https://${item.name.replace(/^https?:\/\//, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl bg-[#F5F5F7] hover:bg-[#E5E5EA] text-[#111111]"
                          title="Visit domain"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <button
                          onClick={() =>
                            setQrModalItem({
                              title: `Domain: ${item.name}`,
                              subtitle: `Owner: ${ownerLabel || item.registrar || 'Domain Record'}`,
                              data: item,
                              value: `https://${item.name.replace(/^https?:\/\//, '')}`,
                            })
                          }
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl bg-[#F5F5F7] hover:bg-[#E5E5EA] text-[#111111]"
                          title="QR code"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setEditingItem(item)}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl bg-[#F5F5F7] hover:bg-[#E5E5EA] text-[#111111]"
                          title="Edit"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(item)}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl bg-[#F5F5F7] hover:bg-[#FEE2E2] text-[#6B7280] hover:text-[#DC2626]"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {editingItem && (
        <EditRecordModal
          account={editingItem}
          type="domains"
          onClose={() => setEditingItem(null)}
          onSave={(updatedData: any) => {
            const updated = items.map((d) => (d.id === editingItem.id ? { ...d, ...updatedData } : d));
            setItems(updated);
            localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
            setEditingItem(null);
            showToast('Domain updated.');
          }}
        />
      )}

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
