import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Database,
  Search,
  LogOut,
  Mail,
  Facebook,
  Menu,
  X,
  Github,
  ShieldAlert,
  Phone,
  CheckSquare,
  Send,
  Triangle,
  LayoutGrid,
  Download,
  Smartphone,
  Image,
  FolderKanban,
  Activity,
  Fingerprint,
  Clock,
  Bookmark,
  ShieldCheck,
  Globe,
  Server,
  CreditCard,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useState, useEffect } from 'react';
import BiometricSettingsModal from './BiometricSettingsModal';
import { useIdleTimeout } from '../hooks/useIdleTimeout';

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showBioModal, setShowBioModal] = useState(false);

  const { secondsRemaining, showWarning, resetTimer } = useIdleTimeout();

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const checkStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;
    setIsStandalone(checkStandalone);

    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('akti_auth');
    localStorage.removeItem('zxhub_last_activity_time');
    navigate('/login');
  };

  const navGroups = [
    {
      title: 'Workspace',
      items: [
        { name: 'Overview', href: '/', icon: LayoutGrid },
        { name: 'Universal Search', href: '/search', icon: Search },
        { name: 'Data Vault', href: '/data-vault', icon: Bookmark },
        { name: 'Tasks', href: '/tasks', icon: CheckSquare },
        { name: 'Activity Logs', href: '/logs', icon: Activity },
      ],
    },
    {
      title: 'Cloud & Keys',
      items: [
        { name: 'Projects', href: '/add-project', icon: FolderKanban },
        { name: 'Domains', href: '/domains', icon: Globe },
        { name: 'Servers', href: '/servers', icon: Server },
        { name: 'ImgBB Keys', href: '/imgbb', icon: Image },
        { name: 'FreeImg Keys', href: '/freeimg', icon: Image },
        { name: 'Vercel Cloud', href: '/add-vercel', icon: Triangle },
        { name: 'Supabase DB', href: '/add-supabase', icon: Database },
        { name: 'GitHub', href: '/add-github', icon: Github },
        { name: 'Brevo Mail', href: '/add-brevo', icon: Send },
      ],
    },
    {
      title: 'Accounts',
      items: [
        { name: 'Credit Cards', href: '/credit-cards', icon: CreditCard },
        { name: 'SIM Records', href: '/sim-records', icon: Smartphone },
        { name: 'Facebook', href: '/add-fb', icon: Facebook },
        { name: 'Special FB', href: '/add-special-fb', icon: ShieldAlert },
        { name: 'Gmail', href: '/add-gmail', icon: Mail },
        { name: 'Special Gmail', href: '/add-special-gmail', icon: ShieldAlert },
        { name: 'Contacts', href: '/add-contact', icon: Phone },
      ],
    },
  ];

  const mobileDockItems = [
    { name: 'Home', href: '/', icon: LayoutGrid },
    { name: 'Vault', href: '/data-vault', icon: Bookmark },
    { name: 'Search', href: '/search', icon: Search },
    { name: 'Tasks', href: '/tasks', icon: CheckSquare },
  ];

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F5F5F7] text-[#111111] font-sans">
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/25 backdrop-blur-xs z-40 md:hidden transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-[264px] flex-shrink-0 bg-white border-r border-black/[0.06] flex flex-col transform transition-transform duration-300 ease-out md:relative md:translate-x-0',
          isSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        )}
      >
        <div className="px-5 py-5 flex items-center justify-between border-b border-black/[0.05]">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-[#18181B] flex items-center justify-center text-white font-display font-bold text-sm tracking-tight transition-transform group-hover:scale-[1.03]">
              ZX
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-[15px] font-bold tracking-tight text-[#111111] font-display">
                ZX Hub
              </span>
              <span className="text-[11px] font-medium text-[#6B7280]">
                Asset Vault
              </span>
            </div>
          </Link>
          <button
            className="md:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#6B7280] hover:text-[#111111] hover:bg-[#F5F5F7] transition-colors"
            onClick={() => setIsSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-6 overflow-y-auto scroll-hide">
          {navGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              <div className="text-[11px] font-semibold text-[#9CA3AF] uppercase tracking-[0.06em] px-3 mb-1.5">
                {group.title}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = location.pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      className={cn(
                        'group flex items-center px-3 py-2.5 text-[13px] font-medium rounded-xl transition-colors duration-150',
                        isActive
                          ? 'bg-[#18181B] text-white font-semibold'
                          : 'text-[#52525B] hover:bg-[#F5F5F7] hover:text-[#111111]'
                      )}
                    >
                      <item.icon
                        className={cn(
                          'mr-3 flex-shrink-0 h-[17px] w-[17px] transition-colors',
                          isActive
                            ? 'text-white'
                            : 'text-[#9CA3AF] group-hover:text-[#111111]'
                        )}
                      />
                      <span className="truncate">{item.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          {(deferredPrompt || isStandalone) && (
            <div className="px-2 pt-1">
              <div className="p-3.5 rounded-2xl bg-[#F5F5F7] space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-[#18181B] shadow-2xs shrink-0">
                    <Smartphone className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111111] truncate">Desktop & Mobile App</p>
                    <p className="text-[11px] text-[#6B7280] truncate">
                      {isStandalone ? 'Installed on device' : 'Ready to install'}
                    </p>
                  </div>
                </div>
                {deferredPrompt && (
                  <button
                    onClick={handleInstallClick}
                    className="w-full py-2 px-3 bg-[#18181B] hover:bg-[#27272A] text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Install App</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </nav>

        <div className="p-3.5 border-t border-black/[0.05] space-y-2.5 bg-white">
          <div className="flex items-center px-2.5 py-2 rounded-xl bg-[#F5F5F7]">
            <div className="w-8 h-8 rounded-full bg-[#18181B] flex items-center justify-center text-[11px] font-bold text-white shrink-0">
              ZX
            </div>
            <div className="ml-2.5 min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#111111] truncate">Administrator</p>
              <p className="text-[11px] text-[#6B7280] flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-[#16A34A]" />
                Auto-lock 30m
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setShowBioModal(true)}
              className="flex items-center justify-center min-h-[38px] px-2.5 py-2 text-xs font-semibold rounded-xl bg-[#F5F5F7] text-[#111111] hover:bg-[#E5E5EA] transition-colors"
              title="Configure Fingerprint / Face ID Passkeys"
            >
              <Fingerprint className="mr-1.5 h-3.5 w-3.5" />
              <span>Passkeys</span>
            </button>
            <button
              onClick={handleLogout}
              className="flex items-center justify-center min-h-[38px] px-2.5 py-2 text-xs font-semibold rounded-xl bg-white border border-black/[0.08] text-[#52525B] hover:text-[#DC2626] hover:border-[#DC2626]/30 hover:bg-[#FEF2F2] transition-colors"
            >
              <LogOut className="mr-1.5 h-3.5 w-3.5" />
              <span>Lock</span>
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0 flex flex-col overflow-y-auto w-full bg-[#F5F5F7] relative">
        {showWarning && (
          <div className="bg-[#18181B] text-white px-4 py-2.5 flex items-center justify-between gap-3 sticky top-0 z-50 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <Clock className="w-4 h-4 text-[#FBBF24] shrink-0" />
              <p className="text-xs font-medium truncate">
                Auto-locking for inactivity in{' '}
                <span className="font-mono font-semibold text-[#FBBF24] tabular-nums">
                  {Math.floor(secondsRemaining / 60).toString().padStart(2, '0')}:
                  {(secondsRemaining % 60).toString().padStart(2, '0')}
                </span>
              </p>
            </div>
            <button
              onClick={resetTimer}
              className="shrink-0 px-3 py-1.5 bg-white text-[#111111] hover:bg-[#E5E5EA] rounded-full text-xs font-semibold transition-colors"
            >
              Stay signed in
            </button>
          </div>
        )}

        <header className="md:hidden flex items-center justify-between bg-white/90 backdrop-blur-md border-b border-black/[0.05] px-4 h-13 shrink-0 sticky top-0 z-30">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#18181B] flex items-center justify-center text-[11px] font-bold text-white font-display">
              ZX
            </div>
            <span className="text-[15px] font-bold tracking-tight text-[#111111] font-display">
              ZX Hub
            </span>
          </Link>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowBioModal(true)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#52525B] hover:text-[#111111] hover:bg-[#F5F5F7] rounded-full transition-colors"
              aria-label="Passkey settings"
            >
              <Fingerprint className="w-5 h-5" />
            </button>
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#52525B] hover:text-[#111111] hover:bg-[#F5F5F7] rounded-full transition-colors"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 w-full max-w-[1400px] mx-auto px-4 pt-5 pb-28 sm:px-6 md:px-8 md:py-8">
          <Outlet />
        </div>

        <nav
          aria-label="Mobile quick navigation"
          className="md:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40"
        >
          <div className="flex items-center gap-1.5 bg-[#1C1C1E] px-2 py-1.5 rounded-full dock-shadow">
            {mobileDockItems.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  aria-label={item.name}
                  className={cn(
                    'min-h-[42px] min-w-[42px] px-3 rounded-full flex items-center justify-center transition-all duration-150',
                    isActive
                      ? 'bg-white text-[#111111]'
                      : 'text-white/65 hover:text-white'
                  )}
                >
                  <item.icon className="w-[19px] h-[19px]" />
                </Link>
              );
            })}
            <button
              onClick={() => setIsSidebarOpen(true)}
              aria-label="All sections"
              className="min-h-[42px] min-w-[42px] px-3 rounded-full flex items-center justify-center text-white/65 hover:text-white transition-colors"
            >
              <Menu className="w-[19px] h-[19px]" />
            </button>
          </div>
        </nav>
      </main>

      {showBioModal && (
        <BiometricSettingsModal onClose={() => setShowBioModal(false)} />
      )}
    </div>
  );
}
