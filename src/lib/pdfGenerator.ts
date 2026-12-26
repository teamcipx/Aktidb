import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { getCategoryConfig, TABLE_TO_CATEGORY } from './vaultConfig';

// Palette: clean monochrome editorial with disciplined semantic accents
const COLOR = {
  obsidian: [24, 24, 27] as [number, number, number],       // #18181B
  ink: [17, 17, 17] as [number, number, number],            // #111111
  body: [63, 63, 70] as [number, number, number],           // #3F3F46
  muted: [113, 113, 122] as [number, number, number],       // #71717A
  subtle: [161, 161, 170] as [number, number, number],      // #A1A1AA
  hairline: [228, 228, 231] as [number, number, number],    // #E4E4E7
  rowBorder: [240, 240, 243] as [number, number, number],   // #F0F0F3
  paperTint: [245, 245, 247] as [number, number, number],   // #F5F5F7
  altRow: [250, 250, 251] as [number, number, number],      // #FAFAFB
  white: [255, 255, 255] as [number, number, number],
  emerald: [21, 128, 61] as [number, number, number],       // #15803D
  emeraldBg: [240, 253, 244] as [number, number, number],   // #F0FDF4
  amber: [180, 83, 9] as [number, number, number],          // #B45309
  amberBg: [255, 251, 235] as [number, number, number],     // #FFFBEB
  rose: [190, 18, 60] as [number, number, number],          // #BE123C
  roseBg: [255, 241, 242] as [number, number, number],      // #FFF1F2
};

const DATE_FIELDS = ['creation_date', 'update_date', 'dob', 'created_at', 'updated_at'];

const MONO_FIELDS = new Set([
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
  'nid_number',
  'pass_number',
  'email',
  'admin_email',
  'recovery_email',
  'phone',
  'recovery_phone',
  'username',
  'link',
  'url',
  'profile_link',
  'github_repo',
]);

function safeText(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, '');
}

function formatFieldLabel(key: string): string {
  const custom: Record<string, string> = {
    fb: 'Facebook',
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
    creation_date: 'Creation Date',
    update_date: 'Last Updated',
    created_at: 'Saved On',
    updated_at: 'Modified On',
  };
  if (custom[key]) return custom[key];
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (l) => l.toUpperCase());
}

function formatFieldValue(key: string, val: unknown): string {
  if (val === null || val === undefined || val === '') return '-';
  if (DATE_FIELDS.includes(key)) {
    try {
      const d = new Date(String(val));
      if (!isNaN(d.getTime())) return format(d, 'MMM d, yyyy');
    } catch {
      // fall through
    }
  }
  return safeText(val) || '-';
}

function drawMasthead(
  doc: jsPDF,
  title: string,
  subtitle: string,
  rightBadge: string,
  rightMeta: string
) {
  const pageW = doc.internal.pageSize.getWidth();
  const margin = pageW > 220 ? 14 : 16;

  // Top obsidian rule strip
  doc.setFillColor(...COLOR.obsidian);
  doc.rect(0, 0, pageW, 3.2, 'F');

  // Subtle paper masthead band
  doc.setFillColor(...COLOR.white);
  doc.rect(0, 3.2, pageW, 28, 'F');

  // Brand mark box
  doc.setFillColor(...COLOR.obsidian);
  doc.roundedRect(margin, 10, 9.5, 9.5, 2, 2, 'F');
  doc.setTextColor(...COLOR.white);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('ZX', margin + 4.75, 16.3, { align: 'center' });

  // Title + subtitle
  doc.setTextColor(...COLOR.ink);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(safeText(title), margin + 13.5, 14.5);

  doc.setTextColor(...COLOR.muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(safeText(subtitle), margin + 13.5, 20.2);

  // Right-side pill & timestamp
  const isRedacted = rightBadge.toLowerCase().includes('redact') || rightBadge.toLowerCase().includes('without');
  const badgeW = Math.max(doc.getTextWidth(rightBadge) * 0.72 + 12, 28);
  const badgeX = pageW - margin - badgeW;

  doc.setFillColor(...(isRedacted ? COLOR.emeraldBg : COLOR.amberBg));
  doc.roundedRect(badgeX, 10.2, badgeW, 6.2, 3, 3, 'F');
  doc.setTextColor(...(isRedacted ? COLOR.emerald : COLOR.amber));
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.text(safeText(rightBadge).toUpperCase(), badgeX + badgeW / 2, 14.4, { align: 'center' });

  doc.setTextColor(...COLOR.subtle);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(safeText(rightMeta), pageW - margin, 21.2, { align: 'right' });

  // Crisp bottom hairline
  doc.setDrawColor(...COLOR.hairline);
  doc.setLineWidth(0.35);
  doc.line(margin, 27.5, pageW - margin, 27.5);
}

function drawFooterOnAllPages(doc: jsPDF, docLabel: string) {
  const pageCount = doc.getNumberOfPages();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = pageW > 220 ? 14 : 16;

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(...COLOR.hairline);
    doc.setLineWidth(0.25);
    doc.line(margin, pageH - 12.5, pageW - margin, pageH - 12.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(...COLOR.subtle);
    doc.text(safeText(`${docLabel}  *  Private & Confidential`), margin, pageH - 7.8);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...COLOR.muted);
    doc.text(`Page ${i} of ${pageCount}`, pageW - margin, pageH - 7.8, { align: 'right' });
  }
}

