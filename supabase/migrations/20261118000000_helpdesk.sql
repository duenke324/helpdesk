-- =============================================================================
-- HelpDesk — esquema Supabase com Row Level Security
--
-- Regras gerais:
--   * Todas as tabelas têm RLS ativo.
--   * As permissões vêm do cargo da conta (roles.permissions).
--   * Uma conta desativada ou que ainda tem de mudar a palavra-passe
--     não tem permissões (my_permissions() devolve vazio).
--   * Pedidos, mensagens e leituras só são escritos através de funções
--     (RPC) que validam as regras de negócio; não há escrita direta.
--   * Contas (auth.users + profiles) só são criadas/alteradas pelas funções
--     de servidor da Vercel, com a service role.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Tabelas
-- -----------------------------------------------------------------------------

create table public.roles (
  id          bigint generated always as identity primary key,
  name        text not null,
  permissions text[] not null default '{}',
  is_system   boolean not null default false,
  created_at  timestamptz not null default now(),
  constraint roles_name_len check (char_length(btrim(name)) between 2 and 50),
  constraint roles_permissions_valid check (
    permissions <@ array['news.view','tickets.create','tickets.handle','news.manage','users.manage','roles.manage']::text[]
  )
);
create unique index roles_name_unique on public.roles (lower(btrim(name)));

create table public.profiles (
  id                   uuid primary key references auth.users(id) on delete cascade,
  username             text not null,
  name                 text not null,
  role_id              bigint not null references public.roles(id) on delete restrict,
  active               boolean not null default true,
  must_change_password boolean not null default true,
  created_at           timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[A-Za-z0-9._-]{3,40}$'),
  constraint profiles_name_len check (char_length(btrim(name)) between 2 and 80)
);
create unique index profiles_username_unique on public.profiles (lower(username));
create index profiles_role_idx on public.profiles (role_id);

create table public.news (
  id         bigint generated always as identity primary key,
  title      text not null,
  summary    text not null default '',
  content    text not null default '',
  image      text,
  author_id  uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint news_title_len check (char_length(btrim(title)) between 1 and 150),
  constraint news_summary_len check (char_length(summary) <= 300),
  constraint news_content_len check (char_length(content) <= 20000),
  constraint news_image_valid check (
    image is null or (
      char_length(image) <= 4194304
      and image ~ '^data:image/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$'
    )
  )
);
create index news_created_idx on public.news (created_at desc);

create table public.close_reasons (
  audience   text not null check (audience in ('support', 'requester')),
  key        text not null,
  label      text not null,
  needs_note boolean not null default false,
  sort       int not null,
  primary key (audience, key)
);

create table public.tickets (
  id           bigint generated always as identity primary key,
  subject      text not null,
  requester_id uuid not null references public.profiles(id),
  assignee_id  uuid references public.profiles(id),
  status       text not null default 'open' check (status in ('open', 'in_progress', 'closed')),
  created_at   timestamptz not null default now(),
  assigned_at  timestamptz,
  closed_at    timestamptz,
  closed_by    uuid references public.profiles(id),
  close_reason text,
  close_note   text,
  updated_at   timestamptz not null default now(),
  constraint tickets_subject_len check (char_length(btrim(subject)) between 1 and 150)
);
create index tickets_requester_idx on public.tickets (requester_id);
create index tickets_assignee_idx on public.tickets (assignee_id);
create index tickets_status_idx on public.tickets (status);

create table public.messages (
  id         bigint generated always as identity primary key,
  ticket_id  bigint not null references public.tickets(id) on delete cascade,
  user_id    uuid references public.profiles(id),
  kind       text not null check (kind in ('user', 'system')),
  body       text not null,
  created_at timestamptz not null default clock_timestamp(),
  constraint messages_body_len check (char_length(body) between 1 and 5000)
);
create index messages_ticket_idx on public.messages (ticket_id, id);

create table public.ticket_reads (
  ticket_id       bigint not null references public.tickets(id) on delete cascade,
  user_id         uuid not null references public.profiles(id) on delete cascade,
  last_message_id bigint not null default 0,
  primary key (ticket_id, user_id)
);
create index ticket_reads_user_idx on public.ticket_reads (user_id);

