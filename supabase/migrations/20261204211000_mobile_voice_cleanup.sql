-- Vault secret mobile_voice_cleanup_key is provisioned privately before applying this migration.
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('lensgo-mobile-voice-cleanup','* * * * *', $job$
 select net.http_post(
  url:='https://cqpszvmritgldvzhlbds.supabase.co/functions/v1/mobile-voice',
  headers:=jsonb_build_object('Content-Type','application/json','x-cleanup-key',(select decrypted_secret from vault.decrypted_secrets where name='mobile_voice_cleanup_key')),
  body:='{"action":"cleanup"}'::jsonb,timeout_milliseconds:=55000);
$job$);