function drawKpiRow(
  doc: jsPDF,
  items: { label: string; value: string; accent?: [number, number, number] }[],
  y: number,
  margin: number
) {
  const pageW = doc.internal.pageSize.getWidth();
  const gap = 3.5;
  const totalW = pageW - margin * 2;
  const cardW = (totalW - gap * (items.length - 1)) / items.length;
  const cardH = 18;

  items.forEach((item, idx) => {
    const x = margin + idx * (cardW + gap);
    const isHero = idx === 0;

    if (isHero) {
      doc.setFillColor(...COLOR.obsidian);
      doc.roundedRect(x, y, cardW, cardH, 2.5, 2.5, 'F');
      doc.setTextColor(212, 212, 216);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.text(safeText(item.label).toUpperCase(), x + 4.5, y + 6.2);

      doc.setTextColor(...COLOR.white);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13.5);
      doc.text(safeText(item.value), x + 4.5, y + 13.5);
    } else {
      doc.setFillColor(...COLOR.paperTint);
      doc.setDrawColor(...COLOR.hairline);
      doc.setLineWidth(0.2);
      doc.roundedRect(x, y, cardW, cardH, 2.5, 2.5, 'FD');

      doc.setTextColor(...COLOR.muted);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7);
      doc.text(safeText(item.label).toUpperCase(), x + 4.5, y + 6.2);

      doc.setTextColor(...(item.accent || COLOR.ink));
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text(safeText(item.value), x + 4.5, y + 13.5);
    }
  });

  return y + cardH;
}

function drawSectionHeading(doc: jsPDF, title: string, countText: string | null, y: number, margin: number) {
  const pageW = doc.internal.pageSize.getWidth();
  doc.setFillColor(...COLOR.obsidian);
  doc.rect(margin, y - 3.6, 1.8, 4.6, 'F');

  doc.setTextColor(...COLOR.ink);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(safeText(title), margin + 4.2, y);

  if (countText) {
    doc.setTextColor(...COLOR.subtle);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(safeText(countText), pageW - margin, y, { align: 'right' });
  }

  return y + 4.5;
}

