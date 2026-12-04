alter table public.user_settings add column if not exists speech_voice text not null default 'female' check(speech_voice in ('female','male'));
alter table public.mobile_voice_sessions add column if not exists speech_voice text not null default 'female' check(speech_voice in ('female','male'));
