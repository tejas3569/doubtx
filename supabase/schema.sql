-- ============================================================================
-- DoubtX Educational Marketplace — Supabase PostgreSQL Schema, RLS & RPCs
-- Tagline: Ask. Explain. Earn.
-- Run this entire script once in Supabase Dashboard -> SQL Editor.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  uid uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  email text not null,
  role text not null default 'learner' check (role in ('learner', 'explainer', 'both')),
  bio text not null default '',
  expertise text[] not null default '{}',
  email_verified boolean not null default false,
  is_admin boolean not null default false,
  status text not null default 'active' check (status in ('active', 'suspended')),
  total_earnings integer not null default 0,
  completed_count integer not null default 0,
  rating_avg numeric(3,2) not null default 0,
  review_count integer not null default 0,
  online_status text not null default 'available',
  blocked_users uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  icon text not null default 'BookOpen',
  question_count integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.profiles(uid) on delete cascade,
  learner_name text not null,
  title text not null check (char_length(title) between 8 and 180),
  description text not null check (char_length(description) >= 15),
  subject text not null,
  topic text not null,
  difficulty text not null check (difficulty in ('Beginner', 'Intermediate', 'Advanced', 'Expert')),
  expected_format text not null check (expected_format in ('Written', 'Video', 'Either')),
  deadline date not null,
  offered_price integer not null check (offered_price between 50 and 100000),
  status text not null default 'open' check (
    status in ('open', 'claimed', 'in_progress', 'submitted', 'revision_requested', 'completed', 'flagged')
  ),
  payment_status text not null default 'simulated_escrow_held',
  assigned_explainer_id uuid references public.profiles(uid),
  assigned_explainer_name text,
  claim_id uuid,
  reviewed boolean not null default false,
  moderation_note text not null default '',
  attachments jsonb not null default '[]'::jsonb,
  claimed_at timestamptz,
  answered_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  learner_id uuid not null references public.profiles(uid) on delete cascade,
  explainer_id uuid not null references public.profiles(uid) on delete cascade,
  explainer_name text not null,
  status text not null default 'active' check (status in ('active', 'released', 'completed')),
  release_reason text,
  claimed_at timestamptz not null default now(),
  released_at timestamptz,
  completed_at timestamptz
);

