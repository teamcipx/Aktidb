import { useState } from 'react';
import { X, Download, FileText, Image as ImageIcon, Eye, EyeOff, Copy, Check, QrCode } from 'lucide-react';
import { toPng } from 'html-to-image';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { cn } from '../lib/utils';
import QRCodeModal from './QRCodeModal';

export default function AccountDetailsModal({ account, type, onClose }: any) {
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [qrModalData, setQrModalData] = useState<{
    title?: string;
    subtitle?: string;
    data?: any;
    value?: string;
  } | null>(null);

  if (!account) return null;

  const handleCopy = (value: string, fieldName: string) => {
    navigator.clipboard.writeText(value);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const getVisibleData = () => {
    const data = { ...account };
    delete data.id;
    delete data._type;
    return data;
  };

  const ts = format(new Date(), 'yyyy-MM-dd-HHmm');
  const filenameBase = `zxhub_${type}_${account.name ? account.name.replace(/\s+/g, '_') : 'account'}_${ts}`;

  const exportCSV = () => {
    const data = getVisibleData();
    const rows = [
      Object.keys(data).join(','),
      Object.values(data)
        .map((v) => `"${String(v || '').replace(/"/g, '""')}"`)
        .join(','),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${filenameBase}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportIMG = async () => {
    const el = document.getElementById('account-details-print-area');
    if (!el) return;
    const dataUrl = await toPng(el, {
      pixelRatio: 3,
      backgroundColor: '#ffffff',
      filter: (node: any) => !node.classList?.contains('export-hide'),
    });
    const link = document.createElement('a');
    link.download = `${filenameBase}.png`;
    link.href = dataUrl;
    link.click();
  };

  const metadataFields = ['creation_date', 'update_date', 'dob'];

  const exportPDF = () => {
    const doc = new jsPDF('p', 'mm', 'a4');

    doc.setFillColor(24, 24, 27);
    doc.rect(0, 0, 210, 38, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('ZX HUB — ACCOUNT RECORD', 14, 17);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(212, 212, 216);
    doc.text(`Category: ${String(type).toUpperCase().replace('_', ' ')} | ${account.name || account.email || 'N/A'}`, 14, 25);
    doc.text(`Generated: ${format(new Date(), 'PPpp')} | Status: ${(account.status || 'Uncompleted').toUpperCase()}`, 14, 32);

    let currentY = 48;

    doc.setFillColor(245, 245, 247);
    doc.setDrawColor(228, 228, 231);
    doc.roundedRect(14, currentY, 182, 22, 3, 3, 'FD');

    doc.setTextColor(17, 17, 17);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(account.name || 'Unnamed Account', 20, currentY + 9);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(82, 82, 91);
    doc.text(`Contact: ${account.email || account.phone || '—'} | Status: ${account.status || 'Uncompleted'}`, 20, currentY + 16);

    currentY += 30;

    if (account.email || account.password || account.phone || account.username) {
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(24, 24, 27);
      doc.text('Credentials', 14, currentY);
      currentY += 4;

      const credBody = [
        account.name ? ['Account Name', String(account.name)] : null,
        account.email ? ['Email', String(account.email)] : null,
        account.username ? ['Username', String(account.username)] : null,
        account.password ? ['Password', String(account.password)] : null,
        account.phone ? ['Phone', String(account.phone)] : null,
        account.two_fa || account.two_factor_secret
          ? ['2FA Secret', String(account.two_fa || account.two_factor_secret)]
          : null,
        account.recovery_email ? ['Recovery Email', String(account.recovery_email)] : null,
        account.recovery_phone ? ['Recovery Phone', String(account.recovery_phone)] : null,
      ].filter(Boolean) as string[][];

      autoTable(doc, {
        startY: currentY,
        head: [['Field', 'Value']],
        body: credBody,
        theme: 'grid',
        headStyles: { fillColor: [24, 24, 27], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
        bodyStyles: { fontSize: 8.5, textColor: [39, 39, 42] },
        columnStyles: { 0: { cellWidth: 50, fontStyle: 'bold' }, 1: { cellWidth: 132 } },
        margin: { left: 14, right: 14 },
      });

      currentY = (doc as any).lastAutoTable.finalY + 10;
    }

    const excludeKeys = [
      'id', 'user_id', 'name', 'email', 'username', 'password', 'phone',
      'two_fa', 'two_factor_secret', 'recovery_email', 'recovery_phone', 'note', 'status',
    ];
    const otherEntries = Object.entries(getVisibleData()).filter(([k]) => !excludeKeys.includes(k) && account[k]);

    if (otherEntries.length > 0) {
      if (currentY > 230) {
        doc.addPage();
        currentY = 20;
      }

      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(24, 24, 27);
      doc.text('Additional Fields', 14, currentY);
      currentY += 4;

      const otherBody = otherEntries.map(([k, v]) => {
        let valStr = String(v || '-');
        if (metadataFields.includes(k) && v) {
          try {
            valStr = format(new Date(v as string), 'PPP');
          } catch {
            valStr = String(v);
          }
        }
        return [k.replace(/_/g, ' ').toUpperCase(), valStr];
      });

      autoTable(doc, {
        startY: currentY,
        head: [['Field', 'Value']],
        body: otherBody,
        theme: 'grid',
        headStyles: { fillColor: [24, 24, 27], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
        bodyStyles: { fontSize: 8.5, textColor: [39, 39, 42] },
        columnStyles: { 0: { cellWidth: 50, fontStyle: 'bold' }, 1: { cellWidth: 132 } },
        margin: { left: 14, right: 14 },
      });
    }

    doc.save(`${filenameBase}.pdf`);
  };

  const fields = Object.entries(getVisibleData()).filter(([k]) => k !== 'password');
  const sensitiveFields = [
    'two_fa', 'two_fa_code', 'master_password', 'secret_answer', 'db_pass', 'recovery_code',
    'nid_number', 'pass_number', 'anon_key', 'phone', 'email', 'api_key', 'smtp_key', 'token',
    'admin_password', 'admin_email', 'link', 'github_repo', 'vercel_account', 'supabase_details',
    'ai_studio_details', 'brevo_account',
  ];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs overflow-y-auto font-sans">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh] overflow-hidden text-[#111111]">
        <div className="flex justify-between items-center px-6 py-4 border-b border-black/[0.06] shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#111111] font-display">Account Details</h2>
            <p className="text-xs text-[#6B7280] capitalize">{String(type).replace('_', ' ')}</p>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() =>
                setQrModalData({
                  title: `${account.name || 'Account'} QR Code`,
                  subtitle: `Scan details for ${account.name || account.email || 'record'}`,
                  data: account,
                })
              }
              title="Generate QR Code"
              className="min-h-[36px] px-3 bg-[#18181B] hover:bg-[#27272A] text-white rounded-full transition-colors inline-flex items-center gap-1.5 text-xs font-semibold mr-1"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">QR Code</span>
            </button>
            <button
              onClick={exportCSV}
              title="Export CSV"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#52525B] hover:text-[#111111] hover:bg-[#F5F5F7] rounded-full transition-colors"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={exportIMG}
              title="Export Image"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#52525B] hover:text-[#111111] hover:bg-[#F5F5F7] rounded-full transition-colors"
            >
              <ImageIcon className="w-4 h-4" />
            </button>
            <button
              onClick={exportPDF}
              title="Export PDF"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#52525B] hover:text-[#111111] hover:bg-[#F5F5F7] rounded-full transition-colors"
            >
              <FileText className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#6B7280] hover:text-[#111111] hover:bg-[#F5F5F7] rounded-full transition-colors ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto flex-1 p-5 sm:p-6 bg-[#F5F5F7]">
          <div id="account-details-print-area" className="bg-white rounded-2xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start pb-5 border-b border-black/[0.06] gap-2">
              <div className="min-w-0">
                <h1 className="text-xl font-bold text-[#111111] font-display truncate">
                  {account.name || 'Unnamed Account'}
                </h1>
                <p className="text-sm text-[#6B7280] mt-0.5 truncate">
                  {account.email || account.phone || 'No direct contact'}
                </p>
              </div>
              <span
                className={cn(
                  'text-xs font-semibold shrink-0',
                  account.status === 'Complete' ? 'text-[#16A34A]' : 'text-[#D97706]'
                )}
              >
                {account.status === 'Complete' ? 'Complete' : 'Pending'}
              </span>
            </div>

            {account.password && (
              <div className="p-4 bg-[#F5F5F7] rounded-2xl">
                <p className="text-[11px] font-medium text-[#6B7280] mb-1.5">Password</p>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-lg font-semibold text-[#111111] tracking-wide truncate">
                    {showPassword ? account.password : '••••••••••••'}
                  </span>
                  <div className="flex items-center gap-1.5 export-hide shrink-0">
                    <button
                      onClick={() => handleCopy(account.password, 'main_password')}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center bg-white rounded-xl hover:bg-[#E5E5EA] text-[#111111] transition-colors"
                      title="Copy Password"
                    >
                      {copiedField === 'main_password' ? (
                        <Check className="w-4 h-4 text-[#16A34A]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => setShowPassword(!showPassword)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center bg-white rounded-xl hover:bg-[#E5E5EA] text-[#111111] transition-colors"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
              {fields.map(([key, value]) => {
                const displayKey = key.replace(/_/g, ' ');
                let displayValue = String(value || '—');
                if (metadataFields.includes(key) && value) {
                  try {
                    displayValue = format(new Date(value as string), 'PPP');
                  } catch {
                    displayValue = String(value);
                  }
                }
                const isSensitive = sensitiveFields.includes(key) && value;

                return (
                  <div key={key} className="border-b border-black/[0.05] pb-3 group">
                    <span className="text-[11px] font-medium text-[#9CA3AF] capitalize block mb-0.5">
                      {displayKey}
                    </span>
                    <div className="flex justify-between items-center gap-2">
                      <span
                        className={cn(
                          'text-sm break-words flex-1 text-[#111111]',
                          isSensitive ? 'font-mono font-medium text-[13px]' : 'font-medium'
                        )}
                      >
                        {displayValue}
                      </span>
                      {isSensitive && (
                        <div className="flex items-center gap-1 export-hide shrink-0">
                          <button
                            onClick={() =>
                              setQrModalData({
                                title: `${displayKey} QR Code`,
                                subtitle: `Scan ${displayKey}`,
                                value: String(value),
                              })
                            }
                            className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#111111] hover:bg-[#F5F5F7]"
                            title="QR Code"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleCopy(String(value), key)}
                            className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-[#111111] hover:bg-[#F5F5F7]"
                            title="Copy"
                          >
                            {copiedField === key ? (
                              <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {account.note && (
              <div className="pt-2">
                <span className="text-[11px] font-medium text-[#9CA3AF] block mb-1.5">Notes</span>
                <div className="text-sm text-[#3F3F46] bg-[#F5F5F7] p-4 rounded-2xl whitespace-pre-wrap leading-relaxed">
                  {account.note}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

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