-- -----------------------------------------------------------------------------
-- Dados base
-- -----------------------------------------------------------------------------

insert into public.roles (name, permissions, is_system) values
  ('Funcionário',   array['news.view','tickets.create'], true),
  ('Suporte',       array['tickets.handle'], true),
  ('Administrador', array['news.view','news.manage','users.manage','roles.manage'], true);

insert into public.close_reasons (audience, key, label, needs_note, sort) values
  ('support',   'resolved',      'Resolvido',                               false, 1),
  ('support',   'clarified',     'Dúvida esclarecida',                      false, 2),
  ('support',   'no_reply',      'Sem resposta do funcionário',             false, 3),
  ('support',   'duplicate',     'Pedido duplicado',                        false, 4),
  ('support',   'other_channel', 'Encaminhado para outro canal',            false, 5),
  ('support',   'out_of_scope',  'Fora do âmbito do suporte',               false, 6),
  ('support',   'other',         'Outro motivo',                            true,  7),
  ('requester', 'resolved',      'Problema resolvido',                      false, 1),
  ('requester', 'not_needed',    'Já não é necessário',                     false, 2),
  ('requester', 'solved_myself', 'Resolvi sozinho(a)',                      false, 3),
  ('requester', 'duplicate',     'Abri outro pedido sobre o mesmo assunto', false, 4),
  ('requester', 'other',         'Outro motivo',                            true,  5);

-- -----------------------------------------------------------------------------
-- Funções auxiliares de permissões
-- -----------------------------------------------------------------------------

-- Permissões efetivas da conta autenticada (vazio se inativa ou se ainda tem de mudar a palavra-passe).
create function public.my_permissions()
returns text[]
language sql stable security definer set search_path = ''
as $$
  select coalesce((
    select r.permissions
    from public.profiles p
    join public.roles r on r.id = p.role_id
    where p.id = auth.uid() and p.active and not p.must_change_password
  ), '{}'::text[]);
$$;

create function public.has_perm(perm text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select perm = any (public.my_permissions());
$$;

-- Conta autenticada, ativa e com a palavra-passe já definida.
create function public.is_active_user()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.active and not p.must_change_password
  );
$$;

-- Perfil da conta autenticada (inclui as permissões do cargo mesmo antes de mudar a palavra-passe,
-- para a aplicação saber o que mostrar depois).
create function public.my_profile()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', p.id,
    'username', p.username,
    'name', p.name,
    'role', jsonb_build_object('id', r.id, 'name', r.name),
    'permissions', to_jsonb(r.permissions),
    'active', p.active,
    'mustChangePassword', p.must_change_password,
    'createdAt', p.created_at
  )
  from public.profiles p
  join public.roles r on r.id = p.role_id
  where p.id = auth.uid();
$$;

-- -----------------------------------------------------------------------------
-- Integridade: tem de existir sempre pelo menos um administrador ativo
-- -----------------------------------------------------------------------------

create function public.check_admin_exists()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.profiles)
     and not exists (
       select 1 from public.profiles p
       join public.roles r on r.id = p.role_id
       where p.active and r.permissions @> array['users.manage','roles.manage']
     ) then
    raise exception 'Tem de existir pelo menos uma conta ativa com permissão para gerir contas e cargos.'
      using errcode = 'P0001';
  end if;
  return null;
end;
$$;

create trigger roles_admin_guard
  after update or delete on public.roles
  for each statement execute function public.check_admin_exists();

create trigger profiles_admin_guard
  after update or delete on public.profiles
  for each statement execute function public.check_admin_exists();

-- Cargos base não podem ser apagados.
create function public.protect_system_roles()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if old.is_system then
    raise exception 'Os cargos base (Funcionário, Suporte, Administrador) não podem ser apagados.' using errcode = 'P0001';
  end if;
  return old;
end;
$$;

create trigger roles_protect_system
  before delete on public.roles
  for each row execute function public.protect_system_roles();

-- Notícias: autor e datas são definidos pelo servidor.
create function public.news_before_write()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.author_id := auth.uid();
    new.created_at := now();
  else
    new.author_id := old.author_id;
    new.created_at := old.created_at;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger news_before_write
  before insert or update on public.news
  for each row execute function public.news_before_write();

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------

