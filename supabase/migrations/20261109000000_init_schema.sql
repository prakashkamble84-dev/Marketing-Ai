-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Workspaces table
create table workspaces (
  id uuid default extensions.uuid_generate_v4() primary key,
  name text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Profiles table
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  full_name text,
  workspace_id uuid references workspaces on delete set null,
  role text default 'Viewer' check (role in ('Owner', 'Admin', 'Editor', 'Viewer'))
);

-- Enable RLS
alter table workspaces enable row level security;
alter table profiles enable row level security;

-- Policies
create policy "Users can view their own workspace" on workspaces
  for select using (id in (select workspace_id from profiles where id = auth.uid()));

create policy "Users can view their own profile" on profiles
  for select using (auth.uid() = id);
