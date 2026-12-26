import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Image, Key, Copy, Trash2, Plus, CheckCircle2, AlertCircle, RefreshCw, Check, QrCode, X } from 'lucide-react';
import { logActivity } from '../lib/logger';
import QRCodeModal from '../components/QRCodeModal';
import { cn } from '../lib/utils';

interface FreeimgKey {
  id: string;
  api_key: string;
  note?: string;
  status?: string;
  created_at: string;
}

const LOCAL_STORAGE_KEY = 'zxhub_freeimg_api_keys_backup';

export default function FreeimgManager() {
  const [keys, setKeys] = useState<FreeimgKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [dispenseLoading, setDispenseLoading] = useState(false);

  const [rawInput, setRawInput] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [statusInput, setStatusInput] = useState('Uncompleted');
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [amount, setAmount] = useState<number | string>(1);
  const [dispenseSuccessModal, setDispenseSuccessModal] = useState<{
    copiedKeys: string[];
    count: number;
  } | null>(null);
  const [qrKeyModal, setQrKeyModal] = useState<FreeimgKey | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [copiedKeyId, setCopiedKeyId] = useState<string | null>(null);

  useEffect(() => {
    fetchKeys();
  }, []);

  const getLocalKeys = (): FreeimgKey[] => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  };

  const saveLocalKeys = (list: FreeimgKey[]) => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
    } catch (e) {
      console.error('Failed to save local keys', e);
    }
  };

  const fetchKeys = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const { data, error } = await supabase
        .from('freeimg_api_keys')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        setKeys(getLocalKeys());
      } else {
        setKeys(data || []);
        saveLocalKeys(data || []);
      }
    } catch {
      setKeys(getLocalKeys());
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitKeys = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!rawInput.trim()) {
      setErrorMsg('Please enter at least one FreeImage Host API key.');
      return;
    }

    const lines = rawInput
      .split(/[\n,\s]+/)
      .map((k) => k.trim())
      .filter((k) => k.length > 5);

    if (lines.length === 0) {
      setErrorMsg('No valid API keys found in input.');
      return;
    }

    setSubmitLoading(true);

    const newRecords = lines.map((keyStr) => ({
      api_key: keyStr,
      note: noteInput.trim() || 'FreeImg API Key',
      status: statusInput,
      created_at: new Date().toISOString(),
    }));

    try {
      const { data, error } = await supabase.from('freeimg_api_keys').insert(newRecords).select();

      if (error) {
        const localCurrent = getLocalKeys();
        const fallbackItems: FreeimgKey[] = newRecords.map((r, idx) => ({
          id: `local-${Date.now()}-${idx}`,
          api_key: r.api_key,
          note: r.note,
          status: r.status,
          created_at: r.created_at,
        }));
        const updated = [...fallbackItems, ...localCurrent];
        setKeys(updated);
        saveLocalKeys(updated);
        setSuccessMsg(`Saved ${fallbackItems.length} key(s) locally.`);
        logActivity('CREATE', 'FREEIMG', `Stored ${fallbackItems.length} FreeImg API Key(s) (Local Backup)`);
      } else {
        const added = data || [];
        setSuccessMsg(`Saved ${added.length} key(s) to vault.`);
        logActivity('CREATE', 'FREEIMG', `Stored ${added.length} FreeImage Host API Key(s) in Vault`);
        await fetchKeys();
      }

      setRawInput('');
      setNoteInput('');
    } catch (err: any) {
      setErrorMsg('Error storing keys: ' + (err.message || 'Unknown error'));
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDispense = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg('');

    const qty = parseInt(String(amount), 10);
    if (isNaN(qty) || qty <= 0) {
      setErrorMsg('Enter a valid amount greater than 0.');
      return;
    }

    if (keys.length === 0) {
      setErrorMsg('No FreeImage Host API keys available.');
      return;
    }

    const actualQty = Math.min(qty, keys.length);
    setDispenseLoading(true);

    const targetKeys = keys.slice(0, actualQty);
    const targetIds = targetKeys.map((k) => k.id);
    const keyStrings = targetKeys.map((k) => k.api_key);

    try {
      await navigator.clipboard.writeText(keyStrings.join('\n'));
      await supabase.from('freeimg_api_keys').delete().in('id', targetIds);

      const remainingKeys = keys.filter((k) => !targetIds.includes(k.id));
      setKeys(remainingKeys);
      saveLocalKeys(remainingKeys);

      logActivity('DELETE', 'FREEIMG', `Dispensed ${keyStrings.length} FreeImg Key(s)`, 'Copied to clipboard and removed from vault');

      setDispenseSuccessModal({
        copiedKeys: keyStrings,
        count: keyStrings.length,
      });

      setSuccessMsg(`Dispensed and copied ${keyStrings.length} key(s).`);
    } catch (err: any) {
      setErrorMsg('Failed to copy or delete keys: ' + err.message);
    } finally {
      setDispenseLoading(false);
    }
  };

  const handleCopySingleKey = async (keyItem: FreeimgKey) => {
    try {
      await navigator.clipboard.writeText(keyItem.api_key);
      setCopiedKeyId(keyItem.id);
      logActivity('EXPORT', 'FREEIMG', 'Copied FreeImg API Key', `Key ID: ${keyItem.id}`);
      setTimeout(() => setCopiedKeyId(null), 2000);
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleKeyStatus = async (keyItem: FreeimgKey) => {
    const newStatus = keyItem.status === 'Complete' ? 'Uncompleted' : 'Complete';
    const updatedKeys = keys.map((k) => (k.id === keyItem.id ? { ...k, status: newStatus } : k));
    setKeys(updatedKeys);
    saveLocalKeys(updatedKeys);

    logActivity('STATUS_CHANGE', 'FREEIMG', `Toggled status to "${newStatus}"`, `Key ID: ${keyItem.id}`);

    try {
      await supabase.from('freeimg_api_keys').update({ status: newStatus }).eq('id', keyItem.id);
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteSingleKey = async (id: string) => {
    if (!confirm('Are you sure you want to delete this key?')) return;
    try {
      await supabase.from('freeimg_api_keys').delete().eq('id', id);
      const updated = keys.filter((k) => k.id !== id);
      setKeys(updated);
      saveLocalKeys(updated);
      logActivity('DELETE', 'FREEIMG', 'Deleted single FreeImg API Key', `ID: ${id}`);
    } catch (e) {
      console.error(e);
    }
  };

  const handleClearAll = async () => {
    if (!confirm(`Delete all ${keys.length} FreeImage Host API keys? This cannot be undone.`)) return;
    try {
      const ids = keys.map((k) => k.id);
      await supabase.from('freeimg_api_keys').delete().in('id', ids);
      setKeys([]);
      saveLocalKeys([]);
      setSuccessMsg('All keys cleared.');
      logActivity('DELETE', 'FREEIMG', `Cleared ALL FreeImg API Keys (${ids.length} deleted)`);
    } catch (e) {
      console.error(e);
    }
  };

  const filteredKeys = keys.filter(
    (k) =>
      k.api_key.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (k.note && k.note.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#6B7280]">API key storage & dispenser</p>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111111] font-display mt-0.5">
            FreeImg Keys
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="px-4 py-2 rounded-full bg-white border border-black/[0.06] text-xs font-medium text-[#6B7280] tabular-nums">
            Available: <span className="font-semibold text-[#111111] ml-1">{keys.length}</span>
          </div>
          <button
            onClick={fetchKeys}
            disabled={loading}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full bg-white hover:bg-[#EFEFF2] border border-black/[0.06] text-[#111111] transition-colors"
            title="Refresh"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      {successMsg && (
        <div className="px-4 py-3 bg-white border border-[#16A34A]/25 rounded-2xl text-[#15803D] text-xs font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-[#6B7280] hover:text-[#111111]">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="px-4 py-3 bg-white border border-[#DC2626]/25 rounded-2xl text-[#DC2626] text-xs font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg('')} className="text-[#6B7280] hover:text-[#111111]">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[#111111] font-display">Quick dispenser</h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Copies requested keys to your clipboard and removes them from storage.
            </p>
          </div>

          <form onSubmit={handleDispense} className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-[#3F3F46]">Quantity</label>
                <span className="text-[#6B7280] tabular-nums">Stock: {keys.length}</span>
              </div>
              <input
                type="number"
                min="1"
                max={keys.length || 1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full min-h-[48px] px-4 py-3 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-2xl text-lg font-semibold text-[#111111] font-mono tabular-nums focus:outline-none"
              />
              <div className="flex items-center gap-1.5">
                {[1, 3, 5, 10].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(preset)}
                    className={cn(
                      'px-3.5 py-1.5 rounded-full text-xs font-semibold tabular-nums transition-colors',
                      Number(amount) === preset
                        ? 'bg-[#18181B] text-white'
                        : 'bg-[#F5F5F7] text-[#52525B] hover:bg-[#E5E5EA]'
                    )}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={dispenseLoading || keys.length === 0}
              className="w-full min-h-[46px] py-3 px-4 bg-[#18181B] hover:bg-[#27272A] text-white text-sm font-semibold rounded-2xl flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {dispenseLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Copy className="w-4 h-4" />}
              <span>{dispenseLoading ? 'Dispensing...' : `Dispense ${amount || 1} key(s)`}</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[#111111] font-display">Add FreeImg keys</h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Paste one or multiple keys separated by lines, commas, or spaces.
            </p>
          </div>

          <form onSubmit={handleSubmitKeys} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#3F3F46] block">API keys</label>
              <textarea
                rows={4}
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                placeholder={'6d045ab...\n8f192bc...'}
                required
                className="w-full px-3.5 py-2.5 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-2xl text-xs font-mono text-[#111111] placeholder-[#9CA3AF] focus:outline-none resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#3F3F46] block">Note (optional)</label>
                <input
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="FreeImage batch 1"
                  className="w-full min-h-[42px] px-3.5 py-2 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-xs text-[#111111] placeholder-[#9CA3AF] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#3F3F46] block">Status</label>
                <select
                  value={statusInput}
                  onChange={(e) => setStatusInput(e.target.value)}
                  className="w-full min-h-[42px] px-3.5 py-2 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-xs text-[#111111] focus:outline-none"
                >
                  <option value="Uncompleted">Pending</option>
                  <option value="Complete">Complete</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitLoading}
                className="min-h-[44px] px-6 py-2.5 bg-[#18181B] hover:bg-[#27272A] text-white text-sm font-semibold rounded-2xl flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                {submitLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                <span>{submitLoading ? 'Saving...' : 'Save keys'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {dispenseSuccessModal && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#111111] font-display">
                  {dispenseSuccessModal.count} key(s) copied & dispensed
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Copied to your clipboard and removed from storage.
                </p>
              </div>
              <button
                onClick={() => setDispenseSuccessModal(null)}
                className="p-1.5 rounded-full hover:bg-[#F5F5F7] text-[#6B7280]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <pre className="p-4 bg-[#F5F5F7] rounded-2xl text-xs font-mono text-[#111111] max-h-48 overflow-y-auto whitespace-pre-wrap break-all">
              {dispenseSuccessModal.copiedKeys.join('\n')}
            </pre>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-[#6B7280] tabular-nums">
                Remaining: <strong className="text-[#111111]">{keys.length}</strong>
              </span>
              <button
                onClick={() => setDispenseSuccessModal(null)}
                className="px-5 py-2 bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold rounded-full"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-3xl overflow-hidden surface-card">
        <div className="p-4 sm:p-5 border-b border-black/[0.05] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Key className="w-4 h-4 text-[#6B7280]" />
            <h3 className="text-sm font-semibold text-[#111111] font-display">
              Stored keys ({filteredKeys.length})
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter keys or note..."
              className="px-3.5 py-2 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-full text-xs text-[#111111] placeholder-[#9CA3AF] focus:outline-none w-full sm:w-52"
            />
            {keys.length > 0 && (
              <button
                onClick={handleClearAll}
                className="px-3.5 py-2 bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] rounded-full text-xs font-semibold shrink-0 transition-colors"
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAFAFB] border-b border-black/[0.05] text-[11px] font-semibold text-[#6B7280]">
                <th className="py-3 px-4 w-12 text-center">#</th>
                <th className="py-3 px-4">API Key</th>
                <th className="py-3 px-4">Note</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Added</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-[#9CA3AF]">
                    Loading keys...
                  </td>
                </tr>
              ) : filteredKeys.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-[#9CA3AF]">
                    <Image className="w-7 h-7 mx-auto mb-2 text-[#D4D4D8]" />
                    <p className="font-semibold text-[#111111] text-sm">No FreeImg keys stored</p>
                    <p className="text-xs mt-0.5">Add keys above to fill the vault.</p>
                  </td>
                </tr>
              ) : (
                filteredKeys.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-[#FAFAFB] transition-colors">
                    <td className="py-3 px-4 text-[#9CA3AF] tabular-nums text-center">{idx + 1}</td>
                    <td className="py-3 px-4 font-mono font-medium text-[#111111] select-all">{item.api_key}</td>
                    <td className="py-3 px-4 text-[#52525B]">{item.note || '—'}</td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleKeyStatus(item)}
                        className={cn(
                          'text-[11px] font-semibold',
                          item.status === 'Complete' ? 'text-[#16A34A]' : 'text-[#D97706]'
                        )}
                      >
                        {item.status === 'Complete' ? 'Done' : 'Pending'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-[#9CA3AF] tabular-nums">
                      {item.created_at ? new Date(item.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setQrKeyModal(item)}
                          className="p-1.5 rounded-lg hover:bg-[#EFEFF2] text-[#52525B] hover:text-[#111111]"
                          title="QR Code"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleCopySingleKey(item)}
                          className="p-1.5 rounded-lg hover:bg-[#EFEFF2] text-[#52525B] hover:text-[#111111]"
                          title="Copy key"
                        >
                          {copiedKeyId === item.id ? (
                            <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          onClick={() => handleDeleteSingleKey(item.id)}
                          className="p-1.5 rounded-lg hover:bg-[#FEE2E2] text-[#9CA3AF] hover:text-[#DC2626]"
                          title="Delete key"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {qrKeyModal && (
        <QRCodeModal
          title="FreeImg API Key QR Code"
          subtitle={`Key (${qrKeyModal.note || 'FreeImg Key'})`}
          value={qrKeyModal.api_key}
          onClose={() => setQrKeyModal(null)}
        />
      )}
    </div>
  );
}