alter table public.roles         enable row level security;
alter table public.profiles      enable row level security;
alter table public.news          enable row level security;
alter table public.close_reasons enable row level security;
alter table public.tickets       enable row level security;
alter table public.messages      enable row level security;
alter table public.ticket_reads  enable row level security;

-- Cargos: qualquer conta autenticada lê; só quem gere cargos escreve.
create policy roles_select on public.roles
  for select to authenticated using (true);
create policy roles_insert on public.roles
  for insert to authenticated with check ((select public.has_perm('roles.manage')));
create policy roles_update on public.roles
  for update to authenticated
  using ((select public.has_perm('roles.manage')))
  with check ((select public.has_perm('roles.manage')));
create policy roles_delete on public.roles
  for delete to authenticated using ((select public.has_perm('roles.manage')) and not is_system);

-- Perfis: a própria conta e as contas ativas (diretório interno) leem; ninguém escreve diretamente.
create policy profiles_select on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_active_user()));

-- Notícias
create policy news_select on public.news
  for select to authenticated
  using ((select public.has_perm('news.view')) or (select public.has_perm('news.manage')));
create policy news_insert on public.news
  for insert to authenticated with check ((select public.has_perm('news.manage')));
create policy news_update on public.news
  for update to authenticated
  using ((select public.has_perm('news.manage')))
  with check ((select public.has_perm('news.manage')));
create policy news_delete on public.news
  for delete to authenticated using ((select public.has_perm('news.manage')));

-- Motivos de fecho: leitura para contas autenticadas.
create policy close_reasons_select on public.close_reasons
  for select to authenticated using (true);

-- Pedidos: quem abriu vê os seus; o suporte vê todos. Escrita só por funções.
create policy tickets_select on public.tickets
  for select to authenticated
  using (
    (requester_id = (select auth.uid()) and (select public.is_active_user()))
    or (select public.has_perm('tickets.handle'))
  );

-- Mensagens: visíveis se o pedido for visível.
create policy messages_select on public.messages
  for select to authenticated
  using (exists (select 1 from public.tickets t where t.id = messages.ticket_id));

-- Leituras: cada conta vê as suas.
create policy ticket_reads_select on public.ticket_reads
  for select to authenticated using (user_id = (select auth.uid()));

-- Privilégios de tabela (o RLS filtra as linhas; isto limita as colunas/operações).
revoke all on public.roles, public.profiles, public.news, public.close_reasons,
              public.tickets, public.messages, public.ticket_reads from anon, authenticated;
grant select on public.roles, public.profiles, public.news, public.close_reasons,
               public.tickets, public.messages, public.ticket_reads to authenticated;
grant insert (name, permissions), update (name, permissions), delete on public.roles to authenticated;
grant insert (title, summary, content, image), update (title, summary, content, image), delete on public.news to authenticated;

-- -----------------------------------------------------------------------------
-- Funções de pedidos (RPC)
-- -----------------------------------------------------------------------------

-- Bloqueia e devolve um pedido visível para a conta autenticada.
create function public._ticket_for_update(p_ticket bigint)
returns public.tickets
language plpgsql security definer set search_path = ''
as $$
declare
  t public.tickets;
begin
  select * into t from public.tickets where id = p_ticket for update;
  if not found
     or not ((t.requester_id = auth.uid() and public.is_active_user()) or public.has_perm('tickets.handle')) then
    raise exception 'Pedido não encontrado.' using errcode = 'P0002';
  end if;
  return t;
end;
$$;

create function public._add_message(p_ticket bigint, p_user uuid, p_kind text, p_body text)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  mid bigint;
begin
  insert into public.messages (ticket_id, user_id, kind, body)
  values (p_ticket, p_user, p_kind, p_body)
  returning id into mid;
  update public.tickets set updated_at = clock_timestamp() where id = p_ticket;
  return mid;
end;
$$;

