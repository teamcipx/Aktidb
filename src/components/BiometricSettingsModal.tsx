import React, { useState, useEffect } from 'react';
import {
  X,
  Fingerprint,
  ShieldCheck,
  Check,
  AlertTriangle,
  Trash2,
  RefreshCw,
  KeyRound,
  Lock,
  ShieldAlert,
  ArrowRight,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  isWebAuthnSupported,
  isPlatformAuthenticatorAvailable,
  getStoredBiometricInfo,
  registerBiometricPasskey,
  authenticateWithBiometrics,
  clearBiometricCredential,
  toggleBiometricEnabled,
  getDevicePlatformName,
  validateMasterPassword,
  isMasterAuthenticated,
  BiometricCredentialInfo,
} from '../lib/webauthn';
import { logActivity } from '../lib/logger';
import { cn } from '../lib/utils';

interface BiometricSettingsModalProps {
  onClose: () => void;
  onStatusChange?: () => void;
  onLoginSuccess?: () => void;
}

export default function BiometricSettingsModal({
  onClose,
  onStatusChange,
  onLoginSuccess,
}: BiometricSettingsModalProps) {
  const [supported, setSupported] = useState<boolean>(false);
  const [hasPlatformAuth, setHasPlatformAuth] = useState<boolean>(false);
  const [biometricInfo, setBiometricInfo] = useState<BiometricCredentialInfo | null>(null);

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');

  const defaultDeviceLabel = getDevicePlatformName();
  const [customDeviceName, setCustomDeviceName] = useState<string>(defaultDeviceLabel);

  const isAuthenticated = isMasterAuthenticated();
  const [masterPassword, setMasterPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [autoUnlockAfterRegister, setAutoUnlockAfterRegister] = useState<boolean>(true);

  useEffect(() => {
    checkSupportAndInfo();
  }, []);

  const checkSupportAndInfo = async () => {
    const isSupp = isWebAuthnSupported();
    setSupported(isSupp);
    if (isSupp) {
      const avail = await isPlatformAuthenticatorAvailable();
      setHasPlatformAuth(avail);
    }
    const info = getStoredBiometricInfo();
    setBiometricInfo(info);
  };

  const handleRegister = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!isAuthenticated) {
      if (!masterPassword) {
        setError('Please enter your Master Password to authorize this device.');
        return;
      }
      if (!validateMasterPassword(masterPassword)) {
        setError('Incorrect Master Password. Authorization failed.');
        return;
      }
    }

    setLoading(true);

    try {
      const info = await registerBiometricPasskey(customDeviceName.trim() || defaultDeviceLabel);
      setBiometricInfo(info);
      setSuccessMsg(`Passkey registered for ${info.deviceName}.`);
      logActivity('UPDATE', 'WEBAUTHN', 'Registered Biometric Passkey', `Device: ${info.deviceName}`);

      if (onStatusChange) onStatusChange();

      if (!isAuthenticated && autoUnlockAfterRegister) {
        localStorage.setItem('akti_auth', 'true');
        localStorage.setItem('zxhub_last_activity_time', Date.now().toString());
        logActivity('LOGIN', 'WEBAUTHN', 'Master Vault Unlocked', 'Authenticated immediately after biometric registration');

        setTimeout(() => {
          if (onLoginSuccess) {
            onLoginSuccess();
          } else {
            onClose();
          }
        }, 600);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to register passkey. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTestAuthentication = async () => {
    setLoading(true);
    setError('');
    setSuccessMsg('');

    try {
      const success = await authenticateWithBiometrics();
      if (success) {
        setSuccessMsg('Biometric verification test passed.');
        logActivity('STATUS_CHANGE', 'WEBAUTHN', 'Biometric Test Passed', 'Tested biometric authenticator successfully');
      }
    } catch (err: any) {
      setError(err.message || 'Biometric test failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleEnable = (enable: boolean) => {
    toggleBiometricEnabled(enable);
    setBiometricInfo((prev) => (prev ? { ...prev, enabled: enable } : null));
    setSuccessMsg(enable ? 'Passkey unlock enabled.' : 'Passkey unlock paused.');
    logActivity('UPDATE', 'WEBAUTHN', enable ? 'Enabled Biometrics' : 'Disabled Biometrics', 'Toggled biometric state');
    if (onStatusChange) onStatusChange();
  };

  const handleRemovePasskey = () => {
    if (window.confirm('Remove the registered passkey from this device?')) {
      clearBiometricCredential();
      setBiometricInfo(null);
      setMasterPassword('');
      setSuccessMsg('Passkey removed.');
      logActivity('DELETE', 'WEBAUTHN', 'Removed Biometric Passkey', 'Cleared stored WebAuthn credential');
      if (onStatusChange) onStatusChange();
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs overflow-y-auto font-sans">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col text-[#111111] my-auto">
        <div className="px-6 py-5 border-b border-black/[0.06] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#F5F5F7] text-[#111111] flex items-center justify-center shrink-0">
              <Fingerprint className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#111111] font-display">
                Passkey Security
              </h3>
              <p className="text-xs text-[#6B7280]">
                Touch ID, Face ID, Fingerprint & Windows Hello
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#6B7280] hover:text-[#111111] hover:bg-[#F5F5F7] rounded-full transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          <div
            className={cn(
              'p-3.5 rounded-2xl flex items-center gap-3 text-xs',
              supported && hasPlatformAuth
                ? 'bg-[#F0FDF4] text-[#15803D]'
                : supported
                ? 'bg-[#FFFBEB] text-[#B45309]'
                : 'bg-[#FEF2F2] text-[#DC2626]'
            )}
          >
            {supported && hasPlatformAuth ? (
              <ShieldCheck className="w-4 h-4 shrink-0" />
            ) : supported ? (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold truncate">
                {supported && hasPlatformAuth
                  ? 'Biometric sensor detected'
                  : supported
                  ? 'WebAuthn supported (PIN or key)'
                  : 'Biometrics unsupported on this browser'}
              </p>
              <p className="text-[11px] opacity-80 truncate">{defaultDeviceLabel}</p>
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-[#DC2626] bg-[#FEF2F2] px-3.5 py-2.5 rounded-xl">
              {error}
            </p>
          )}

          {successMsg && (
            <div className="text-xs font-medium text-[#15803D] bg-[#F0FDF4] px-3.5 py-2.5 rounded-xl flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {biometricInfo ? (
            <div className="p-4 rounded-2xl bg-[#F5F5F7] space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-[#111111] shrink-0">
                    <Fingerprint className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-sm font-semibold text-[#111111] truncate">
                      {biometricInfo.deviceName}
                    </h4>
                    <p className="text-[11px] text-[#6B7280] tabular-nums">
                      Added {new Date(biometricInfo.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <span
                  className={cn(
                    'text-[11px] font-semibold shrink-0',
                    biometricInfo.enabled ? 'text-[#16A34A]' : 'text-[#6B7280]'
                  )}
                >
                  {biometricInfo.enabled ? 'Active' : 'Paused'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleTestAuthentication}
                  disabled={loading}
                  className="min-h-[40px] py-2 px-3 rounded-xl bg-white hover:bg-[#E5E5EA] text-[#111111] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Fingerprint className="w-3.5 h-3.5" />
                  <span>Test</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleToggleEnable(!biometricInfo.enabled)}
                  className="min-h-[40px] py-2 px-3 rounded-xl bg-white hover:bg-[#E5E5EA] text-[#111111] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{biometricInfo.enabled ? 'Pause' : 'Enable'}</span>
                </button>
              </div>

              <div className="pt-2 border-t border-black/[0.06] flex justify-between items-center text-xs">
                <button
                  type="button"
                  onClick={handleRemovePasskey}
                  className="text-[#DC2626] hover:underline flex items-center gap-1.5 font-medium"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove passkey</span>
                </button>

                {!isAuthenticated && (
                  <button
                    type="button"
                    onClick={onLoginSuccess}
                    className="text-[#111111] font-semibold flex items-center gap-1"
                  >
                    <span>Unlock now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#3F3F46] block">
                  Device label
                </label>
                <input
                  type="text"
                  value={customDeviceName}
                  onChange={(e) => setCustomDeviceName(e.target.value)}
                  placeholder="MacBook Touch ID"
                  className="w-full min-h-[42px] px-3.5 py-2 bg-[#F5F5F7] rounded-xl text-sm text-[#111111] focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#18181B]/20"
                />
              </div>

              {!isAuthenticated && (
                <div className="space-y-2.5 pt-2 border-t border-black/[0.06]">
                  <label className="text-xs font-semibold text-[#3F3F46] flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-[#6B7280]" />
                    <span>Verify Master Password</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={masterPassword}
                      onChange={(e) => setMasterPassword(e.target.value)}
                      placeholder="Enter master password to authorize"
                      required
                      className="w-full min-h-[42px] pl-3.5 pr-10 py-2 bg-[#F5F5F7] rounded-xl text-xs font-mono text-[#111111] placeholder-[#9CA3AF] focus:outline-none focus:bg-white focus:ring-1 focus:ring-[#18181B]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-[#9CA3AF] hover:text-[#111111]"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  <label className="flex items-center gap-2 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoUnlockAfterRegister}
                      onChange={(e) => setAutoUnlockAfterRegister(e.target.checked)}
                      className="rounded border-black/20 accent-[#18181B] w-4 h-4"
                    />
                    <span className="text-xs text-[#52525B]">
                      Unlock vault immediately after setup
                    </span>
                  </label>
                </div>
              )}

              <button
                type="submit"
                disabled={loading || !supported}
                className="w-full min-h-[46px] py-3 px-4 rounded-2xl bg-[#18181B] hover:bg-[#27272A] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {loading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Fingerprint className="w-4 h-4" />}
                <span>{loading ? 'Scanning sensor...' : 'Register passkey'}</span>
              </button>
            </form>
          )}

          <p className="text-[11px] text-[#6B7280] leading-relaxed">
            Biometric data stays inside your device hardware chip. Only cryptographic public keys are stored locally.
          </p>
        </div>

        <div className="px-6 py-4 border-t border-black/[0.05] flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-[#F5F5F7] hover:bg-[#E5E5EA] text-[#111111] text-xs font-semibold rounded-full transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