/* -------------------------------------------------------------------------- */
/*  1. SINGLE ACCOUNT RECORD PDF                                              */
/* -------------------------------------------------------------------------- */
export function exportAccountRecordPDF(options: {
  account: Record<string, any>;
  category: string;
  includePassword?: boolean;
  qrDataUrl?: string | null;
}) {
  const { account, category, includePassword = true, qrDataUrl } = options;
  const catConfig = getCategoryConfig(category);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 16;
  const pageW = doc.internal.pageSize.getWidth();
  const contentW = pageW - margin * 2;
  const nowStr = format(new Date(), 'MMM d, yyyy  HH:mm');

  drawMasthead(
    doc,
    'Account Record',
    `ZX Hub  *  ${catConfig.label}`,
    includePassword ? 'Full Credentials' : 'Redacted',
    nowStr
  );

  // Hero Identity Card
  let y = 34;
  const hasQr = Boolean(qrDataUrl);
  const heroH = hasQr ? 34 : 26;

  doc.setFillColor(...COLOR.paperTint);
  doc.setDrawColor(...COLOR.hairline);
  doc.setLineWidth(0.25);
  doc.roundedRect(margin, y, contentW, heroH, 3.5, 3.5, 'FD');

  const isDone = account.status === 'Complete';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...(isDone ? COLOR.emerald : COLOR.amber));
  doc.text((isDone ? 'COMPLETE' : 'PENDING') + '  *  ' + catConfig.label.toUpperCase(), margin + 6, y + 8);

  const maxTitleW = hasQr ? contentW - 44 : contentW - 12;
  const titleText = safeText(account.name || account.title || account.email || 'Unnamed Record');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16.5);
  doc.setTextColor(...COLOR.ink);
  const titleLines = doc.splitTextToSize(titleText, maxTitleW);
  doc.text(titleLines[0] || titleText, margin + 6, y + 16);

  const subText = safeText(
    account.email || account.phone || account.username || account.link || account.url || 'Stored vault record'
  );
  doc.setFont('courier', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLOR.body);
  doc.text(doc.splitTextToSize(subText, maxTitleW)[0] || subText, margin + 6, y + 22.2);

  if (account.created_at || account.creation_date) {
    const rawDate = account.creation_date || account.created_at;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLOR.subtle);
    doc.text(`Created: ${formatFieldValue('creation_date', rawDate)}`, margin + 6, y + (hasQr ? 29 : 22.2 + 5.2));
  }

  if (hasQr && qrDataUrl) {
    const qrBox = 24;
    const qrX = margin + contentW - qrBox - 5;
    const qrY = y + 5;
    doc.setFillColor(...COLOR.white);
    doc.setDrawColor(...COLOR.hairline);
    doc.setLineWidth(0.2);
    doc.roundedRect(qrX, qrY, qrBox, qrBox, 2, 2, 'FD');
    try {
      doc.addImage(qrDataUrl, 'PNG', qrX + 1.5, qrY + 1.5, qrBox - 3, qrBox - 3);
    } catch {
      // ignore if image fails
    }
  }

  y += heroH + 9;

  // Prepare grouped field lists
  const excludeSystem = new Set(['id', 'user_id', '_type', 'note', 'description', 'status']);
  const primaryKeys = [
    'name',
    'title',
    'email',
    'admin_email',
    'username',
    'phone',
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
    'recovery_email',
    'recovery_phone',
    'recovery_code',
  ];
  const secretKeys = new Set([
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

  const credRows: [string, string, boolean][] = [];
  primaryKeys.forEach((key) => {
    if (account[key] !== undefined && account[key] !== null && String(account[key]).trim() !== '') {
      const value = !includePassword && secretKeys.has(key)
        ? '********** (Redacted)'
        : formatFieldValue(key, account[key]);
      credRows.push([formatFieldLabel(key), value, MONO_FIELDS.has(key)]);
    }
  });

  if (credRows.length > 0) {
    y = drawSectionHeading(doc, 'Credentials & Access', `${credRows.length} fields`, y, margin);

    autoTable(doc, {
      startY: y,
      head: [['FIELD', 'VALUE']],
      body: credRows.map(([l, v]) => [l, v]),
      theme: 'plain',
      margin: { left: margin, right: margin },
      styles: {
        cellPadding: { top: 3.1, bottom: 3.1, left: 3, right: 3 },
        fontSize: 8.6,
        textColor: COLOR.body,
        lineColor: COLOR.rowBorder,
        lineWidth: { bottom: 0.2 },
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: COLOR.white,
        textColor: COLOR.subtle,
        fontStyle: 'bold',
        fontSize: 7,
        cellPadding: { top: 2, bottom: 2.5, left: 3, right: 3 },
        lineColor: COLOR.obsidian,
        lineWidth: { bottom: 0.45 },
      },
      alternateRowStyles: { fillColor: COLOR.altRow },
      columnStyles: {
        0: { cellWidth: 48, fontStyle: 'bold', textColor: COLOR.muted, fontSize: 8 },
        1: { cellWidth: contentW - 48 },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 1) {
          const isMono = credRows[data.row.index]?.[2];
          if (isMono) {
            data.cell.styles.font = 'courier';
            data.cell.styles.fontSize = 8.4;
            data.cell.styles.textColor = COLOR.ink;
          }
        }
      },
    });

    y = (doc as any).lastAutoTable.finalY + 9;
  }

  const used = new Set([...excludeSystem, ...primaryKeys]);
  const extraRows: [string, string, boolean][] = Object.entries(account)
    .filter(([k, v]) => !used.has(k) && v !== null && v !== undefined && String(v).trim() !== '')
    .map(([k, v]) => {
      const value = !includePassword && secretKeys.has(k)
        ? '********** (Redacted)'
        : formatFieldValue(k, v);
      return [formatFieldLabel(k), value, MONO_FIELDS.has(k)];
    });

  if (extraRows.length > 0) {
    if (y > 242) {
      doc.addPage();
      y = 20;
    }
    y = drawSectionHeading(doc, 'Additional Details', `${extraRows.length} fields`, y, margin);

    autoTable(doc, {
      startY: y,
      head: [['FIELD', 'VALUE']],
      body: extraRows.map(([l, v]) => [l, v]),
      theme: 'plain',
      margin: { left: margin, right: margin },
      styles: {
        cellPadding: { top: 2.8, bottom: 2.8, left: 3, right: 3 },
        fontSize: 8.5,
        textColor: COLOR.body,
        lineColor: COLOR.rowBorder,
        lineWidth: { bottom: 0.2 },
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: COLOR.white,
        textColor: COLOR.subtle,
        fontStyle: 'bold',
        fontSize: 7,
        cellPadding: { top: 2, bottom: 2.5, left: 3, right: 3 },
        lineColor: COLOR.obsidian,
        lineWidth: { bottom: 0.45 },
      },
      alternateRowStyles: { fillColor: COLOR.altRow },
      columnStyles: {
        0: { cellWidth: 48, fontStyle: 'bold', textColor: COLOR.muted, fontSize: 8 },
        1: { cellWidth: contentW - 48 },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 1) {
          const isMono = extraRows[data.row.index]?.[2];
          if (isMono) {
            data.cell.styles.font = 'courier';
            data.cell.styles.fontSize = 8.2;
            data.cell.styles.textColor = COLOR.ink;
          }
        }
      },
    });

    y = (doc as any).lastAutoTable.finalY + 9;
  }

  // Notes / Description Callout
  const noteText = safeText(account.note || account.description || '');
  if (noteText) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    const wrapped = doc.splitTextToSize(noteText, contentW - 10);
    const boxH = Math.max(16, wrapped.length * 4.4 + 9);

    if (y + boxH + 14 > doc.internal.pageSize.getHeight() - 18) {
      doc.addPage();
      y = 20;
    }

    y = drawSectionHeading(doc, 'Notes & Documentation', null, y, margin);
    doc.setFillColor(...COLOR.paperTint);
    doc.setDrawColor(...COLOR.hairline);
    doc.setLineWidth(0.2);
    doc.roundedRect(margin, y, contentW, boxH, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.6);
    doc.setTextColor(...COLOR.body);
    doc.text(wrapped, margin + 5, y + 6.5, { lineHeightFactor: 1.38 });
  }

  drawFooterOnAllPages(doc, `ZX Hub  *  ${catConfig.label} Record`);

  const ts = format(new Date(), 'yyyy-MM-dd-HHmm');
  const safeName = String(account.name || account.title || 'account')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 40);
  doc.save(`zxhub_${catConfig.id}_${safeName}_${ts}.pdf`);
}

