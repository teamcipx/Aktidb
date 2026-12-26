import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { logActivity } from '../lib/logger';

export default function AddFb() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', password: '', country: '', rech: '',
    condition: '', purpose: '', status: 'Uncompleted', link: '', two_fa: '', two_fa_code: '',
    friends: '', security: '', creation_date: '', dob: '', note: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const finalData = { ...formData, update_date: new Date().toISOString().split('T')[0] };

    const { error } = await supabase.from('fb_accounts').insert([finalData]);

    setLoading(false);
    if (error) {
      alert('Error inserting record: ' + error.message);
    } else {
      logActivity('CREATE', 'FACEBOOK', `Created FB Account "${formData.name || formData.email}"`, `Email: ${formData.email || 'N/A'}, Phone: ${formData.phone || 'N/A'}`);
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
        <p className="text-[#6B7280] mt-2 text-sm">The Facebook account has been added.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 flex flex-col h-full">
      <div className="shrink-0">
        <p className="text-xs font-medium text-[#6B7280]">Accounts</p>
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111111] font-display mt-0.5">
          Add Facebook account
        </h1>
      </div>

      <div className="bg-white rounded-3xl surface-card overflow-hidden flex-1 flex flex-col min-h-[300px]">
        <div className="flex-1 overflow-y-auto scroll-hide p-5 sm:p-8">
          <form id="fb-form" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
            <div className="col-span-full text-xs font-semibold text-[#111111] border-b border-black/[0.06] pb-2">
              Primary Information
            </div>
            <Field label="Account Name" name="name" value={formData.name} onChange={handleChange} required />
            <Field label="Email Address" name="email" value={formData.email} onChange={handleChange} type="email" />
            <Field label="Phone Number" name="phone" value={formData.phone} onChange={handleChange} />
            <Field label="Password" name="password" value={formData.password} onChange={handleChange} type="password" required />
            <Field label="Country" name="country" value={formData.country} onChange={handleChange} />

            <div className="col-span-full mt-3 text-xs font-semibold text-[#111111] border-b border-black/[0.06] pb-2">
              Status & Metadata
            </div>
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
            <Field label="Condition" name="condition" value={formData.condition} onChange={handleChange} />
            <Field label="Purpose" name="purpose" value={formData.purpose} onChange={handleChange} />
            <Field label="Rech" name="rech" value={formData.rech} onChange={handleChange} />
            <Field label="Account Link" name="link" value={formData.link} onChange={handleChange} />
            <Field label="Friends Count" name="friends" value={formData.friends} onChange={handleChange} />

            <div className="col-span-full mt-3 text-xs font-semibold text-[#111111] border-b border-black/[0.06] pb-2">
              Security
            </div>
            <Field label="2FA Key" name="two_fa" value={formData.two_fa} onChange={handleChange} />
            <Field label="2FA Code" name="two_fa_code" value={formData.two_fa_code} onChange={handleChange} />
            <Field label="Security Issue" name="security" value={formData.security} onChange={handleChange} />
            <Field label="Creation Date" name="creation_date" value={formData.creation_date} onChange={handleChange} type="date" />
            <Field label="Date of Birth" name="dob" value={formData.dob} onChange={handleChange} type="date" />

            <div className="col-span-full space-y-1.5 mt-1">
              <label className="text-xs font-medium text-[#6B7280]">Additional Note</label>
              <textarea
                name="note"
                value={formData.note}
                onChange={handleChange}
                rows={3}
                className="w-full px-3.5 py-2.5 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-sm text-[#111111] placeholder-[#9CA3AF] focus:outline-none resize-none transition-all"
                placeholder="Any extra details about this account..."
              />
            </div>
          </form>
        </div>

        <div className="px-5 sm:px-8 py-4 border-t border-black/[0.06] flex items-center justify-end bg-white">
          <button
            type="submit"
            form="fb-form"
            disabled={loading}
            className="min-h-[44px] px-6 py-2.5 text-sm font-semibold text-white bg-[#18181B] hover:bg-[#27272A] rounded-full transition-colors disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Save account'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, name, value, onChange, type = 'text', required = false }: any) {
  const [show, setShow] = useState(false);
  const isPassword = type === 'password';
  const inputType = isPassword ? (show ? 'text' : 'password') : type;

  return (
    <div className="space-y-1.5 flex flex-col relative w-full">
      <label className="text-xs font-medium text-[#6B7280]">{label}</label>
      <div className="relative flex items-center w-full">
        <input
          type={inputType}
          name={name}
          value={value}
          onChange={onChange}
          required={required}
          className={`w-full min-h-[42px] px-3.5 py-2.5 ${isPassword ? 'pr-10' : ''} bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-sm text-[#111111] focus:outline-none transition-all`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow(!show)}
            className="absolute inset-y-0 right-0 pr-3 pl-2 flex items-center text-[#9CA3AF] hover:text-[#111111] transition-colors"
            aria-label={show ? 'Hide password' : 'Show password'}
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
}
