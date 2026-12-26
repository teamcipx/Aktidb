import { useState } from 'react';
import { X, FileText, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { cn } from '../lib/utils';

interface PdfExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExport: (includePassword: boolean) => void;
  title?: string;
  subtitle?: string;
  recordCount?: number;
}

export default function PdfExportModal({
  isOpen,
  onClose,
  onExport,
  title = 'Export PDF Report',
  subtitle = 'Choose whether to include passwords in the exported document.',
  recordCount,
}: PdfExportModalProps) {
  const [includePassword, setIncludePassword] = useState<boolean>(true);

  if (!isOpen) return null;

  const handleConfirm = () => {
    onExport(includePassword);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs font-sans">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden text-[#111111]">
        <div className="flex justify-between items-center px-6 py-5 border-b border-black/[0.06]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#F5F5F7] flex items-center justify-center text-[#111111] shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-[#111111] font-display truncate">{title}</h3>
              <p className="text-xs text-[#6B7280] mt-0.5">{subtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#6B7280] hover:text-[#111111] hover:bg-[#F5F5F7] rounded-full transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {recordCount !== undefined && (
            <div className="px-4 py-2.5 bg-[#F5F5F7] rounded-2xl text-xs flex items-center justify-between">
              <span className="text-[#6B7280]">Records to export</span>
              <span className="font-semibold text-[#111111] tabular-nums">{recordCount} entries</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5">
            <button
              type="button"
              onClick={() => setIncludePassword(true)}
              className={cn(
                'flex items-start p-4 rounded-2xl border text-left transition-all',
                includePassword
                  ? 'bg-[#FAFAFB] border-[#18181B]'
                  : 'bg-white border-black/[0.08] hover:border-black/20'
              )}
            >
              <div
                className={cn(
                  'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mr-3.5',
                  includePassword ? 'bg-[#18181B] text-white' : 'bg-[#F5F5F7] text-[#6B7280]'
                )}
              >
                <Eye className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-sm text-[#111111]">With passwords</p>
                <p className="text-xs text-[#6B7280] mt-0.5 leading-relaxed">
                  Includes usernames, emails, and passwords for full private backups.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setIncludePassword(false)}
              className={cn(
                'flex items-start p-4 rounded-2xl border text-left transition-all',
                !includePassword
                  ? 'bg-[#FAFAFB] border-[#18181B]'
                  : 'bg-white border-black/[0.08] hover:border-black/20'
              )}
            >
              <div
                className={cn(
                  'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mr-3.5',
                  !includePassword ? 'bg-[#18181B] text-white' : 'bg-[#F5F5F7] text-[#6B7280]'
                )}
              >
                <EyeOff className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-sm text-[#111111]">Without passwords</p>
                <p className="text-xs text-[#6B7280] mt-0.5 leading-relaxed">
                  Redacts passwords so the document is safe to share or print.
                </p>
              </div>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-black/[0.06]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-[#52525B] hover:text-[#111111] bg-[#F5F5F7] hover:bg-[#E5E5EA] rounded-full transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#18181B] hover:bg-[#27272A] text-white rounded-full text-xs font-semibold transition-colors"
          >
            <span>Download PDF</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
