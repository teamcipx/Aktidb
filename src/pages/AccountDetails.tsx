import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit2,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  KeyRound,
  QrCode,
  Shield,
  Trash2,
  Calendar,
  Layers,
  Globe,
  StickyNote,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { toPng } from 'html-to-image';
import { format } from 'date-fns';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';
import { logActivity } from '../lib/logger';
import { getCategoryConfig } from '../lib/vaultConfig';
import { exportAccountRecordPDF } from '../lib/pdfGenerator';
import EditRecordModal from '../components/EditRecordModal';
import PdfExportModal from '../components/PdfExportModal';
import QRCodeModal from '../components/QRCodeModal';

const DATE_FIELDS = new Set(['creation_date', 'update_date', 'dob', 'created_at', 'updated_at']);

const SECRET_FIELDS = new Set([
  'password',
  'admin_password',
  'master_password',
  'db_pass',
  'api_key',
  'smtp_key',
  'token',
  'anon_key',
  'two_fa',
  'two_fa_code',
  'two_factor_secret',
  'recovery_code',
  'secret_answer',
]);

const LINK_FIELDS = new Set(['link', 'url', 'profile_link', 'github_repo']);

const COPYABLE_FIELDS = new Set([
  'email',
  'admin_email',
  'recovery_email',
  'phone',
  'recovery_phone',
  'username',
  'nid_number',
  'pass_number',
  'team_id',
  'brevo_account',
  'vercel_account',
  'supabase_details',
  'ai_studio_details',
  ...Array.from(SECRET_FIELDS),
  ...Array.from(LINK_FIELDS),
]);

const SECTION_KEYS = {
  credentials: [
    'email',
    'admin_email',
    'username',
    'phone',
    'api_key',
    'smtp_key',
    'token',
    'anon_key',
    'db_pass',
    'admin_password',
  ],
  security: [
    'two_fa',
    'two_fa_code',
    'two_factor_secret',
    'master_password',
    'recovery_email',
    'recovery_phone',
    'recovery_code',
    'secret_question',
    'secret_answer',
    'security',
    'mother_name',
    'nid_number',
    'pass_number',
    'primary_device',
    'primary_location',
  ],
  links: [
    'link',
    'url',
    'profile_link',
    'github_repo',
    'vercel_account',
    'supabase_details',
    'brevo_account',
    'ai_studio_details',
  ],
};

const HIDDEN_KEYS = new Set([
  'id',
  'user_id',
  '_type',
  'password',
  'note',
  'description',
  'status',
  'created_at',
  'updated_at',
  'update_date',
  'creation_date',
]);

function formatLabel(key: string): string {
  const custom: Record<string, string> = {
    two_fa: '2FA Secret',
    two_fa_code: '2FA Recovery Code',
    two_factor_secret: '2FA Secret',
    dob: 'Date of Birth',
    db_pass: 'Database Password',
    anon_key: 'Anon / Public Key',
    api_key: 'API Key',
    smtp_key: 'SMTP Key',
    nid_number: 'NID Number',
    pass_number: 'Passport Number',
    ai_studio_details: 'AI Studio Details',
    supabase_details: 'Supabase Details',
    github_repo: 'GitHub Repository',
    vercel_account: 'Vercel Account',
    brevo_account: 'Brevo Account',
    profile_link: 'Profile Link',
    admin_email: 'Admin Email',
    admin_password: 'Admin Password',
    first_channel_name: 'First Channel Name',
    group_name: 'Group',
  };
  if (custom[key]) return custom[key];
  return key.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
}

function formatDateSafe(val: unknown): string {
  if (!val) return '—';
  try {
    const d = new Date(String(val));
    if (isNaN(d.getTime())) return String(val);
    return format(d, 'MMM d, yyyy');
  } catch {
    return String(val);
  }
}

function formatAnyValue(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'object') {
    try {
      return JSON.stringify(val);
    } catch {
      return String(val);
    }
  }
  return String(val);
}

