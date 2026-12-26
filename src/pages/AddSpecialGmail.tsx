import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, ShieldAlert } from 'lucide-react';

export default function AddSpecialGmail() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', password: '', country: '',
    purpose: '', status: 'Uncompleted', two_fa: '', two_fa_code: '',
    security: '', creation_date: '', dob: '', device: '', note: '',
    recovery_email: '', recovery_phone: '', first_channel_name: '',
    primary_device: '', primary_location: '', master_password: '',
    secret_question: '', secret_answer: '', nid_number: '', pass_number: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const finalData = { ...formData, update_date: new Date().toISOString().split('T')[0] };

    const { error } = await supabase.from('special_gmail_accounts').insert([finalData]);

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
        <h2 className="text-xl font-bold text-[#111111] font-display">Account secured</h2>
        <p className="text-[#6B7280] mt-2 text-sm">The Special Gmail account has been saved.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 flex flex-col h-full">
      <div className="shrink-0">
        <p className="text-xs font-medium text-[#E11D48] flex items-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>High security</span>
        </p>
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111111] font-display mt-0.5">
          Add special Gmail
        </h1>
      </div>

      <div className="bg-white rounded-3xl surface-card overflow-hidden flex-1 flex flex-col min-h-[300px]">
        <div className="flex-1 overflow-y-auto scroll-hide p-5 sm:p-8">
          <form id="special-gmail-form" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
            <div className="col-span-full text-xs font-semibold text-[#111111] border-b border-black/[0.06] pb-2">
              Primary Identity
            </div>
            <Field label="Account Name" name="name" value={formData.name} onChange={handleChange} required />
            <Field label="Email Address" name="email" value={formData.email} onChange={handleChange} type="email" />
            <Field label="Phone Number" name="phone" value={formData.phone} onChange={handleChange} />
            <Field label="Password" name="password" value={formData.password} onChange={handleChange} type="password" required />
            <Field label="Country" name="country" value={formData.country} onChange={handleChange} />
            <Field label="Date of Birth" name="dob" value={formData.dob} onChange={handleChange} type="date" />

            <div className="col-span-full mt-3 text-xs font-semibold text-[#111111] border-b border-black/[0.06] pb-2">
              High Security & Recovery
            </div>
            <Field label="Recovery Email" name="recovery_email" value={formData.recovery_email} onChange={handleChange} type="email" />
            <Field label="Recovery Phone" name="recovery_phone" value={formData.recovery_phone} onChange={handleChange} />
            <Field label="Master Password" name="master_password" value={formData.master_password} onChange={handleChange} type="password" />
            <Field label="Secret Question" name="secret_question" value={formData.secret_question} onChange={handleChange} />
            <Field label="Secret Answer" name="secret_answer" value={formData.secret_answer} onChange={handleChange} type="password" />
            <Field label="First Channel Name" name="first_channel_name" value={formData.first_channel_name} onChange={handleChange} />

            <div className="col-span-full mt-3 text-xs font-semibold text-[#111111] border-b border-black/[0.06] pb-2">
              Device & Location Auth
            </div>
            <Field label="Primary Device" name="primary_device" value={formData.primary_device} onChange={handleChange} />
            <Field label="Primary Location" name="primary_location" value={formData.primary_location} onChange={handleChange} />
            <Field label="2FA Key" name="two_fa" value={formData.two_fa} onChange={handleChange} />
            <Field label="Recovery Code (2FA)" name="two_fa_code" value={formData.two_fa_code} onChange={handleChange} type="password" />

            <div className="col-span-full mt-3 text-xs font-semibold text-[#111111] border-b border-black/[0.06] pb-2">
              Physical Identities
            </div>
            <Field label="NID Number" name="nid_number" value={formData.nid_number} onChange={handleChange} />
            <Field label="Passport Number" name="pass_number" value={formData.pass_number} onChange={handleChange} />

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
            <Field label="Purpose" name="purpose" value={formData.purpose} onChange={handleChange} />
            <Field label="Last Device Linked" name="device" value={formData.device} onChange={handleChange} />
            <Field label="Security Log" name="security" value={formData.security} onChange={handleChange} />
            <Field label="Creation Date" name="creation_date" value={formData.creation_date} onChange={handleChange} type="date" />

            <div className="col-span-full space-y-1.5 mt-1">
              <label className="text-xs font-medium text-[#6B7280]">Highly Sensitive Note</label>
              <textarea
                name="note"
                value={formData.note}
                onChange={handleChange}
                rows={3}
                className="w-full px-3.5 py-2.5 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-sm text-[#111111] placeholder-[#9CA3AF] focus:outline-none resize-none transition-all"
                placeholder="Encrypted details or sensitive logs..."
              />
            </div>
          </form>
        </div>

        <div className="px-5 sm:px-8 py-4 border-t border-black/[0.06] flex items-center justify-end bg-white">
          <button
            type="submit"
            form="special-gmail-form"
            disabled={loading}
            className="min-h-[44px] px-6 py-2.5 text-sm font-semibold text-white bg-[#18181B] hover:bg-[#27272A] rounded-full transition-colors disabled:opacity-50"
          >
            {loading ? 'Securing...' : 'Secure account'}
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
