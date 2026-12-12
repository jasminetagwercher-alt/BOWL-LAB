begin;
create table public.food_items(id text primary key, title text not null, source text not null);
create table public.food_nutrients(food_id text references food_items, nutrient text, amount numeric check(amount>=0), primary key(food_id,nutrient));
alter table food_items enable row level security;
alter table food_nutrients enable row level security;
create policy read_foods on food_items for select to authenticated using(true);
create policy read_values on food_nutrients for select to authenticated using(true);
create table profiles(id uuid primary key references auth.users on delete cascade, display_name text, created_at timestamptz not null default now());
alter table profiles enable row level security;
create policy own on profiles for all to authenticated using(id=auth.uid()) with check(id=auth.uid());
create table food_preferences (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  food_id text,
  foreign key (food_id) references food_items(id) on delete cascade,
  preference smallint
);
alter table food_preferences enable row level security;
create policy own on food_preferences for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table recipes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  title text,
  steps text
);
alter table recipes enable row level security;
create policy own on recipes for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  recipe_id uuid,
  foreign key (owner_id,recipe_id) references recipes(owner_id,id) on delete cascade,
  food_id text,
  foreign key (food_id) references food_items(id) on delete cascade,
  grams numeric check (grams >= 0)
);
alter table recipe_ingredients enable row level security;
create policy own on recipe_ingredients for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table recipe_photos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  recipe_id uuid,
  foreign key (owner_id,recipe_id) references recipes(owner_id,id) on delete cascade,
  path text
);
alter table recipe_photos enable row level security;
create policy own on recipe_photos for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table recipe_ratings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  recipe_id uuid,
  foreign key (owner_id,recipe_id) references recipes(owner_id,id) on delete cascade,
  taste smallint,
  effort smallint,
  satiety smallint,
  tolerance smallint,
  again boolean
);
alter table recipe_ratings enable row level security;
create policy own on recipe_ratings for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table recipe_sources (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  recipe_id uuid,
  foreign key (owner_id,recipe_id) references recipes(owner_id,id) on delete cascade,
  url text,
  accessed date
);
alter table recipe_sources enable row level security;
create policy own on recipe_sources for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table meal_plans (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  monday date
);
alter table meal_plans enable row level security;
create policy own on meal_plans for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table meal_plan_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  plan_id uuid,
  foreign key (owner_id,plan_id) references meal_plans(owner_id,id) on delete cascade,
  recipe_id uuid,
  foreign key (owner_id,recipe_id) references recipes(owner_id,id) on delete cascade,
  day date,
  slot smallint,
  servings numeric check (servings >= 0),
  locked boolean
);
alter table meal_plan_entries enable row level security;
create policy own on meal_plan_entries for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table meal_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  day date,
  title text,
  snapshot jsonb
);
alter table meal_logs enable row level security;
create policy own on meal_logs for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table meal_log_ingredients (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  log_id uuid,
  foreign key (owner_id,log_id) references meal_logs(owner_id,id) on delete cascade,
  food_id text,
  foreign key (food_id) references food_items(id) on delete cascade,
  grams numeric check (grams >= 0)
);
alter table meal_log_ingredients enable row level security;
create policy own on meal_log_ingredients for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table shopping_lists (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  monday date
);
alter table shopping_lists enable row level security;
create policy own on shopping_lists for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table shopping_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  list_id uuid,
  foreign key (owner_id,list_id) references shopping_lists(owner_id,id) on delete cascade,
  item text,
  quantity numeric check (quantity >= 0),
  bought boolean
);
alter table shopping_items enable row level security;
create policy own on shopping_items for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table pantry_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  food_id text,
  foreign key (food_id) references food_items(id) on delete cascade,
  grams numeric check (grams >= 0),
  expiry date
);
alter table pantry_items enable row level security;
create policy own on pantry_items for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table weight_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  day date,
  kg numeric check (kg >= 0),
  body_fat numeric check (body_fat >= 0)
);
alter table weight_logs enable row level security;
create policy own on weight_logs for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table wellbeing_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  day date,
  notes jsonb
);
alter table wellbeing_logs enable row level security;
create policy own on wellbeing_logs for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table activity_logs (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  day date,
  minutes integer
);
alter table activity_logs enable row level security;
create policy own on activity_logs for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table nutrition_targets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  kcal numeric check (kcal >= 0),
  protein numeric check (protein >= 0)
);
alter table nutrition_targets enable row level security;
create policy own on nutrition_targets for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
create table user_settings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  unique(owner_id,id),
  settings jsonb
);
alter table user_settings enable row level security;
create policy own on user_settings for all to authenticated using(owner_id=auth.uid()) with check(owner_id=auth.uid());
insert into storage.buckets(id,name,public) values ('bowl-photos','bowl-photos',false);
create policy own_bowl_photos on storage.objects for all to authenticated using(bucket_id='bowl-photos' and (storage.foldername(name))[1]=auth.uid()::text) with check(bucket_id='bowl-photos' and (storage.foldername(name))[1]=auth.uid()::text);
commit;
