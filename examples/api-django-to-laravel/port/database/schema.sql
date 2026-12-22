-- The tables of the original's migrations (accounts, articles, comments with the fixture's deleted_at) and of jwt-ninja
-- 1.1.0, with Django's names, created only when missing (data.01). The email's unique index comes before the username's,
-- as in Django's migrations (0001 creates email unique, 0003 makes username unique): a clash on both names `email`.
create table if not exists accounts_user (
  id bigserial primary key,
  password varchar(128) not null,
  last_login timestamptz,
  is_superuser boolean not null,
  is_staff boolean not null,
  is_active boolean not null,
  date_joined timestamptz not null,
  email varchar(254) not null unique,
  username varchar(60) not null unique,
  bio text not null,
  image varchar(200)
);
create table if not exists accounts_user_followers (
  id bigserial primary key,
  from_user_id bigint not null references accounts_user (id) deferrable initially deferred,
  to_user_id bigint not null references accounts_user (id) deferrable initially deferred,
  unique (from_user_id, to_user_id)
);
create table if not exists articles_tag (
  id bigserial primary key,
  name varchar(100) not null unique
);
create table if not exists articles_article (
  id bigserial primary key,
  title varchar(150) not null,
  summary text not null,
  content text not null,
  created timestamptz not null,
  updated timestamptz not null,
  slug varchar(255) not null unique,
  author_id bigint not null references accounts_user (id) deferrable initially deferred
);
create table if not exists articles_article_tags (
  id bigserial primary key,
  article_id bigint not null references articles_article (id) deferrable initially deferred,
  tag_id bigint not null references articles_tag (id) deferrable initially deferred,
  unique (article_id, tag_id)
);
create table if not exists articles_article_favorites (
  id bigserial primary key,
  article_id bigint not null references articles_article (id) deferrable initially deferred,
  user_id bigint not null references accounts_user (id) deferrable initially deferred,
  unique (article_id, user_id)
);
create table if not exists comments_comment (
  id bigserial primary key,
  content text not null,
  created timestamptz not null,
  updated timestamptz not null,
  article_id bigint not null references articles_article (id) deferrable initially deferred,
  author_id bigint not null references accounts_user (id) deferrable initially deferred,
  deleted_at timestamptz
);
create table if not exists jwt_ninja_session (
  id varchar(43) primary key,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  expired_at timestamptz,
  ip_address inet,
  data jsonb not null,
  user_id bigint not null references accounts_user (id) deferrable initially deferred,
  previous_refresh_jti varchar(43),
  refresh_jti varchar(43),
  rotated_at timestamptz,
  location jsonb,
  user_agent text not null
);