export default function AccountDetails() {
  const { category = 'data_vault', id = '' } = useParams<{ category: string; id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { account?: Record<string, any>; category?: string } | null;

  const catConfig = useMemo(() => getCategoryConfig(category), [category]);
  const CatIcon = catConfig.icon;

  const [account, setAccount] = useState<Record<string, any> | null>(
    state?.account && String(state.account.id) === String(id) ? state.account : null
  );
  const [loading, setLoading] = useState(!account);
  const [notFound, setNotFound] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [exportingImg, setExportingImg] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [isPdfModalOpen, setIsPdfModalOpen] = useState(false);
  const [qrModalData, setQrModalData] = useState<{
    title?: string;
    subtitle?: string;
    data?: any;
    value?: string;
  } | null>(null);

  const qrCanvasWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state?.account && String(state.account.id) === String(id)) {
      setAccount(state.account);
      setLoading(false);
      setNotFound(false);
      return;
    }

    let cancelled = false;
    async function loadRecord() {
      setLoading(true);
      setNotFound(false);

      // Check local cache first for fast fallback
      const findInCache = () => {
        try {
          const cached =
            localStorage.getItem(`zxhub_cache_${catConfig.id}`) ||
            localStorage.getItem(`zxhub_${catConfig.id}_cache`);
          if (!cached) return null;
          const list = JSON.parse(cached);
          if (!Array.isArray(list)) return null;
          return list.find((r) => String(r.id) === String(id)) || null;
        } catch {
          return null;
        }
      };

      if (catConfig.table && !String(id).startsWith('local-')) {
        try {
          const { data, error } = await supabase
            .from(catConfig.table)
            .select('*')
            .eq('id', id)
            .single();
          if (!cancelled && !error && data) {
            setAccount(data);
            setLoading(false);
            return;
          }
        } catch {
          // fallback to cache
        }
      }

      const cachedItem = findInCache();
      if (!cancelled) {
        if (cachedItem) {
          setAccount(cachedItem);
        } else {
          setNotFound(true);
        }
        setLoading(false);
      }
    }

    loadRecord();
    return () => {
      cancelled = true;
    };
  }, [category, id, catConfig.id, catConfig.table, state?.account]);

  const handleCopy = (value: string, fieldName: string) => {
    navigator.clipboard.writeText(value);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const toggleSecret = (key: string) => {
    setRevealedSecrets((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleToggleStatus = async () => {
    if (!account) return;
    const newStatus = account.status === 'Complete' ? 'Uncompleted' : 'Complete';
    try {
      if (catConfig.table && account.id && !String(account.id).startsWith('local-')) {
        await supabase.from(catConfig.table).update({ status: newStatus }).eq('id', account.id);
      }
      const updated = { ...account, status: newStatus };
      setAccount(updated);

      const cacheKey = `zxhub_cache_${catConfig.id}`;
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const list = JSON.parse(cached);
        if (Array.isArray(list)) {
          localStorage.setItem(
            cacheKey,
            JSON.stringify(list.map((d) => (String(d.id) === String(account.id) ? updated : d)))
          );
        }
      }

      logActivity(
        'STATUS_CHANGE',
        catConfig.id.toUpperCase(),
        `Changed status to "${newStatus}" for ${account.name || account.email || account.title || account.id}`,
        `Table: ${catConfig.table}`
      );
    } catch (err) {
      console.warn('Status toggle error:', err);
    }
  };

  const handleDelete = async () => {
    if (!account) return;
    const name = account.name || account.email || account.title || account.api_key || account.id;
    if (!confirm(`Are you sure you want to delete "${name}" from ${catConfig.label}?`)) return;

    try {
      if (catConfig.table && account.id && !String(account.id).startsWith('local-')) {
        await supabase.from(catConfig.table).delete().eq('id', account.id);
      }
      const cacheKey = `zxhub_cache_${catConfig.id}`;
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const list = JSON.parse(cached);
        if (Array.isArray(list)) {
          localStorage.setItem(
            cacheKey,
            JSON.stringify(list.filter((d) => String(d.id) !== String(account.id)))
          );
        }
      }
      logActivity('DELETE', catConfig.id.toUpperCase(), `Deleted record "${name}"`, `Table: ${catConfig.table}`);
      navigate('/search');
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const qrPayload = useMemo(() => {
    if (!account) return '';
    const title = account.name || account.title || catConfig.label;
    const lines = [
      title,
      account.email ? `Email: ${account.email}` : '',
      account.username ? `User: ${account.username}` : '',
      account.phone ? `Phone: ${account.phone}` : '',
      account.password ? `Pass: ${account.password}` : '',
      account.link || account.url ? `URL: ${account.link || account.url}` : '',
      account.api_key ? `Key: ${account.api_key}` : '',
    ].filter(Boolean);
    return lines.join('\n') || String(title);
  }, [account, catConfig.label]);

  const exportCSV = () => {
    if (!account) return;
    const clean = { ...account };
    delete clean.id;
    delete clean._type;
    const rows = [
      Object.keys(clean).join(','),
      Object.values(clean)
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(','),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeName = String(account.name || account.title || 'account').replace(/\s+/g, '_');
    link.setAttribute('download', `zxhub_${catConfig.id}_${safeName}_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportPNG = async () => {
    const el = document.getElementById('account-details-print-area');
    if (!el || !account) return;
    setExportingImg(true);
    try {
      const dataUrl = await toPng(el, {
        pixelRatio: 2.5,
        backgroundColor: '#F5F5F7',
        skipFonts: true,
        cacheBust: false,
        filter: (node: any) => !node.classList?.contains('export-hide'),
      });
      const link = document.createElement('a');
      const safeName = String(account.name || account.title || 'account').replace(/\s+/g, '_');
      link.download = `zxhub_${catConfig.id}_${safeName}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('PNG export failed:', err);
    } finally {
      setExportingImg(false);
    }
  };

  const handleConfirmPdf = (includePassword: boolean) => {
    if (!account) return;
    let qrDataUrl: string | null = null;
    if (includePassword) {
      const canvas = qrCanvasWrapperRef.current?.querySelector('canvas');
      if (canvas) {
        try {
          qrDataUrl = canvas.toDataURL('image/png');
        } catch {
          qrDataUrl = null;
        }
      }
    }
    exportAccountRecordPDF({
      account,
      category: catConfig.id,
      includePassword,
      qrDataUrl,
    });
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="h-9 w-36 bg-white/80 rounded-full" />
        <div className="bg-white rounded-3xl p-8 surface-card space-y-4">
          <div className="h-4 w-24 bg-[#F5F5F7] rounded-full" />
          <div className="h-9 w-2/3 bg-[#F5F5F7] rounded-2xl" />
          <div className="h-4 w-1/3 bg-[#F5F5F7] rounded-full" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-3xl p-6 surface-card h-44" />
          <div className="bg-white rounded-3xl p-6 surface-card h-44" />
        </div>
      </div>
    );
  }

  if (notFound || !account) {
    return (
      <div className="max-w-xl mx-auto mt-12 bg-white rounded-3xl p-10 surface-card text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#F5F5F7] flex items-center justify-center mx-auto text-[#6B7280]">
          <Layers className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[#111111] font-display">Record not found</h1>
          <p className="text-sm text-[#6B7280] mt-1">
            This vault item may have been deleted or the link is no longer valid.
          </p>
        </div>
        <Link
          to="/search"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Search</span>
        </Link>
      </div>
    );
  }

  const displayName = account.name || account.title || account.first_channel_name || 'Unnamed Record';
  const primaryContact = account.email || account.phone || account.username || account.link || account.url || '';
  const isComplete = account.status === 'Complete';
  const noteText = formatAnyValue(account.note).trim();
  const descriptionText = formatAnyValue(account.description).trim();

  const hasPopulated = (k: string) => {
    const val = account[k];
    if (val === undefined || val === null) return false;
    return formatAnyValue(val).trim() !== '';
  };

  const credentialEntries = SECTION_KEYS.credentials.filter(hasPopulated).map((k) => [k, account[k]] as [string, any]);
  const securityEntries = SECTION_KEYS.security.filter(hasPopulated).map((k) => [k, account[k]] as [string, any]);
  const linkEntries = SECTION_KEYS.links.filter(hasPopulated).map((k) => [k, account[k]] as [string, any]);

  const accountedKeys = new Set([
    ...Array.from(HIDDEN_KEYS),
    'name',
    'title',
    ...SECTION_KEYS.credentials,
    ...SECTION_KEYS.security,
    ...SECTION_KEYS.links,
  ]);
  const otherEntries = Object.entries(account).filter(
    ([k, v]) => !accountedKeys.has(k) && v !== null && v !== undefined && formatAnyValue(v).trim() !== ''
  );

  // Complete list of every field present on the record (including metadata & empty values)
  const allRecordEntries = Object.entries(account).filter(([k]) => k !== '_type');
  const populatedCount = allRecordEntries.filter(
    ([, v]) => v !== null && v !== undefined && formatAnyValue(v).trim() !== ''
  ).length;

  const renderFieldRow = ([key, value]: [string, any]) => {
    const label = formatLabel(key);
    const rawStr = formatAnyValue(value);
    const isEmpty = rawStr.trim() === '';
    const isDate = DATE_FIELDS.has(key);
    const isSecret = SECRET_FIELDS.has(key);
    const isLink = LINK_FIELDS.has(key) && !isEmpty;
    const isCopyable = (COPYABLE_FIELDS.has(key) || key === 'id' || key === 'user_id' || key === 'note' || key === 'description') && !isEmpty;
    const isRevealed = !isSecret || Boolean(revealedSecrets[key]);
    const displayVal = isEmpty ? 'Not set' : isDate ? formatDateSafe(value) : rawStr;
    const safeHref = isLink
      ? rawStr.startsWith('http')
        ? rawStr
        : `https://${rawStr}`
      : '';

    return (
      <div
        key={key}
        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 group"
      >
        <span className="text-xs font-medium text-[#71717A] shrink-0 sm:w-44">{label}</span>

        <div className="flex items-center justify-between sm:justify-end gap-2 min-w-0 flex-1">
          <span
            className={cn(
              'text-sm break-all sm:text-right',
              isEmpty
                ? 'text-[#A1A1AA] font-normal italic'
                : isSecret || isLink || key.includes('email') || key.includes('phone') || key.includes('username') || key === 'id' || key === 'user_id'
                  ? 'text-[#111111] font-mono text-[13px]'
                  : 'text-[#111111] font-medium'
            )}
          >
            {isEmpty ? 'Not set' : isRevealed ? displayVal : '••••••••••••'}
          </span>

          {(isSecret || isCopyable || isLink) && (
            <div className="flex items-center gap-1 shrink-0 export-hide">
              {isSecret && (
                <button
                  onClick={() => toggleSecret(key)}
                  className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#111111] hover:bg-[#F5F5F7] transition-colors"
                  title={isRevealed ? 'Hide' : 'Reveal'}
                >
                  {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              )}
              {isLink && (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#111111] hover:bg-[#F5F5F7] transition-colors"
                  title="Open link"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {isCopyable && (
                <button
                  onClick={() =>
                    setQrModalData({
                      title: `${label} QR Code`,
                      subtitle: `Scan ${label} for ${displayName}`,
                      value: rawStr,
                    })
                  }
                  className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#111111] hover:bg-[#F5F5F7] transition-colors"
                  title="Show QR code"
                >
                  <QrCode className="w-3.5 h-3.5" />
                </button>
              )}
              {isCopyable && (
                <button
                  onClick={() => handleCopy(rawStr, key)}
                  className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#111111] hover:bg-[#F5F5F7] transition-colors"
                  title="Copy value"
                >
                  {copiedField === key ? (
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-8 font-sans">
      {/* Top navigation & action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 self-start min-h-[38px] px-4 py-2 rounded-full bg-white hover:bg-[#EFEFF2] border border-black/[0.06] text-xs font-semibold text-[#111111] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsPdfModalOpen(true)}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-2 rounded-full bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Export PDF</span>
          </button>
          <button
            onClick={exportPNG}
            disabled={exportingImg}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-full bg-white hover:bg-[#EFEFF2] border border-black/[0.06] text-[#111111] text-xs font-semibold transition-colors disabled:opacity-50"
            title="Save as image"
          >
            <ImageIcon className="w-3.5 h-3.5 text-[#6B7280]" />
            <span>{exportingImg ? 'Saving...' : 'PNG'}</span>
          </button>
          <button
            onClick={exportCSV}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-full bg-white hover:bg-[#EFEFF2] border border-black/[0.06] text-[#111111] text-xs font-semibold transition-colors"
            title="Export CSV"
          >
            <Download className="w-3.5 h-3.5 text-[#6B7280]" />
            <span>CSV</span>
          </button>
          <button
            onClick={() => setIsEditing(true)}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-full bg-white hover:bg-[#EFEFF2] border border-black/[0.06] text-[#111111] text-xs font-semibold transition-colors"
          >
            <Edit2 className="w-3.5 h-3.5 text-[#6B7280]" />
            <span>Edit</span>
          </button>
          <button
            onClick={handleDelete}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full bg-white hover:bg-[#FEE2E2] border border-black/[0.06] text-[#6B7280] hover:text-[#DC2626] transition-colors"
            title="Delete record"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main full-page display canvas */}
      <div id="account-details-print-area" className="space-y-5">
        {/* Hero Identity Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 surface-card flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-4 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#52525B]">
                <span
                  className="w-6 h-6 rounded-lg flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: catConfig.accent }}
                >
                  <CatIcon className="w-3.5 h-3.5" />
                </span>
                <span>{catConfig.label}</span>
              </span>

              <span className="text-[#D4D4D8]">·</span>

              <button
                onClick={handleToggleStatus}
                className={cn(
                  'inline-flex items-center gap-1.5 font-semibold transition-colors',
                  isComplete ? 'text-[#16A34A]' : 'text-[#D97706]'
                )}
                title="Click to toggle status"
              >
                {isComplete ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <Clock className="w-3.5 h-3.5" />
                )}
                <span>{isComplete ? 'Complete' : 'Pending'}</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111111] font-display break-words leading-tight">
                {displayName}
              </h1>
              {primaryContact && (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="font-mono text-sm text-[#52525B] break-all">{primaryContact}</span>
                  <button
                    onClick={() => handleCopy(primaryContact, 'primary_contact')}
                    className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#111111] hover:bg-[#F5F5F7] transition-colors export-hide"
                    title="Copy"
                  >
                    {copiedField === 'primary_contact' ? (
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Password Spotlight Bar */}
            {account.password && (
              <div className="mt-2 p-4 sm:p-5 bg-[#F5F5F7] rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-[#71717A] mb-1">Password</p>
                  <p className="font-mono text-lg sm:text-xl font-semibold text-[#111111] tracking-wide break-all">
                    {showPassword ? account.password : '••••••••••••••'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 export-hide">
                  <button
                    onClick={() => setShowPassword(!showPassword)}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-full bg-white hover:bg-[#E5E5EA] text-[#111111] text-xs font-semibold transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showPassword ? 'Hide' : 'Show'}</span>
                  </button>
                  <button
                    onClick={() => handleCopy(account.password, 'hero_password')}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-full bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold transition-colors"
                  >
                    {copiedField === 'hero_password' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Inline Scannable QR Card */}
          <div className="flex flex-row md:flex-col items-center gap-4 md:gap-3 p-4 rounded-2xl bg-[#FAFAFB] border border-black/[0.05] shrink-0 self-start md:self-center w-full md:w-auto justify-between md:justify-center">
            <div ref={qrCanvasWrapperRef} className="bg-white p-2.5 rounded-2xl border border-black/[0.06] shrink-0">
              <QRCodeCanvas
                value={qrPayload}
                size={112}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#18181B"
              />
            </div>
            <div className="flex flex-col items-start md:items-center text-left md:text-center gap-1.5 flex-1 md:flex-initial">
              <p className="text-xs font-semibold text-[#111111]">Quick Scan</p>
              <p className="text-[11px] text-[#71717A] leading-snug max-w-[140px]">
                Scan directly with your phone or open QR Studio
              </p>
              <button
                onClick={() =>
                  setQrModalData({
                    title: `${displayName} QR Code`,
                    subtitle: `${catConfig.label} full credential payload`,
                    data: account,
                    value: account.link || account.url || account.email || qrPayload,
                  })
                }
                className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-[#EFEFF2] border border-black/[0.08] text-[11px] font-semibold text-[#111111] transition-colors export-hide"
              >
                <QrCode className="w-3 h-3" />
                <span>Customize QR</span>
              </button>
            </div>
          </div>
        </div>

        {/* Grouped Detail Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {credentialEntries.length > 0 && (
            <section className="bg-white rounded-3xl p-6 surface-card space-y-2">
              <div className="flex items-center gap-2 pb-2 border-b border-black/[0.06]">
                <KeyRound className="w-4 h-4 text-[#71717A]" />
                <h2 className="text-sm font-semibold text-[#111111] font-display">
                  Credentials & Access
                </h2>
              </div>
              <div className="divide-y divide-black/[0.05]">
                {credentialEntries.map(renderFieldRow)}
              </div>
            </section>
          )}

          {securityEntries.length > 0 && (
            <section className="bg-white rounded-3xl p-6 surface-card space-y-2">
              <div className="flex items-center gap-2 pb-2 border-b border-black/[0.06]">
                <Shield className="w-4 h-4 text-[#71717A]" />
                <h2 className="text-sm font-semibold text-[#111111] font-display">
                  Security & Recovery
                </h2>
              </div>
              <div className="divide-y divide-black/[0.05]">
                {securityEntries.map(renderFieldRow)}
              </div>
            </section>
          )}

          {linkEntries.length > 0 && (
            <section className="bg-white rounded-3xl p-6 surface-card space-y-2">
              <div className="flex items-center gap-2 pb-2 border-b border-black/[0.06]">
                <Globe className="w-4 h-4 text-[#71717A]" />
                <h2 className="text-sm font-semibold text-[#111111] font-display">
                  Links & Connected Services
                </h2>
              </div>
              <div className="divide-y divide-black/[0.05]">
                {linkEntries.map(renderFieldRow)}
              </div>
            </section>
          )}

          {otherEntries.length > 0 && (
            <section className="bg-white rounded-3xl p-6 surface-card space-y-2">
              <div className="flex items-center gap-2 pb-2 border-b border-black/[0.06]">
                <Layers className="w-4 h-4 text-[#71717A]" />
                <h2 className="text-sm font-semibold text-[#111111] font-display">
                  Additional Information
                </h2>
              </div>
              <div className="divide-y divide-black/[0.05]">
                {otherEntries.map(renderFieldRow)}
              </div>
            </section>
          )}
        </div>

        {/* Description & Notes (show both separately if both exist) */}
        {(descriptionText || noteText) && (
          <section className="bg-white rounded-3xl p-6 sm:p-7 surface-card space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-black/[0.06]">
              <StickyNote className="w-4 h-4 text-[#71717A]" />
              <h2 className="text-sm font-semibold text-[#111111] font-display">
                Notes & Documentation
              </h2>
            </div>
            {descriptionText && (
              <div className="space-y-1">
                <p className="text-[11px] font-medium text-[#71717A]">Description</p>
                <p className="text-sm text-[#3F3F46] whitespace-pre-wrap leading-relaxed max-w-4xl">
                  {descriptionText}
                </p>
              </div>
            )}
            {noteText && (
              <div className="space-y-1">
                {descriptionText && <p className="text-[11px] font-medium text-[#71717A]">Notes</p>}
                <p className="text-sm text-[#3F3F46] whitespace-pre-wrap leading-relaxed max-w-4xl">
                  {noteText}
                </p>
              </div>
            )}
          </section>
        )}

        {/* Complete Record Data — shows EVERY stored field including empty values */}
        <section className="bg-white rounded-3xl p-6 surface-card space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-black/[0.06]">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#71717A]" />
              <h2 className="text-sm font-semibold text-[#111111] font-display">
                All Stored Fields
              </h2>
            </div>
            <span className="text-xs text-[#71717A] tabular-nums">
              {populatedCount} of {allRecordEntries.length} fields filled
            </span>
          </div>
          <div className="divide-y divide-black/[0.05]">
            {allRecordEntries.map(([key, value]) => renderFieldRow([key, value]))}
          </div>
        </section>

        {/* Record Metadata Footer */}
        <div className="bg-white rounded-2xl px-5 py-3.5 surface-card flex flex-wrap items-center justify-between gap-3 text-xs text-[#71717A]">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            {account.creation_date && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-[#A1A1AA]" />
                <span>Created {formatDateSafe(account.creation_date)}</span>
              </span>
            )}
            {account.created_at && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Calendar className="w-3.5 h-3.5 text-[#A1A1AA]" />
                <span>Saved {formatDateSafe(account.created_at)}</span>
              </span>
            )}
            {account.update_date && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-[#A1A1AA]" />
                <span>Updated {formatDateSafe(account.update_date)}</span>
              </span>
            )}
            {account.updated_at && (
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Clock className="w-3.5 h-3.5 text-[#A1A1AA]" />
                <span>Modified {formatDateSafe(account.updated_at)}</span>
              </span>
            )}
          </div>
          {account.id && (
            <span className="font-mono text-[11px] text-[#A1A1AA] truncate max-w-[260px]">
              ID: {String(account.id)}
            </span>
          )}
        </div>
      </div>

      {/* Auxiliary Modals (only triggered when explicitly requested) */}
      {isEditing && (
        <EditRecordModal
          account={account}
          type={catConfig.id}
          onClose={() => setIsEditing(false)}
          onSave={(updatedData: any) => {
            const merged = { ...account, ...updatedData };
            setAccount(merged);
            const cacheKey = `zxhub_cache_${catConfig.id}`;
            const cached = localStorage.getItem(cacheKey);
            if (cached) {
              try {
                const list = JSON.parse(cached);
                if (Array.isArray(list)) {
                  localStorage.setItem(
                    cacheKey,
                    JSON.stringify(list.map((d) => (String(d.id) === String(account.id) ? merged : d)))
                  );
                }
              } catch {
                // ignore cache parse errors
              }
            }
            setIsEditing(false);
          }}
        />
      )}

      <PdfExportModal
        isOpen={isPdfModalOpen}
        onClose={() => setIsPdfModalOpen(false)}
        onExport={handleConfirmPdf}
        title={`Export ${displayName}`}
        subtitle="Generate a clean print-ready PDF record (with scannable QR code when passwords are included)."
      />

      {qrModalData && (
        <QRCodeModal
          title={qrModalData.title}
          subtitle={qrModalData.subtitle}
          data={qrModalData.data}
          value={qrModalData.value}
          onClose={() => setQrModalData(null)}
        />
      )}
    </div>
  );
}
