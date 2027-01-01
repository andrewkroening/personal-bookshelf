create table if not exists books (
  id bigint generated always as identity primary key,
  catalog_id text unique,
  source_id integer unique,
  title text not null,
  author text,
  isbn text,
  isbn_13 text,
  isbn_10 text,
  cover_url text,
  cover_url_original text,
  status text not null,
  shelves jsonb not null default '[]'::jsonb,
  tags jsonb not null default '[]'::jsonb,
  year integer,
  reading_order integer,
  rating integer,
  pages integer,
  source_pages_raw integer,
  pages_source text,
  date_started text,
  date_finished text,
  review text,
  notes text,
  quotes jsonb not null default '[]'::jsonb,
  photos jsonb not null default '[]'::jsonb,
  affiliate_links jsonb not null default '[]'::jsonb,
  source_affiliate_link text,
  is_public boolean not null default true,
  share_review boolean not null default false,
  duplicate_note text,
  data_flags jsonb not null default '[]'::jsonb,
  enrichment_sources jsonb,
  created_at timestamptz,
  updated_at timestamptz,
  constraint books_status_check check (status in ('in progress', 'complete', 'to do', 'queue', 'backlog')),
  constraint books_rating_check check (rating is null or (rating >= 0 and rating <= 6))
);

create table if not exists book_photo_uploads (
  id bigint generated always as identity primary key,
  book_id bigint not null references books(id) on delete cascade,
  filename text,
  content_type text not null,
  bytes bytea not null,
  page integer,
  caption text,
  created_at timestamptz not null default now()
);

create index if not exists books_status_idx on books (status);
create index if not exists books_year_idx on books (year);
create index if not exists books_is_public_idx on books (is_public);
create index if not exists book_photo_uploads_book_id_idx on book_photo_uploads (book_id);

create or replace view public_books
with (security_invoker = true) as
select
  id,
  title,
  author,
  isbn,
  isbn_13,
  cover_url,
  status,
  rating,
  year,
  case when share_review then review else null end as review,
  share_review
from books
where is_public = true;

alter table books enable row level security;
alter table books force row level security;
alter table book_photo_uploads enable row level security;
alter table book_photo_uploads force row level security;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'bookshelf_public') then
    create role bookshelf_public nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'bookshelf_admin') then
    create role bookshelf_admin nologin;
  end if;
exception
  when insufficient_privilege then
    raise notice 'skipping role creation';
end $$;

do $$
begin
  grant usage on schema public to bookshelf_public, bookshelf_admin;
  grant select on public_books to bookshelf_public;
  grant select, insert, update, delete on books to bookshelf_admin;
  grant select, insert, update, delete on book_photo_uploads to bookshelf_admin;
  grant usage, select on all sequences in schema public to bookshelf_admin;
  grant bookshelf_public to current_user;
  grant bookshelf_admin to current_user;
exception
  when undefined_object then
    raise notice 'bookshelf roles unavailable';
  when insufficient_privilege then
    raise notice 'skipping grants';
end $$;

drop policy if exists books_public_read on books;
create policy books_public_read on books
  for select
  to bookshelf_public
  using (is_public = true);

drop policy if exists books_admin_all on books;
create policy books_admin_all on books
  for all
  to bookshelf_admin
  using (true)
  with check (true);

drop policy if exists photos_admin_all on book_photo_uploads;
create policy photos_admin_all on book_photo_uploads
  for all
  to bookshelf_admin
  using (true)
  with check (true);
