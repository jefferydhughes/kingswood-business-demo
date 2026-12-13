import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Closes Supabase's public Data API over the CMS tables.
 *
 * Supabase exposes every table in the public schema through its REST API to the
 * anon and authenticated roles. With row level security off, anyone holding the
 * project URL and its public key could read, change or delete CMS rows,
 * including user accounts. Supabase's security advisor flagged this as
 * rls_disabled_in_public.
 *
 * Payload connects as the owner of these tables, and an owner is not subject to
 * row level security unless it is forced, so enabling it with no policies
 * blocks the Data API roles and leaves Payload working exactly as before.
 * Their table privileges are also revoked, now and for tables created later by
 * this role, so a future migration cannot reopen the hole by accident.
 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  DO $$
  DECLARE
    t record;
    api_roles text;
  BEGIN
    SELECT string_agg(quote_ident(rolname), ', ') INTO api_roles
      FROM pg_roles WHERE rolname IN ('anon', 'authenticated');

    FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
    END LOOP;

    -- Outside Supabase these roles do not exist, and there is nothing to revoke.
    IF api_roles IS NOT NULL THEN
      EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA public FROM ' || api_roles;
      EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM ' || api_roles;
      EXECUTE 'ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM ' || api_roles;
      EXECUTE 'ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM ' || api_roles;
    END IF;
  END $$;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DO $$
  DECLARE
    t record;
  BEGIN
    FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
      EXECUTE format('ALTER TABLE public.%I DISABLE ROW LEVEL SECURITY', t.tablename);
    END LOOP;
    -- Privileges are deliberately not granted back: the Data API should never
    -- reach these tables.
  END $$;
  `)
}
