import { useState, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  QrCode,
  Copy,
  Check,
  Download,
  FileText,
  Key,
  ShieldCheck,
  Globe,
  Wifi,
  User,
  Mail,
  MessageSquare,
  ExternalLink,
  Palette,
  Image as ImageIcon,
} from 'lucide-react';
import { cn } from '../lib/utils';

interface QRCodeModalProps {
  title?: string;
  subtitle?: string;
  data?: any;
  value?: string;
  onClose: () => void;
}

type QRMode = 'url' | 'credentials' | 'vcard' | 'wifi' | 'email' | 'sms' | 'custom';

export default function QRCodeModal({
  title = 'QR Code Studio',
  subtitle,
  data,
  value,
  onClose,
}: QRCodeModalProps) {
  const qrRef = useRef<SVGSVGElement | null>(null);

  const hasAccountData = data && typeof data === 'object';
  const nameVal = data?.name || data?.title || 'ZX Hub Resource';
  const emailVal = data?.email || data?.admin_email || data?.username || '';
  const passVal = data?.password || data?.admin_password || '';
  const phoneVal = data?.phone || data?.contact_number || '';
  const linkVal = data?.link || data?.url || data?.profile_link || value || '';
  const keyVal =
    data?.api_key || data?.smtp_key || data?.token || data?.two_fa || data?.two_fa_code || data?.anon_key || '';
  const descVal = data?.description || data?.note || '';
  const orgVal = data?.organization || data?.purpose || '';
  const addressVal = data?.address || '';

  const getInitialMode = (): QRMode => {
    if (phoneVal && (nameVal || emailVal)) return 'vcard';
    if (linkVal && (linkVal.startsWith('http') || linkVal.includes('.'))) return 'url';
    if (emailVal && passVal) return 'credentials';
    return 'custom';
  };

  const [activeMode, setActiveMode] = useState<QRMode>(getInitialMode());

  const [urlInput, setUrlInput] = useState(linkVal || 'https://');
  const [customText, setCustomText] = useState(
    value || (hasAccountData ? JSON.stringify(data, null, 2) : '')
  );

  const [vcard, setVcard] = useState({
    firstName: nameVal.split(' ')[0] || '',
    lastName: nameVal.split(' ').slice(1).join(' ') || '',
    phone: phoneVal,
    email: emailVal,
    org: orgVal,
    title: '',
    address: addressVal,
    url: linkVal,
    note: descVal,
  });

  const [wifi, setWifi] = useState({
    ssid: '',
    password: '',
    encryption: 'WPA' as 'WPA' | 'WEP' | 'nopass',
    hidden: false,
  });

  const [mail, setMail] = useState({
    to: emailVal,
    subject: nameVal ? `Inquiry regarding ${nameVal}` : '',
    body: '',
  });

  const [sms, setSms] = useState({
    phone: phoneVal,
    message: '',
  });

  const [credFormat, setCredFormat] = useState<'json' | 'plain' | 'password_only'>('json');

  const [qrSize, setQrSize] = useState<number>(220);
  const [errorLevel, setErrorLevel] = useState<'L' | 'M' | 'Q' | 'H'>('Q');
  const [includeMargin, setIncludeMargin] = useState<boolean>(true);
  const [themePreset, setThemePreset] = useState<
    'classic' | 'slate' | 'forest' | 'navy' | 'amber' | 'inverted'
  >('classic');
  const [centerIcon, setCenterIcon] = useState<'none' | 'globe' | 'key' | 'shield' | 'user' | 'wifi'>('none');

  const [copiedText, setCopiedText] = useState<boolean>(false);
  const [copiedImage, setCopiedImage] = useState<boolean>(false);
  const [showDesignTab, setShowDesignTab] = useState<boolean>(false);

  const colorPresets = {
    classic: { fg: '#111111', bg: '#ffffff', label: 'Classic' },
    slate: { fg: '#334155', bg: '#f8fafc', label: 'Slate' },
    forest: { fg: '#14532d', bg: '#f0fdf4', label: 'Forest' },
    navy: { fg: '#1e3a8a', bg: '#eff6ff', label: 'Navy' },
    amber: { fg: '#92400e', bg: '#fffbeb', label: 'Warm' },
    inverted: { fg: '#ffffff', bg: '#18181b', label: 'Dark' },
  };

  const activeColors = colorPresets[themePreset];

  const getPayload = (): string => {
    switch (activeMode) {
      case 'url': {
        let u = urlInput.trim();
        if (u && !u.startsWith('http://') && !u.startsWith('https://')) {
          u = `https://${u}`;
        }
        return u || 'https://';
      }
      case 'vcard': {
        const lines = [
          'BEGIN:VCARD',
          'VERSION:3.0',
          `N:${vcard.lastName};${vcard.firstName};;;`,
          `FN:${vcard.firstName} ${vcard.lastName}`.trim(),
          vcard.org ? `ORG:${vcard.org}` : '',
          vcard.title ? `TITLE:${vcard.title}` : '',
          vcard.phone ? `TEL;TYPE=CELL:${vcard.phone}` : '',
          vcard.email ? `EMAIL;TYPE=WORK:${vcard.email}` : '',
          vcard.url ? `URL:${vcard.url}` : '',
          vcard.address ? `ADR;TYPE=WORK:;;${vcard.address};;;;` : '',
          vcard.note ? `NOTE:${vcard.note}` : '',
          'END:VCARD',
        ].filter(Boolean);
        return lines.join('\n');
      }
      case 'wifi':
        return `WIFI:S:${wifi.ssid};T:${wifi.encryption};P:${wifi.password};H:${wifi.hidden};;`;
      case 'email': {
        const queryParams = [];
        if (mail.subject) queryParams.push(`subject=${encodeURIComponent(mail.subject)}`);
        if (mail.body) queryParams.push(`body=${encodeURIComponent(mail.body)}`);
        const query = queryParams.length > 0 ? `?${queryParams.join('&')}` : '';
        return `mailto:${mail.to}${query}`;
      }
      case 'sms':
        return `SMSTO:${sms.phone}:${sms.message}`;
      case 'credentials': {
        if (credFormat === 'password_only') {
          return passVal || customText;
        }
        if (credFormat === 'plain') {
          return [
            nameVal ? `Account: ${nameVal}` : '',
            emailVal ? `User/Email: ${emailVal}` : '',
            passVal ? `Password: ${passVal}` : '',
            keyVal ? `Key/2FA: ${keyVal}` : '',
            linkVal ? `Link: ${linkVal}` : '',
          ]
            .filter(Boolean)
            .join('\n');
        }
        return JSON.stringify(
          {
            account: nameVal,
            username: emailVal,
            password: passVal,
            api_key: keyVal || undefined,
            link: linkVal || undefined,
          },
          null,
          2
        );
      }
      case 'custom':
      default:
        return customText || value || linkVal || '';
    }
  };

  const currentPayload = getPayload();

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(currentPayload);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch (err) {
      console.error('Failed to copy text', err);
    }
  };

  const handleCopyImage = async () => {
    if (!qrRef.current) return;
    try {
      const svgElement = qrRef.current;
      const svgData = new XMLSerializer().serializeToString(svgElement);
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const blobURL = window.URL.createObjectURL(svgBlob);

      const image = new Image();
      image.onload = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = qrSize * 2;
        canvas.height = qrSize * 2;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.fillStyle = activeColors.bg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        window.URL.revokeObjectURL(blobURL);

        canvas.toBlob(async (blob) => {
          if (!blob) return;
          try {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
            setCopiedImage(true);
            setTimeout(() => setCopiedImage(false), 2000);
          } catch (e) {
            console.error('Clipboard item write error:', e);
          }
        });
      };
      image.src = blobURL;
    } catch (err) {
      console.error('Failed to copy QR image:', err);
    }
  };

  const handleDownloadPNG = () => {
    if (!qrRef.current) return;
    const svgElement = qrRef.current;
    const svgData = new XMLSerializer().serializeToString(svgElement);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const blobURL = window.URL.createObjectURL(svgBlob);

    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      const exportScale = 4;
      canvas.width = qrSize * exportScale;
      canvas.height = qrSize * exportScale;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = activeColors.bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

      const pngURL = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.href = pngURL;
      const cleanName = (title || 'zxhub_qr').toLowerCase().replace(/[^a-z0-9]/g, '_');
      downloadLink.download = `${cleanName}_${Date.now()}.png`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
      window.URL.revokeObjectURL(blobURL);
    };
    image.src = blobURL;
  };

  const handleDownloadSVG = () => {
    if (!qrRef.current) return;
    const svgElement = qrRef.current;
    const svgData = new XMLSerializer().serializeToString(svgElement);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const blobURL = window.URL.createObjectURL(svgBlob);

    const downloadLink = document.createElement('a');
    downloadLink.href = blobURL;
    const cleanName = (title || 'zxhub_qr').toLowerCase().replace(/[^a-z0-9]/g, '_');
    downloadLink.download = `${cleanName}_${Date.now()}.svg`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    window.URL.revokeObjectURL(blobURL);
  };

  const modes: { id: QRMode; label: string; icon: any }[] = [
    { id: 'url', label: 'URL', icon: Globe },
    { id: 'credentials', label: 'Login', icon: Key },
    { id: 'vcard', label: 'vCard', icon: User },
    { id: 'wifi', label: 'WiFi', icon: Wifi },
    { id: 'email', label: 'Email', icon: Mail },
    { id: 'sms', label: 'SMS', icon: MessageSquare },
    { id: 'custom', label: 'Text', icon: FileText },
  ];

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-4 bg-black/30 backdrop-blur-xs overflow-y-auto font-sans">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl flex flex-col max-h-[94vh] overflow-hidden text-[#111111]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/[0.06] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#F5F5F7] text-[#111111] flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-[#111111] font-display truncate">{title}</h2>
              <p className="text-xs text-[#6B7280] truncate">
                {subtitle || 'Encode URLs, vCards, WiFi credentials, and raw text'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#6B7280] hover:text-[#111111] rounded-full hover:bg-[#F5F5F7] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-1 overflow-x-auto scroll-hide bg-[#F5F5F7] p-1 rounded-full">
              {modes.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setActiveMode(m.id)}
                  className={cn(
                    'px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors',
                    activeMode === m.id
                      ? 'bg-[#18181B] text-white'
                      : 'text-[#52525B] hover:text-[#111111]'
                  )}
                >
                  <m.icon className="w-3.5 h-3.5" />
                  <span>{m.label}</span>
                </button>
              ))}
            </div>

            <div className="bg-[#F5F5F7] rounded-2xl p-4 space-y-3">
              {activeMode === 'url' && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#3F3F46]">Destination URL</label>
                    {urlInput && (
                      <a
                        href={urlInput.startsWith('http') ? urlInput : `https://${urlInput}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#52525B] hover:text-[#111111] inline-flex items-center gap-1 text-[11px] font-medium"
                      >
                        <ExternalLink className="w-3 h-3" /> Open link
                      </a>
                    )}
                  </div>
                  <div className="relative">
                    <Globe className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://example.com"
                      className="w-full min-h-[42px] bg-white rounded-xl pl-10 pr-3.5 py-2 text-xs text-[#111111] font-mono focus:outline-none focus:ring-1 focus:ring-[#18181B]/20"
                    />
                  </div>
                </div>
              )}

              {activeMode === 'credentials' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#3F3F46]">Encoding format</label>
                    <div className="inline-flex items-center bg-white p-0.5 rounded-full">
                      {(['json', 'plain', 'password_only'] as const).map((fmt) => (
                        <button
                          key={fmt}
                          onClick={() => setCredFormat(fmt)}
                          className={cn(
                            'px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors',
                            credFormat === fmt ? 'bg-[#18181B] text-white' : 'text-[#6B7280]'
                          )}
                        >
                          {fmt === 'json' ? 'JSON' : fmt === 'plain' ? 'Text' : 'Pass'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="p-3 bg-white rounded-xl">
                      <span className="text-[11px] text-[#9CA3AF] block">Account</span>
                      <span className="text-[#111111] font-medium truncate block">{nameVal || '—'}</span>
                    </div>
                    <div className="p-3 bg-white rounded-xl">
                      <span className="text-[11px] text-[#9CA3AF] block">Email / User</span>
                      <span className="text-[#111111] font-medium truncate block">{emailVal || '—'}</span>
                    </div>
                    <div className="col-span-2 p-3 bg-white rounded-xl">
                      <span className="text-[11px] text-[#9CA3AF] block">Password</span>
                      <span className="text-[#111111] font-mono text-xs truncate block">{passVal || '••••••••'}</span>
                    </div>
                  </div>
                </div>
              )}

              {activeMode === 'vcard' && (
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <input
                    type="text"
                    placeholder="First name"
                    value={vcard.firstName}
                    onChange={(e) => setVcard({ ...vcard, firstName: e.target.value })}
                    className="bg-white rounded-xl px-3 py-2.5 text-xs text-[#111111] focus:outline-none focus:ring-1 focus:ring-[#18181B]/20"
                  />
                  <input
                    type="text"
                    placeholder="Last name"
                    value={vcard.lastName}
                    onChange={(e) => setVcard({ ...vcard, lastName: e.target.value })}
                    className="bg-white rounded-xl px-3 py-2.5 text-xs text-[#111111] focus:outline-none focus:ring-1 focus:ring-[#18181B]/20"
                  />
                  <input
                    type="text"
                    placeholder="Phone (+880...)"
                    value={vcard.phone}
                    onChange={(e) => setVcard({ ...vcard, phone: e.target.value })}
                    className="bg-white rounded-xl px-3 py-2.5 text-xs font-mono text-[#111111] focus:outline-none focus:ring-1 focus:ring-[#18181B]/20"
                  />
                  <input
                    type="email"
                    placeholder="Email"
                    value={vcard.email}
                    onChange={(e) => setVcard({ ...vcard, email: e.target.value })}
                    className="bg-white rounded-xl px-3 py-2.5 text-xs text-[#111111] focus:outline-none focus:ring-1 focus:ring-[#18181B]/20"
                  />
                  <input
                    type="text"
                    placeholder="Organization"
                    value={vcard.org}
                    onChange={(e) => setVcard({ ...vcard, org: e.target.value })}
                    className="bg-white rounded-xl px-3 py-2.5 text-xs text-[#111111] focus:outline-none focus:ring-1 focus:ring-[#18181B]/20"
                  />
                  <input
                    type="text"
                    placeholder="Address"
                    value={vcard.address}
                    onChange={(e) => setVcard({ ...vcard, address: e.target.value })}
                    className="bg-white rounded-xl px-3 py-2.5 text-xs text-[#111111] focus:outline-none focus:ring-1 focus:ring-[#18181B]/20"
                  />
                </div>
              )}

              {activeMode === 'wifi' && (
                <div className="space-y-2.5 text-xs">
                  <input
                    type="text"
                    placeholder="WiFi network name (SSID)"
                    value={wifi.ssid}
                    onChange={(e) => setWifi({ ...wifi, ssid: e.target.value })}
                    className="w-full bg-white rounded-xl px-3 py-2.5 text-xs text-[#111111] focus:outline-none focus:ring-1 focus:ring-[#18181B]/20"
                  />
                  <input
                    type="text"
                    placeholder="WiFi password"
                    value={wifi.password}
                    onChange={(e) => setWifi({ ...wifi, password: e.target.value })}
                    className="w-full bg-white rounded-xl px-3 py-2.5 text-xs font-mono text-[#111111] focus:outline-none focus:ring-1 focus:ring-[#18181B]/20"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <select
                      value={wifi.encryption}
                      onChange={(e: any) => setWifi({ ...wifi, encryption: e.target.value })}
                      className="bg-white rounded-xl px-3 py-2.5 text-xs text-[#111111]"
                    >
                      <option value="WPA">WPA / WPA2 / WPA3</option>
                      <option value="WEP">WEP</option>
                      <option value="nopass">Open (no password)</option>
                    </select>
                    <label className="flex items-center gap-2 bg-white rounded-xl px-3 py-2.5 text-[#52525B] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={wifi.hidden}
                        onChange={(e) => setWifi({ ...wifi, hidden: e.target.checked })}
                        className="accent-[#18181B]"
                      />
                      <span>Hidden network</span>
                    </label>
                  </div>
                </div>
              )}

              {activeMode === 'email' && (
                <div className="space-y-2.5 text-xs">
                  <input
                    type="email"
                    placeholder="Recipient email"
                    value={mail.to}
                    onChange={(e) => setMail({ ...mail, to: e.target.value })}
                    className="w-full bg-white rounded-xl px-3 py-2.5 text-xs text-[#111111] focus:outline-none focus:ring-1 focus:ring-[#18181B]/20"
                  />
                  <input
                    type="text"
                    placeholder="Subject"
                    value={mail.subject}
                    onChange={(e) => setMail({ ...mail, subject: e.target.value })}
                    className="w-full bg-white rounded-xl px-3 py-2.5 text-xs text-[#111111] focus:outline-none focus:ring-1 focus:ring-[#18181B]/20"
                  />
                  <textarea
                    rows={2}
                    placeholder="Message body..."
                    value={mail.body}
                    onChange={(e) => setMail({ ...mail, body: e.target.value })}
                    className="w-full bg-white rounded-xl px-3 py-2.5 text-xs text-[#111111] focus:outline-none focus:ring-1 focus:ring-[#18181B]/20"
                  />
                </div>
              )}

              {activeMode === 'sms' && (
                <div className="space-y-2.5 text-xs">
                  <input
                    type="text"
                    placeholder="Phone number (+880...)"
                    value={sms.phone}
                    onChange={(e) => setSms({ ...sms, phone: e.target.value })}
                    className="w-full bg-white rounded-xl px-3 py-2.5 text-xs font-mono text-[#111111] focus:outline-none focus:ring-1 focus:ring-[#18181B]/20"
                  />
                  <textarea
                    rows={2}
                    placeholder="SMS message..."
                    value={sms.message}
                    onChange={(e) => setSms({ ...sms, message: e.target.value })}
                    className="w-full bg-white rounded-xl px-3 py-2.5 text-xs text-[#111111] focus:outline-none focus:ring-1 focus:ring-[#18181B]/20"
                  />
                </div>
              )}

              {activeMode === 'custom' && (
                <textarea
                  rows={4}
                  value={customText}
                  onChange={(e) => setCustomText(e.target.value)}
                  placeholder="Paste text, tokens, or JSON..."
                  className="w-full bg-white rounded-xl p-3 text-xs font-mono text-[#111111] focus:outline-none focus:ring-1 focus:ring-[#18181B]/20"
                />
              )}
            </div>

            <div className="bg-[#F5F5F7] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#111111] flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-[#6B7280]" />
                  Style & options
                </span>
                <button
                  onClick={() => setShowDesignTab(!showDesignTab)}
                  className="text-xs font-medium text-[#52525B] hover:text-[#111111]"
                >
                  {showDesignTab ? 'Hide options' : 'More options'}
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {(['classic', 'slate', 'forest', 'navy', 'amber', 'inverted'] as const).map((presetKey) => {
                  const p = colorPresets[presetKey];
                  return (
                    <button
                      key={presetKey}
                      onClick={() => setThemePreset(presetKey)}
                      className={cn(
                        'p-2 rounded-xl flex flex-col items-center gap-1 transition-all',
                        themePreset === presetKey
                          ? 'bg-white ring-1 ring-[#18181B]'
                          : 'bg-white/60 hover:bg-white'
                      )}
                    >
                      <span
                        className="w-5 h-5 rounded-full border border-black/10"
                        style={{ backgroundColor: p.fg }}
                      />
                      <span className="text-[11px] font-medium text-[#3F3F46]">{p.label}</span>
                    </button>
                  );
                })}
              </div>

              {showDesignTab && (
                <div className="pt-3 border-t border-black/[0.06] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#6B7280]">Recovery</label>
                    <select
                      value={errorLevel}
                      onChange={(e: any) => setErrorLevel(e.target.value)}
                      className="w-full bg-white rounded-lg px-2 py-1.5 text-xs text-[#111111]"
                    >
                      <option value="L">L (7%)</option>
                      <option value="M">M (15%)</option>
                      <option value="Q">Q (25%)</option>
                      <option value="H">H (30%)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#6B7280] tabular-nums">
                      Size: {qrSize}px
                    </label>
                    <input
                      type="range"
                      min="160"
                      max="320"
                      step="20"
                      value={qrSize}
                      onChange={(e) => setQrSize(Number(e.target.value))}
                      className="w-full accent-[#18181B] mt-1.5"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#6B7280]">Margin</label>
                    <button
                      onClick={() => setIncludeMargin(!includeMargin)}
                      className={cn(
                        'w-full py-1.5 rounded-lg text-xs font-semibold transition-colors',
                        includeMargin ? 'bg-[#18181B] text-white' : 'bg-white text-[#52525B]'
                      )}
                    >
                      {includeMargin ? 'On' : 'Off'}
                    </button>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-medium text-[#6B7280]">Center icon</label>
                    <select
                      value={centerIcon}
                      onChange={(e: any) => setCenterIcon(e.target.value)}
                      className="w-full bg-white rounded-lg px-2 py-1.5 text-xs text-[#111111]"
                    >
                      <option value="none">None</option>
                      <option value="globe">Globe</option>
                      <option value="key">Key</option>
                      <option value="shield">Shield</option>
                      <option value="user">User</option>
                      <option value="wifi">WiFi</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center justify-between gap-4 bg-[#F5F5F7] p-5 rounded-2xl">
            <div className="flex flex-col items-center text-center gap-3 w-full">
              <div
                className="p-4 rounded-2xl shadow-sm transition-all border border-black/[0.06]"
                style={{ backgroundColor: activeColors.bg }}
              >
                <div className="relative inline-block">
                  <QRCodeSVG
                    ref={qrRef}
                    value={currentPayload || 'ZX_HUB_DEFAULT'}
                    size={Math.min(qrSize, 220)}
                    level={errorLevel}
                    bgColor={activeColors.bg}
                    fgColor={activeColors.fg}
                    includeMargin={includeMargin}
                  />
                  {centerIcon !== 'none' && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div
                        className="p-1.5 rounded-full border-2 flex items-center justify-center"
                        style={{
                          backgroundColor: activeColors.bg,
                          borderColor: activeColors.fg,
                          color: activeColors.fg,
                        }}
                      >
                        {centerIcon === 'globe' && <Globe className="w-4 h-4" />}
                        {centerIcon === 'key' && <Key className="w-4 h-4" />}
                        {centerIcon === 'shield' && <ShieldCheck className="w-4 h-4" />}
                        {centerIcon === 'user' && <User className="w-4 h-4" />}
                        {centerIcon === 'wifi' && <Wifi className="w-4 h-4" />}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-[#6B7280] tabular-nums uppercase">
                {activeMode} · {currentPayload.length} chars · {new Blob([currentPayload]).size} bytes
              </p>
            </div>

            <div className="w-full bg-white rounded-2xl p-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-[#6B7280]">Payload</span>
                <button
                  onClick={handleCopyText}
                  className="text-[#111111] hover:text-[#52525B] inline-flex items-center gap-1 font-semibold"
                >
                  {copiedText ? <Check className="w-3 h-3 text-[#16A34A]" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedText ? 'Copied' : 'Copy text'}</span>
                </button>
              </div>
              <div className="font-mono text-[11px] text-[#3F3F46] max-h-16 overflow-y-auto break-all">
                {currentPayload || 'Empty payload'}
              </div>
            </div>

            <div className="w-full space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handleDownloadPNG}
                  className="min-h-[42px] py-2.5 px-3 bg-[#18181B] hover:bg-[#27272A] text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PNG</span>
                </button>
                <button
                  onClick={handleDownloadSVG}
                  className="min-h-[42px] py-2.5 px-3 bg-white hover:bg-[#E5E5EA] text-[#111111] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>SVG</span>
                </button>
              </div>

              <button
                onClick={handleCopyImage}
                className="w-full min-h-[40px] py-2 px-3 bg-white hover:bg-[#E5E5EA] text-[#111111] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                {copiedImage ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                    <span>Image copied</span>
                  </>
                ) : (
                  <>
                    <ImageIcon className="w-3.5 h-3.5 text-[#6B7280]" />
                    <span>Copy QR image</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
