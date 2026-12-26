import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Phone } from 'lucide-react';

export default function AddContact() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    name: '', phone: '', email: '', organization: '',
    address: '', group_name: '', purpose: '', status: 'Uncompleted',
    creation_date: '', note: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const finalData = { ...formData, update_date: new Date().toISOString().split('T')[0] };

    const { error } = await supabase.from('contact_numbers').insert([finalData]);

    setLoading(false);
    if (error) {
      alert('Error inserting record: ' + error.message);
    } else {
      setSuccess(true);
      setTimeout(() => navigate('/search'), 1500);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-3xl surface-card mt-8 mx-auto max-w-sm text-center">
        <div className="w-12 h-12 rounded-2xl bg-[#16A34A]/10 flex items-center justify-center mb-4">
          <CheckCircle2 className="w-6 h-6 text-[#16A34A]" />
        </div>
        <h2 className="text-xl font-bold text-[#111111] font-display">Saved successfully</h2>
        <p className="text-[#6B7280] mt-2 text-sm">The contact has been added to your database.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 flex flex-col h-full">
      <div className="shrink-0">
        <p className="text-xs font-medium text-[#6B7280]">Directory</p>
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111111] font-display mt-0.5">
          Add contact number
        </h1>
      </div>

      <div className="bg-white rounded-3xl surface-card overflow-hidden flex-1 flex flex-col min-h-[300px]">
        <div className="flex-1 overflow-y-auto scroll-hide p-5 sm:p-8">
          <form id="add-contact-form" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
            <div className="col-span-full text-xs font-semibold text-[#111111] border-b border-black/[0.06] pb-2">
              Primary Details
            </div>

            <div className="col-span-1 sm:col-span-2 lg:col-span-1">
              <Field label="Full Name" name="name" value={formData.name} onChange={handleChange} required />
            </div>
            <Field label="Phone Number" name="phone" value={formData.phone} onChange={handleChange} required />
            <Field label="Email Address" name="email" value={formData.email} onChange={handleChange} type="email" />

            <div className="col-span-full mt-3 text-xs font-semibold text-[#111111] border-b border-black/[0.06] pb-2">
              Additional Info
            </div>
            <Field label="Organization / Company" name="organization" value={formData.organization} onChange={handleChange} />
            <Field label="Group or Category" name="group_name" value={formData.group_name} onChange={handleChange} />
            <Field label="Creation Date" name="creation_date" value={formData.creation_date} onChange={handleChange} type="date" />

            <div className="col-span-full space-y-1.5 flex flex-col">
              <label className="text-xs font-medium text-[#6B7280]">Address</label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                className="w-full min-h-[42px] px-3.5 py-2.5 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-sm text-[#111111] focus:outline-none transition-all"
              />
            </div>

            <div className="col-span-full mt-3 text-xs font-semibold text-[#111111] border-b border-black/[0.06] pb-2">
              Status & Metadata
            </div>
            <div className="col-span-full grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-1.5 flex flex-col relative w-full">
                <label className="text-xs font-medium text-[#6B7280]">Account Status</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full min-h-[42px] px-3.5 py-2.5 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-sm text-[#111111] focus:outline-none transition-all"
                >
                  <option value="Uncompleted">Uncompleted</option>
                  <option value="Complete">Complete</option>
                </select>
              </div>
              <Field label="Purpose" name="purpose" value={formData.purpose} onChange={handleChange} />
            </div>

            <div className="col-span-full space-y-1.5 mt-1">
              <label className="text-xs font-medium text-[#6B7280]">Additional Notes</label>
              <textarea
                name="note"
                value={formData.note}
                onChange={handleChange}
                rows={3}
                className="w-full px-3.5 py-2.5 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-sm text-[#111111] placeholder-[#9CA3AF] focus:outline-none resize-none transition-all"
                placeholder="Any special remarks or details..."
              />
            </div>
          </form>
        </div>

        <div className="px-5 sm:px-8 py-4 border-t border-black/[0.06] flex items-center justify-end bg-white">
          <button
            type="submit"
            form="add-contact-form"
            disabled={loading}
            className="min-h-[44px] px-6 py-2.5 text-sm font-semibold text-white bg-[#18181B] hover:bg-[#27272A] rounded-full transition-colors disabled:opacity-50 inline-flex items-center gap-2"
          >
            <Phone className="w-4 h-4" />
            <span>{loading ? 'Saving...' : 'Save contact'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, name, value, onChange, type = 'text', required = false }: any) {
  return (
    <div className="space-y-1.5 flex flex-col w-full">
      <label className="text-xs font-medium text-[#6B7280]">{label}</label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        className="w-full min-h-[42px] px-3.5 py-2.5 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-sm text-[#111111] focus:outline-none transition-all"
      />
    </div>
  );
}
