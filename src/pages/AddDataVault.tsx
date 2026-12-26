import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import {
  Bookmark,
  Globe,
  ExternalLink,
  Copy,
  Check,
  QrCode,
  Plus,
  Trash2,
  Edit2,
  Search as SearchIcon,
  CheckCircle2,
  Clock,
  RefreshCw,
  Upload,
  Link2,
  X,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';
import { logActivity } from '../lib/logger';
import QRCodeModal from '../components/QRCodeModal';
import EditRecordModal from '../components/EditRecordModal';

export interface DataVaultItem {
  id?: string;
  name: string;
  description: string;
  link: string;
  category?: string;
  status?: string;
  note?: string;
  created_at?: string;
}

const DEFAULT_CATEGORIES = [
  'General',
  'Tools & AI',
  'Documentation',
  'Dev & Repos',
  'APIs & Endpoints',
  'Social & Media',
  'Cloud Portals',
  'Finance & Billing',
  'Private Vault',
];

export default function AddDataVault() {
  const [items, setItems] = useState<DataVaultItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [qrModalItem, setQrModalItem] = useState<{
    title?: string;
    subtitle?: string;
    data?: any;
    value?: string;
  } | null>(null);
  const [editingItem, setEditingItem] = useState<DataVaultItem | null>(null);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const [formData, setFormData] = useState<DataVaultItem>({
    name: '',
    description: '',
    link: '',
    category: 'General',
    status: 'Uncompleted',
    note: '',
  });

  const fetchItems = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('data_vault')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        const local = localStorage.getItem('zxhub_data_vault_cache');
        if (local) {
          setItems(JSON.parse(local));
        }
      } else if (data) {
        setItems(data);
        localStorage.setItem('zxhub_data_vault_cache', JSON.stringify(data));
      }
    } catch (err) {
      console.error('Error fetching data vault items:', err);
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
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    setSubmitting(true);

    let cleanLink = formData.link.trim();
    if (cleanLink && !cleanLink.startsWith('http://') && !cleanLink.startsWith('https://')) {
      cleanLink = `https://${cleanLink}`;
    }

    const payload = {
      ...formData,
      link: cleanLink,
      created_at: new Date().toISOString(),
    };

    try {
      const { data, error } = await supabase.from('data_vault').insert([payload]).select();

      if (error) {
        const localItem: DataVaultItem = {
          ...payload,
          id: `local-${Date.now()}`,
        };
        const updated = [localItem, ...items];
        setItems(updated);
        localStorage.setItem('zxhub_data_vault_cache', JSON.stringify(updated));
      } else if (data && data[0]) {
        const updated = [data[0], ...items];
        setItems(updated);
        localStorage.setItem('zxhub_data_vault_cache', JSON.stringify(updated));
      }

      logActivity('CREATE', 'DATA_VAULT', `Added Data Vault "${formData.name}"`, `Link: ${cleanLink || 'N/A'}`);

      setFormData({
        name: '',
        description: '',
        link: '',
        category: formData.category || 'General',
        status: 'Uncompleted',
        note: '',
      });
    } catch (err) {
      console.error('Submit error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}" from Data Vault?`)) return;

    try {
      await supabase.from('data_vault').delete().eq('id', id);
      const updated = items.filter((i) => i.id !== id);
      setItems(updated);
      localStorage.setItem('zxhub_data_vault_cache', JSON.stringify(updated));
      logActivity('DELETE', 'DATA_VAULT', `Deleted Data Vault Item "${name}"`, `ID: ${id}`);
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const handleToggleStatus = async (item: DataVaultItem) => {
    const newStatus = item.status === 'Complete' ? 'Uncompleted' : 'Complete';
    try {
      if (item.id && !item.id.startsWith('local-')) {
        await supabase.from('data_vault').update({ status: newStatus }).eq('id', item.id);
      }
      const updated = items.map((i) => (i.id === item.id ? { ...i, status: newStatus } : i));
      setItems(updated);
      localStorage.setItem('zxhub_data_vault_cache', JSON.stringify(updated));
      logActivity('STATUS_CHANGE', 'DATA_VAULT', `Changed status to "${newStatus}" for ${item.name}`, 'Status updated');
    } catch (err) {
      console.error('Status change error:', err);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleBulkImport = async () => {
    if (!bulkText.trim()) return;

    const lines = bulkText.split('\n').filter((l) => l.trim().length > 0);
    const newEntries: DataVaultItem[] = [];

    lines.forEach((line) => {
      let name = '';
      let desc = '';
      let link = '';
      let cat = 'General';

      if (line.includes('|')) {
        const parts = line.split('|').map((p) => p.trim());
        name = parts[0] || 'Untitled Resource';
        desc = parts[1] || '';
        link = parts[2] || '';
        cat = parts[3] || 'General';
      } else if (line.includes(' - http')) {
        const parts = line.split(' - ');
        name = parts[0].trim();
        link = parts.slice(1).join(' - ').trim();
      } else {
        const parts = line.split(',');
        name = parts[0]?.trim() || 'Untitled Resource';
        desc = parts[1]?.trim() || '';
        link = parts[2]?.trim() || '';
      }

      if (link && !link.startsWith('http://') && !link.startsWith('https://')) {
        link = `https://${link}`;
      }

      if (name) {
        newEntries.push({
          name,
          description: desc,
          link,
          category: cat,
          status: 'Uncompleted',
          created_at: new Date().toISOString(),
        });
      }
    });

    if (newEntries.length > 0) {
      setLoading(true);
      try {
        const { data, error } = await supabase.from('data_vault').insert(newEntries).select();
        if (error) {
          const withIds = newEntries.map((e, idx) => ({ ...e, id: `local-bulk-${Date.now()}-${idx}` }));
          const updated = [...withIds, ...items];
          setItems(updated);
          localStorage.setItem('zxhub_data_vault_cache', JSON.stringify(updated));
        } else if (data) {
          const updated = [...data, ...items];
          setItems(updated);
          localStorage.setItem('zxhub_data_vault_cache', JSON.stringify(updated));
        }
        logActivity('CREATE', 'DATA_VAULT', `Bulk imported ${newEntries.length} items to Data Vault`, `Lines: ${lines.length}`);
        setBulkText('');
        setShowBulkModal(false);
      } catch (err) {
        console.error('Bulk insert error:', err);
      } finally {
        setLoading(false);
      }
    }
  };

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.link.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.category && item.category.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (item.note && item.note.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
    const matchesStatus =
      selectedStatus === 'ALL' ||
      (selectedStatus === 'Complete' ? item.status === 'Complete' : item.status !== 'Complete');

    return matchesSearch && matchesCategory && matchesStatus;
  });

  const categoriesInUse = Array.from(new Set(items.map((i) => i.category || 'General')));

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#6B7280]">Bookmarks & resources</p>
          <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111111] font-display mt-0.5">
            Data Vault
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowBulkModal(true)}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-2 bg-white hover:bg-[#EFEFF2] border border-black/[0.06] text-[#111111] text-xs font-semibold rounded-full transition-colors"
          >
            <Upload className="w-3.5 h-3.5 text-[#6B7280]" />
            <span>Bulk Import</span>
          </button>
          <button
            onClick={fetchItems}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center bg-white hover:bg-[#EFEFF2] border border-black/[0.06] text-[#111111] rounded-full transition-colors"
            title="Refresh"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5">
          <div className="bg-white rounded-3xl p-5 sm:p-6 surface-card space-y-5 lg:sticky lg:top-6">
            <div>
              <h2 className="text-base font-semibold text-[#111111] font-display">Add new entry</h2>
              <p className="text-xs text-[#6B7280] mt-0.5">Save a name, description, and link</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#3F3F46] block">Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  placeholder="Stripe Developer Portal"
                  className="w-full min-h-[42px] bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl px-3.5 py-2.5 text-sm text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#18181B]/10 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#3F3F46]">Link</label>
                  {formData.link && (
                    <a
                      href={formData.link.startsWith('http') ? formData.link : `https://${formData.link}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#52525B] hover:text-[#111111] inline-flex items-center gap-1 text-[11px] font-medium"
                    >
                      <ExternalLink className="w-3 h-3" /> Open
                    </a>
                  )}
                </div>
                <div className="relative">
                  <Globe className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    name="link"
                    value={formData.link}
                    onChange={handleChange}
                    placeholder="https://dashboard.stripe.com"
                    className="w-full min-h-[42px] bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl pl-10 pr-3.5 py-2.5 text-xs font-mono text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#18181B]/10 transition-all"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#3F3F46] block">Category</label>
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className="w-full min-h-[42px] bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl px-3 py-2 text-xs text-[#111111] focus:outline-none"
                  >
                    {DEFAULT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#3F3F46] block">Status</label>
                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className="w-full min-h-[42px] bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl px-3 py-2 text-xs text-[#111111] focus:outline-none"
                  >
                    <option value="Uncompleted">Pending</option>
                    <option value="Complete">Complete</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#3F3F46] block">Description</label>
                <textarea
                  name="description"
                  rows={3}
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Short description of this resource..."
                  className="w-full bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl px-3.5 py-2.5 text-sm text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#18181B]/10 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#3F3F46] block">Note (optional)</label>
                <input
                  type="text"
                  name="note"
                  value={formData.note}
                  onChange={handleChange}
                  placeholder="Extra context or reminder"
                  className="w-full min-h-[40px] bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl px-3.5 py-2 text-xs text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#18181B]/10 transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] py-3 px-4 bg-[#18181B] hover:bg-[#27272A] text-white font-semibold text-sm rounded-2xl transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {submitting ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>{submitting ? 'Saving...' : 'Save to Data Vault'}</span>
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white rounded-3xl p-4 surface-card space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <SearchIcon className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Filter by name, description, or link..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full min-h-[40px] bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl pl-10 pr-8 py-2 text-xs text-[#111111] placeholder-[#9CA3AF] focus:outline-none transition-all"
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

              <div className="inline-flex items-center bg-[#F5F5F7] p-1 rounded-full shrink-0 self-start sm:self-auto">
                {(['ALL', 'Uncompleted', 'Complete'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setSelectedStatus(st)}
                    className={cn(
                      'px-3 py-1.5 text-xs font-semibold rounded-full transition-all',
                      selectedStatus === st
                        ? 'bg-white text-[#111111] shadow-2xs'
                        : 'text-[#6B7280] hover:text-[#111111]'
                    )}
                  >
                    {st === 'ALL' ? 'All' : st === 'Uncompleted' ? 'Pending' : 'Done'}
                  </button>
                ))}
              </div>
            </div>

            {categoriesInUse.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto scroll-hide pb-0.5">
                <button
                  onClick={() => setSelectedCategory('ALL')}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors',
                    selectedCategory === 'ALL'
                      ? 'bg-[#18181B] text-white'
                      : 'bg-[#F5F5F7] text-[#52525B] hover:bg-[#E5E5EA]'
                  )}
                >
                  All ({items.length})
                </button>
                {categoriesInUse.map((cat) => {
                  const count = items.filter((i) => (i.category || 'General') === cat).length;
                  return (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={cn(
                        'px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors',
                        selectedCategory === cat
                          ? 'bg-[#18181B] text-white'
                          : 'bg-[#F5F5F7] text-[#52525B] hover:bg-[#E5E5EA]'
                      )}
                    >
                      {cat} <span className="opacity-70 tabular-nums">({count})</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {loading ? (
            <div className="bg-white rounded-3xl p-12 text-center text-[#9CA3AF] text-sm surface-card">
              Loading saved entries...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="bg-white rounded-3xl p-14 text-center space-y-2 surface-card">
              <Bookmark className="w-8 h-8 text-[#D4D4D8] mx-auto mb-2" />
              <p className="font-semibold text-base text-[#111111]">No entries yet</p>
              <p className="text-xs text-[#6B7280] max-w-xs mx-auto">
                {searchTerm || selectedCategory !== 'ALL' || selectedStatus !== 'ALL'
                  ? 'No entries match your active filters.'
                  : 'Add your first link and description using the form.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredItems.map((item) => {
                const isComplete = item.status === 'Complete';
                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-3xl p-5 surface-card space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs text-[#6B7280] mb-1">
                          <span>{item.category || 'General'}</span>
                          <span className="text-[#D4D4D8]">·</span>
                          <button
                            onClick={() => handleToggleStatus(item)}
                            className={cn(
                              'inline-flex items-center gap-1 font-semibold',
                              isComplete ? 'text-[#16A34A]' : 'text-[#D97706]'
                            )}
                          >
                            {isComplete ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" />
                            )}
                            <span>{isComplete ? 'Done' : 'Pending'}</span>
                          </button>
                          {item.created_at && (
                            <>
                              <span className="text-[#D4D4D8]">·</span>
                              <span className="tabular-nums text-[#9CA3AF]">
                                {format(new Date(item.created_at), 'MMM d, yyyy')}
                              </span>
                            </>
                          )}
                        </div>
                        <h3 className="font-semibold text-base text-[#111111] font-display truncate">
                          {item.name}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() =>
                            setQrModalItem({
                              title: `QR Code: ${item.name}`,
                              subtitle: item.category || 'Data Vault Resource',
                              data: item,
                              value: item.link || item.description || item.name,
                            })
                          }
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl bg-[#F5F5F7] hover:bg-[#E5E5EA] text-[#111111] transition-colors"
                          title="Generate QR code"
                        >
                          <QrCode className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setEditingItem(item)}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl bg-[#F5F5F7] hover:bg-[#E5E5EA] text-[#111111] transition-colors"
                          title="Edit"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        {item.id && (
                          <button
                            onClick={() => handleDelete(item.id!, item.name)}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-xl bg-[#F5F5F7] hover:bg-[#FEE2E2] text-[#6B7280] hover:text-[#DC2626] transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {item.description && (
                      <p className="text-sm text-[#52525B] leading-relaxed">
                        {item.description}
                      </p>
                    )}

                    {item.link && (
                      <div className="flex items-center justify-between gap-2 bg-[#F5F5F7] px-3.5 py-2.5 rounded-2xl">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <Link2 className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                          <span className="font-mono text-xs text-[#27272A] truncate">
                            {item.link}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleCopy(item.link, `link-${item.id}`)}
                            className="px-2.5 py-1 rounded-full bg-white hover:bg-[#E5E5EA] text-[#111111] text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                          >
                            {copiedId === `link-${item.id}` ? (
                              <>
                                <Check className="w-3 h-3 text-[#16A34A]" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                          <a
                            href={item.link.startsWith('http') ? item.link : `https://${item.link}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-full bg-[#18181B] hover:bg-[#27272A] text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Open</span>
                          </a>
                        </div>
                      </div>
                    )}

                    {item.note && (
                      <p className="text-xs text-[#6B7280] pt-1 border-t border-black/[0.05]">
                        Note: {item.note}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base text-[#111111] font-display">
                Bulk import to Data Vault
              </h3>
              <button
                onClick={() => setShowBulkModal(false)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full hover:bg-[#F5F5F7] text-[#6B7280]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#6B7280] leading-relaxed">
              Paste one entry per line using{' '}
              <code className="font-mono text-[#111111] bg-[#F5F5F7] px-1.5 py-0.5 rounded">
                Name | Description | Link | Category
              </code>{' '}
              or comma-separated values.
            </p>

            <textarea
              rows={8}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={`Supabase Studio | Cloud PostgreSQL & Auth | https://app.supabase.com | Dev & Repos\nFigma Designs | App UI files | https://figma.com | Tools & AI`}
              className="w-full bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-2xl p-3.5 text-xs text-[#111111] placeholder-[#9CA3AF] font-mono focus:outline-none"
            />

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                onClick={() => setShowBulkModal(false)}
                className="px-4 py-2.5 bg-[#F5F5F7] hover:bg-[#E5E5EA] text-[#111111] rounded-full text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkImport}
                disabled={!bulkText.trim()}
                className="px-5 py-2.5 bg-[#18181B] hover:bg-[#27272A] text-white rounded-full text-xs font-semibold disabled:opacity-50"
              >
                Import entries
              </button>
            </div>
          </div>
        </div>
      )}

      {editingItem && (
        <EditRecordModal
          account={editingItem}
          type="data_vault"
          onClose={() => setEditingItem(null)}
          onSave={(updatedData: any) => {
            const updated = items.map((i) => (i.id === editingItem.id ? { ...i, ...updatedData } : i));
            setItems(updated);
            localStorage.setItem('zxhub_data_vault_cache', JSON.stringify(updated));
            setEditingItem(null);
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
