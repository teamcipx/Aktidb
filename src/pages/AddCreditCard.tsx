import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Edit2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MapPin,
  Plus,
  QrCode,
  RefreshCw,
  Search as SearchIcon,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';
import { logActivity } from '../lib/logger';
import LinkedAccountField from '../components/LinkedAccountField';
import EditRecordModal from '../components/EditRecordModal';
import QRCodeModal from '../components/QRCodeModal';

export interface CreditCardRecord {
  id?: string;
  name: string;
  card_brand: string;
  card_type: string;
  card_state: string;
  bank_provider: string;
  card_holder_name: string;
  card_number: string;
  expiry_mm_yy: string;
  cvv: string;
  card_pin: string;
  currency: string;
  dual_currency: string;
  card_limit: string;
  current_balance: string;
  purpose: string;
  linked_account: string;
  linked_account_type: string;
  linked_account_email: string;
  linked_phone: string;
  linked_services: string;
  nid_owner_name: string;
  provider_url: string;
  provider_email: string;
  provider_username: string;
  provider_password: string;
  provider_app_pin: string;
  transaction_password: string;
  provider_two_fa: string;
  security_question: string;
  security_answer: string;
  support_phone: string;
  support_email: string;
  billing_name: string;
  billing_address: string;
  billing_city: string;
  billing_country: string;
  billing_zip: string;
  statement_date: string;
  due_date: string;
  issue_date: string;
  annual_fee: string;
  bank_account_number: string;
  routing_swift: string;
  creation_date: string;
  update_date: string;
  status: string;
  note: string;
  created_at?: string;
}

const INITIAL_FORM: CreditCardRecord = {
  name: '',
  card_brand: 'Visa',
  card_type: 'Virtual',
  card_state: 'Active',
  bank_provider: '',
  card_holder_name: '',
  card_number: '',
  expiry_mm_yy: '',
  cvv: '',
  card_pin: '',
  currency: 'USD',
  dual_currency: 'No',
  card_limit: '',
  current_balance: '',
  purpose: '',
  linked_account: '',
  linked_account_type: 'Gmail',
  linked_account_email: '',
  linked_phone: '',
  linked_services: '',
  nid_owner_name: '',
  provider_url: '',
  provider_email: '',
  provider_username: '',
  provider_password: '',
  provider_app_pin: '',
  transaction_password: '',
  provider_two_fa: '',
  security_question: '',
  security_answer: '',
  support_phone: '',
  support_email: '',
  billing_name: '',
  billing_address: '',
  billing_city: '',
  billing_country: 'Bangladesh',
  billing_zip: '',
  statement_date: '',
  due_date: '',
  issue_date: '',
  annual_fee: '',
  bank_account_number: '',
  routing_swift: '',
  creation_date: new Date().toISOString().split('T')[0],
  update_date: '',
  status: 'Uncompleted',
  note: '',
};

const BRANDS = ['Visa', 'Mastercard', 'Amex', 'Discover', 'UnionPay', 'JCB', 'Other'];
const CARD_TYPES = ['Virtual', 'Credit', 'Debit', 'Prepaid', 'Corporate'];
const PROVIDER_SUGGESTIONS = [
  'RedotPay',
  'Payoneer',
  'Wise',
  'City Bank',
  'EBL (Eastern Bank)',
  'BRAC Bank',
  'DBBL (Dutch-Bangla)',
  'Islami Bank',
  'Standard Chartered',
  'Revolut',
  'Bybit Card',
  'Kast',
  'Grey',
  'Pyypl',
];

const CACHE_KEY = 'zxhub_cache_credit_cards';

const inputCls =
  'w-full min-h-[42px] bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl px-3.5 py-2 text-xs text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#18181B]/10 transition-all';
const monoInputCls = `${inputCls} font-mono`;
const labelCls = 'text-xs font-semibold text-[#3F3F46] block';

function formatCardNumber(raw?: string) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/(.{4})/g, '$1 ').trim();
}

function maskCardNumber(raw?: string) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '•••• •••• •••• ••••';
  if (digits.length <= 4) return digits;
  const last4 = digits.slice(-4);
  return `•••• •••• •••• ${last4}`;
}

