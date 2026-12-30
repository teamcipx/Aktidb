import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  CreditCard,
  Database,
  Edit2,
  Eye,
  EyeOff,
  LayoutGrid,
  Plus,
  QrCode,
  RefreshCw,
  Search as SearchIcon,
  Server,
  Terminal,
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

export interface ServerRecord {
  id?: string;
  name: string;
  hostname: string;
  provider: string;
  server_type: string;
  linked_account: string;
  linked_account_type: string;
  linked_account_email: string;
  project_name: string;
  purpose: string;
  region_location: string;
  server_state: string;
  provider_url: string;
  provider_email: string;
  provider_password: string;
  provider_two_fa: string;
  purchase_date: string;
  expiry_date: string;
  renewal_price: string;
  currency: string;
  billing_cycle: string;
  payment_method: string;
  billing_email: string;
  invoice_id: string;
  ip_address: string;
  ipv6_address: string;
  private_ip: string;
  ssh_port: string;
  ssh_user: string;
  ssh_password: string;
  root_password: string;
  ssh_key: string;
  rdp_details: string;
  vpn_details: string;
  panel_type: string;
  panel_url: string;
  panel_username: string;
  panel_password: string;
  ftp_host: string;
  ftp_port: string;
  ftp_user: string;
  ftp_password: string;
  db_type: string;
  db_host: string;
  db_port: string;
  db_name: string;
  db_user: string;
  db_password: string;
  os_version: string;
  cpu_cores: string;
  ram_gb: string;
  storage_gb: string;
  bandwidth: string;
  web_server: string;
  firewall_rules: string;
  backup_schedule: string;
  hosted_domains: string;
  monitoring_url: string;
  api_token: string;
  creation_date: string;
  update_date: string;
  status: string;
  note: string;
  created_at?: string;
}

const INITIAL_FORM: ServerRecord = {
  name: '',
  hostname: '',
  provider: '',
  server_type: 'VPS',
  linked_account: '',
  linked_account_type: 'Gmail',
  linked_account_email: '',
  project_name: '',
  purpose: '',
  region_location: '',
  server_state: 'Running',
  provider_url: '',
  provider_email: '',
  provider_password: '',
  provider_two_fa: '',
  purchase_date: '',
  expiry_date: '',
  renewal_price: '',
  currency: 'USD',
  billing_cycle: 'Monthly',
  payment_method: '',
  billing_email: '',
  invoice_id: '',
  ip_address: '',
  ipv6_address: '',
  private_ip: '',
  ssh_port: '22',
  ssh_user: 'root',
  ssh_password: '',
  root_password: '',
  ssh_key: '',
  rdp_details: '',
  vpn_details: '',
  panel_type: '',
  panel_url: '',
  panel_username: '',
  panel_password: '',
  ftp_host: '',
  ftp_port: '21',
  ftp_user: '',
  ftp_password: '',
  db_type: '',
  db_host: 'localhost',
  db_port: '',
  db_name: '',
  db_user: '',
  db_password: '',
  os_version: '',
  cpu_cores: '',
  ram_gb: '',
  storage_gb: '',
  bandwidth: '',
  web_server: '',
  firewall_rules: '',
  backup_schedule: '',
  hosted_domains: '',
  monitoring_url: '',
  api_token: '',
  creation_date: new Date().toISOString().split('T')[0],
  update_date: '',
  status: 'Uncompleted',
  note: '',
};

const PROVIDER_SUGGESTIONS = [
  'Contabo',
  'Hetzner',
  'DigitalOcean',
  'Vultr',
  'Hostinger',
  'Oracle Cloud',
  'AWS EC2',
  'Google Cloud',
  'Linode / Akamai',
  'OVHcloud',
  'Namecheap Hosting',
  'cPanel Reseller',
];

