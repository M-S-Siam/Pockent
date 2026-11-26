-- Grant schema, table, and RPC execution permissions to authenticated users.
-- Row Level Security (RLS) policies on every table still strictly enforce auth.uid() = user_id.

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant execute on functions to authenticated;
