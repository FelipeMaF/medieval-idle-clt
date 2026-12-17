-- Medieval Idle CLT: saves na nuvem (Supabase).
-- Cole tudo no SQL Editor do projeto e clique em Run. Pode rodar de novo sem problema.

-- Um save por conta. rev sobe a cada gravação e impede que um aparelho com save velho apague o progresso de outro.
create table if not exists public.saves (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  state      jsonb not null,
  rev        integer not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.saves enable row level security;

-- Cada jogador só lê o próprio save. Gravar só pela função abaixo (não há regra de insert/update na tabela).
drop policy if exists "ler o proprio save" on public.saves;
create policy "ler o proprio save" on public.saves
  for select to authenticated using ((select auth.uid()) = user_id);

-- Grava o save se p_rev for a revisão atual. Se outro aparelho gravou antes, não grava e devolve o save mais novo.
create or replace function public.push_save(p_state jsonb, p_rev integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  cur public.saves;
begin
  if uid is null then
    raise exception 'sem sessão' using errcode = '28000';
  end if;
  if p_state is null or jsonb_typeof(p_state) <> 'object' or octet_length(p_state::text) > 2000000 then
    raise exception 'save inválido' using errcode = '22023';
  end if;

  select * into cur from public.saves where user_id = uid for update;

  if not found then
    if p_rev <> 0 then
      return jsonb_build_object('ok', false, 'rev', 0, 'state', null);
    end if;
    insert into public.saves (user_id, state, rev) values (uid, p_state, 1)
      on conflict (user_id) do nothing;
    if not found then  -- outro aparelho criou ao mesmo tempo
      select * into cur from public.saves where user_id = uid;
      return jsonb_build_object('ok', false, 'rev', cur.rev, 'state', cur.state);
    end if;
    return jsonb_build_object('ok', true, 'rev', 1);
  end if;

  if cur.rev <> p_rev then
    return jsonb_build_object('ok', false, 'rev', cur.rev, 'state', cur.state);
  end if;

  update public.saves set state = p_state, rev = cur.rev + 1, updated_at = now() where user_id = uid;
  return jsonb_build_object('ok', true, 'rev', cur.rev + 1);
end;
$$;

revoke all on function public.push_save(jsonb, integer) from public, anon;
grant execute on function public.push_save(jsonb, integer) to authenticated;