create function public._mark_read(p_ticket bigint, p_user uuid, p_upto bigint)
returns void
language sql security definer set search_path = ''
as $$
  insert into public.ticket_reads (ticket_id, user_id, last_message_id)
  values (p_ticket, p_user, p_upto)
  on conflict (ticket_id, user_id)
  do update set last_message_id = greatest(public.ticket_reads.last_message_id, excluded.last_message_id);
$$;

create function public._my_name()
returns text
language sql stable security definer set search_path = ''
as $$
  select name from public.profiles where id = auth.uid();
$$;

create function public.create_ticket(p_subject text, p_message text)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  tid bigint;
  mid bigint;
begin
  if not public.has_perm('tickets.create') then
    raise exception 'Não tem permissão para esta ação.' using errcode = '42501';
  end if;
  p_subject := btrim(coalesce(p_subject, ''));
  p_message := btrim(coalesce(p_message, ''));
  if p_subject = '' or p_message = '' then
    raise exception 'Preencha o assunto e a mensagem.' using errcode = 'P0001';
  end if;
  if char_length(p_subject) > 150 then
    raise exception 'O assunto não pode ter mais de 150 caracteres.' using errcode = 'P0001';
  end if;
  if char_length(p_message) > 5000 then
    raise exception 'A mensagem não pode ter mais de 5000 caracteres.' using errcode = 'P0001';
  end if;

  insert into public.tickets (subject, requester_id) values (p_subject, uid) returning id into tid;
  mid := public._add_message(tid, uid, 'user', p_message);
  perform public._mark_read(tid, uid, mid);
  return tid;
end;
$$;

create function public.send_message(p_ticket bigint, p_body text)
returns bigint
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  t public.tickets;
  mid bigint;
begin
  t := public._ticket_for_update(p_ticket);
  p_body := btrim(coalesce(p_body, ''));
  if p_body = '' then
    raise exception 'Escreva uma mensagem.' using errcode = 'P0001';
  end if;
  if char_length(p_body) > 5000 then
    raise exception 'A mensagem não pode ter mais de 5000 caracteres.' using errcode = 'P0001';
  end if;
  if t.status = 'closed' then
    raise exception 'Este pedido está fechado. Abra um novo pedido se precisar de mais ajuda.' using errcode = 'P0001';
  end if;

  -- O primeiro elemento do suporte a responder fica a atender o pedido.
  if t.requester_id <> uid and t.status = 'open' and t.assignee_id is null then
    update public.tickets
      set assignee_id = uid, assigned_at = clock_timestamp(), status = 'in_progress'
      where id = p_ticket;
    perform public._add_message(p_ticket, null, 'system', public._my_name() || ' está a atender o pedido.');
  end if;

  mid := public._add_message(p_ticket, uid, 'user', p_body);
  perform public._mark_read(p_ticket, uid, mid);
  return mid;
end;
$$;