function formatExpiryInput(val: string) {
  const digits = val.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export default function AddCreditCard() {
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState<'list' | 'form'>('list');
  const [items, setItems] = useState<CreditCardRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [usingLocalOnly, setUsingLocalOnly] = useState(false);

  const [formData, setFormData] = useState<CreditCardRecord>(INITIAL_FORM);
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});
  const [revealedCardIds, setRevealedCardIds] = useState<Record<string, boolean>>({});
  const [revealedLoginIds, setRevealedLoginIds] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [accountFilter, setAccountFilter] = useState('ALL');
  const [providerFilter, setProviderFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Uncompleted' | 'Complete'>('ALL');
  const [editingItem, setEditingItem] = useState<CreditCardRecord | null>(null);
  const [qrModalItem, setQrModalItem] = useState<any | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const fetchItems = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('credit_cards')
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
    const { name, value } = e.target;
    if (name === 'card_number') {
      setFormData((prev) => ({ ...prev, card_number: formatCardNumber(value) }));
      return;
    }
    if (name === 'expiry_mm_yy') {
      setFormData((prev) => ({ ...prev, expiry_mm_yy: formatExpiryInput(value) }));
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const toggleSecret = (field: string) => {
    setRevealedSecrets((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleCopy = (val: string, key: string) => {
    navigator.clipboard.writeText(val);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const cleanPayload = (raw: CreditCardRecord) => {
    const out: Record<string, any> = { ...raw };
    ['issue_date', 'creation_date', 'update_date'].forEach((k) => {
      if (!out[k]) out[k] = null;
    });
    if (out.provider_url && !String(out.provider_url).startsWith('http')) {
      out.provider_url = `https://${String(out.provider_url).trim()}`;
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
      const { data, error } = await supabase.from('credit_cards').insert([payload]).select();
      if (error) {
        const localItem: CreditCardRecord = {
          ...(payload as CreditCardRecord),
          id: `local-${Date.now()}`,
        };
        const updated = [localItem, ...items];
        setItems(updated);
        localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
        setUsingLocalOnly(true);
        showToast('Card saved locally (run SQL schema for cloud sync).');
      } else if (data && data[0]) {
        const updated = [data[0], ...items];
        setItems(updated);
        localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
        showToast(`Card "${formData.name}" saved.`);
      }

      logActivity(
        'CREATE',
        'CREDIT_CARDS',
        `Added card "${formData.name}"`,
        `Provider: ${formData.bank_provider || 'N/A'} | Account: ${formData.linked_account || formData.linked_account_email || 'N/A'}`
      );

      setFormData({
        ...INITIAL_FORM,
        creation_date: new Date().toISOString().split('T')[0],
      });
      setActiveView('list');
    } catch (err) {
      console.error('Error saving credit card:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: CreditCardRecord) => {
    if (!item.id) return;
    if (!confirm(`Delete card "${item.name}"?`)) return;
    try {
      if (!String(item.id).startsWith('local-')) {
        await supabase.from('credit_cards').delete().eq('id', item.id);
      }
      const updated = items.filter((c) => c.id !== item.id);
      setItems(updated);
      localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
      logActivity('DELETE', 'CREDIT_CARDS', `Deleted card "${item.name}"`, `ID: ${item.id}`);
      showToast(`Deleted "${item.name}".`);
    } catch (err) {
      console.error('Delete card error:', err);
    }
  };

  const handleToggleStatus = async (item: CreditCardRecord) => {
    const newStatus = item.status === 'Complete' ? 'Uncompleted' : 'Complete';
    try {
      if (item.id && !String(item.id).startsWith('local-')) {
        await supabase.from('credit_cards').update({ status: newStatus }).eq('id', item.id);
      }
      const updated = items.map((c) => (c.id === item.id ? { ...c, status: newStatus } : c));
      setItems(updated);
      localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.error(err);
    }
  };

  const uniqueAccounts = useMemo(() => {
    const set = new Set<string>();
    items.forEach((c) => {
      const label = c.linked_account || c.linked_account_email;
      if (label) set.add(label);
    });
    return Array.from(set).sort();
  }, [items]);

  const uniqueProviders = useMemo(() => {
    const set = new Set<string>();
    items.forEach((c) => {
      if (c.bank_provider?.trim()) set.add(c.bank_provider.trim());
    });
    return Array.from(set).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    return items.filter((c) => {
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'Complete' && c.status !== 'Complete') return false;
        if (statusFilter === 'Uncompleted' && c.status === 'Complete') return false;
      }
      if (accountFilter !== 'ALL') {
        const label = c.linked_account || c.linked_account_email || '';
        if (label !== accountFilter) return false;
      }
      if (providerFilter !== 'ALL' && (c.bank_provider?.trim() || '') !== providerFilter) return false;
      if (!q) return true;
      return Object.values(c).some(
        (v) => v !== null && v !== undefined && String(v).toLowerCase().includes(q)
      );
    });
  }, [items, searchTerm, accountFilter, providerFilter, statusFilter]);

  const renderSecretInput = (name: keyof CreditCardRecord, label: string, placeholder = '••••••••') => (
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
          <p className="text-xs font-medium text-[#6B7280]">Cards, Linked Accounts & Provider Logins</p>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111111] font-display mt-0.5">
            Credit Cards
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
              <span>Add Card</span>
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
          Saved locally on this device right now. Run the updated <code className="font-mono font-semibold">credit_cards</code> table in <code className="font-mono font-semibold">supabase_schema.sql</code> to sync with Supabase cloud.
        </div>
      )}

      {activeView === 'form' ? (
        <form onSubmit={handleSubmit} className="space-y-5 max-w-5xl">
          {/* 1. Card Details */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <CreditCard className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">Card Details</h2>
                <p className="text-[11px] text-[#71717A]">Card number, holder name, expiry, CVV, PIN, limits, and provider</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className={labelCls}>Card Label / Name *</label>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. RedotPay Virtual Visa"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Bank / Card Provider</label>
                <input
                  type="text"
                  name="bank_provider"
                  list="card-provider-options"
                  value={formData.bank_provider}
                  onChange={handleChange}
                  placeholder="RedotPay / City Bank / Wise"
                  className={inputCls}
                />
                <datalist id="card-provider-options">
                  {PROVIDER_SUGGESTIONS.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Card Holder Name</label>
                <input
                  type="text"
                  name="card_holder_name"
                  value={formData.card_holder_name}
                  onChange={handleChange}
                  placeholder="NAME ON CARD"
                  className={`${inputCls} uppercase`}
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                <label className={labelCls}>Card Number</label>
                <div className="relative">
                  <input
                    type={revealedSecrets.card_number ? 'text' : 'password'}
                    name="card_number"
                    value={formData.card_number}
                    onChange={handleChange}
                    placeholder="4532 •••• •••• 1234"
                    inputMode="numeric"
                    className={`${monoInputCls} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => toggleSecret('card_number')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#111111]"
                  >
                    {revealedSecrets.card_number ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Expiry (MM/YY)</label>
                <input
                  type="text"
                  name="expiry_mm_yy"
                  value={formData.expiry_mm_yy}
                  onChange={handleChange}
                  placeholder="08/29"
                  maxLength={5}
                  className={monoInputCls}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {renderSecretInput('cvv', 'CVV / CVC', '123')}
                {renderSecretInput('card_pin', 'Card PIN', '1234')}
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Card Brand</label>
                <select name="card_brand" value={formData.card_brand} onChange={handleChange} className={inputCls}>
                  {BRANDS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Card Type</label>
                <select name="card_type" value={formData.card_type} onChange={handleChange} className={inputCls}>
                  {CARD_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Card State</label>
                <select name="card_state" value={formData.card_state} onChange={handleChange} className={inputCls}>
                  <option value="Active">Active</option>
                  <option value="Frozen">Frozen</option>
                  <option value="Expired">Expired</option>
                  <option value="Blocked">Blocked</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Currency</label>
                <select name="currency" value={formData.currency} onChange={handleChange} className={inputCls}>
                  <option value="USD">USD</option>
                  <option value="BDT">BDT</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="USDT">USDT</option>
                  <option value="Multi-Currency">Multi-Currency</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Dual Currency / International</label>
                <select name="dual_currency" value={formData.dual_currency} onChange={handleChange} className={inputCls}>
                  <option value="No">No (Local only)</option>
                  <option value="Yes">Yes (International Enabled)</option>
                  <option value="USD Endorsed">USD Endorsed (Passport)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Record Status</label>
                <select name="status" value={formData.status} onChange={handleChange} className={inputCls}>
                  <option value="Uncompleted">Pending</option>
                  <option value="Complete">Complete</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Credit / Spending Limit</label>
                <input type="text" name="card_limit" value={formData.card_limit} onChange={handleChange} placeholder="$5,000 / day or month" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Current / Available Balance</label>
                <input type="text" name="current_balance" value={formData.current_balance} onChange={handleChange} placeholder="Optional" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Purpose / Usage</label>
                <input type="text" name="purpose" value={formData.purpose} onChange={handleChange} placeholder="Domains, Servers, Ads, Personal..." className={inputCls} />
              </div>
            </div>
          </section>

          {/* 2. Linked Account ("Kun account") */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <UserCheck className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">
                  Linked Account & Used Services (Kun account)
                </h2>
                <p className="text-[11px] text-[#71717A]">
                  Pick the exact vault account that owns this card, plus OTP phone, NID owner, and linked subscriptions
                </p>
              </div>
            </div>

            <LinkedAccountField
              linkedAccount={formData.linked_account}
              linkedAccountType={formData.linked_account_type}
              linkedAccountEmail={formData.linked_account_email}
              onChange={(updates) => setFormData((prev) => ({ ...prev, ...updates }))}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-3 border-t border-black/[0.06]">
              <div className="space-y-1.5">
                <label className={labelCls}>OTP / Alert Phone Number</label>
                <input type="text" name="linked_phone" value={formData.linked_phone} onChange={handleChange} placeholder="017XXXXXXXX" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>KYC / NID Holder Name</label>
                <input type="text" name="nid_owner_name" value={formData.nid_owner_name} onChange={handleChange} placeholder="Whose NID/Passport opened it" className={inputCls} />
              </div>

              <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                <label className={labelCls}>Linked Services / Subscriptions</label>
                <input type="text" name="linked_services" value={formData.linked_services} onChange={handleChange} placeholder="Namecheap, Contabo, Meta Ads..." className={inputCls} />
              </div>
            </div>
          </section>

          {/* 3. Provider / Bank Login Data */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <Lock className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">
                  Provider / Bank App Login Data
                </h2>
                <p className="text-[11px] text-[#71717A]">
                  Web portal URL, login email/user ID, password, app PIN, 3DS/transaction password, 2FA, and support info
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                <label className={labelCls}>Provider Portal / Login URL</label>
                <input type="text" name="provider_url" value={formData.provider_url} onChange={handleChange} placeholder="https://app.redotpay.com" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Login Email</label>
                <input type="email" name="provider_email" value={formData.provider_email} onChange={handleChange} placeholder="owner@gmail.com" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Username / Customer ID</label>
                <input type="text" name="provider_username" value={formData.provider_username} onChange={handleChange} placeholder="User ID or account login" className={monoInputCls} />
              </div>

              {renderSecretInput('provider_password', 'Login Password')}
              {renderSecretInput('provider_app_pin', 'App Login PIN / MPIN', '4-6 digit PIN')}
              {renderSecretInput('transaction_password', 'Transaction / t-PIN Password')}
              {renderSecretInput('provider_two_fa', '2FA Secret / Backup Code')}

              <div className="space-y-1.5">
                <label className={labelCls}>Security Question</label>
                <input type="text" name="security_question" value={formData.security_question} onChange={handleChange} placeholder="Optional" className={inputCls} />
              </div>

              {renderSecretInput('security_answer', 'Security Answer')}

              <div className="space-y-1.5">
                <label className={labelCls}>Support Helpline Phone</label>
                <input type="text" name="support_phone" value={formData.support_phone} onChange={handleChange} placeholder="16234 / +1..." className={monoInputCls} />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className={labelCls}>Support Email</label>
                <input type="email" name="support_email" value={formData.support_email} onChange={handleChange} placeholder="support@provider.com" className={monoInputCls} />
              </div>
            </div>
          </section>

          {/* 4. Billing Address, Bank Account & Notes */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <MapPin className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">
                  Billing Address, Bank Info & Notes
                </h2>
                <p className="text-[11px] text-[#71717A]">AVS billing address, underlying bank account, statement dates, and notes</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className={labelCls}>Billing Name</label>
                <input type="text" name="billing_name" value={formData.billing_name} onChange={handleChange} placeholder="Full name" className={inputCls} />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className={labelCls}>Billing Street Address</label>
                <input type="text" name="billing_address" value={formData.billing_address} onChange={handleChange} placeholder="House / Road / Area" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>City</label>
                <input type="text" name="billing_city" value={formData.billing_city} onChange={handleChange} placeholder="Dhaka" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Country</label>
                <input type="text" name="billing_country" value={formData.billing_country} onChange={handleChange} placeholder="Bangladesh" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>ZIP / Postal Code</label>
                <input type="text" name="billing_zip" value={formData.billing_zip} onChange={handleChange} placeholder="1212" className={monoInputCls} />
              </div>

              {renderSecretInput('bank_account_number', 'Bank Account / IBAN / Wallet ID', 'Optional')}

              <div className="space-y-1.5">
                <label className={labelCls}>Routing / SWIFT / BIC</label>
                <input type="text" name="routing_swift" value={formData.routing_swift} onChange={handleChange} placeholder="Optional" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Issue Date</label>
                <input type="date" name="issue_date" value={formData.issue_date} onChange={handleChange} className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Statement Date</label>
                <input type="text" name="statement_date" value={formData.statement_date} onChange={handleChange} placeholder="e.g. 5th of every month" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Bill Due Date</label>
                <input type="text" name="due_date" value={formData.due_date} onChange={handleChange} placeholder="e.g. 20th of every month" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Annual / Monthly Fee</label>
                <input type="text" name="annual_fee" value={formData.annual_fee} onChange={handleChange} placeholder="e.g. Free / $10 one-time" className={inputCls} />
              </div>

              <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                <label className={labelCls}>Notes & Reminders</label>
                <textarea
                  name="note"
                  rows={3}
                  value={formData.note}
                  onChange={handleChange}
                  placeholder="Card renewal rules, endorsement expiry, recovery notes, special instructions..."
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
              <span>{submitting ? 'Saving Card...' : 'Save Card Record'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          {/* KPI strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl p-4 surface-card">
              <p className="text-[11px] font-medium text-[#71717A]">Total Cards</p>
              <p className="text-2xl font-bold font-display text-[#111111] tabular-nums mt-1">{items.length}</p>
            </div>
            <div className="bg-white rounded-2xl p-4 surface-card">
              <p className="text-[11px] font-medium text-[#71717A]">Active</p>
              <p className="text-2xl font-bold font-display text-[#16A34A] tabular-nums mt-1">
                {items.filter((c) => (c.card_state || 'Active') === 'Active').length}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-4 surface-card">
              <p className="text-[11px] font-medium text-[#71717A]">Providers</p>
              <p className="text-2xl font-bold font-display text-[#111111] tabular-nums mt-1">{uniqueProviders.length}</p>
            </div>
            <div className="bg-white rounded-2xl p-4 surface-card">
              <p className="text-[11px] font-medium text-[#71717A]">Linked Accounts</p>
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
                placeholder="Search card name, bank, last 4 digits, owner account, login email..."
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
              className="min-h-[40px] bg-[#F5F5F7] rounded-xl px-3 py-2 text-xs font-medium text-[#111111] focus:outline-none md:max-w-[200px]"
            >
              <option value="ALL">All Accounts ({uniqueAccounts.length})</option>
              {uniqueAccounts.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>

            <select
              value={providerFilter}
              onChange={(e) => setProviderFilter(e.target.value)}
              className="min-h-[40px] bg-[#F5F5F7] rounded-xl px-3 py-2 text-xs font-medium text-[#111111] focus:outline-none md:max-w-[180px]"
            >
              <option value="ALL">All Providers</option>
              {uniqueProviders.map((p) => (
                <option key={p} value={p}>{p}</option>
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
              Loading credit cards...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-white rounded-3xl p-14 text-center space-y-3 surface-card">
              <CreditCard className="w-8 h-8 text-[#D4D4D8] mx-auto" />
              <p className="font-semibold text-base text-[#111111]">No credit card records found</p>
              <p className="text-xs text-[#6B7280] max-w-sm mx-auto">
                Save card details, CVV/PIN, the exact account each card belongs to, and its provider login credentials in one secure place.
              </p>
              <button
                onClick={() => setActiveView('form')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Card</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredItems.map((item) => {
                const keyId = String(item.id);
                const isCardShown = Boolean(revealedCardIds[keyId]);
                const isLoginShown = Boolean(revealedLoginIds[keyId]);
                const isComplete = item.status === 'Complete';
                const ownerLabel = item.linked_account || item.linked_account_email || '';
                const loginId = item.provider_email || item.provider_username || '';

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-3xl p-4 surface-card flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-all duration-150"
                  >
                    <div className="space-y-3.5">
                      {/* Minimalist Obsidian Card Face */}
                      <div className="bg-[#18181B] text-white rounded-2xl p-4 space-y-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-[10px] font-semibold text-white/55 uppercase tracking-wider truncate">
                              {item.bank_provider || 'Card'} · {item.card_type || 'Card'}
                            </p>
                            <button
                              onClick={() =>
                                navigate(`/vault/credit_cards/${item.id}`, {
                                  state: { account: item, category: 'credit_cards' },
                                })
                              }
                              className="text-left font-bold text-sm font-display text-white hover:underline truncate block mt-0.5"
                            >
                              {item.name}
                            </button>
                          </div>
                          <span className="text-[11px] font-bold tracking-wider uppercase text-white/90 shrink-0">
                            {item.card_brand || 'CARD'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <p className="font-mono text-[15px] tracking-widest text-white truncate">
                            {isCardShown
                              ? formatCardNumber(item.card_number) || 'Not set'
                              : maskCardNumber(item.card_number)}
                          </p>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() =>
                                setRevealedCardIds((p) => ({ ...p, [keyId]: !p[keyId] }))
                              }
                              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                              title={isCardShown ? 'Hide card secrets' : 'Reveal card number & CVV'}
                            >
                              {isCardShown ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                            {item.card_number && (
                              <button
                                onClick={() =>
                                  handleCopy(item.card_number.replace(/\s+/g, ''), `num-${keyId}`)
                                }
                                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
                                title="Copy card number"
                              >
                                {copiedId === `num-${keyId}` ? (
                                  <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex items-end justify-between gap-3 pt-1 border-t border-white/10 text-[11px]">
                          <div className="min-w-0">
                            <p className="text-[9px] uppercase tracking-wider text-white/50">Holder</p>
                            <p className="font-medium text-white truncate uppercase">
                              {item.card_holder_name || '—'}
                            </p>
                          </div>
                          <div className="flex items-center gap-4 shrink-0 tabular-nums">
                            <div>
                              <p className="text-[9px] uppercase tracking-wider text-white/50">Exp</p>
                              <p className="font-mono text-white">{item.expiry_mm_yy || '—'}</p>
                            </div>
                            <div>
                              <p className="text-[9px] uppercase tracking-wider text-white/50">CVV</p>
                              <p className="font-mono text-white">
                                {isCardShown ? item.cvv || '—' : '•••'}
                              </p>
                            </div>
                            {item.card_pin && (
                              <div>
                                <p className="text-[9px] uppercase tracking-wider text-white/50">PIN</p>
                                <p className="font-mono text-white">
                                  {isCardShown ? item.card_pin : '••••'}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Linked Account Highlight */}
                      <div className="bg-[#F5F5F7] rounded-2xl px-3.5 py-2.5 flex items-start gap-2.5">
                        <UserCheck className="w-3.5 h-3.5 text-[#52525B] shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-semibold text-[#71717A] uppercase tracking-wider">
                            Kept under · {item.linked_account_type || 'Account'}
                          </p>
                          <p className="text-xs font-semibold text-[#111111] truncate">
                            {ownerLabel || 'Not specified'}
                          </p>
                          {item.linked_account &&
                            item.linked_account_email &&
                            item.linked_account !== item.linked_account_email && (
                              <p className="text-[11px] font-mono text-[#52525B] truncate">
                                {item.linked_account_email}
                              </p>
                            )}
                        </div>
                        <button
                          onClick={() => handleToggleStatus(item)}
                          className={cn(
                            'inline-flex items-center gap-1 text-[10px] font-semibold shrink-0',
                            isComplete ? 'text-[#16A34A]' : 'text-[#D97706]'
                          )}
                        >
                          {isComplete ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                          <span>{isComplete ? 'Done' : 'Pending'}</span>
                        </button>
                      </div>

                      {/* Provider Login Data */}
                      {(loginId || item.provider_password || item.provider_app_pin || item.provider_url) && (
                        <div className="rounded-2xl border border-black/[0.06] p-3 space-y-2 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#111111]">
                              <Building2 className="w-3.5 h-3.5 text-[#71717A]" />
                              Provider Login
                            </span>
                            <div className="flex items-center gap-1">
                              {(item.provider_password || item.provider_app_pin) && (
                                <button
                                  onClick={() =>
                                    setRevealedLoginIds((p) => ({ ...p, [keyId]: !p[keyId] }))
                                  }
                                  className="p-1 rounded-md text-[#9CA3AF] hover:text-[#111111] hover:bg-[#F5F5F7]"
                                  title={isLoginShown ? 'Hide login secrets' : 'Show login secrets'}
                                >
                                  {isLoginShown ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                              )}
                              {item.provider_url && (
                                <a
                                  href={
                                    item.provider_url.startsWith('http')
                                      ? item.provider_url
                                      : `https://${item.provider_url}`
                                  }
                                  target="_blank"
                                  rel="noreferrer"
                                  className="p-1 rounded-md text-[#9CA3AF] hover:text-[#111111] hover:bg-[#F5F5F7]"
                                  title="Open provider portal"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                          </div>

                          {loginId && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#9CA3AF]">User</span>
                              <div className="flex items-center gap-1 min-w-0">
                                <span className="font-mono text-[11px] text-[#111111] truncate">{loginId}</span>
                                <button
                                  onClick={() => handleCopy(loginId, `login-${keyId}`)}
                                  className="p-0.5 text-[#9CA3AF] hover:text-[#111111]"
                                >
                                  {copiedId === `login-${keyId}` ? (
                                    <Check className="w-3 h-3 text-[#16A34A]" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </div>
                            </div>
                          )}

                          {item.provider_password && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#9CA3AF]">Pass</span>
                              <div className="flex items-center gap-1 min-w-0">
                                <span className="font-mono text-[11px] text-[#111111] truncate">
                                  {isLoginShown ? item.provider_password : '••••••••'}
                                </span>
                                <button
                                  onClick={() => handleCopy(item.provider_password, `pass-${keyId}`)}
                                  className="p-0.5 text-[#9CA3AF] hover:text-[#111111]"
                                >
                                  {copiedId === `pass-${keyId}` ? (
                                    <Check className="w-3 h-3 text-[#16A34A]" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </div>
                            </div>
                          )}

                          {item.provider_app_pin && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#9CA3AF]">App PIN</span>
                              <span className="font-mono text-[11px] text-[#111111]">
                                {isLoginShown ? item.provider_app_pin : '••••'}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="space-y-1.5 text-xs divide-y divide-black/[0.05]">
                        <div className="flex items-center justify-between pt-1 gap-2">
                          <span className="text-[#9CA3AF]">State</span>
                          <span className="font-medium text-[#111111]">
                            {item.card_state || 'Active'} · {item.currency || 'USD'}
                          </span>
                        </div>
                        {item.linked_phone && (
                          <div className="flex items-center justify-between pt-1.5 gap-2">
                            <span className="text-[#9CA3AF]">OTP SIM</span>
                            <span className="font-mono text-[11px] text-[#111111] truncate">{item.linked_phone}</span>
                          </div>
                        )}
                        {item.linked_services && (
                          <div className="flex items-center justify-between pt-1.5 gap-2">
                            <span className="text-[#9CA3AF] shrink-0">Services</span>
                            <span className="font-medium text-[#111111] truncate">{item.linked_services}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-black/[0.05] flex items-center justify-between gap-2">
                      <button
                        onClick={() =>
                          navigate(`/vault/credit_cards/${item.id}`, {
                            state: { account: item, category: 'credit_cards' },
                          })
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
                              title: `Card: ${item.name}`,
                              subtitle: `Owner: ${ownerLabel || item.bank_provider || 'Credit Card'}`,
                              data: item,
                              value: item.provider_url || item.name,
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
          type="credit_cards"
          onClose={() => setEditingItem(null)}
          onSave={(updatedData: any) => {
            const updated = items.map((c) => (c.id === editingItem.id ? { ...c, ...updatedData } : c));
            setItems(updated);
            localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
            setEditingItem(null);
            showToast('Card record updated.');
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
