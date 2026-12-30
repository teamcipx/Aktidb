-- Add status column to existing tables if needed
ALTER TABLE fb_accounts ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Uncompleted';
ALTER TABLE gmail_accounts ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Uncompleted';
ALTER TABLE supabase_accounts ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Uncompleted';
ALTER TABLE github_accounts ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Uncompleted';
ALTER TABLE special_fb_accounts ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Uncompleted';
ALTER TABLE special_gmail_accounts ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Uncompleted';
ALTER TABLE contact_numbers ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Uncompleted';
ALTER TABLE brevo_accounts ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Uncompleted';
ALTER TABLE vercel_accounts ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Uncompleted';
ALTER TABLE imgbb_api_keys ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Uncompleted';

CREATE TABLE IF NOT EXISTS fb_accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT,
  email TEXT,
  phone TEXT,
  password TEXT,
  country TEXT,
  rech TEXT,
  condition TEXT,
  purpose TEXT,
  link TEXT,
  two_fa TEXT,
  two_fa_code TEXT,
  friends TEXT,
  security TEXT,
  creation_date DATE,
  dob DATE,
  update_date DATE,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS gmail_accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT,
  email TEXT,
  phone TEXT,
  password TEXT,
  country TEXT,
  condition TEXT,
  purpose TEXT,
  two_fa TEXT,
  two_fa_code TEXT,
  security TEXT,
  creation_date DATE,
  dob DATE,
  device TEXT,
  update_date DATE,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS locked_accounts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    gmail TEXT NOT NULL,
    password TEXT NOT NULL,
    slots JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS supabase_accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT,
  email TEXT,
  password TEXT,
  url TEXT,
  anon_key TEXT,
  db_pass TEXT,
  purpose TEXT,
  creation_date DATE,
  update_date DATE,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS github_accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT,
  email TEXT,
  username TEXT,
  password TEXT,
  two_fa TEXT,
  two_fa_code TEXT,
  purpose TEXT,
  profile_link TEXT,
  creation_date DATE,
  update_date DATE,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS special_fb_accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT,
  email TEXT,
  phone TEXT,
  password TEXT,
  country TEXT,
  purpose TEXT,
  link TEXT,
  two_fa TEXT,
  two_fa_code TEXT,
  security TEXT,
  creation_date DATE,
  dob DATE,
  update_date DATE,
  note TEXT,
  recovery_email TEXT,
  recovery_phone TEXT,
  mother_name TEXT,
  primary_device TEXT,
  primary_location TEXT,
  master_password TEXT,
  secret_question TEXT,
  secret_answer TEXT,
  nid_number TEXT,
  pass_number TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS special_gmail_accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT,
  email TEXT,
  phone TEXT,
  password TEXT,
  country TEXT,
  purpose TEXT,
  two_fa TEXT,
  two_fa_code TEXT,
  security TEXT,
  creation_date DATE,
  dob DATE,
  device TEXT,
  update_date DATE,
  note TEXT,
  recovery_email TEXT,
  recovery_phone TEXT,
  first_channel_name TEXT,
  primary_device TEXT,
  primary_location TEXT,
  master_password TEXT,
  secret_question TEXT,
  secret_answer TEXT,
  nid_number TEXT,
  pass_number TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE TABLE IF NOT EXISTS contact_numbers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT,
  phone TEXT,
  email TEXT,
  organization TEXT,
  address TEXT,
  group_name TEXT,
  purpose TEXT,
  creation_date DATE,
  update_date DATE,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Note: Because this is a simple Admin DB, RLS is temporarily allowed for public/anon requests. 
-- For production, YOU MUST limit this properly if exposing to the public internet!
ALTER TABLE fb_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE gmail_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE locked_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE supabase_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE github_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE special_fb_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE special_gmail_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_numbers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Enable read/write for anon" ON fb_accounts;
CREATE POLICY "Enable read/write for anon" ON fb_accounts FOR ALL USING (true);

DROP POLICY IF EXISTS "Enable read/write for anon" ON gmail_accounts;
CREATE POLICY "Enable read/write for anon" ON gmail_accounts FOR ALL USING (true);

DROP POLICY IF EXISTS "Enable read/write for anon" ON locked_accounts;
CREATE POLICY "Enable read/write for anon" ON locked_accounts FOR ALL USING (true);

DROP POLICY IF EXISTS "Enable read/write for anon" ON supabase_accounts;
CREATE POLICY "Enable read/write for anon" ON supabase_accounts FOR ALL USING (true);

DROP POLICY IF EXISTS "Enable read/write for anon" ON github_accounts;
CREATE POLICY "Enable read/write for anon" ON github_accounts FOR ALL USING (true);

