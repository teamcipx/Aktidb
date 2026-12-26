import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Search as SearchIcon, Save, CheckCircle2, Copy, ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';

type SlotType = 'NONE' | 'FB' | 'IG';

interface SlotData {
  type: SlotType;
  username?: string;
  password?: string;
  two_fa?: string;
  hotmail?: string;
  cookies?: string;
}

interface LockedAccount {
  id?: string;
  gmail: string;
  password: string;
  slots: SlotData[];
  created_at?: string;
}

const DEFAULT_SLOTS: SlotData[] = [{ type: 'NONE' }, { type: 'NONE' }, { type: 'NONE' }, { type: 'NONE' }];

export default function PublicWorkspace() {
  const [activeTab, setActiveTab] = useState<'create' | 'search'>('create');

  const [gmail, setGmail] = useState('');
  const [password, setPassword] = useState('');
  const [slots, setSlots] = useState<SlotData[]>([...DEFAULT_SLOTS]);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const [records, setRecords] = useState<LockedAccount[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab === 'search') {
      fetchRecords();
    }
  }, [activeTab]);

  const fetchRecords = async () => {
    setSearchLoading(true);
    const { data, error } = await supabase
      .from('locked_accounts')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setRecords(data as LockedAccount[]);
    }
    setSearchLoading(false);
  };

  const handleSlotTypeChange = (index: number, type: SlotType) => {
    const newSlots = [...slots];
    newSlots[index] = { type };
    setSlots(newSlots);
  };

  const handleSlotFieldChange = (index: number, field: keyof SlotData, value: string) => {
    const newSlots = [...slots];
    newSlots[index] = { ...newSlots[index], [field]: value };
    setSlots(newSlots);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.from('locked_accounts').insert([{ gmail, password, slots }]);

    setLoading(false);
    if (error) {
      alert('Error saving record: ' + error.message);
    } else {
      setSuccessMsg('Workspace record saved.');
      setTimeout(() => {
        setSuccessMsg('');
        setGmail('');
        setPassword('');
        setSlots([...DEFAULT_SLOTS]);
      }, 2000);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopyFeedback(id);
    setTimeout(() => setCopyFeedback(null), 1500);
  };

  const filteredRecords = records.filter((r) =>
    r.gmail?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#111111] font-sans px-4 py-6 md:p-10">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] hover:text-[#111111] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to sign in</span>
            </Link>
            <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111111] font-display">
              Public Workspace
            </h1>
            <p className="text-xs text-[#6B7280]">
              Shared team locker for storing Gmail and linked social slots
            </p>
          </div>

          <div className="inline-flex items-center bg-white border border-black/[0.06] p-1 rounded-full self-start sm:self-auto">
            <button
              onClick={() => setActiveTab('create')}
              className={cn(
                'px-4 py-2 text-xs font-semibold rounded-full transition-colors',
                activeTab === 'create'
                  ? 'bg-[#18181B] text-white'
                  : 'text-[#6B7280] hover:text-[#111111]'
              )}
            >
              Add record
            </button>
            <button
              onClick={() => setActiveTab('search')}
              className={cn(
                'px-4 py-2 text-xs font-semibold rounded-full transition-colors',
                activeTab === 'search'
                  ? 'bg-[#18181B] text-white'
                  : 'text-[#6B7280] hover:text-[#111111]'
              )}
            >
              Browse locker
            </button>
          </div>
        </div>

        {activeTab === 'create' && (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-white rounded-3xl p-5 sm:p-7 surface-card space-y-4">
              <h2 className="text-base font-semibold text-[#111111] font-display">Primary Gmail</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#3F3F46] block">Gmail address</label>
                  <input
                    required
                    value={gmail}
                    onChange={(e) => setGmail(e.target.value)}
                    type="email"
                    placeholder="example@gmail.com"
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-sm text-[#111111] font-mono focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#3F3F46] block">Password</label>
                  <input
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    type="text"
                    placeholder="Enter password"
                    className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-sm text-[#111111] font-mono focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              {slots.map((slot, index) => (
                <div key={index} className="bg-white rounded-3xl p-5 surface-card space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#111111] font-display">
                      Slot {index + 1}
                    </span>
                    <div className="inline-flex items-center bg-[#F5F5F7] p-1 rounded-full">
                      {(['NONE', 'FB', 'IG'] as SlotType[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => handleSlotTypeChange(index, t)}
                          className={cn(
                            'px-3 py-1 text-[11px] font-semibold rounded-full transition-colors',
                            slot.type === t
                              ? 'bg-[#18181B] text-white'
                              : 'text-[#6B7280] hover:text-[#111111]'
                          )}
                        >
                          {t === 'NONE' ? 'Empty' : t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {slot.type === 'NONE' && (
                    <div className="py-10 text-center text-xs text-[#9CA3AF] bg-[#F5F5F7] rounded-2xl">
                      Empty slot
                    </div>
                  )}

                  {slot.type === 'FB' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium text-[#6B7280] block mb-1">Username</label>
                        <input
                          value={slot.username || ''}
                          onChange={(e) => handleSlotFieldChange(index, 'username', e.target.value)}
                          type="text"
                          className="w-full px-3 py-2 bg-[#F5F5F7] rounded-xl text-xs font-mono text-[#111111] focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#18181B]/20"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-[#6B7280] block mb-1">Password</label>
                        <input
                          value={slot.password || ''}
                          onChange={(e) => handleSlotFieldChange(index, 'password', e.target.value)}
                          type="text"
                          className="w-full px-3 py-2 bg-[#F5F5F7] rounded-xl text-xs font-mono text-[#111111] focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#18181B]/20"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-[#6B7280] block mb-1">2FA</label>
                        <input
                          value={slot.two_fa || ''}
                          onChange={(e) => handleSlotFieldChange(index, 'two_fa', e.target.value)}
                          type="text"
                          className="w-full px-3 py-2 bg-[#F5F5F7] rounded-xl text-xs font-mono text-[#111111] focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#18181B]/20"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-[#6B7280] block mb-1">Hotmail</label>
                        <input
                          value={slot.hotmail || ''}
                          onChange={(e) => handleSlotFieldChange(index, 'hotmail', e.target.value)}
                          type="text"
                          className="w-full px-3 py-2 bg-[#F5F5F7] rounded-xl text-xs font-mono text-[#111111] focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#18181B]/20"
                        />
                      </div>
                      <div className="col-span-full">
                        <label className="text-xs font-medium text-[#6B7280] block mb-1">Cookies</label>
                        <textarea
                          value={slot.cookies || ''}
                          onChange={(e) => handleSlotFieldChange(index, 'cookies', e.target.value)}
                          rows={2}
                          className="w-full px-3 py-2 bg-[#F5F5F7] rounded-xl text-xs font-mono text-[#111111] focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#18181B]/20 resize-none"
                        />
                      </div>
                    </div>
                  )}

                  {slot.type === 'IG' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium text-[#6B7280] block mb-1">Username</label>
                        <input
                          value={slot.username || ''}
                          onChange={(e) => handleSlotFieldChange(index, 'username', e.target.value)}
                          type="text"
                          className="w-full px-3 py-2 bg-[#F5F5F7] rounded-xl text-xs font-mono text-[#111111] focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#18181B]/20"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-[#6B7280] block mb-1">Password</label>
                        <input
                          value={slot.password || ''}
                          onChange={(e) => handleSlotFieldChange(index, 'password', e.target.value)}
                          type="text"
                          className="w-full px-3 py-2 bg-[#F5F5F7] rounded-xl text-xs font-mono text-[#111111] focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#18181B]/20"
                        />
                      </div>
                      <div className="col-span-full">
                        <label className="text-xs font-medium text-[#6B7280] block mb-1">Cookies</label>
                        <textarea
                          value={slot.cookies || ''}
                          onChange={(e) => handleSlotFieldChange(index, 'cookies', e.target.value)}
                          rows={2}
                          className="w-full px-3 py-2 bg-[#F5F5F7] rounded-xl text-xs font-mono text-[#111111] focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#18181B]/20 resize-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between gap-4 pt-2">
              <div>
                {successMsg && (
                  <span className="text-[#16A34A] text-sm font-medium inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {successMsg}
                  </span>
                )}
              </div>
              <button
                type="submit"
                disabled={loading}
                className="min-h-[46px] px-7 py-3 bg-[#18181B] hover:bg-[#27272A] text-white font-semibold text-sm rounded-full transition-colors disabled:opacity-50 inline-flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>{loading ? 'Saving...' : 'Save to locker'}</span>
              </button>
            </div>
          </form>
        )}

        {activeTab === 'search' && (
          <div className="space-y-4">
            <div className="bg-white rounded-3xl p-4 surface-card flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <SearchIcon className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search locker by Gmail..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full min-h-[42px] pl-10 pr-4 py-2 bg-[#F5F5F7] rounded-full text-xs text-[#111111] font-mono placeholder-[#9CA3AF] focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#18181B]/20"
                />
              </div>
              <span className="text-xs text-[#6B7280] tabular-nums">
                {filteredRecords.length} records
              </span>
            </div>

            {searchLoading ? (
              <div className="bg-white rounded-3xl p-14 text-center text-sm text-[#9CA3AF] surface-card">
                Loading locker records...
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="bg-white rounded-3xl p-14 text-center text-sm text-[#9CA3AF] surface-card">
                No records found.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRecords.map((record) => (
                  <div key={record.id} className="bg-white rounded-3xl overflow-hidden surface-card">
                    <div className="p-5 border-b border-black/[0.05] flex flex-wrap gap-6 items-center justify-between">
                      <div>
                        <p className="text-[11px] text-[#9CA3AF] mb-0.5">Gmail</p>
                        <p className="font-semibold text-[#111111] font-mono text-sm">{record.gmail}</p>
                      </div>
                      <div>
                        <p className="text-[11px] text-[#9CA3AF] mb-0.5">Password</p>
                        <div className="font-semibold text-[#111111] font-mono text-sm flex items-center gap-2">
                          <span>{record.password}</span>
                          <button
                            onClick={() => copyToClipboard(record.password, record.id!)}
                            className="p-1 rounded-lg hover:bg-[#F5F5F7] text-[#6B7280] hover:text-[#111111]"
                          >
                            {copyFeedback === record.id ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[11px] text-[#9CA3AF] mb-0.5">Added</p>
                        <p className="text-xs text-[#6B7280] tabular-nums">
                          {record.created_at ? format(new Date(record.created_at), 'PPP') : '—'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black/[0.05]">
                      {record.slots &&
                        record.slots.map((slot, i) => (
                          <div key={i} className="p-4 space-y-2">
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-semibold text-[#6B7280]">Slot {i + 1}</span>
                              <span className="font-semibold text-[#111111] text-[11px]">
                                {slot.type === 'NONE' ? 'Empty' : slot.type}
                              </span>
                            </div>

                            {slot.type !== 'NONE' && (
                              <div className="space-y-1.5 text-xs">
                                <p>
                                  <span className="text-[#9CA3AF]">User:</span>{' '}
                                  <span className="font-mono text-[#111111]">{slot.username || '—'}</span>
                                </p>
                                <p>
                                  <span className="text-[#9CA3AF]">Pass:</span>{' '}
                                  <span className="font-mono text-[#111111]">{slot.password || '—'}</span>
                                </p>
                                {slot.type === 'FB' && (
                                  <>
                                    <p>
                                      <span className="text-[#9CA3AF]">2FA:</span>{' '}
                                      <span className="font-mono text-[#111111]">{slot.two_fa || '—'}</span>
                                    </p>
                                    <p>
                                      <span className="text-[#9CA3AF]">Hotmail:</span>{' '}
                                      <span className="font-mono text-[#111111]">{slot.hotmail || '—'}</span>
                                    </p>
                                  </>
                                )}
                                {slot.cookies && (
                                  <div className="pt-1">
                                    <p className="text-[#9CA3AF] mb-1">Cookies</p>
                                    <div className="bg-[#F5F5F7] p-2 rounded-xl font-mono text-[10px] text-[#52525B] line-clamp-3 break-all">
                                      {slot.cookies}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
