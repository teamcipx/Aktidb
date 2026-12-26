import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Lock,
  Users,
  ArrowRight,
  Fingerprint,
  RefreshCw,
  Settings,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { logActivity } from '../lib/logger';
import {
  authenticateWithBiometrics,
  getStoredBiometricInfo,
  isWebAuthnSupported,
  getDevicePlatformName,
  BiometricCredentialInfo,
} from '../lib/webauthn';
import BiometricSettingsModal from '../components/BiometricSettingsModal';

export default function Login() {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [idleNotice, setIdleNotice] = useState(false);
  const [bioLoading, setBioLoading] = useState(false);
  const [biometricInfo, setBiometricInfo] = useState<BiometricCredentialInfo | null>(null);
  const [showBioModal, setShowBioModal] = useState(false);
  const autoPromptRef = useRef(false);
  const navigate = useNavigate();
  const location = useLocation();

  const webAuthnAvailable = isWebAuthnSupported();
  const deviceName = getDevicePlatformName();

  useEffect(() => {
    refreshBiometricState();
    if (location.state?.idleExpired) {
      setIdleNotice(true);
    }
  }, [location.state]);

  const refreshBiometricState = async () => {
    const info = getStoredBiometricInfo();
    setBiometricInfo(info);
  };

  useEffect(() => {
    if (biometricInfo && biometricInfo.enabled && !autoPromptRef.current) {
      autoPromptRef.current = true;
      const timer = setTimeout(() => {
        handleBiometricUnlock();
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [biometricInfo]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const masterPassword = import.meta.env.VITE_MASTER_PASSWORD || 'aktiadmin';

    if (password.trim() === masterPassword.trim()) {
      localStorage.setItem('akti_auth', 'true');
      localStorage.setItem('zxhub_last_activity_time', Date.now().toString());
      logActivity('LOGIN', 'AUTH', 'Master Vault Unlocked', 'User authenticated with master password');
      navigate('/');
    } else {
      setError('Incorrect master password. Please try again.');
    }
  };

  const handleBiometricUnlock = async () => {
    setBioLoading(true);
    setError('');

    try {
      const authenticated = await authenticateWithBiometrics();
      if (authenticated) {
        localStorage.setItem('akti_auth', 'true');
        localStorage.setItem('zxhub_last_activity_time', Date.now().toString());
        logActivity(
          'LOGIN',
          'WEBAUTHN',
          'Biometric Master Vault Unlocked',
          `User authenticated via ${biometricInfo?.deviceName || 'Passkey'}`
        );
        navigate('/');
      } else {
        setError('Biometric verification failed.');
      }
    } catch (err: any) {
      console.error('Biometric authentication error:', err);
      if (err.name !== 'NotAllowedError' && !err.message?.includes('cancelled')) {
        setError(err.message || 'Biometric authentication failed or timed out.');
      }
    } finally {
      setBioLoading(false);
    }
  };

  const handleBiometricEnrolledSuccess = () => {
    setShowBioModal(false);
    refreshBiometricState();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] flex flex-col justify-center items-center px-4 py-10 font-sans">
      <div className="w-full max-w-[420px] space-y-6">
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#18181B] text-white font-display font-bold text-base tracking-tight mb-1">
            ZX
          </div>
          <h1 className="text-[32px] sm:text-[36px] leading-[1.1] tracking-tight text-[#111111] font-display font-semibold">
            Private Cloud Vault
            <span className="block font-serif italic font-normal text-[38px] sm:text-[42px] text-[#3F3F46] mt-0.5">
              Simplified & Secure
            </span>
          </h1>
          <p className="text-sm text-[#6B7280] max-w-xs mx-auto">
            Access your accounts, API keys, and saved links from one calm workspace.
          </p>
        </div>

        {idleNotice && (
          <div className="bg-white border border-[#F59E0B]/30 rounded-2xl p-3.5 flex items-start gap-3">
            <Clock className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed">
              <p className="font-semibold text-[#111111]">Session locked due to inactivity</p>
              <p className="text-[#6B7280] mt-0.5">
                Signed out automatically after 30 minutes to keep your records protected.
              </p>
            </div>
          </div>
        )}

        <div className="bg-white rounded-3xl p-6 sm:p-7 surface-card space-y-5">
          {biometricInfo && biometricInfo.enabled ? (
            <div className="space-y-3 pb-4 border-b border-black/[0.06]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#16A34A] flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Passkey active on {biometricInfo.deviceName}
                </span>
                <button
                  type="button"
                  onClick={() => setShowBioModal(true)}
                  className="text-[#6B7280] hover:text-[#111111] p-1 rounded-lg hover:bg-[#F5F5F7] transition-colors"
                  aria-label="Passkey settings"
                >
                  <Settings className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={handleBiometricUnlock}
                disabled={bioLoading}
                className="w-full min-h-[48px] py-3 px-4 rounded-2xl bg-[#18181B] hover:bg-[#27272A] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {bioLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <Fingerprint className="w-4 h-4" />
                )}
                <span>{bioLoading ? 'Scanning sensor...' : 'Unlock with Passkey'}</span>
              </button>
            </div>
          ) : null}

          <form className="space-y-4" onSubmit={handleLogin}>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="password"
                  className="text-xs font-semibold text-[#3F3F46]"
                >
                  Master Password
                </label>
                {webAuthnAvailable && (
                  <button
                    type="button"
                    onClick={() => setShowBioModal(true)}
                    className="text-xs font-medium text-[#6B7280] hover:text-[#111111] flex items-center gap-1 transition-colors"
                  >
                    <Fingerprint className="w-3.5 h-3.5" />
                    <span>{biometricInfo ? 'Manage passkey' : 'Set up passkey'}</span>
                  </button>
                )}
              </div>

              <div className="relative">
                <Lock className="h-4 w-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[48px] pl-10 pr-11 py-3 bg-[#F5F5F7] border border-transparent focus:bg-white focus:border-[#18181B]/25 rounded-2xl text-sm text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#18181B]/10 transition-all font-mono"
                  placeholder="Enter vault password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#9CA3AF] hover:text-[#111111] transition-colors rounded-xl"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {error && (
                <p className="mt-2 text-xs font-medium text-[#DC2626]">{error}</p>
              )}
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] flex justify-center items-center gap-2 py-3 px-4 rounded-2xl text-sm font-semibold text-white bg-[#18181B] hover:bg-[#27272A] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#18181B] transition-colors"
            >
              <span>Unlock ZX Hub</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-2 border-t border-black/[0.06] flex flex-col gap-2">
            <Link
              to="/workspace"
              className="w-full min-h-[44px] flex justify-center items-center gap-2 py-2.5 px-4 rounded-2xl text-xs font-semibold text-[#3F3F46] bg-[#F5F5F7] hover:bg-[#E5E5EA] transition-colors"
            >
              <Users className="w-4 h-4" />
              <span>Open Public Workspace</span>
            </Link>

            {webAuthnAvailable && !biometricInfo?.enabled && (
              <p className="text-[11px] text-[#9CA3AF] text-center pt-1">
                WebAuthn ready on {deviceName} ·{' '}
                <button
                  type="button"
                  onClick={() => setShowBioModal(true)}
                  className="text-[#52525B] hover:text-[#111111] underline underline-offset-2"
                >
                  Configure biometrics
                </button>
              </p>
            )}
          </div>
        </div>
      </div>

      {showBioModal && (
        <BiometricSettingsModal
          onClose={() => {
            setShowBioModal(false);
            refreshBiometricState();
          }}
          onStatusChange={refreshBiometricState}
          onLoginSuccess={handleBiometricEnrolledSuccess}
        />
      )}
    </div>
  );
}
