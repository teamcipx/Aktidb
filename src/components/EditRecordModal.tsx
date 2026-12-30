import React, { useState } from 'react';
import { X, Save, ShieldAlert } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { cn } from '../lib/utils';
import { logActivity } from '../lib/logger';

export default function EditRecordModal({ account, type, onClose, onSave }: any) {
  const [formData, setFormData] = useState({
    status: 'Uncompleted',
    ...account,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async () => {
    setLoading(true);
    setError('');
    try {
      let table = 'fb_accounts';
      if (type === 'gmail') table = 'gmail_accounts';
      if (type === 'supabase') table = 'supabase_accounts';
      if (type === 'github') table = 'github_accounts';
      if (type === 'special_fb') table = 'special_fb_accounts';
      if (type === 'special_gmail') table = 'special_gmail_accounts';
      if (type === 'contact') table = 'contact_numbers';
      if (type === 'brevo') table = 'brevo_accounts';
      if (type === 'vercel') table = 'vercel_accounts';
      if (type === 'project' || type === 'projects') table = 'projects';
      if (type === 'data_vault') table = 'data_vault';
      if (type === 'domains' || type === 'domain') table = 'domains';
      if (type === 'servers' || type === 'server') table = 'servers';
      if (type === 'sim_records' || type === 'sim') table = 'sim_records';
      if (type === 'credit_cards' || type === 'card') table = 'credit_cards';
      if (type === 'imgbb') table = 'imgbb_api_keys';
      if (type === 'freeimg') table = 'freeimg_api_keys';

      const dataToSave: Record<string, any> = { ...formData };
      delete dataToSave.created_at;
      delete dataToSave._vault_category;
      delete dataToSave._type;

      // Convert empty date strings to null for Postgres DATE columns
      [
        'purchase_date',
        'expiry_date',
        'ssl_expiry',
        'nid_dob',
        'registration_date',
        'last_recharge_date',
        'issue_date',
        'creation_date',
        'update_date',
        'dob',
      ].forEach((dateKey) => {
        if (dateKey in dataToSave && dataToSave[dateKey] === '') {
          dataToSave[dateKey] = null;
        }
      });

      const isLocal = String(account.id || '').startsWith('local-');
      if (!isLocal) {
        const { error: dbError } = await supabase.from(table).update(dataToSave).eq('id', account.id);
        if (dbError) {
          // Graceful local cache fallback if new tables aren't migrated yet
          if (table === 'domains' || table === 'servers' || table === 'sim_records' || table === 'credit_cards') {
            const cacheKey = `zxhub_cache_${table}`;
            const cached = localStorage.getItem(cacheKey);
            const list = cached ? JSON.parse(cached) : [];
            if (Array.isArray(list)) {
              localStorage.setItem(
                cacheKey,
                JSON.stringify(list.map((item) => (String(item.id) === String(account.id) ? { ...item, ...dataToSave } : item)))
              );
            }
          } else {
            throw dbError;
          }
        }
      } else {
        const cacheKey = `zxhub_cache_${table}`;
        const cached = localStorage.getItem(cacheKey);
        const list = cached ? JSON.parse(cached) : [];
        if (Array.isArray(list)) {
          localStorage.setItem(
            cacheKey,
            JSON.stringify(list.map((item) => (String(item.id) === String(account.id) ? { ...item, ...dataToSave } : item)))
          );
        }
      }

      logActivity(
        'UPDATE',
        String(type).toUpperCase(),
        `Updated ${String(type).replace('_', ' ')} record "${formData.name || formData.email || account.id}"`,
        `Fields updated in ${table}`
      );

      onSave(dataToSave);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const excludeFields = ['id', 'created_at', '_type', '_vault_category'];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs overflow-y-auto font-sans">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl flex flex-col max-h-[90vh] overflow-hidden text-[#111111]">
        <div className="flex justify-between items-center px-6 py-4 border-b border-black/[0.06] shrink-0">
          <div>
            <h2 className="text-base font-semibold text-[#111111] font-display">Edit Record</h2>
            <p className="text-xs text-[#6B7280] capitalize">{String(type).replace('_', ' ')}</p>
          </div>
          <button
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#6B7280] hover:text-[#111111] hover:bg-[#F5F5F7] rounded-full transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-3 bg-[#FEF2F2] text-[#DC2626] rounded-2xl flex items-center gap-2 text-xs font-medium">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-xs font-semibold text-[#3F3F46]">Status</label>
              <select
                name="status"
                value={formData.status || 'Uncompleted'}
                onChange={handleChange}
                className="w-full min-h-[42px] px-3.5 py-2 bg-[#F5F5F7] rounded-xl text-sm font-medium text-[#111111] focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#18181B]/20"
              >
                <option value="Uncompleted">Pending</option>
                <option value="Complete">Complete</option>
              </select>
            </div>

            {Object.keys(account).map((key) => {
              if (excludeFields.includes(key) || key === 'status') return null;

              const isNote = [
                'note',
                'description',
                'ssh_key',
                'firewall_rules',
                'hosted_domains',
                'subdomains',
                'txt_record',
                'vpn_details',
                'rdp_details',
                'nid_address',
                'billing_address',
                'linked_services',
              ].includes(key);

              return (
                <div key={key} className={cn('flex flex-col gap-1.5', isNote && 'sm:col-span-2')}>
                  <label className="text-xs font-semibold text-[#3F3F46] capitalize">
                    {key.replace(/_/g, ' ')}
                  </label>
                  {isNote ? (
                    <textarea
                      name={key}
                      value={formData[key] || ''}
                      onChange={handleChange}
                      rows={3}
                      className="w-full px-3.5 py-2.5 bg-[#F5F5F7] rounded-xl text-sm text-[#111111] focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#18181B]/20 resize-none"
                    />
                  ) : (
                    <input
                      type="text"
                      name={key}
                      value={formData[key] || ''}
                      onChange={handleChange}
                      className="w-full min-h-[42px] px-3.5 py-2 bg-[#F5F5F7] rounded-xl text-sm text-[#111111] focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#18181B]/20"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-black/[0.06] flex justify-end gap-2 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 text-[#52525B] hover:text-[#111111] bg-[#F5F5F7] hover:bg-[#E5E5EA] rounded-full text-xs font-semibold transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#18181B] hover:bg-[#27272A] disabled:opacity-50 text-white rounded-full font-semibold text-xs transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{loading ? 'Saving...' : 'Save changes'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