/* -------------------------------------------------------------------------- */
/*  2. FULL VAULT EXECUTIVE REPORT PDF                                        */
/* -------------------------------------------------------------------------- */
export function exportFullVaultPDF(options: {
  allData: Record<string, any[]>;
  tables: string[];
  includePassword: boolean;
}) {
  const { allData, tables, includePassword } = options;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 16;
  const pageW = doc.internal.pageSize.getWidth();
  const contentW = pageW - margin * 2;
  const nowStr = format(new Date(), 'MMM d, yyyy  HH:mm');

  let totalCount = 0;
  let completeCount = 0;
  let activeCollections = 0;

  const breakdown: { label: string; count: number; color: [number, number, number] }[] = [];

  tables.forEach((table) => {
    const records = allData[table] || [];
    if (records.length > 0) {
      activeCollections += 1;
      totalCount += records.length;
      completeCount += records.filter((r) => r.status === 'Complete').length;
      const meta = TABLE_TO_CATEGORY[table];
      const hex = meta?.accent || '#18181B';
      const r = parseInt(hex.slice(1, 3), 16) || 24;
      const g = parseInt(hex.slice(3, 5), 16) || 24;
      const b = parseInt(hex.slice(5, 7), 16) || 27;
      breakdown.push({ label: meta?.label || table, count: records.length, color: [r, g, b] });
    }
  });

  const pendingCount = totalCount - completeCount;

  drawMasthead(
    doc,
    'Vault Executive Report',
    'Complete Inventory & Credential Summary',
    includePassword ? 'Full Credentials' : 'Redacted',
    nowStr
  );

  // KPI strip
  let y = drawKpiRow(
    doc,
    [
      { label: 'Total Assets', value: String(totalCount) },
      { label: 'Collections', value: String(activeCollections) },
      { label: 'Completed', value: String(completeCount), accent: COLOR.emerald },
      { label: 'Pending', value: String(pendingCount), accent: COLOR.amber },
    ],
    35,
    margin
  );

  y += 10;

  // Collection Distribution Vector Bar Chart
  if (breakdown.length > 0) {
    breakdown.sort((a, b) => b.count - a.count);
    y = drawSectionHeading(doc, 'Distribution by Collection', `${totalCount} total records`, y, margin);

    const cardPad = 6;
    const rowH = 6.8;
    const chartH = cardPad * 2 + breakdown.length * rowH;
    doc.setFillColor(...COLOR.white);
    doc.setDrawColor(...COLOR.hairline);
    doc.setLineWidth(0.25);
    doc.roundedRect(margin, y, contentW, chartH, 3, 3, 'FD');

    const maxCount = Math.max(...breakdown.map((b) => b.count), 1);
    const labelW = 36;
    const countW = 24;
    const barMaxW = contentW - cardPad * 2 - labelW - countW;

    breakdown.forEach((item, idx) => {
      const ry = y + cardPad + idx * rowH + 4.2;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COLOR.body);
      doc.text(safeText(item.label), margin + cardPad, ry);

      const barX = margin + cardPad + labelW;
      doc.setFillColor(...COLOR.paperTint);
      doc.roundedRect(barX, ry - 2.9, barMaxW, 3.6, 1.5, 1.5, 'F');

      const fillW = Math.max((item.count / maxCount) * barMaxW, 2.5);
      doc.setFillColor(...item.color);
      doc.roundedRect(barX, ry - 2.9, fillW, 3.6, 1.5, 1.5, 'F');

      const pct = totalCount > 0 ? Math.round((item.count / totalCount) * 100) : 0;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.6);
      doc.setTextColor(...COLOR.ink);
      doc.text(`${item.count}  (${pct}%)`, margin + contentW - cardPad, ry, { align: 'right' });
    });

    y += chartH + 10;
  }

  // Category Tables
  tables.forEach((table) => {
    const records = allData[table] || [];
    if (records.length === 0) return;

    const meta = TABLE_TO_CATEGORY[table] || { label: table, colName: 'Identifier' };

    if (y > 238) {
      doc.addPage();
      y = 18;
    }

    y = drawSectionHeading(
      doc,
      meta.label,
      `${records.length} ${records.length === 1 ? 'entry' : 'entries'}`,
      y,
      margin
    );

    const head = [['#', meta.colName.toUpperCase(), 'USER / CONTACT', includePassword ? 'DETAILS & CREDENTIALS' : 'SUMMARY', 'STATUS']];
    const body = records.map((r, i) => {
      const idCol = safeText(r.name || r.title || r.username || r.project_name || r.account_name || 'Unnamed');
      const contact = safeText(r.email || r.phone || r.link || r.url || '-');

      const parts = [
        r.email ? `Email: ${safeText(r.email)}` : '',
        r.username ? `User: ${safeText(r.username)}` : '',
        includePassword && r.password ? `Pass: ${safeText(r.password)}` : !includePassword && r.password ? 'Pass: ******' : '',
        includePassword && r.admin_password ? `Admin: ${safeText(r.admin_password)}` : '',
        includePassword && r.master_password ? `Master: ${safeText(r.master_password)}` : '',
        includePassword && r.db_pass ? `DB: ${safeText(r.db_pass)}` : '',
        r.recovery_email ? `Recovery: ${safeText(r.recovery_email)}` : '',
        r.two_fa || r.two_factor_secret ? `2FA: ${safeText(r.two_fa || r.two_factor_secret)}` : '',
        includePassword && r.api_key ? `API: ${safeText(r.api_key)}` : '',
        includePassword && r.smtp_key ? `SMTP: ${safeText(r.smtp_key)}` : '',
        includePassword && r.token ? `Token: ${safeText(r.token)}` : '',
        r.purpose ? `Purpose: ${safeText(r.purpose)}` : '',
        r.description ? safeText(String(r.description).slice(0, 60)) : '',
        r.note ? `Note: ${safeText(String(r.note).slice(0, 60))}` : '',
      ].filter(Boolean);

      const status = r.status === 'Complete' ? 'Done' : r.status ? 'Pending' : 'Active';
      return [String(i + 1), idCol, contact, parts.length ? parts.join('\n') : '-', status];
    });

    autoTable(doc, {
      startY: y,
      head,
      body,
      theme: 'plain',
      margin: { left: margin, right: margin, bottom: 18 },
      styles: {
        fontSize: 7.6,
        textColor: COLOR.body,
        cellPadding: { top: 2.6, bottom: 2.6, left: 2.4, right: 2.4 },
        lineColor: COLOR.rowBorder,
        lineWidth: { bottom: 0.2 },
        overflow: 'linebreak',
        valign: 'top',
      },
      headStyles: {
        fillColor: COLOR.white,
        textColor: COLOR.subtle,
        fontSize: 6.7,
        fontStyle: 'bold',
        cellPadding: { top: 2, bottom: 2.2, left: 2.4, right: 2.4 },
        lineColor: COLOR.obsidian,
        lineWidth: { bottom: 0.45 },
      },
      alternateRowStyles: { fillColor: COLOR.altRow },
      columnStyles: {
        0: { cellWidth: 8, halign: 'center', textColor: COLOR.subtle },
        1: { cellWidth: 34, fontStyle: 'bold', textColor: COLOR.ink },
        2: { cellWidth: 42, font: 'courier', fontSize: 7.2 },
        3: { cellWidth: contentW - 102, font: 'courier', fontSize: 7.1 },
        4: { cellWidth: 18, halign: 'right', fontStyle: 'bold', fontSize: 7.1 },
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 4) {
          const val = String(data.cell.raw || '');
          data.cell.styles.textColor = val === 'Done' || val === 'Active' ? COLOR.emerald : COLOR.amber;
        }
      },
    });

    y = (doc as any).lastAutoTable.finalY + 9;
  });

  drawFooterOnAllPages(doc, 'ZX Hub Vault Executive Report');

  const modeTag = includePassword ? 'full_credentials' : 'redacted';
  doc.save(`zxhub_vault_report_${modeTag}_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
}

/* -------------------------------------------------------------------------- */
/*  3. UNIVERSAL SEARCH EXPORT PDF (Landscape A4)                             */
/* -------------------------------------------------------------------------- */
export function exportSearchResultsPDF(options: {
  items: { item: any; category: string }[];
  categoryLabel: string;
  searchTerm?: string;
  statusFilter: string;
  includePassword: boolean;
}) {
  const { items, categoryLabel, searchTerm, statusFilter, includePassword } = options;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const margin = 14;
  const pageW = doc.internal.pageSize.getWidth();
  const contentW = pageW - margin * 2;
  const nowStr = format(new Date(), 'MMM d, yyyy  HH:mm');

  const filterSummary = [
    `Category: ${categoryLabel}`,
    `Status: ${statusFilter === 'ALL' ? 'All' : statusFilter === 'Complete' ? 'Done' : 'Pending'}`,
    searchTerm ? `Query: "${searchTerm}"` : '',
  ]
    .filter(Boolean)
    .join('  *  ');

  drawMasthead(
    doc,
    'Vault Search Export',
    filterSummary,
    includePassword ? 'Full Credentials' : 'Redacted',
    nowStr
  );

  const completeCount = items.filter(({ item }) => item.status === 'Complete').length;
  const pendingCount = items.length - completeCount;

  const y = drawKpiRow(
    doc,
    [
      { label: 'Exported Records', value: String(items.length) },
      { label: 'Completed', value: String(completeCount), accent: COLOR.emerald },
      { label: 'Pending', value: String(pendingCount), accent: COLOR.amber },
      { label: 'Security Mode', value: includePassword ? 'Full' : 'Safe' },
    ],
    34,
    margin
  );

  const headers = [['#', 'CATEGORY', 'NAME / TITLE', 'USER / EMAIL / PHONE', includePassword ? 'SECRET / KEY' : 'SECRET', 'LINK / URL', 'STATUS']];
  const rows = items.map(({ item, category }, idx) => {
    const cfg = getCategoryConfig(category);
    const rawSecret =
      item.password || item.admin_password || item.api_key || item.token || item.anon_key || '';
    return [
      String(idx + 1),
      cfg.label,
      safeText(item.name || item.title || item.first_channel_name || 'Unnamed'),
      safeText(item.email || item.username || item.phone || item.admin_email || '-'),
      rawSecret ? (includePassword ? safeText(rawSecret) : '********') : '-',
      safeText(item.link || item.url || item.profile_link || '-'),
      item.status === 'Complete' ? 'Done' : 'Pending',
    ];
  });

  autoTable(doc, {
    startY: y + 8,
    head: headers,
    body: rows,
    theme: 'plain',
    margin: { left: margin, right: margin, bottom: 18 },
    styles: {
      fontSize: 7.7,
      cellPadding: { top: 2.8, bottom: 2.8, left: 2.5, right: 2.5 },
      textColor: COLOR.body,
      lineColor: COLOR.rowBorder,
      lineWidth: { bottom: 0.2 },
      overflow: 'linebreak',
      valign: 'top',
    },
    headStyles: {
      fillColor: COLOR.white,
      textColor: COLOR.subtle,
      fontStyle: 'bold',
      fontSize: 6.9,
      cellPadding: { top: 2.2, bottom: 2.5, left: 2.5, right: 2.5 },
      lineColor: COLOR.obsidian,
      lineWidth: { bottom: 0.45 },
    },
    alternateRowStyles: { fillColor: COLOR.altRow },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center', textColor: COLOR.subtle },
      1: { cellWidth: 26, textColor: COLOR.muted, fontStyle: 'bold', fontSize: 7.3 },
      2: { cellWidth: 46, textColor: COLOR.ink, fontStyle: 'bold' },
      3: { cellWidth: 52, font: 'courier', fontSize: 7.4 },
      4: { cellWidth: 54, font: 'courier', fontSize: 7.4 },
      5: { cellWidth: contentW - 205, font: 'courier', fontSize: 7.1, textColor: COLOR.muted },
      6: { cellWidth: 18, halign: 'right', fontStyle: 'bold', fontSize: 7.2 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 6) {
        data.cell.styles.textColor =
          String(data.cell.raw) === 'Done' ? COLOR.emerald : COLOR.amber;
      }
    },
  });

  drawFooterOnAllPages(doc, `ZX Hub  *  Search Export (${categoryLabel})`);

  const safeCat = categoryLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  doc.save(`zxhub_${safeCat}_${format(new Date(), 'yyyyMMdd_HHmm')}.pdf`);
}