DROP POLICY IF EXISTS "Enable read/write for anon" ON special_fb_accounts;
CREATE POLICY "Enable read/write for anon" ON special_fb_accounts FOR ALL USING (true);

DROP POLICY IF EXISTS "Enable read/write for anon" ON special_gmail_accounts;
CREATE POLICY "Enable read/write for anon" ON special_gmail_accounts FOR ALL USING (true);

DROP POLICY IF EXISTS "Enable read/write for anon" ON contact_numbers;
CREATE POLICY "Enable read/write for anon" ON contact_numbers FOR ALL USING (true);


CREATE TABLE IF NOT EXISTS todos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  completed BOOLEAN DEFAULT false,
  priority TEXT DEFAULT 'medium',
  due_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE todos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read/write for anon" ON todos;
CREATE POLICY "Enable read/write for anon" ON todos FOR ALL USING (true);


CREATE TABLE IF NOT EXISTS brevo_accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  password TEXT,
  api_key TEXT,
  smtp_key TEXT,
  purpose TEXT,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE brevo_accounts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read/write for anon" ON brevo_accounts;
CREATE POLICY "Enable read/write for anon" ON brevo_accounts FOR ALL USING (true);


CREATE TABLE IF NOT EXISTS vercel_accounts (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  password TEXT,
  token TEXT,
  team_id TEXT,
  purpose TEXT,
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE vercel_accounts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read/write for anon" ON vercel_accounts;
CREATE POLICY "Enable read/write for anon" ON vercel_accounts FOR ALL USING (true);


CREATE TABLE IF NOT EXISTS imgbb_api_keys (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  api_key TEXT NOT NULL,
  note TEXT,
  status TEXT DEFAULT 'Uncompleted',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE imgbb_api_keys ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read/write for anon" ON imgbb_api_keys;
CREATE POLICY "Enable read/write for anon" ON imgbb_api_keys FOR ALL USING (true);

-- FreeImage.host API Keys Table
CREATE TABLE IF NOT EXISTS freeimg_api_keys (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  api_key TEXT NOT NULL,
  note TEXT,
  status TEXT DEFAULT 'Uncompleted',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE freeimg_api_keys ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read/write for anon" ON freeimg_api_keys;
CREATE POLICY "Enable read/write for anon" ON freeimg_api_keys FOR ALL USING (true);

-- Activity Logs Table
CREATE TABLE IF NOT EXISTS activity_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  action_type TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  details TEXT,
  user_email TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read/write for anon" ON activity_logs;
CREATE POLICY "Enable read/write for anon" ON activity_logs FOR ALL USING (true);

CREATE TABLE IF NOT EXISTS projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  link TEXT,
  brevo_account TEXT,
  github_repo TEXT,
  vercel_account TEXT,
  supabase_details TEXT,
  ai_studio_details TEXT,
  admin_email TEXT,
  admin_password TEXT,
  purpose TEXT,
  status TEXT DEFAULT 'Uncompleted',
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE projects ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Uncompleted';

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read/write for anon" ON projects;
CREATE POLICY "Enable read/write for anon" ON projects FOR ALL USING (true);

-- Data Vault (Name, Description, Link, Category, Status, Notes)
CREATE TABLE IF NOT EXISTS data_vault (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  link TEXT,
  category TEXT DEFAULT 'General',
  status TEXT DEFAULT 'Uncompleted',
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE data_vault ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Uncompleted';

ALTER TABLE data_vault ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read/write for anon" ON data_vault;
CREATE POLICY "Enable read/write for anon" ON data_vault FOR ALL USING (true);

-- Domain Records (Full details + linked account tracking)
CREATE TABLE IF NOT EXISTS domains (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  registrar TEXT,
  linked_account TEXT,
  linked_account_type TEXT,
  linked_account_email TEXT,
  project_name TEXT,
  purpose TEXT,
  domain_state TEXT DEFAULT 'Active',
  auto_renew TEXT DEFAULT 'No',
  registrar_url TEXT,
  registrar_username TEXT,
  registrar_password TEXT,
  registrar_two_fa TEXT,
  purchase_date DATE,
  expiry_date DATE,
  renewal_price TEXT,
  currency TEXT DEFAULT 'USD',
  payment_method TEXT,
  billing_email TEXT,
  epp_auth_code TEXT,
  order_id TEXT,
  dns_provider TEXT,
  dns_account TEXT,
  cloudflare_email TEXT,
  cloudflare_api_key TEXT,
  nameserver_1 TEXT,
  nameserver_2 TEXT,
  nameserver_3 TEXT,
  nameserver_4 TEXT,
  ip_address TEXT,
  cname_record TEXT,
  mx_record TEXT,
  txt_record TEXT,
  hosting_server TEXT,
  subdomains TEXT,
  ssl_provider TEXT,
  ssl_expiry DATE,
  domain_lock TEXT DEFAULT 'Locked',
  whois_privacy TEXT DEFAULT 'Enabled',
  creation_date DATE,
  update_date DATE,
  status TEXT DEFAULT 'Uncompleted',
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE domains ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read/write for anon" ON domains;
CREATE POLICY "Enable read/write for anon" ON domains FOR ALL USING (true);

-- Server Records (Full details + linked account tracking)
CREATE TABLE IF NOT EXISTS servers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  hostname TEXT,
  provider TEXT,
  server_type TEXT DEFAULT 'VPS',
  linked_account TEXT,
  linked_account_type TEXT,
  linked_account_email TEXT,
  project_name TEXT,
  purpose TEXT,
  region_location TEXT,
  server_state TEXT DEFAULT 'Running',
  provider_url TEXT,
  provider_email TEXT,
  provider_password TEXT,
  provider_two_fa TEXT,
  purchase_date DATE,
  expiry_date DATE,
  renewal_price TEXT,
  currency TEXT DEFAULT 'USD',
  billing_cycle TEXT DEFAULT 'Monthly',
  payment_method TEXT,
  billing_email TEXT,
  invoice_id TEXT,
  ip_address TEXT,
  ipv6_address TEXT,
  private_ip TEXT,
  ssh_port TEXT DEFAULT '22',
  ssh_user TEXT DEFAULT 'root',
  ssh_password TEXT,
  root_password TEXT,
  ssh_key TEXT,
  rdp_details TEXT,
  vpn_details TEXT,
  panel_type TEXT,
  panel_url TEXT,
  panel_username TEXT,
  panel_password TEXT,
  ftp_host TEXT,
  ftp_port TEXT DEFAULT '21',
  ftp_user TEXT,
  ftp_password TEXT,
  db_type TEXT,
  db_host TEXT,
  db_port TEXT,
  db_name TEXT,
  db_user TEXT,
  db_password TEXT,
  os_version TEXT,
  cpu_cores TEXT,
  ram_gb TEXT,
  storage_gb TEXT,
  bandwidth TEXT,
  web_server TEXT,
  firewall_rules TEXT,
  backup_schedule TEXT,
  hosted_domains TEXT,
  monitoring_url TEXT,
  api_token TEXT,
  creation_date DATE,
  update_date DATE,
  status TEXT DEFAULT 'Uncompleted',
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE servers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read/write for anon" ON servers;
CREATE POLICY "Enable read/write for anon" ON servers FOR ALL USING (true);

-- SIM Records (Full details + NID registration owner tracking)
CREATE TABLE IF NOT EXISTS sim_records (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  operator TEXT,
  sim_type TEXT DEFAULT 'Prepaid',
  sim_state TEXT DEFAULT 'Active',
  country TEXT DEFAULT 'Bangladesh',
  network_mode TEXT DEFAULT '4G',
  purpose TEXT,
  device_name TEXT,
  sim_slot TEXT,
  nid_holder_name TEXT,
  nid_relation TEXT DEFAULT 'Self',
  nid_number TEXT,
  nid_dob DATE,
  nid_father_name TEXT,
  nid_mother_name TEXT,
  nid_address TEXT,
  nid_holder_phone TEXT,
  registration_date DATE,
  iccid_serial TEXT,
  imsi_number TEXT,
  pin_code TEXT,
  puk_code TEXT,
  puk2_code TEXT,
  esim_activation_code TEXT,
  operator_app_email TEXT,
  operator_app_password TEXT,
  mfs_accounts TEXT,
  bank_linked TEXT,
  linked_account TEXT,
  linked_account_type TEXT,
  linked_account_email TEXT,
  purchase_date DATE,
  expiry_date DATE,
  last_recharge_date DATE,
  monthly_package TEXT,
  registration_shop TEXT,
  creation_date DATE,
  update_date DATE,
  status TEXT DEFAULT 'Uncompleted',
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE sim_records ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read/write for anon" ON sim_records;
CREATE POLICY "Enable read/write for anon" ON sim_records FOR ALL USING (true);

-- Domain Records (Full details + linked account tracking)
CREATE TABLE IF NOT EXISTS domains (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  registrar TEXT,
  linked_account TEXT,
  linked_account_type TEXT,
  linked_account_email TEXT,
  project_name TEXT,
  purpose TEXT,
  domain_state TEXT DEFAULT 'Active',
  auto_renew TEXT DEFAULT 'No',
  registrar_url TEXT,
  registrar_username TEXT,
  registrar_password TEXT,
  registrar_two_fa TEXT,
  purchase_date DATE,
  expiry_date DATE,
  renewal_price TEXT,
  currency TEXT DEFAULT 'USD',
  payment_method TEXT,
  billing_email TEXT,
  epp_auth_code TEXT,
  order_id TEXT,
  dns_provider TEXT,
  dns_account TEXT,
  cloudflare_email TEXT,
  cloudflare_api_key TEXT,
  nameserver_1 TEXT,
  nameserver_2 TEXT,
  nameserver_3 TEXT,
  nameserver_4 TEXT,
  ip_address TEXT,
  cname_record TEXT,
  mx_record TEXT,
  txt_record TEXT,
  hosting_server TEXT,
  subdomains TEXT,
  ssl_provider TEXT,
  ssl_expiry DATE,
  domain_lock TEXT DEFAULT 'Locked',
  whois_privacy TEXT DEFAULT 'Enabled',
  creation_date DATE,
  update_date DATE,
  status TEXT DEFAULT 'Uncompleted',
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE domains ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read/write for anon" ON domains;
CREATE POLICY "Enable read/write for anon" ON domains FOR ALL USING (true);

-- Server Records (Full details + linked account tracking)
CREATE TABLE IF NOT EXISTS servers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  hostname TEXT,
  provider TEXT,
  server_type TEXT DEFAULT 'VPS',
  linked_account TEXT,
  linked_account_type TEXT,
  linked_account_email TEXT,
  project_name TEXT,
  purpose TEXT,
  region_location TEXT,
  server_state TEXT DEFAULT 'Running',
  provider_url TEXT,
  provider_email TEXT,
  provider_password TEXT,
  provider_two_fa TEXT,
  purchase_date DATE,
  expiry_date DATE,
  renewal_price TEXT,
  currency TEXT DEFAULT 'USD',
  billing_cycle TEXT DEFAULT 'Monthly',
  payment_method TEXT,
  billing_email TEXT,
  invoice_id TEXT,
  ip_address TEXT,
  ipv6_address TEXT,
  private_ip TEXT,
  ssh_port TEXT DEFAULT '22',
  ssh_user TEXT DEFAULT 'root',
  ssh_password TEXT,
  root_password TEXT,
  ssh_key TEXT,
  rdp_details TEXT,
  vpn_details TEXT,
  panel_type TEXT,
  panel_url TEXT,
  panel_username TEXT,
  panel_password TEXT,
  ftp_host TEXT,
  ftp_port TEXT DEFAULT '21',
  ftp_user TEXT,
  ftp_password TEXT,
  db_type TEXT,
  db_host TEXT,
  db_port TEXT,
  db_name TEXT,
  db_user TEXT,
  db_password TEXT,
  os_version TEXT,
  cpu_cores TEXT,
  ram_gb TEXT,
  storage_gb TEXT,
  bandwidth TEXT,
  web_server TEXT,
  firewall_rules TEXT,
  backup_schedule TEXT,
  hosted_domains TEXT,
  monitoring_url TEXT,
  api_token TEXT,
  creation_date DATE,
  update_date DATE,
  status TEXT DEFAULT 'Uncompleted',
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE servers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read/write for anon" ON servers;
CREATE POLICY "Enable read/write for anon" ON servers FOR ALL USING (true);

-- SIM Records (Full details + NID registration owner tracking)
CREATE TABLE IF NOT EXISTS sim_records (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  operator TEXT,
  sim_type TEXT DEFAULT 'Prepaid',
  sim_state TEXT DEFAULT 'Active',
  country TEXT DEFAULT 'Bangladesh',
  network_mode TEXT DEFAULT '4G',
  purpose TEXT,
  device_name TEXT,
  sim_slot TEXT,
  nid_holder_name TEXT,
  nid_relation TEXT DEFAULT 'Self',
  nid_number TEXT,
  nid_dob DATE,
  nid_father_name TEXT,
  nid_mother_name TEXT,
  nid_address TEXT,
  nid_holder_phone TEXT,
  registration_date DATE,
  iccid_serial TEXT,
  imsi_number TEXT,
  pin_code TEXT,
  puk_code TEXT,
  puk2_code TEXT,
  esim_activation_code TEXT,
  operator_app_email TEXT,
  operator_app_password TEXT,
  mfs_accounts TEXT,
  bank_linked TEXT,
  linked_account TEXT,
  linked_account_type TEXT,
  linked_account_email TEXT,
  purchase_date DATE,
  expiry_date DATE,
  last_recharge_date DATE,
  monthly_package TEXT,
  registration_shop TEXT,
  creation_date DATE,
  update_date DATE,
  status TEXT DEFAULT 'Uncompleted',
  note TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE sim_records ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Enable read/write for anon" ON sim_records;
CREATE POLICY "Enable read/write for anon" ON sim_records FOR ALL USING (true);