create table if not exists public.answers (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  learner_id uuid not null references public.profiles(uid) on delete cascade,
  explainer_id uuid not null references public.profiles(uid) on delete cascade,
  explainer_name text not null,
  method text not null check (method in ('written', 'video')),
  title text not null,
  summary text not null default '',
  steps jsonb not null default '[]'::jsonb,
  rich_content text not null default '',
  attachments jsonb not null default '[]'::jsonb,
  video_url text not null default '',
  status text not null default 'submitted' check (status in ('submitted', 'revision_requested', 'approved')),
  revision_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  question_id uuid references public.questions(id) on delete set null,
  question_title text not null,
  learner_id uuid not null references public.profiles(uid) on delete cascade,
  explainer_id uuid not null references public.profiles(uid) on delete cascade,
  currency text not null default 'INR',
  gross_amount integer not null,
  platform_commission integer not null,
  explainer_earnings integer not null,
  mode text not null default 'simulation',
  status text not null default 'simulated_settled',
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  participants uuid[] not null,
  sender_id uuid not null references public.profiles(uid) on delete cascade,
  sender_name text not null,
  text text not null check (char_length(text) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  learner_id uuid not null references public.profiles(uid) on delete cascade,
  learner_name text not null,
  explainer_id uuid not null references public.profiles(uid) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  clarity_rating integer not null check (clarity_rating between 1 and 5),
  usefulness_rating integer not null check (usefulness_rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now(),
  unique (question_id, learner_id)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(uid) on delete cascade,
  title text not null,
  message text not null,
  type text not null default 'info',
  question_id uuid references public.questions(id) on delete set null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(uid) on delete cascade,
  reporter_name text not null,
  target_type text not null,
  target_id text not null,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'resolved')),
  resolution_note text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- Seed initial subject categories
insert into public.subjects (name, slug, icon, question_count, active) values
  ('Mathematics', 'mathematics', 'Sigma', 0, true),
  ('Computer Science & DSA', 'computer-science', 'Code2', 0, true),
  ('Physics', 'physics', 'Atom', 0, true),
  ('Chemistry', 'chemistry', 'FlaskConical', 0, true),
  ('Economics & Finance', 'economics', 'TrendingUp', 0, true),
  ('Biology & Medicine', 'biology', 'Dna', 0, true),
  ('Electrical & Mechanical Eng.', 'engineering', 'Cpu', 0, true),
  ('Data Science & ML', 'data-science', 'BrainCircuit', 0, true)
on conflict (slug) do nothing;

-- ----------------------------------------------------------------------------
-- 2. HELPER FUNCTIONS & TRIGGERS
-- ----------------------------------------------------------------------------

create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where uid = auth.uid() and is_admin = true
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_role text;
begin
  v_role := coalesce(new.raw_user_meta_data->>'role', 'learner');
  if v_role not in ('learner', 'explainer', 'both') then
    v_role := 'learner';
  end if;

  insert into public.profiles (
    uid,
    display_name,
    email,
    role,
    bio,
    expertise,
    email_verified,
    is_admin
  )
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'display_name', ''), split_part(new.email, '@', 1)),
    lower(new.email),
    v_role,
    coalesce(new.raw_user_meta_data->>'bio', ''),
    coalesce(
      (select array_agg(elem::text) from jsonb_array_elements_text(coalesce(new.raw_user_meta_data->'expertise', '[]'::jsonb)) as elem),
      '{}'::text[]
    ),
    (new.email_confirmed_at is not null),
    false -- Admin privileges can NEVER be assigned via public registration
  )
  on conflict (uid) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent users from modifying privileged profile columns via direct update
create or replace function public.protect_profile_privileged_fields()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('postgres', 'service_role') or public.is_admin_user() then
    return new;
  end if;

  if new.is_admin is distinct from old.is_admin
     or new.status is distinct from old.status
     or new.total_earnings is distinct from old.total_earnings
     or new.completed_count is distinct from old.completed_count
     or new.rating_avg is distinct from old.rating_avg
     or new.review_count is distinct from old.review_count then
    raise exception 'Cannot modify privileged profile fields.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_fields on public.profiles;
create trigger trg_protect_profile_fields
  before update on public.profiles
  for each row execute function public.protect_profile_privileged_fields();

-- ----------------------------------------------------------------------------
-- 3. ROW-LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.questions enable row level security;
alter table public.claims enable row level security;
alter table public.answers enable row level security;
alter table public.transactions enable row level security;
alter table public.messages enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;

-- Profiles
create policy "Profiles readable by authenticated users"
  on public.profiles for select
  using (auth.role() = 'authenticated');

create policy "Users can insert own safe profile"
  on public.profiles for insert
  with check (auth.uid() = uid and is_admin = false);

create policy "Users can update own safe profile fields"
  on public.profiles for update
  using (auth.uid() = uid or public.is_admin_user())
  with check (auth.uid() = uid or public.is_admin_user());

-- Subjects
create policy "Subjects are publicly readable"
  on public.subjects for select
  using (true);

create policy "Admins manage subjects"
  on public.subjects for all
  using (public.is_admin_user())
  with check (public.is_admin_user());

-- Questions
create policy "All posted questions visible in Marketplace filter"
  on public.questions for select
  using (status in ('open', 'submitted', 'completed') or auth.role() = 'authenticated');

create policy "Active learners create open questions"
  on public.questions for insert
  with check (
    auth.uid() = learner_id
    and status = 'open'
    and assigned_explainer_id is null
  );

