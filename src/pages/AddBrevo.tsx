import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff } from 'lucide-react';

export default function AddBrevo() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    name: '', email: '', password: '', api_key: '',
    smtp_key: '', purpose: '', status: 'Uncompleted', note: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase.from('brevo_accounts').insert([formData]);

    setLoading(false);
    if (error) {
      alert('Error inserting record: ' + error.message + '\n\nPlease ensure you executed the SQL update in supabase_schema.sql.');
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
        <p className="text-[#6B7280] mt-2 text-sm">The Brevo account has been added.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 flex flex-col h-full">
      <div className="shrink-0">
        <p className="text-xs font-medium text-[#6B7280]">Cloud & Keys</p>
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#111111] font-display mt-0.5">
          Add Brevo account
        </h1>
      </div>

      <div className="bg-white rounded-3xl surface-card overflow-hidden flex-1 flex flex-col min-h-[300px]">
        <div className="flex-1 overflow-y-auto scroll-hide p-5 sm:p-8">
          <form id="brevo-form" onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
            <div className="col-span-full text-xs font-semibold text-[#111111] border-b border-black/[0.06] pb-2">
              Primary Information
            </div>
            <Field label="Account Name / Label" name="name" value={formData.name} onChange={handleChange} required placeholder="e.g. Brevo Production" />
            <Field label="Login Email" name="email" value={formData.email} onChange={handleChange} type="email" required placeholder="name@domain.com" />
            <Field label="Login Password" name="password" value={formData.password} onChange={handleChange} type="password" />

            <div className="col-span-full mt-3 text-xs font-semibold text-[#111111] border-b border-black/[0.06] pb-2">
              API & SMTP Credentials
            </div>
            <Field label="API Key v3" name="api_key" value={formData.api_key} onChange={handleChange} type="password" placeholder="xkeysib-..." />
            <Field label="SMTP Key / Password" name="smtp_key" value={formData.smtp_key} onChange={handleChange} type="password" placeholder="xsmtpsib-..." />
            <Field label="Purpose" name="purpose" value={formData.purpose} onChange={handleChange} placeholder="Transactional emails, newsletter..." />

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

            <div className="col-span-full space-y-1.5 mt-1">
              <label className="text-xs font-medium text-[#6B7280]">Additional Note</label>
              <textarea
                name="note"
                value={formData.note}
                onChange={handleChange}
                rows={3}
                className="w-full px-3.5 py-2.5 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-sm text-[#111111] placeholder-[#9CA3AF] focus:outline-none resize-none transition-all"
                placeholder="Any extra details about this Brevo account..."
              />
            </div>
          </form>
        </div>

        <div className="px-5 sm:px-8 py-4 border-t border-black/[0.06] flex items-center justify-end bg-white">
          <button
            type="submit"
            form="brevo-form"
            disabled={loading}
            className="min-h-[44px] px-6 py-2.5 text-sm font-semibold text-white bg-[#18181B] hover:bg-[#27272A] rounded-full transition-colors disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Save Brevo account'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, name, value, onChange, type = 'text', required = false, placeholder = '' }: any) {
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
          placeholder={placeholder}
          className={`w-full min-h-[42px] px-3.5 py-2.5 ${isPassword ? 'pr-10' : ''} bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/20 rounded-xl text-sm text-[#111111] placeholder-[#9CA3AF] focus:outline-none transition-all`}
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