const PANEL_SUGGESTIONS = ['CyberPanel', 'aaPanel', 'CloudPanel', 'cPanel', 'Plesk', 'Coolify', 'Dokploy', 'DirectAdmin', 'None'];
const DB_SUGGESTIONS = ['PostgreSQL', 'MySQL', 'MariaDB', 'MongoDB', 'Redis', 'SQLite'];
const OS_SUGGESTIONS = ['Ubuntu 24.04 LTS', 'Ubuntu 22.04 LTS', 'Debian 12', 'AlmaLinux 9', 'Rocky Linux 9', 'CentOS 7', 'Windows Server 2022'];

const CACHE_KEY = 'zxhub_cache_servers';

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
  if (days <= 14) return { label: `Due in ${days}d`, tone: 'text-[#D97706]', formatted: format(d, 'MMM d, yyyy') };
  return { label: `${days}d left`, tone: 'text-[#16A34A]', formatted: format(d, 'MMM d, yyyy') };
}

export default function AddServer() {
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState<'list' | 'form'>('list');
  const [items, setItems] = useState<ServerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [usingLocalOnly, setUsingLocalOnly] = useState(false);

  const [formData, setFormData] = useState<ServerRecord>(INITIAL_FORM);
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [accountFilter, setAccountFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Uncompleted' | 'Complete'>('ALL');
  const [editingItem, setEditingItem] = useState<ServerRecord | null>(null);
  const [qrModalItem, setQrModalItem] = useState<any | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const fetchItems = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('servers')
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

  const cleanPayload = (raw: ServerRecord) => {
    const out: Record<string, any> = { ...raw };
    ['purchase_date', 'expiry_date', 'creation_date', 'update_date'].forEach((k) => {
      if (!out[k]) out[k] = null;
    });
    ['provider_url', 'panel_url', 'monitoring_url'].forEach((k) => {
      if (out[k] && !String(out[k]).startsWith('http')) {
        out[k] = `https://${String(out[k]).trim()}`;
      }
    });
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
      const { data, error } = await supabase.from('servers').insert([payload]).select();
      if (error) {
        const localItem: ServerRecord = {
          ...(payload as ServerRecord),
          id: `local-${Date.now()}`,
        };
        const updated = [localItem, ...items];
        setItems(updated);
        localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
        setUsingLocalOnly(true);
        showToast('Server saved locally (run SQL schema for cloud sync).');
      } else if (data && data[0]) {
        const updated = [data[0], ...items];
        setItems(updated);
        localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
        showToast(`Server "${formData.name}" saved.`);
      }

      logActivity(
        'CREATE',
        'SERVERS',
        `Added server "${formData.name}"`,
        `IP: ${formData.ip_address || 'N/A'} | Account: ${formData.linked_account || formData.linked_account_email || 'N/A'}`
      );

      setFormData({
        ...INITIAL_FORM,
        creation_date: new Date().toISOString().split('T')[0],
      });
      setActiveView('list');
    } catch (err) {
      console.error('Error saving server:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: ServerRecord) => {
    if (!item.id) return;
    if (!confirm(`Delete server "${item.name}"?`)) return;
    try {
      if (!String(item.id).startsWith('local-')) {
        await supabase.from('servers').delete().eq('id', item.id);
      }
      const updated = items.filter((s) => s.id !== item.id);
      setItems(updated);
      localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
      logActivity('DELETE', 'SERVERS', `Deleted server "${item.name}"`, `ID: ${item.id}`);
      showToast(`Deleted "${item.name}".`);
    } catch (err) {
      console.error('Delete server error:', err);
    }
  };

  const handleToggleStatus = async (item: ServerRecord) => {
    const newStatus = item.status === 'Complete' ? 'Uncompleted' : 'Complete';
    try {
      if (item.id && !String(item.id).startsWith('local-')) {
        await supabase.from('servers').update({ status: newStatus }).eq('id', item.id);
      }
      const updated = items.map((s) => (s.id === item.id ? { ...s, status: newStatus } : s));
      setItems(updated);
      localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.error(err);
    }
  };

  const uniqueAccounts = useMemo(() => {
    const set = new Set<string>();
    items.forEach((s) => {
      const label = s.linked_account || s.linked_account_email;
      if (label) set.add(label);
    });
    return Array.from(set).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return items.filter((s) => {
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'Complete' && s.status !== 'Complete') return false;
        if (statusFilter === 'Uncompleted' && s.status === 'Complete') return false;
      }
      if (accountFilter !== 'ALL') {
        const label = s.linked_account || s.linked_account_email || '';
        if (label !== accountFilter) return false;
      }
      if (!q) return true;
      return Object.values(s).some(
        (v) => v !== null && v !== undefined && String(v).toLowerCase().includes(q)
      );
    });
  }, [items, searchTerm, accountFilter, statusFilter]);

  const expiringSoonCount = useMemo(
    () =>
      items.filter((s) => {
        if (!s.expiry_date) return false;
        return differenceInDays(new Date(s.expiry_date), new Date()) <= 14;
      }).length,
    [items]
  );

  const renderSecretInput = (name: keyof ServerRecord, label: string, placeholder = '••••••••') => (
    <div className="space-y-1.5">
      <label className={labelCls}>{label}</label>
      <div className="relative">
        <input
          type={revealedSecrets[name as string] ? 'text' : 'password'}
          name={name as string}
          value={String(formData[name] || '')}
          onChange={handleChange}
          placeholder={placeholder}
          className={`${monoInputCls} pr-10`}
        />
        <button
          type="button"
          onClick={() => toggleSecret(name as string)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#111111]"
        >
          {revealedSecrets[name as string] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#6B7280]">VPS, Cloud & Hosting</p>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111111] font-display mt-0.5">
            Server Records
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
              <span>Add Server</span>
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
          Saved locally on this device right now. Run the updated <code className="font-mono font-semibold">servers</code> table in <code className="font-mono font-semibold">supabase_schema.sql</code> to sync with Supabase cloud.
        </div>
      )}

      {activeView === 'form' ? (
        <form onSubmit={handleSubmit} className="space-y-5 max-w-5xl">
          {/* 1. Core Identity & Linked Account */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <Server className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">Core Identity & Linked Account</h2>
                <p className="text-[11px] text-[#71717A]">Server label, provider, location, and owner account</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className={labelCls}>Server Label / Name *</label>
                <input type="text" name="name" required value={formData.name} onChange={handleChange} placeholder="Prod API VPS-1" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Hostname</label>
                <input type="text" name="hostname" value={formData.hostname} onChange={handleChange} placeholder="srv1.example.com" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Provider</label>
                <input type="text" name="provider" list="provider-options" value={formData.provider} onChange={handleChange} placeholder="Contabo / Hetzner / DO" className={inputCls} />
                <datalist id="provider-options">
                  {PROVIDER_SUGGESTIONS.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Server Type</label>
                <select name="server_type" value={formData.server_type} onChange={handleChange} className={inputCls}>
                  <option value="VPS">VPS</option>
                  <option value="Dedicated">Dedicated</option>
                  <option value="Cloud">Cloud Instance</option>
                  <option value="Shared">Shared Hosting</option>
                  <option value="Reseller">Reseller Hosting</option>
                  <option value="Bare Metal">Bare Metal</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Region / Location</label>
                <input type="text" name="region_location" value={formData.region_location} onChange={handleChange} placeholder="Singapore / Germany / US-East" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Server State</label>
                <select name="server_state" value={formData.server_state} onChange={handleChange} className={inputCls}>
                  <option value="Running">Running</option>
                  <option value="Stopped">Stopped</option>
                  <option value="Expiring Soon">Expiring Soon</option>
                  <option value="Suspended">Suspended</option>
                  <option value="Terminated">Terminated</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Project Name</label>
                <input type="text" name="project_name" value={formData.project_name} onChange={handleChange} placeholder="Main SaaS / Client App" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Record Status</label>
                <select name="status" value={formData.status} onChange={handleChange} className={inputCls}>
                  <option value="Uncompleted">Pending</option>
                  <option value="Complete">Complete</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Purpose / Role</label>
                <input type="text" name="purpose" value={formData.purpose} onChange={handleChange} placeholder="Backend API, DB node, Mail server" className={inputCls} />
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

          {/* 2. Provider Console & Billing */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <CreditCard className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">Provider Console & Billing</h2>
                <p className="text-[11px] text-[#71717A]">Console login, renewal cycle, payment method, and expiry</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <label className={labelCls}>Provider Console URL</label>
                <input type="text" name="provider_url" value={formData.provider_url} onChange={handleChange} placeholder="https://my.contabo.com" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Provider Login Email</label>
                <input type="text" name="provider_email" value={formData.provider_email} onChange={handleChange} placeholder="account@gmail.com" className={monoInputCls} />
              </div>

              {renderSecretInput('provider_password', 'Provider Password')}
              {renderSecretInput('provider_two_fa', 'Provider 2FA / Backup Code', 'Secret or recovery code')}

              <div className="space-y-1.5">
                <label className={labelCls}>Billing Email</label>
                <input type="email" name="billing_email" value={formData.billing_email} onChange={handleChange} placeholder="billing@example.com" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Purchase Date</label>
                <input type="date" name="purchase_date" value={formData.purchase_date} onChange={handleChange} className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Expiry / Next Due Date</label>
                <input type="date" name="expiry_date" value={formData.expiry_date} onChange={handleChange} className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Price & Currency</label>
                <div className="flex gap-2">
                  <input type="text" name="renewal_price" value={formData.renewal_price} onChange={handleChange} placeholder="6.99" className={monoInputCls} />
                  <select name="currency" value={formData.currency} onChange={handleChange} className={`${inputCls} w-24 shrink-0`}>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="BDT">BDT</option>
                    <option value="GBP">GBP</option>
                    <option value="INR">INR</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Billing Cycle</label>
                <select name="billing_cycle" value={formData.billing_cycle} onChange={handleChange} className={inputCls}>
                  <option value="Monthly">Monthly</option>
                  <option value="Quarterly">Quarterly</option>
                  <option value="Semi-Annual">Semi-Annual</option>
                  <option value="Yearly">Yearly</option>
                  <option value="Biennial">2 Years</option>
                  <option value="One-Time">One-Time</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Payment Method</label>
                <input type="text" name="payment_method" value={formData.payment_method} onChange={handleChange} placeholder="Visa *4242, PayPal..." className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Invoice / Order ID</label>
                <input type="text" name="invoice_id" value={formData.invoice_id} onChange={handleChange} placeholder="INV-2026-101" className={monoInputCls} />
              </div>
            </div>
          </section>

          {/* 3. Network & SSH Access */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <Terminal className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">Network, SSH & Remote Access</h2>
                <p className="text-[11px] text-[#71717A]">IP addresses, SSH credentials, private key, RDP, and VPN</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className={labelCls}>IPv4 Address</label>
                <input type="text" name="ip_address" value={formData.ip_address} onChange={handleChange} placeholder="123.45.67.89" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>IPv6 Address</label>
                <input type="text" name="ipv6_address" value={formData.ipv6_address} onChange={handleChange} placeholder="2001:db8::1" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Private / Internal IP</label>
                <input type="text" name="private_ip" value={formData.private_ip} onChange={handleChange} placeholder="10.0.0.5" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>SSH Port</label>
                <input type="text" name="ssh_port" value={formData.ssh_port} onChange={handleChange} placeholder="22" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>SSH Username</label>
                <input type="text" name="ssh_user" value={formData.ssh_user} onChange={handleChange} placeholder="root / ubuntu" className={monoInputCls} />
              </div>

              {renderSecretInput('ssh_password', 'SSH Password')}
              {renderSecretInput('root_password', 'Root Password')}

              <div className="space-y-1.5 sm:col-span-2">
                <label className={labelCls}>RDP / VNC Details</label>
                <input type="text" name="rdp_details" value={formData.rdp_details} onChange={handleChange} placeholder="Port, user, or console details" className={monoInputCls} />
              </div>

              <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                <label className={labelCls}>SSH Private Key / PEM (optional)</label>
                <textarea
                  name="ssh_key"
                  rows={3}
                  value={formData.ssh_key}
                  onChange={handleChange}
                  placeholder="-----BEGIN OPENSSH PRIVATE KEY-----"
                  className={`${monoInputCls} py-2.5 resize-y`}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                <label className={labelCls}>VPN / WireGuard Details</label>
                <textarea
                  name="vpn_details"
                  rows={2}
                  value={formData.vpn_details}
                  onChange={handleChange}
                  placeholder="WireGuard peer config, Tailscale node name, or VPN gateway"
                  className={`${monoInputCls} py-2.5 resize-y`}
                />
              </div>
            </div>
          </section>

          {/* 4. Control Panel & FTP */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <LayoutGrid className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">Control Panel & FTP</h2>
                <p className="text-[11px] text-[#71717A]">cPanel, CyberPanel, aaPanel, CloudPanel, Coolify, and SFTP/FTP login</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className={labelCls}>Panel Type</label>
                <input type="text" name="panel_type" list="panel-options" value={formData.panel_type} onChange={handleChange} placeholder="CyberPanel / cPanel" className={inputCls} />
                <datalist id="panel-options">
                  {PANEL_SUGGESTIONS.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                <label className={labelCls}>Panel URL</label>
                <input type="text" name="panel_url" value={formData.panel_url} onChange={handleChange} placeholder="https://ip:8090" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Panel Username</label>
                <input type="text" name="panel_username" value={formData.panel_username} onChange={handleChange} placeholder="admin" className={monoInputCls} />
              </div>

              {renderSecretInput('panel_password', 'Panel Password')}

              <div className="space-y-1.5">
                <label className={labelCls}>FTP / SFTP Host</label>
                <input type="text" name="ftp_host" value={formData.ftp_host} onChange={handleChange} placeholder="ftp.example.com" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>FTP Port</label>
                <input type="text" name="ftp_port" value={formData.ftp_port} onChange={handleChange} placeholder="21 or 22" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>FTP Username</label>
                <input type="text" name="ftp_user" value={formData.ftp_user} onChange={handleChange} placeholder="ftpuser" className={monoInputCls} />
              </div>

              {renderSecretInput('ftp_password', 'FTP Password')}
            </div>
          </section>

          {/* 5. Database Credentials */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <Database className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">Database Access</h2>
                <p className="text-[11px] text-[#71717A]">Optional database server credentials hosted on this machine</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className={labelCls}>DB Engine</label>
                <input type="text" name="db_type" list="db-options" value={formData.db_type} onChange={handleChange} placeholder="PostgreSQL / MySQL" className={inputCls} />
                <datalist id="db-options">
                  {DB_SUGGESTIONS.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>DB Host</label>
                <input type="text" name="db_host" value={formData.db_host} onChange={handleChange} placeholder="localhost" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>DB Port</label>
                <input type="text" name="db_port" value={formData.db_port} onChange={handleChange} placeholder="5432 / 3306" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Database Name</label>
                <input type="text" name="db_name" value={formData.db_name} onChange={handleChange} placeholder="app_prod" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>DB Username</label>
                <input type="text" name="db_user" value={formData.db_user} onChange={handleChange} placeholder="postgres / root" className={monoInputCls} />
              </div>

              {renderSecretInput('db_password', 'DB Password')}
            </div>
          </section>

          {/* 6. Specs, Stack & Notes */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <Cpu className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">Specs, Stack & Hosted Domains</h2>
                <p className="text-[11px] text-[#71717A]">Hardware specs, OS, firewall, backups, hosted sites, and notes</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className={labelCls}>OS / Version</label>
                <input type="text" name="os_version" list="os-options" value={formData.os_version} onChange={handleChange} placeholder="Ubuntu 24.04 LTS" className={inputCls} />
                <datalist id="os-options">
                  {OS_SUGGESTIONS.map((o) => (
                    <option key={o} value={o} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>CPU Cores</label>
                <input type="text" name="cpu_cores" value={formData.cpu_cores} onChange={handleChange} placeholder="4 vCPU" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>RAM</label>
                <input type="text" name="ram_gb" value={formData.ram_gb} onChange={handleChange} placeholder="8 GB" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Storage / Disk</label>
                <input type="text" name="storage_gb" value={formData.storage_gb} onChange={handleChange} placeholder="100 GB NVMe" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Bandwidth</label>
                <input type="text" name="bandwidth" value={formData.bandwidth} onChange={handleChange} placeholder="32 TB / Unmetered" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Web Server</label>
                <input type="text" name="web_server" value={formData.web_server} onChange={handleChange} placeholder="Nginx / OpenLiteSpeed" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Backup Schedule</label>
                <input type="text" name="backup_schedule" value={formData.backup_schedule} onChange={handleChange} placeholder="Daily at 3 AM -> S3" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Monitoring URL</label>
                <input type="text" name="monitoring_url" value={formData.monitoring_url} onChange={handleChange} placeholder="https://status.example.com" className={monoInputCls} />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className={labelCls}>Firewall / Open Ports</label>
                <textarea name="firewall_rules" rows={2} value={formData.firewall_rules} onChange={handleChange} placeholder="22, 80, 443, 8090 (UFW enabled)" className={`${monoInputCls} py-2.5 resize-y`} />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className={labelCls}>API Token (Provider / Panel)</label>
                <div className="relative">
                  <input
                    type={revealedSecrets.api_token ? 'text' : 'password'}
                    name="api_token"
                    value={formData.api_token}
                    onChange={handleChange}
                    placeholder="Optional automation token"
                    className={`${monoInputCls} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => toggleSecret('api_token')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#111111]"
                  >
                    {revealedSecrets.api_token ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
                <label className={labelCls}>Hosted Domains & Apps</label>
                <textarea name="hosted_domains" rows={2} value={formData.hosted_domains} onChange={handleChange} placeholder="example.com, api.example.com, client-site.org..." className={`${monoInputCls} py-2.5 resize-y`} />
              </div>

              <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
                <label className={labelCls}>Notes & Maintenance Log</label>
                <textarea name="note" rows={3} value={formData.note} onChange={handleChange} placeholder="Docker paths, cron jobs, special commands, recovery instructions..." className={`${inputCls} py-2.5 resize-y`} />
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
              {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Server className="w-4 h-4" />}
              <span>{submitting ? 'Saving Server...' : 'Save Server Record'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          {/* Summary KPI strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl p-4 surface-card">
              <p className="text-[11px] font-medium text-[#71717A]">Total Servers</p>
              <p className="text-2xl font-bold font-display text-[#111111] tabular-nums mt-1">{items.length}</p>
            </div>
            <div className="bg-white rounded-2xl p-4 surface-card">
              <p className="text-[11px] font-medium text-[#71717A]">Running</p>
              <p className="text-2xl font-bold font-display text-[#16A34A] tabular-nums mt-1">
                {items.filter((s) => (s.server_state || 'Running') === 'Running').length}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-4 surface-card">
              <p className="text-[11px] font-medium text-[#71717A]">Due Soon / Expired</p>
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
                placeholder="Search server name, IP, provider, OS, hosted domain, owner..."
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
              Loading servers...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-white rounded-3xl p-14 text-center space-y-3 surface-card">
              <Server className="w-8 h-8 text-[#D4D4D8] mx-auto" />
              <p className="font-semibold text-base text-[#111111]">No server records found</p>
              <p className="text-xs text-[#6B7280] max-w-sm mx-auto">
                Add your VPS, dedicated, or shared hosting servers with SSH, panel, database, billing, and owner account info.
              </p>
              <button
                onClick={() => setActiveView('form')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Server</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredItems.map((item) => {
                const isComplete = item.status === 'Complete';
                const expiry = getExpiryMeta(item.expiry_date);
                const ownerLabel = item.linked_account || item.linked_account_email || '';
                const sshCmd = item.ip_address
                  ? `ssh ${item.ssh_user || 'root'}@${item.ip_address}${item.ssh_port && item.ssh_port !== '22' ? ` -p ${item.ssh_port}` : ''}`
                  : '';
                const specs = [item.cpu_cores, item.ram_gb, item.storage_gb].filter(Boolean).join(' · ');

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-3xl p-5 surface-card flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-all duration-150"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[#6B7280] truncate">
                          {item.provider || item.server_type || 'Server'}
                          {item.server_state ? ` · ${item.server_state}` : ''}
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
                            navigate(`/vault/servers/${item.id}`, { state: { account: item, category: 'servers' } })
                          }
                          className="text-left font-bold text-base font-display text-[#111111] hover:text-[#4F46E5] break-words transition-colors"
                        >
                          {item.name}
                        </button>
                        {(item.region_location || specs) && (
                          <p className="text-xs text-[#6B7280] truncate mt-0.5">
                            {[item.region_location, specs].filter(Boolean).join(' · ')}
                          </p>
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

                      {sshCmd && (
                        <div className="flex items-center justify-between gap-2 bg-[#18181B] text-white rounded-xl px-3 py-2">
                          <span className="font-mono text-[11px] truncate">{sshCmd}</span>
                          <button
                            onClick={() => handleCopy(sshCmd, `ssh-${item.id}`)}
                            className="p-1 text-white/70 hover:text-white shrink-0"
                            title="Copy SSH command"
                          >
                            {copiedId === `ssh-${item.id}` ? (
                              <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      )}

                      <div className="space-y-1.5 text-xs divide-y divide-black/[0.05]">
                        {item.panel_type && (
                          <div className="flex items-center justify-between pt-1.5 gap-2">
                            <span className="text-[#9CA3AF]">Panel</span>
                            <span className="font-medium text-[#111111] truncate">{item.panel_type}</span>
                          </div>
                        )}
                        {item.os_version && (
                          <div className="flex items-center justify-between pt-1.5 gap-2">
                            <span className="text-[#9CA3AF]">OS</span>
                            <span className="font-medium text-[#111111] truncate">{item.os_version}</span>
                          </div>
                        )}
                        {expiry && (
                          <div className="flex items-center justify-between pt-1.5 gap-2">
                            <span className="text-[#9CA3AF] inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" /> Due
                            </span>
                            <span className={cn('font-semibold tabular-nums', expiry.tone)}>
                              {expiry.formatted} ({expiry.label})
                            </span>
                          </div>
                        )}
                        {item.renewal_price && (
                          <div className="flex items-center justify-between pt-1.5 gap-2">
                            <span className="text-[#9CA3AF]">Billing</span>
                            <span className="font-medium text-[#111111] tabular-nums">
                              {item.renewal_price} {item.currency || 'USD'} / {item.billing_cycle || 'mo'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-black/[0.05] flex items-center justify-between gap-2">
                      <button
                        onClick={() =>
                          navigate(`/vault/servers/${item.id}`, { state: { account: item, category: 'servers' } })
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#111111] hover:text-[#52525B]"
                      >
                        <span>View details</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() =>
                            setQrModalItem({
                              title: `Server: ${item.name}`,
                              subtitle: `Owner: ${ownerLabel || item.provider || 'Server Record'}`,
                              data: item,
                              value: sshCmd || item.ip_address || item.name,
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
          type="servers"
          onClose={() => setEditingItem(null)}
          onSave={(updatedData: any) => {
            const updated = items.map((s) => (s.id === editingItem.id ? { ...s, ...updatedData } : s));
            setItems(updated);
            localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
            setEditingItem(null);
            showToast('Server updated.');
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