create policy "Learner or explainer or admin updates allowed fields"
  on public.questions for update
  using (
    auth.uid() = learner_id
    or auth.uid() = assigned_explainer_id
    or public.is_admin_user()
  );

create policy "Learner can delete own non-completed question or admin"
  on public.questions for delete
  using ((auth.uid() = learner_id and status <> 'completed') or public.is_admin_user());

-- Claims (written strictly via RPC)
create policy "Claims readable by participants or admin"
  on public.claims for select
  using (auth.uid() = explainer_id or auth.uid() = learner_id or public.is_admin_user());

-- Answers
create policy "Submitted and approved answers readable for Marketplace browse; drafts to participants or admin"
  on public.answers for select
  using (
    status in ('submitted', 'approved')
    or auth.uid() = explainer_id
    or auth.uid() = learner_id
    or public.is_admin_user()
  );

create policy "Assigned explainer inserts answers"
  on public.answers for insert
  with check (
    auth.uid() = explainer_id
    and exists (
      select 1 from public.questions q
      where q.id = question_id and q.assigned_explainer_id = auth.uid()
    )
  );

create policy "Participants or admin update answers"
  on public.answers for update
  using (auth.uid() = explainer_id or auth.uid() = learner_id or public.is_admin_user());

-- Transactions (written strictly via RPC)
create policy "Transactions readable by participants or admin"
  on public.transactions for select
  using (auth.uid() = learner_id or auth.uid() = explainer_id or public.is_admin_user());

-- Messages
create policy "Messages readable by thread participants or admin"
  on public.messages for select
  using (auth.uid() = any(participants) or public.is_admin_user());

create policy "Participants send messages"
  on public.messages for insert
  with check (auth.uid() = sender_id and auth.uid() = any(participants));

-- Reviews
create policy "Reviews are publicly readable"
  on public.reviews for select
  using (true);

-- Notifications
create policy "Users read own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "Users mark own notifications read"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Authenticated users notify thread peers"
  on public.notifications for insert
  with check (auth.role() = 'authenticated');

-- Reports
create policy "Reporter or admin reads reports"
  on public.reports for select
  using (auth.uid() = reporter_id or public.is_admin_user());

create policy "Signed-in users submit reports"
  on public.reports for insert
  with check (auth.uid() = reporter_id and status = 'open');

-- ----------------------------------------------------------------------------
-- 4. ATOMIC SERVER-SIDE RPC FUNCTIONS
-- ----------------------------------------------------------------------------

