-- Admin panel, Phase 1: all public content in one request (the brief: "fetch ALL content in ONE
-- request"). The site renders from a cached or bundled copy, fetches this once in the
-- background and patches in what changed; Realtime (content_version) says when to fetch again.
-- Drafts are never included, not even for a signed-in admin, because every list filters on
-- is_published explicitly.

create or replace function public.site_content()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  select jsonb_build_object(
    'version', (select v.version from public.content_version v where v.id = 1),
    'settings', (
      select to_jsonb(s) - 'id' - 'created_at' - 'updated_at'
        from public.event_settings s where s.id = 1),
    'registration', public.registration_state(),
    'strings', coalesce((
      select jsonb_object_agg(t.key, t.value) from public.site_strings t where t.locale = 'en'
    ), '{}'::jsonb),
    'texts', coalesce((
      select jsonb_object_agg(p.key, jsonb_build_object(
        'eyebrow', p.eyebrow, 'title', p.title, 'body', p.body, 'image', p.image, 'data', p.data))
        from public.page_texts p where p.is_published
    ), '{}'::jsonb),
    'nav', coalesce((
      select jsonb_agg(
        jsonb_build_object('id', n.id, 'menu', n.menu, 'label', n.label, 'href', n.href)
        order by n.menu, n.sort_order, n.created_at)
        from public.nav_links n where n.is_published
    ), '[]'::jsonb),
    'speakers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', x.id, 'slug', x.slug, 'name', x.name, 'role', x.role,
        'organisation', x.organisation, 'organisation_logo', x.organisation_logo, 'bio', x.bio,
        'photo', x.photo, 'linkedin_url', x.linkedin_url, 'instagram_url', x.instagram_url,
        'website_url', x.website_url)
        order by x.sort_order, x.created_at)
        from public.speakers x where x.is_published
    ), '[]'::jsonb),
    'tracks', coalesce((
      select jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name, 'description', t.description)
        order by t.sort_order, t.name)
        from public.tracks t where t.is_published
    ), '[]'::jsonb),
    'agenda', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', d.id, 'day_date', d.day_date, 'label', d.label,
        'sessions', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', se.id, 'track_id', se.track_id, 'start_time', se.start_time,
            'end_time', se.end_time, 'title', se.title, 'description', se.description,
            'session_type', se.session_type, 'room', se.room,
            'speaker_ids', coalesce((
              select jsonb_agg(ss.speaker_id order by ss.sort_order)
                from public.session_speakers ss
                join public.speakers sp on sp.id = ss.speaker_id and sp.is_published
               where ss.session_id = se.id
            ), '[]'::jsonb))
            order by se.start_time, se.sort_order)
            from public.sessions se
           where se.day_id = d.id
             and se.is_published
             -- A session in a draft track stays hidden until its track is published.
             and (se.track_id is null or exists (
               select 1 from public.tracks tr where tr.id = se.track_id and tr.is_published))
        ), '[]'::jsonb))
        order by d.sort_order, d.day_date)
        from public.agenda_days d where d.is_published
    ), '[]'::jsonb),
    'partners', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id, 'slug', p.slug, 'name', p.name, 'tier', p.tier,
        'website_url', p.website_url, 'linkedin_url', p.linkedin_url, 'logo', p.logo,
        'description', p.description)
        order by p.sort_order, p.created_at)
        from public.partners p where p.is_published
    ), '[]'::jsonb),
    'packages', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', k.id, 'name', k.name, 'price_label', k.price_label, 'summary', k.summary,
        'benefits', to_jsonb(k.benefits), 'is_highlighted', k.is_highlighted)
        order by k.sort_order, k.created_at)
        from public.partnership_packages k where k.is_published
    ), '[]'::jsonb),
    'gallery', coalesce((
      select jsonb_agg(jsonb_build_object('id', g.id, 'image', g.image, 'caption', g.caption)
        order by g.sort_order, g.created_at)
        from public.gallery_photos g where g.is_published
    ), '[]'::jsonb),
    'faqs', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', f.id, 'category', f.category, 'question', f.question, 'answer', f.answer)
        order by f.sort_order, f.created_at)
        from public.faqs f where f.is_published
    ), '[]'::jsonb),
    'figures', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', kf.id, 'context', kf.context, 'value', kf.value, 'label', kf.label)
        order by kf.sort_order, kf.created_at)
        from public.key_figures kf where kf.is_published
    ), '[]'::jsonb),
    'testimonials', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', q.id, 'quote', q.quote, 'author_name', q.author_name,
        'author_role', q.author_role, 'organisation', q.organisation, 'photo', q.photo)
        order by q.sort_order, q.created_at)
        from public.testimonials q where q.is_published
    ), '[]'::jsonb),
    'hackathon', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', h.id, 'kind', h.kind, 'title', h.title, 'subtitle', h.subtitle,
        'description', h.description, 'image', h.image)
        order by h.sort_order, h.created_at)
        from public.hackathon_items h where h.is_published
    ), '[]'::jsonb),
    'cookies', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'category', c.category, 'name', c.name, 'provider', c.provider,
        'storage', c.storage, 'purpose', c.purpose, 'duration', c.duration)
        order by c.category, c.sort_order, c.created_at)
        from public.cookie_items c where c.is_published
    ), '[]'::jsonb)
  );
$$;

revoke all on function public.site_content() from public;
grant execute on function public.site_content() to anon, authenticated;
