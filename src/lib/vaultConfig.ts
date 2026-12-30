import {
  Bookmark,
  FolderKanban,
  Image,
  Database,
  Github,
  Triangle,
  Send,
  Facebook,
  ShieldAlert,
  Mail,
  Phone,
  Layers,
  Globe,
  Server,
  Smartphone,
  CreditCard,
} from 'lucide-react';

export type VaultCategory =
  | 'all'
  | 'data_vault'
  | 'projects'
  | 'domains'
  | 'servers'
  | 'sim_records'
  | 'credit_cards'
  | 'imgbb'
  | 'freeimg'
  | 'fb'
  | 'gmail'
  | 'special_fb'
  | 'special_gmail'
  | 'supabase'
  | 'github'
  | 'brevo'
  | 'vercel'
  | 'contact';

export interface VaultCategoryConfig {
  id: VaultCategory;
  label: string;
  table: string;
  icon: any;
  accent: string;
  colName: string;
}

export const VAULT_CATEGORIES: VaultCategoryConfig[] = [
  { id: 'all', label: 'All', table: '', icon: Layers, accent: '#18181B', colName: 'Name' },
  { id: 'data_vault', label: 'Data Vault', table: 'data_vault', icon: Bookmark, accent: '#18181B', colName: 'Name' },
  { id: 'projects', label: 'Projects', table: 'projects', icon: FolderKanban, accent: '#3F3F46', colName: 'Project Name' },
  { id: 'domains', label: 'Domains', table: 'domains', icon: Globe, accent: '#0284C7', colName: 'Domain Name' },
  { id: 'servers', label: 'Servers', table: 'servers', icon: Server, accent: '#4F46E5', colName: 'Server Name' },
  { id: 'sim_records', label: 'SIM Records', table: 'sim_records', icon: Smartphone, accent: '#0D9488', colName: 'SIM / Number' },
  { id: 'credit_cards', label: 'Credit Cards', table: 'credit_cards', icon: CreditCard, accent: '#1E293B', colName: 'Card Name' },
  { id: 'imgbb', label: 'ImgBB', table: 'imgbb_api_keys', icon: Image, accent: '#0F766E', colName: 'Identifier' },
  { id: 'freeimg', label: 'FreeImg', table: 'freeimg_api_keys', icon: Image, accent: '#D97706', colName: 'Identifier' },
  { id: 'supabase', label: 'Supabase', table: 'supabase_accounts', icon: Database, accent: '#16A34A', colName: 'Project Name' },
  { id: 'github', label: 'GitHub', table: 'github_accounts', icon: Github, accent: '#52525B', colName: 'Account / User' },
  { id: 'vercel', label: 'Vercel', table: 'vercel_accounts', icon: Triangle, accent: '#18181B', colName: 'Team / Project' },
  { id: 'brevo', label: 'Brevo', table: 'brevo_accounts', icon: Send, accent: '#0284C7', colName: 'Account / Email' },
  { id: 'fb', label: 'Facebook', table: 'fb_accounts', icon: Facebook, accent: '#2563EB', colName: 'Account Name' },
  { id: 'special_fb', label: 'Special FB', table: 'special_fb_accounts', icon: ShieldAlert, accent: '#BE123C', colName: 'Account Name' },
  { id: 'gmail', label: 'Gmail', table: 'gmail_accounts', icon: Mail, accent: '#DC2626', colName: 'Account Name' },
  { id: 'special_gmail', label: 'Special Gmail', table: 'special_gmail_accounts', icon: ShieldAlert, accent: '#9D174D', colName: 'Account Name' },
  { id: 'contact', label: 'Contacts', table: 'contact_numbers', icon: Phone, accent: '#CA8A04', colName: 'Contact Name' },
];

export const TABLE_TO_CATEGORY: Record<string, VaultCategoryConfig> = VAULT_CATEGORIES.reduce(
  (acc, cfg) => {
    if (cfg.table) acc[cfg.table] = cfg;
    return acc;
  },
  {} as Record<string, VaultCategoryConfig>
);

export function getCategoryConfig(idOrTable: string): VaultCategoryConfig {
  return (
    VAULT_CATEGORIES.find((c) => c.id === idOrTable || c.table === idOrTable) ||
    VAULT_CATEGORIES[1]
  );
}