-- 4a. Atomic Claim Question (prevents duplicate claims with row-level lock)
create or replace function public.claim_question(p_question_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_explainer record;
  v_question record;
  v_claim_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_explainer from public.profiles where uid = v_uid;
  if not found then
    raise exception 'Complete your profile before claiming.';
  end if;
  if v_explainer.status = 'suspended' then
    raise exception 'Your account is suspended.';
  end if;
  if v_explainer.role not in ('explainer', 'both') then
    raise exception 'Switch role to Explainer or Both to claim questions.';
  end if;

  -- Lock question row atomically
  select * into v_question from public.questions where id = p_question_id for update;
  if not found then
    raise exception 'Question not found.';
  end if;

  -- Auto-reset if a previous claim exceeded the 3-hour answer deadline
  if v_question.status in ('claimed', 'in_progress')
     and v_question.claimed_at is not null
     and v_question.claimed_at <= now() - interval '3 hours' then
    if v_question.claim_id is not null then
      update public.claims
      set status = 'released',
          release_reason = 'Auto-released: 3-hour explanation window expired',
          released_at = now()
      where id = v_question.claim_id;
    end if;

    update public.questions
    set status = 'open',
        assigned_explainer_id = null,
        assigned_explainer_name = null,
        claim_id = null,
        claimed_at = null,
        updated_at = now()
    where id = p_question_id
    returning * into v_question;
  end if;

  if v_question.status <> 'open' then
    raise exception 'This question has already been claimed.';
  end if;
  if v_question.learner_id = v_uid then
    raise exception 'You cannot claim your own question.';
  end if;

  insert into public.claims (question_id, learner_id, explainer_id, explainer_name, status)
  values (p_question_id, v_question.learner_id, v_uid, v_explainer.display_name, 'active')
  returning id into v_claim_id;

  update public.questions
  set status = 'claimed',
      assigned_explainer_id = v_uid,
      assigned_explainer_name = v_explainer.display_name,
      claim_id = v_claim_id,
      claimed_at = now(),
      updated_at = now()
  where id = p_question_id;

  insert into public.notifications (user_id, title, message, type, question_id)
  values (
    v_question.learner_id,
    'Your doubt has been claimed',
    v_explainer.display_name || ' claimed "' || v_question.title || '".',
    'claim',
    p_question_id
  );

  return jsonb_build_object('claimId', v_claim_id, 'questionId', p_question_id);
end;
$$;

-- 4b. Controlled Release / Reassignment
create or replace function public.release_claim(p_question_id uuid, p_reason text default 'Released for reassignment')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_question record;
  v_is_admin boolean := public.is_admin_user();
  v_notify_target uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_question from public.questions where id = p_question_id for update;
  if not found then
    raise exception 'Question not found.';
  end if;

  if not v_is_admin and v_question.assigned_explainer_id <> v_uid and v_question.learner_id <> v_uid then
    raise exception 'Not authorized to release this claim.';
  end if;

  if v_question.status not in ('claimed', 'in_progress') then
    raise exception 'Only active claimed questions can be released.';
  end if;

  if v_question.claim_id is not null then
    update public.claims
    set status = 'released',
        release_reason = p_reason,
        released_at = now()
    where id = v_question.claim_id;
  end if;

  v_notify_target := case
    when v_uid = v_question.assigned_explainer_id then v_question.learner_id
    else v_question.assigned_explainer_id
  end;

  update public.questions
  set status = 'open',
      assigned_explainer_id = null,
      assigned_explainer_name = null,
      claim_id = null,
      updated_at = now()
  where id = p_question_id;

  if v_notify_target is not null then
    insert into public.notifications (user_id, title, message, type, question_id)
    values (
      v_notify_target,
      'Question returned to marketplace',
      '"' || v_question.title || '" is open again for claiming.',
      'reassignment',
      p_question_id
    );
  end if;

  return jsonb_build_object('questionId', p_question_id, 'status', 'open');
end;
$$;

-- 4c. Approve Explanation & Record Simulated INR Escrow Payout
-- NOTE: Replace simulation status with verified payment gateway capture before handling real money.
create or replace function public.approve_explanation_and_simulate_payment(p_question_id uuid, p_answer_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_question record;
  v_answer record;
  v_gross integer;
  v_commission integer;
  v_net integer;
  v_tx_id uuid;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_question from public.questions where id = p_question_id for update;
  select * into v_answer from public.answers where id = p_answer_id for update;

  if not found or v_question.id is null or v_answer.id is null then
    raise exception 'Question or explanation not found.';
  end if;
  if v_question.learner_id <> v_uid then
    raise exception 'Only the question owner can approve.';
  end if;
  if v_question.status = 'completed' then
    raise exception 'Already completed and settled.';
  end if;

  v_gross := v_question.offered_price;
  v_commission := round(v_gross * 0.15);
  v_net := v_gross - v_commission;

  update public.answers set status = 'approved', updated_at = now() where id = p_answer_id;
  update public.questions
  set status = 'completed',
      payment_status = 'simulated_released',
      completed_at = now(),
      updated_at = now()
  where id = p_question_id;

  if v_question.claim_id is not null then
    update public.claims set status = 'completed', completed_at = now() where id = v_question.claim_id;
  end if;

  insert into public.transactions (
    question_id, question_title, learner_id, explainer_id,
    currency, gross_amount, platform_commission, explainer_earnings, mode, status
  )
  values (
    p_question_id, v_question.title, v_question.learner_id, v_answer.explainer_id,
    'INR', v_gross, v_commission, v_net, 'simulation', 'simulated_settled'
  )
  returning id into v_tx_id;

  update public.profiles
  set total_earnings = total_earnings + v_net,
      completed_count = completed_count + 1
  where uid = v_answer.explainer_id;

  insert into public.notifications (user_id, title, message, type, question_id)
  values (
    v_answer.explainer_id,
    'Explanation approved (Simulated Payout)',
    '₹' || v_net || ' simulated earnings credited for "' || v_question.title || '".',
    'payment',
    p_question_id
  );

  return jsonb_build_object(
    'transactionId', v_tx_id,
    'grossAmount', v_gross,
    'platformCommission', v_commission,
    'explainerEarnings', v_net,
    'mode', 'simulation'
  );
end;
$$;

-- 4d. Submit Rating & Review and Recalculate Explainer Rating
create or replace function public.submit_review(
  p_question_id uuid,
  p_explainer_id uuid,
  p_rating integer,
  p_clarity integer,
  p_usefulness integer,
  p_comment text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_learner record;
  v_question record;
  v_review_id uuid;
  v_avg numeric(3,2);
  v_cnt integer;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_learner from public.profiles where uid = v_uid;
  select * into v_question from public.questions where id = p_question_id;

  if not found or v_question.learner_id <> v_uid or v_question.status <> 'completed' then
    raise exception 'You can only review completed questions you own.';
  end if;

  insert into public.reviews (
    question_id, learner_id, learner_name, explainer_id,
    rating, clarity_rating, usefulness_rating, comment
  )
  values (
    p_question_id, v_uid, v_learner.display_name, p_explainer_id,
    p_rating, p_clarity, p_usefulness, left(coalesce(p_comment, ''), 1000)
  )
  returning id into v_review_id;

  select round(avg(rating)::numeric, 2), count(*)
  into v_avg, v_cnt
  from public.reviews
  where explainer_id = p_explainer_id;

  update public.profiles
  set rating_avg = coalesce(v_avg, 0),
      review_count = coalesce(v_cnt, 0)
  where uid = p_explainer_id;

  update public.questions set reviewed = true where id = p_question_id;

  return jsonb_build_object('reviewId', v_review_id, 'newAvg', v_avg, 'newCount', v_cnt);
end;
$$;

-- 4e. Admin Action RPC
create or replace function public.admin_action(p_action text, p_target_id text, p_payload jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin_user() then
    raise exception 'Administrator privileges required.';
  end if;

  if p_action = 'setUserStatus' then
    update public.profiles
    set status = case when p_payload->>'status' = 'suspended' then 'suspended' else 'active' end
    where uid = p_target_id::uuid;
    return jsonb_build_object('ok', true);

  elsif p_action = 'moderateQuestion' then
    update public.questions
    set status = p_payload->>'status',
        moderation_note = coalesce(p_payload->>'note', ''),
        updated_at = now()
    where id = p_target_id::uuid;
    return jsonb_build_object('ok', true);

  elsif p_action = 'resolveReport' then
    update public.reports
    set status = 'resolved',
        resolution_note = coalesce(p_payload->>'note', 'Resolved by administrator'),
        resolved_at = now()
    where id = p_target_id::uuid;
    return jsonb_build_object('ok', true);
  end if;

  raise exception 'Unsupported admin action.';
end;
$$;

-- ----------------------------------------------------------------------------
-- 5. STORAGE BUCKETS & POLICIES
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public) values
  ('question-attachments', 'question-attachments', true),
  ('answer-attachments', 'answer-attachments', true)
on conflict (id) do nothing;

create policy "Authenticated users upload question attachments"
  on storage.objects for insert
  with check (bucket_id = 'question-attachments' and auth.role() = 'authenticated');

create policy "Anyone reads question attachments"
  on storage.objects for select
  using (bucket_id = 'question-attachments');

create policy "Owners delete own question attachments"
  on storage.objects for delete
  using (
    bucket_id = 'question-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Authenticated users upload answer attachments"
  on storage.objects for insert
  with check (bucket_id = 'answer-attachments' and auth.role() = 'authenticated');

create policy "Anyone reads answer attachments"
  on storage.objects for select
  using (bucket_id = 'answer-attachments');

-- 4f. Auto-release any claims where explainer did not submit within 3 hours
create or replace function public.release_expired_claims()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row record;
  v_count integer := 0;
begin
  for v_row in
    select * from public.questions
    where status in ('claimed', 'in_progress')
      and claimed_at is not null
      and claimed_at <= now() - interval '3 hours'
    for update skip locked
  loop
    if v_row.claim_id is not null then
      update public.claims
      set status = 'released',
          release_reason = 'Auto-released: 3-hour explanation window expired',
          released_at = now()
      where id = v_row.claim_id;
    end if;

    update public.questions
    set status = 'open',
        assigned_explainer_id = null,
        assigned_explainer_name = null,
        claim_id = null,
        claimed_at = null,
        updated_at = now()
    where id = v_row.id;

    insert into public.notifications (user_id, title, message, type, question_id)
    values (
      v_row.learner_id,
      'Claim expired — question reopened',
      'No answer was submitted within 3 hours for "' || v_row.title || '". It is back in the Marketplace.',
      'reassignment',
      v_row.id
    );

    if v_row.assigned_explainer_id is not null then
      insert into public.notifications (user_id, title, message, type, question_id)
      values (
        v_row.assigned_explainer_id,
        '3-hour claim window expired',
        'Your claim on "' || v_row.title || '" expired after 3 hours without a submitted explanation.',
        'reassignment',
        v_row.id
      );
    end if;

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

-- 4g. Auto-delete answered questions & explanations 30 hours after answer
create or replace function public.cleanup_expired_answered_questions()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_deleted integer := 0;
begin
  delete from public.questions
  where status in ('submitted', 'revision_requested', 'completed')
    and coalesce(answered_at, completed_at, updated_at) <= now() - interval '30 hours';

  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

-- Enable realtime updates on marketplace tables (safe if already added)
do $$
begin
  alter publication supabase_realtime add table public.questions, public.answers, public.claims, public.messages, public.notifications;
exception when duplicate_object then
  null;
end $$;

-- ----------------------------------------------------------------------------
-- 6. EXPLICIT ROLE GRANTS (Required before RLS policies are evaluated)
-- ----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select on public.subjects, public.questions, public.reviews to anon;
grant select, insert, update, delete on
  public.profiles,
  public.subjects,
  public.questions,
  public.claims,
  public.answers,
  public.transactions,
  public.messages,
  public.reviews,
  public.notifications,
  public.reports
to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on function
  public.is_admin_user(),
  public.claim_question(uuid),
  public.release_claim(uuid, text),
  public.approve_explanation_and_simulate_payment(uuid, uuid),
  public.submit_review(uuid, uuid, integer, integer, integer, text),
  public.admin_action(text, text, jsonb)
to authenticated;

grant execute on function public.release_expired_claims() to anon, authenticated;
grant execute on function public.cleanup_expired_answered_questions() to anon, authenticated;

-- Optional background sweep every 5-15 minutes if pg_cron extension is enabled
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      'doubtx-expire-3h-claims',
      '*/5 * * * *',
      'select public.release_expired_claims();'
    );
    perform cron.schedule(
      'doubtx-cleanup-30h-answered',
      '*/15 * * * *',
      'select public.cleanup_expired_answered_questions();'
    );
  end if;
exception when others then
  null;
end $$;
