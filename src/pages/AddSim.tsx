import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit2,
  Eye,
  EyeOff,
  IdCard,
  KeyRound,
  Plus,
  QrCode,
  RefreshCw,
  Search as SearchIcon,
  Shield,
  Smartphone,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';
import { logActivity } from '../lib/logger';
import LinkedAccountField from '../components/LinkedAccountField';
import EditRecordModal from '../components/EditRecordModal';
import QRCodeModal from '../components/QRCodeModal';

export interface SimRecord {
  id?: string;
  name: string;
  phone: string;
  operator: string;
  sim_type: string;
  sim_state: string;
  country: string;
  network_mode: string;
  purpose: string;
  device_name: string;
  sim_slot: string;
  nid_holder_name: string;
  nid_relation: string;
  nid_number: string;
  nid_dob: string;
  nid_father_name: string;
  nid_mother_name: string;
  nid_address: string;
  nid_holder_phone: string;
  registration_date: string;
  iccid_serial: string;
  imsi_number: string;
  pin_code: string;
  puk_code: string;
  puk2_code: string;
  esim_activation_code: string;
  operator_app_email: string;
  operator_app_password: string;
  mfs_accounts: string;
  bank_linked: string;
  linked_account: string;
  linked_account_type: string;
  linked_account_email: string;
  purchase_date: string;
  expiry_date: string;
  last_recharge_date: string;
  monthly_package: string;
  registration_shop: string;
  creation_date: string;
  update_date: string;
  status: string;
  note: string;
  created_at?: string;
}

const INITIAL_FORM: SimRecord = {
  name: '',
  phone: '',
  operator: 'Grameenphone',
  sim_type: 'Prepaid',
  sim_state: 'Active',
  country: 'Bangladesh',
  network_mode: '4G',
  purpose: '',
  device_name: '',
  sim_slot: 'Slot 1',
  nid_holder_name: '',
  nid_relation: 'Self',
  nid_number: '',
  nid_dob: '',
  nid_father_name: '',
  nid_mother_name: '',
  nid_address: '',
  nid_holder_phone: '',
  registration_date: '',
  iccid_serial: '',
  imsi_number: '',
  pin_code: '',
  puk_code: '',
  puk2_code: '',
  esim_activation_code: '',
  operator_app_email: '',
  operator_app_password: '',
  mfs_accounts: '',
  bank_linked: '',
  linked_account: '',
  linked_account_type: 'Gmail',
  linked_account_email: '',
  purchase_date: '',
  expiry_date: '',
  last_recharge_date: '',
  monthly_package: '',
  registration_shop: '',
  creation_date: new Date().toISOString().split('T')[0],
  update_date: '',
  status: 'Uncompleted',
  note: '',
};

const OPERATORS = ['Grameenphone', 'Robi', 'Banglalink', 'Airtel', 'Teletalk', 'Skitto', 'Other'];
const RELATIONS = ['Self', 'Father', 'Mother', 'Brother', 'Sister', 'Spouse', 'Relative', 'Friend', 'Company', 'Other'];
const CACHE_KEY = 'zxhub_cache_sim_records';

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
  if (days <= 30) return { label: `Due in ${days}d`, tone: 'text-[#D97706]', formatted: format(d, 'MMM d, yyyy') };
  return { label: `${days}d left`, tone: 'text-[#16A34A]', formatted: format(d, 'MMM d, yyyy') };
}

