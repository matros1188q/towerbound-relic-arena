-- Disposable DB only: initialization for the real migration regression.
create schema if not exists auth;
create table if not exists auth.users(id uuid primary key);
create role anon;
create role authenticated;
create role service_role;
