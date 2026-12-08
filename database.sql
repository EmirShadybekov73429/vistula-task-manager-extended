-- Smart Task Board (vistula-task-manager-extended) – database schema
-- Run this in Supabase: SQL Editor -> New query -> paste -> Run

-- 1. Categories (the "one" side of the relationship)
create table if not exists categories (
    id   bigint generated always as identity primary key,
    name text not null unique
);

-- 2. Tasks (the "many" side) – each task belongs to one category
create table if not exists tasks (
    id          bigint generated always as identity primary key,
    title       text    not null,
    description text,
    completed   boolean not null default false,
    category_id bigint  references categories (id) on delete set null
);

-- Index on the foreign key (faster filtering by category)
create index if not exists tasks_category_id_idx on tasks (category_id);

-- 3. Row Level Security
-- Demo app without login: the public "anon" key may read and change data
-- in these two demo tables only. Never use the service_role key in the browser.
alter table categories enable row level security;
alter table tasks      enable row level security;

create policy "anon can read categories"   on categories for select to anon using (true);
create policy "anon can insert categories" on categories for insert to anon with check (true);

create policy "anon can read tasks"   on tasks for select to anon using (true);
create policy "anon can insert tasks" on tasks for insert to anon with check (true);
create policy "anon can update tasks" on tasks for update to anon using (true) with check (true);
create policy "anon can delete tasks" on tasks for delete to anon using (true);

-- 4. Sample data
insert into categories (name) values ('University'), ('Work'), ('Personal'), ('Sport');

insert into tasks (title, description, completed, category_id) values
  ('Submit Java REST assignment', 'Customer Manager API', true,  1),
  ('Study for the colloquium',    'Databases and SQL joins', false, 1),
  ('Reply to team emails',        null,                      false, 2),
  ('Gym – leg day',               null,                      true,  4),
  ('Call parents',                'Sunday evening',          false, 3);