export default function AddSim() {
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState<'list' | 'form'>('list');
  const [items, setItems] = useState<SimRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [usingLocalOnly, setUsingLocalOnly] = useState(false);

  const [formData, setFormData] = useState<SimRecord>(INITIAL_FORM);
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [nidFilter, setNidFilter] = useState('ALL');
  const [operatorFilter, setOperatorFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Uncompleted' | 'Complete'>('ALL');
  const [editingItem, setEditingItem] = useState<SimRecord | null>(null);
  const [qrModalItem, setQrModalItem] = useState<any | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const fetchItems = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('sim_records')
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

  const cleanPayload = (raw: SimRecord) => {
    const out: Record<string, any> = { ...raw };
    ['nid_dob', 'registration_date', 'purchase_date', 'expiry_date', 'last_recharge_date', 'creation_date', 'update_date'].forEach((k) => {
      if (!out[k]) out[k] = null;
    });
    return out;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.phone.trim() && !formData.name.trim()) return;
    setSubmitting(true);

    const displayName = formData.name.trim() || `${formData.operator} ${formData.phone.trim()}`;
    const payload = {
      ...cleanPayload(formData),
      name: displayName,
      phone: formData.phone.trim(),
      created_at: new Date().toISOString(),
    };

    try {
      const { data, error } = await supabase.from('sim_records').insert([payload]).select();
      if (error) {
        const localItem: SimRecord = {
          ...(payload as SimRecord),
          id: `local-${Date.now()}`,
        };
        const updated = [localItem, ...items];
        setItems(updated);
        localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
        setUsingLocalOnly(true);
        showToast('SIM saved locally (run SQL schema for cloud sync).');
      } else if (data && data[0]) {
        const updated = [data[0], ...items];
        setItems(updated);
        localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
        showToast(`SIM "${displayName}" saved.`);
      }

      logActivity(
        'CREATE',
        'SIM_RECORDS',
        `Added SIM "${displayName}"`,
        `Number: ${formData.phone || 'N/A'} | NID: ${formData.nid_holder_name || 'N/A'}`
      );

      setFormData({
        ...INITIAL_FORM,
        creation_date: new Date().toISOString().split('T')[0],
      });
      setActiveView('list');
    } catch (err) {
      console.error('Error saving SIM:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: SimRecord) => {
    if (!item.id) return;
    if (!confirm(`Delete SIM record "${item.name || item.phone}"?`)) return;
    try {
      if (!String(item.id).startsWith('local-')) {
        await supabase.from('sim_records').delete().eq('id', item.id);
      }
      const updated = items.filter((s) => s.id !== item.id);
      setItems(updated);
      localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
      logActivity('DELETE', 'SIM_RECORDS', `Deleted SIM "${item.name || item.phone}"`, `ID: ${item.id}`);
      showToast(`Deleted "${item.name || item.phone}".`);
    } catch (err) {
      console.error('Delete SIM error:', err);
    }
  };

  const handleToggleStatus = async (item: SimRecord) => {
    const newStatus = item.status === 'Complete' ? 'Uncompleted' : 'Complete';
    try {
      if (item.id && !String(item.id).startsWith('local-')) {
        await supabase.from('sim_records').update({ status: newStatus }).eq('id', item.id);
      }
      const updated = items.map((s) => (s.id === item.id ? { ...s, status: newStatus } : s));
      setItems(updated);
      localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.error(err);
    }
  };

  const uniqueNidHolders = useMemo(() => {
    const set = new Set<string>();
    items.forEach((s) => {
      if (s.nid_holder_name?.trim()) set.add(s.nid_holder_name.trim());
    });
    return Array.from(set).sort();
  }, [items]);

  const uniqueOperators = useMemo(() => {
    const set = new Set<string>();
    items.forEach((s) => {
      if (s.operator?.trim()) set.add(s.operator.trim());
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
      if (nidFilter !== 'ALL' && (s.nid_holder_name?.trim() || '') !== nidFilter) return false;
      if (operatorFilter !== 'ALL' && (s.operator?.trim() || '') !== operatorFilter) return false;
      if (!q) return true;
      return Object.values(s).some(
        (v) => v !== null && v !== undefined && String(v).toLowerCase().includes(q)
      );
    });
  }, [items, searchTerm, nidFilter, operatorFilter, statusFilter]);

  const renderSecretInput = (name: keyof SimRecord, label: string, placeholder = '••••••') => (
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
          <p className="text-xs font-medium text-[#6B7280]">Numbers & NID Registration</p>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111111] font-display mt-0.5">
            SIM Records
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
              <span>Add SIM</span>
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
          Saved locally on this device right now. Run the updated <code className="font-mono font-semibold">sim_records</code> table in <code className="font-mono font-semibold">supabase_schema.sql</code> to sync with Supabase cloud.
        </div>
      )}

      {activeView === 'form' ? (
        <form onSubmit={handleSubmit} className="space-y-5 max-w-5xl">
          {/* 1. Core SIM Identity */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <Smartphone className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">SIM Card Identity</h2>
                <p className="text-[11px] text-[#71717A]">Phone number, operator, SIM type, and current device</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className={labelCls}>SIM Label / Name *</label>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. Main GP Personal"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Mobile Number *</label>
                <input
                  type="text"
                  name="phone"
                  required
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="017XXXXXXXX"
                  className={monoInputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Operator</label>
                <select name="operator" value={formData.operator} onChange={handleChange} className={inputCls}>
                  {OPERATORS.map((op) => (
                    <option key={op} value={op}>{op}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>SIM Type</label>
                <select name="sim_type" value={formData.sim_type} onChange={handleChange} className={inputCls}>
                  <option value="Prepaid">Prepaid</option>
                  <option value="Postpaid">Postpaid</option>
                  <option value="eSIM">eSIM</option>
                  <option value="Data SIM">Data SIM</option>
                  <option value="Corporate">Corporate</option>
                  <option value="MNP">MNP</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>SIM State</label>
                <select name="sim_state" value={formData.sim_state} onChange={handleChange} className={inputCls}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Reserved">Reserved / Drawer</option>
                  <option value="Blocked">Blocked</option>
                  <option value="Lost">Lost</option>
                  <option value="Expired">Expired</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Network / Mode</label>
                <select name="network_mode" value={formData.network_mode} onChange={handleChange} className={inputCls}>
                  <option value="4G">4G LTE</option>
                  <option value="5G">5G</option>
                  <option value="3G">3G</option>
                  <option value="eSIM">eSIM</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Current Device</label>
                <input
                  type="text"
                  name="device_name"
                  value={formData.device_name}
                  onChange={handleChange}
                  placeholder="e.g. iPhone 15 / Redmi Note"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>SIM Slot</label>
                <select name="sim_slot" value={formData.sim_slot} onChange={handleChange} className={inputCls}>
                  <option value="Slot 1">Slot 1</option>
                  <option value="Slot 2">Slot 2</option>
                  <option value="eSIM">eSIM Profile</option>
                  <option value="Spare / Drawer">Spare / Drawer</option>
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
                  placeholder="Personal calls, Bank OTP, bKash/Nagad, Gmail & Facebook 2FA recovery..."
                  className={inputCls}
                />
              </div>
            </div>
          </section>

          {/* 2. NID Registration Owner (Kar NID diye kula) */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <IdCard className="w-4 h-4 text-[#0D9488]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">
                  NID Registration Owner (Kar NID Card diye kula)
                </h2>
                <p className="text-[11px] text-[#71717A]">
                  Exact owner name, relation, NID number, DOB, and parents info for verification & SIM replacement
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className={labelCls}>NID Holder Name *</label>
                <input
                  type="text"
                  name="nid_holder_name"
                  value={formData.nid_holder_name}
                  onChange={handleChange}
                  placeholder="Full name as on NID card"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Relation with Holder</label>
                <select name="nid_relation" value={formData.nid_relation} onChange={handleChange} className={inputCls}>
                  {RELATIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              {renderSecretInput('nid_number', 'NID / Smart Card Number', '10 / 13 / 17 digit NID')}

              <div className="space-y-1.5">
                <label className={labelCls}>Date of Birth (on NID)</label>
                <input type="date" name="nid_dob" value={formData.nid_dob} onChange={handleChange} className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Holder Contact Phone</label>
                <input type="text" name="nid_holder_phone" value={formData.nid_holder_phone} onChange={handleChange} placeholder="Owner alternate number" className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Biometric Registration Date</label>
                <input type="date" name="registration_date" value={formData.registration_date} onChange={handleChange} className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Father's Name (on NID)</label>
                <input type="text" name="nid_father_name" value={formData.nid_father_name} onChange={handleChange} placeholder="Optional" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Mother's Name (on NID)</label>
                <input type="text" name="nid_mother_name" value={formData.nid_mother_name} onChange={handleChange} placeholder="Optional" className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Shop / Customer Care</label>
                <input type="text" name="registration_shop" value={formData.registration_shop} onChange={handleChange} placeholder="Where registered" className={inputCls} />
              </div>

              <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
                <label className={labelCls}>Address (on NID)</label>
                <input type="text" name="nid_address" value={formData.nid_address} onChange={handleChange} placeholder="Village / Road, Thana, District" className={inputCls} />
              </div>
            </div>
          </section>

          {/* 3. SIM Security & Technical */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <Shield className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">Security, PIN/PUK & Operator App</h2>
                <p className="text-[11px] text-[#71717A]">Serial ICCID, PIN, PUK codes, eSIM activation, and MyGP/MyRobi login</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className={labelCls}>ICCID / SIM Serial Number</label>
                <input type="text" name="iccid_serial" value={formData.iccid_serial} onChange={handleChange} placeholder="89880..." className={monoInputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>IMSI Number</label>
                <input type="text" name="imsi_number" value={formData.imsi_number} onChange={handleChange} placeholder="Optional" className={monoInputCls} />
              </div>

              {renderSecretInput('pin_code', 'SIM PIN Code', '1234')}
              {renderSecretInput('puk_code', 'PUK Code', '8-digit PUK')}
              {renderSecretInput('puk2_code', 'PUK2 Code', 'Optional')}

              <div className="space-y-1.5">
                <label className={labelCls}>Operator App Login (Email/ID)</label>
                <input type="text" name="operator_app_email" value={formData.operator_app_email} onChange={handleChange} placeholder="MyGP / MyRobi / MyBL" className={monoInputCls} />
              </div>

              {renderSecretInput('operator_app_password', 'Operator App Password')}

              <div className="space-y-1.5 sm:col-span-2">
                <label className={labelCls}>eSIM Activation Code / SM-DP+ (optional)</label>
                <input type="text" name="esim_activation_code" value={formData.esim_activation_code} onChange={handleChange} placeholder="LPA:1$..." className={monoInputCls} />
              </div>
            </div>
          </section>

          {/* 4. Linked MFS, Banks & Vault Account */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <Wallet className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">Linked MFS, Banks & Vault Account</h2>
                <p className="text-[11px] text-[#71717A]">Which bKash/Nagad/banks and vault accounts depend on this number</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className={labelCls}>MFS Accounts (bKash / Nagad / Rocket / Upay)</label>
                <input
                  type="text"
                  name="mfs_accounts"
                  value={formData.mfs_accounts}
                  onChange={handleChange}
                  placeholder="bKash (Personal), Nagad (Active)"
                  className={inputCls}
                />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Linked Bank Apps / OTP</label>
                <input
                  type="text"
                  name="bank_linked"
                  value={formData.bank_linked}
                  onChange={handleChange}
                  placeholder="City Bank, DBBL, BRAC, EBL..."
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

          {/* 5. Recharge, Validity & Notes */}
          <section className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
            <div className="flex items-center gap-2 pb-3 border-b border-black/[0.06]">
              <Calendar className="w-4 h-4 text-[#52525B]" />
              <div>
                <h2 className="text-sm font-semibold text-[#111111] font-display">Validity, Package & Notes</h2>
                <p className="text-[11px] text-[#71717A]">Keep track of recharge validity so the SIM never expires</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className={labelCls}>Purchase Date</label>
                <input type="date" name="purchase_date" value={formData.purchase_date} onChange={handleChange} className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Last Recharge Date</label>
                <input type="date" name="last_recharge_date" value={formData.last_recharge_date} onChange={handleChange} className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Validity / Expiry Date</label>
                <input type="date" name="expiry_date" value={formData.expiry_date} onChange={handleChange} className={inputCls} />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>Package / Plan</label>
                <input type="text" name="monthly_package" value={formData.monthly_package} onChange={handleChange} placeholder="e.g. 299 BDT / 30 days" className={inputCls} />
              </div>

              <div className="space-y-1.5 sm:col-span-2 lg:col-span-4">
                <label className={labelCls}>Notes & Reminders</label>
                <textarea
                  name="note"
                  rows={3}
                  value={formData.note}
                  onChange={handleChange}
                  placeholder="SIM replacement notes, special USSD codes, where the plastic card is kept..."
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
              <span>{submitting ? 'Saving SIM...' : 'Save SIM Record'}</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          {/* Summary KPI strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-white rounded-2xl p-4 surface-card">
              <p className="text-[11px] font-medium text-[#71717A]">Total SIMs</p>
              <p className="text-2xl font-bold font-display text-[#111111] tabular-nums mt-1">{items.length}</p>
            </div>
            <div className="bg-white rounded-2xl p-4 surface-card">
              <p className="text-[11px] font-medium text-[#71717A]">Active</p>
              <p className="text-2xl font-bold font-display text-[#16A34A] tabular-nums mt-1">
                {items.filter((s) => (s.sim_state || 'Active') === 'Active').length}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-4 surface-card">
              <p className="text-[11px] font-medium text-[#71717A]">NID Owners</p>
              <p className="text-2xl font-bold font-display text-[#0D9488] tabular-nums mt-1">{uniqueNidHolders.length}</p>
            </div>
            <div className="bg-white rounded-2xl p-4 surface-card">
              <p className="text-[11px] font-medium text-[#71717A]">Operators</p>
              <p className="text-2xl font-bold font-display text-[#111111] tabular-nums mt-1">{uniqueOperators.length}</p>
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
                placeholder="Search number, NID holder, NID no, operator, MFS, device..."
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
              value={nidFilter}
              onChange={(e) => setNidFilter(e.target.value)}
              className="min-h-[40px] bg-[#F5F5F7] rounded-xl px-3 py-2 text-xs font-medium text-[#111111] focus:outline-none md:max-w-[200px]"
            >
              <option value="ALL">All NID Owners ({uniqueNidHolders.length})</option>
              {uniqueNidHolders.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>

            <select
              value={operatorFilter}
              onChange={(e) => setOperatorFilter(e.target.value)}
              className="min-h-[40px] bg-[#F5F5F7] rounded-xl px-3 py-2 text-xs font-medium text-[#111111] focus:outline-none md:max-w-[160px]"
            >
              <option value="ALL">All Operators</option>
              {uniqueOperators.map((op) => (
                <option key={op} value={op}>{op}</option>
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
              Loading SIM records...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-white rounded-3xl p-14 text-center space-y-3 surface-card">
              <Smartphone className="w-8 h-8 text-[#D4D4D8] mx-auto" />
              <p className="font-semibold text-base text-[#111111]">No SIM records found</p>
              <p className="text-xs text-[#6B7280] max-w-sm mx-auto">
                Save your SIM numbers along with whose NID card each SIM is registered under, PIN/PUK codes, and linked MFS/bank accounts.
              </p>
              <button
                onClick={() => setActiveView('form')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add SIM</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredItems.map((item) => {
                const isComplete = item.status === 'Complete';
                const expiry = getExpiryMeta(item.expiry_date);

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-3xl p-5 surface-card flex flex-col justify-between gap-4 hover:-translate-y-0.5 transition-all duration-150"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[#6B7280] truncate">
                          {item.operator || 'SIM'}
                          {item.sim_type ? ` · ${item.sim_type}` : ''}
                          {item.sim_state ? ` · ${item.sim_state}` : ''}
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
                            navigate(`/vault/sim_records/${item.id}`, { state: { account: item, category: 'sim_records' } })
                          }
                          className="text-left font-bold text-base font-display text-[#111111] hover:text-[#0D9488] transition-colors truncate block w-full"
                        >
                          {item.name || item.phone}
                        </button>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="font-mono text-sm font-semibold text-[#111111] tracking-wide">
                            {item.phone}
                          </span>
                          <button
                            onClick={() => handleCopy(item.phone, `phone-${item.id}`)}
                            className="p-1 text-[#9CA3AF] hover:text-[#111111]"
                            title="Copy number"
                          >
                            {copiedId === `phone-${item.id}` ? (
                              <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* NID Registration Owner Highlight */}
                      <div className="bg-[#F5F5F7] rounded-2xl px-3.5 py-2.5 flex items-start gap-2.5">
                        <IdCard className="w-3.5 h-3.5 text-[#0D9488] shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-semibold text-[#71717A] uppercase tracking-wider">
                            NID Owner · {item.nid_relation || 'Registered'}
                          </p>
                          <p className="text-xs font-semibold text-[#111111] truncate">
                            {item.nid_holder_name || 'Not specified'}
                          </p>
                          {item.nid_number && (
                            <p className="text-[11px] font-mono text-[#52525B] truncate">
                              NID: ••••{item.nid_number.slice(-4)}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-1.5 text-xs divide-y divide-black/[0.05]">
                        {(item.device_name || item.sim_slot) && (
                          <div className="flex items-center justify-between pt-1.5 gap-2">
                            <span className="text-[#9CA3AF]">Device</span>
                            <span className="font-medium text-[#111111] truncate">
                              {[item.device_name, item.sim_slot].filter(Boolean).join(' · ')}
                            </span>
                          </div>
                        )}
                        {item.mfs_accounts && (
                          <div className="flex items-center justify-between pt-1.5 gap-2">
                            <span className="text-[#9CA3AF]">MFS</span>
                            <span className="font-medium text-[#111111] truncate">{item.mfs_accounts}</span>
                          </div>
                        )}
                        {(item.linked_account || item.linked_account_email) && (
                          <div className="flex items-center justify-between pt-1.5 gap-2">
                            <span className="text-[#9CA3AF]">Account</span>
                            <span className="font-medium text-[#111111] truncate">
                              {item.linked_account || item.linked_account_email}
                            </span>
                          </div>
                        )}
                        {expiry && (
                          <div className="flex items-center justify-between pt-1.5 gap-2">
                            <span className="text-[#9CA3AF]">Validity</span>
                            <span className={cn('font-semibold tabular-nums', expiry.tone)}>
                              {expiry.formatted} ({expiry.label})
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-black/[0.05] flex items-center justify-between gap-2">
                      <button
                        onClick={() =>
                          navigate(`/vault/sim_records/${item.id}`, { state: { account: item, category: 'sim_records' } })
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
                              title: `SIM: ${item.name || item.phone}`,
                              subtitle: `NID Owner: ${item.nid_holder_name || 'N/A'}`,
                              data: item,
                              value: `tel:${item.phone}`,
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
          type="sim_records"
          onClose={() => setEditingItem(null)}
          onSave={(updatedData: any) => {
            const updated = items.map((s) => (s.id === editingItem.id ? { ...s, ...updatedData } : s));
            setItems(updated);
            localStorage.setItem(CACHE_KEY, JSON.stringify(updated));
            setEditingItem(null);
            showToast('SIM record updated.');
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