create function public.assign_ticket(p_ticket bigint, p_user uuid default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  target uuid := coalesce(p_user, auth.uid());
  t public.tickets;
  target_name text;
begin
  if not public.has_perm('tickets.handle') then
    raise exception 'Não tem permissão para esta ação.' using errcode = '42501';
  end if;
  t := public._ticket_for_update(p_ticket);
  if t.status = 'closed' then
    raise exception 'Reabra o pedido antes de o atribuir.' using errcode = 'P0001';
  end if;
  if t.assignee_id = target then
    raise exception 'O pedido já está atribuído a essa pessoa.' using errcode = 'P0001';
  end if;

  select p.name into target_name
  from public.profiles p join public.roles r on r.id = p.role_id
  where p.id = target and p.active and 'tickets.handle' = any (r.permissions);
  if target_name is null then
    raise exception 'Só pode atribuir o pedido a uma conta ativa do suporte.' using errcode = 'P0001';
  end if;

  update public.tickets
    set assignee_id = target, assigned_at = clock_timestamp(), status = 'in_progress'
    where id = p_ticket;
  perform public._add_message(
    p_ticket, null, 'system',
    case when target = uid then target_name || ' está a atender o pedido.'
         else public._my_name() || ' transferiu o pedido para ' || target_name || '.' end
  );
end;
$$;

create function public.close_ticket(p_ticket bigint, p_reason text, p_note text default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  t public.tickets;
  r public.close_reasons;
  note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  t := public._ticket_for_update(p_ticket);
  if t.status = 'closed' then
    raise exception 'O pedido já está fechado.' using errcode = 'P0001';
  end if;

  -- Quem abriu o pedido usa a lista de motivos do funcionário; o suporte usa a sua.
  select * into r from public.close_reasons
  where audience = case when t.requester_id = uid then 'requester' else 'support' end
    and key = p_reason;
  if not found then
    raise exception 'Selecione o motivo para fechar o pedido.' using errcode = 'P0001';
  end if;
  if r.needs_note and char_length(coalesce(note, '')) < 3 then
    raise exception 'Descreva o motivo para fechar o pedido.' using errcode = 'P0001';
  end if;
  if char_length(coalesce(note, '')) > 500 then
    raise exception 'A observação não pode ter mais de 500 caracteres.' using errcode = 'P0001';
  end if;

  update public.tickets
    set status = 'closed', closed_at = clock_timestamp(), closed_by = uid,
        close_reason = r.label, close_note = note
    where id = p_ticket;
  perform public._add_message(
    p_ticket, null, 'system',
    'Pedido fechado por ' || public._my_name() || '. Motivo: ' || r.label || coalesce(' — ' || note, '')
  );
end;
$$;

create function public.reopen_ticket(p_ticket bigint)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  t public.tickets;
begin
  if not public.has_perm('tickets.handle') then
    raise exception 'Não tem permissão para esta ação.' using errcode = '42501';
  end if;
  t := public._ticket_for_update(p_ticket);
  if t.status <> 'closed' then
    raise exception 'O pedido não está fechado.' using errcode = 'P0001';
  end if;
  update public.tickets
    set status = case when t.assignee_id is null then 'open' else 'in_progress' end,
        closed_at = null, closed_by = null, close_reason = null, close_note = null
    where id = p_ticket;
  perform public._add_message(p_ticket, null, 'system', 'Pedido reaberto por ' || public._my_name() || '.');
end;
$$;

create function public.mark_read(p_ticket bigint, p_last bigint default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  t public.tickets;
  upto bigint;
begin
  select * into t from public.tickets where id = p_ticket;
  if not found
     or not ((t.requester_id = auth.uid() and public.is_active_user()) or public.has_perm('tickets.handle')) then
    raise exception 'Pedido não encontrado.' using errcode = 'P0002';
  end if;
  upto := coalesce(p_last, (select max(id) from public.messages where ticket_id = p_ticket), 0);
  perform public._mark_read(p_ticket, auth.uid(), upto);
end;
$$;

-- Lista de pedidos (respeita o RLS: corre com os privilégios de quem chama).
-- p_scope: requested | queue | mine | active | closed | all | one (com p_id)
create function public.list_tickets(p_scope text default 'requested', p_q text default null, p_id bigint default null)
returns table (
  id bigint, subject text, status text,
  requester_id uuid, requester_name text,
  assignee_id uuid, assignee_name text,
  created_at timestamptz, assigned_at timestamptz, closed_at timestamptz,
  closed_by uuid, closed_by_name text, close_reason text, close_note text,
  updated_at timestamptz, unread int,
  last_body text, last_kind text, last_author text, last_at timestamptz
)
language plpgsql stable security invoker set search_path = ''
as $$
#variable_conflict use_column
declare
  uid uuid := auth.uid();
  q text := nullif(btrim(coalesce(p_q, '')), '');
  qlike text;
  qid bigint;
begin
  if p_scope not in ('requested', 'queue', 'mine', 'active', 'closed', 'all', 'one') then
    raise exception 'Filtro inválido.' using errcode = 'P0001';
  end if;
  if p_scope not in ('requested', 'one') and not public.has_perm('tickets.handle') then
    raise exception 'Não tem permissão para esta ação.' using errcode = '42501';
  end if;
  if q is not null then
    q := left(q, 100);
    qlike := '%' || replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
    if q ~ '^#?[0-9]{1,15}$' then qid := ltrim(q, '#')::bigint; end if;
  end if;

  return query
  select t.id, t.subject, t.status,
         t.requester_id, ru.name,
         t.assignee_id, au.name,
         t.created_at, t.assigned_at, t.closed_at,
         t.closed_by, cu.name, t.close_reason, t.close_note,
         t.updated_at,
         (select count(*)::int from public.messages m
           where m.ticket_id = t.id and m.kind = 'user' and m.user_id <> uid
             and m.id > coalesce((select tr.last_message_id from public.ticket_reads tr
                                  where tr.ticket_id = t.id and tr.user_id = uid), 0)),
         lm.body, lm.kind, lmu.name, lm.created_at
  from public.tickets t
  join public.profiles ru on ru.id = t.requester_id
  left join public.profiles au on au.id = t.assignee_id
  left join public.profiles cu on cu.id = t.closed_by
  left join lateral (
    select m.body, m.kind, m.user_id, m.created_at from public.messages m
    where m.ticket_id = t.id order by m.id desc limit 1
  ) lm on true
  left join public.profiles lmu on lmu.id = lm.user_id
  where case p_scope
          when 'requested' then t.requester_id = uid
          when 'queue'     then t.status = 'open'
          when 'mine'      then t.assignee_id = uid and t.status <> 'closed'
          when 'active'    then t.status <> 'closed'
          when 'closed'    then t.status = 'closed'
          when 'one'       then t.id = p_id
          else true
        end
    and (q is null
         or t.subject ilike qlike
         or ru.name ilike qlike
         or au.name ilike qlike
         or t.id = qid)
  order by
    case when p_scope = 'queue' then extract(epoch from t.created_at) end asc,
    t.updated_at desc,
    t.id desc
  limit 500;
end;
$$;

create function public.ticket_counts()
returns jsonb
language plpgsql stable security invoker set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  result jsonb;
begin
  if not public.has_perm('tickets.handle') then
    raise exception 'Não tem permissão para esta ação.' using errcode = '42501';
  end if;
  select jsonb_build_object(
    'queue',  count(*) filter (where t.status = 'open'),
    'mine',   count(*) filter (where t.assignee_id = uid and t.status <> 'closed'),
    'active', count(*) filter (where t.status <> 'closed'),
    'closed', count(*) filter (where t.status = 'closed'),
    'unread', count(*) filter (where t.status <> 'closed'
                                 and (t.assignee_id = uid or t.status = 'open')
                                 and exists (
                                   select 1 from public.messages m
                                   where m.ticket_id = t.id and m.kind = 'user' and m.user_id <> uid
                                     and m.id > coalesce((select tr.last_message_id from public.ticket_reads tr
                                                          where tr.ticket_id = t.id and tr.user_id = uid), 0)))
  ) into result
  from public.tickets t;
  return result;
end;
$$;

create function public.support_agents()
returns table (id uuid, name text)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.has_perm('tickets.handle') then
    raise exception 'Não tem permissão para esta ação.' using errcode = '42501';
  end if;
  return query
    select p.id, p.name from public.profiles p join public.roles r on r.id = p.role_id
    where p.active and 'tickets.handle' = any (r.permissions)
    order by lower(p.name);
end;
$$;

-- Termina todas as sessões de uma conta (usado pelo servidor ao desativar/redefinir palavra-passe).
create function public.admin_revoke_sessions(p_user uuid)
returns void
language sql security definer set search_path = ''
as $$
  delete from auth.sessions where user_id = p_user;
$$;

-- -----------------------------------------------------------------------------
-- Permissões de execução das funções
-- -----------------------------------------------------------------------------

revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function
  public.my_permissions(), public.has_perm(text), public.is_active_user(), public.my_profile(),
  public.create_ticket(text, text), public.send_message(bigint, text),
  public.assign_ticket(bigint, uuid), public.close_ticket(bigint, text, text),
  public.reopen_ticket(bigint), public.mark_read(bigint, bigint),
  public.list_tickets(text, text, bigint), public.ticket_counts(), public.support_agents()
to authenticated;

grant execute on function public.admin_revoke_sessions(uuid) to service_role;

alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Tempo real
-- -----------------------------------------------------------------------------

alter publication supabase_realtime add table
  public.tickets, public.messages, public.news, public.profiles, public.roles;
