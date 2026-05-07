create extension if not exists "uuid-ossp";

create table if not exists contests (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  slug text not null unique,
  competition_type text not null default 'coding' check (competition_type in ('coding', 'quiz', 'assignment', 'hybrid')),
  scoring_mode text not null default 'icpc' check (scoring_mode in ('icpc', 'leetcode', 'custom')),
  config jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft', 'active', 'completed', 'archived')),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists teams (
  id uuid primary key default uuid_generate_v4(),
  team_name text not null unique,
  members jsonb not null,
  password text not null,
  college text,
  status text default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz default now()
);

create table if not exists problems (
  id uuid primary key default uuid_generate_v4(),
  contest_id uuid references contests(id) on delete cascade,
  title text not null,
  description text not null,
  task_type text not null default 'coding' check (task_type in ('coding', 'mcq', 'text')),
  level integer not null,
  language jsonb default '["python", "cpp", "java", "javascript", "c"]',
  mcq_options jsonb default '[]',
  expected_text_answer text,
  test_cases jsonb not null,
  time_limit integer default 2000,
  created_at timestamptz default now()
);

create table if not exists contest_progress (
  id uuid primary key default uuid_generate_v4(),
  contest_id uuid references contests(id) on delete cascade,
  team_id uuid references teams(id) not null,
  current_level integer default 1,
  total_score integer default 0,
  completed_levels jsonb default '[]',
  total_duration_ms bigint default 0,
  updated_at timestamptz default now()
);

create table if not exists submissions (
  id uuid primary key default uuid_generate_v4(),
  contest_id uuid references contests(id) on delete cascade,
  team_id uuid references teams(id) not null,
  problem_id uuid references problems(id) not null,
  code text not null,
  language text not null,
  answer_text text,
  answer_choice text,
  status text not null check (status in ('AC', 'WA', 'TLE', 'CE', 'RE')),
  score integer default 0,
  time_taken float default 0,
  processing_time integer default 0,
  submitted_at timestamptz default now()
);

create index if not exists idx_contests_status on contests(status);
create index if not exists idx_contest_progress_team on contest_progress(team_id);
create index if not exists idx_contest_progress_contest_team on contest_progress(contest_id, team_id);
create index if not exists idx_submissions_team on submissions(team_id);
create index if not exists idx_submissions_contest_team on submissions(contest_id, team_id);
create index if not exists idx_submissions_problem on submissions(problem_id);
create index if not exists idx_submissions_status on submissions(status);
create index if not exists idx_problems_level on problems(level);
create index if not exists idx_problems_contest_level on problems(contest_id, level);

create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists update_contest_progress_updated_at on contest_progress;
create trigger update_contest_progress_updated_at
  before update on contest_progress
  for each row execute function update_updated_at();
