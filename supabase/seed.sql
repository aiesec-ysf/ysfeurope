-- Placeholder content for the Regional YouthSpeak Forum site.
--
-- Everything here is fictional and meant to be replaced through the admin panel.
-- Image paths point at files uploaded by `npm run seed:images`.
--
-- Safe to run more than once: it does nothing if speakers already exist.

do $seed$
declare
  day1 uuid;
  day2 uuid;
begin
  if exists (select 1 from public.speakers) then
    raise notice 'Content already present, seed skipped.';
    return;
  end if;

  -- -------------------------------------------------------------------------
  -- Event settings
  -- -------------------------------------------------------------------------
  update public.event_settings set
    event_name = 'Regional YouthSpeak Forum 2027',
    hero_eyebrow = 'AIESEC presents',
    hero_text = 'Two days of keynotes, workshops and a 24-hour hackathon where young people and leaders shape the future of work, climate and society together.',
    hero_image = '{"bucket":"site","path":"hero/landscape","widths":[960,1600],"width":1600,"height":1000,"alt":"An audience of young people listening to a speaker on stage","portrait":{"path":"hero/portrait","widths":[600,900],"width":900,"height":1600},"focal":{"x":0.5,"y":0.5}}',
    starts_at = '2027-03-13 09:00:00+01',
    ends_at = '2027-03-14 19:00:00+01',
    timezone = 'Europe/Brussels',
    city = 'Brussels',
    venue_name = 'Venue to be announced',
    venue_address = 'Brussels, Belgium',
    venue_map_url = '',
    registration_open = true,
    registration_closed_message = 'Registrations for this edition are closed. Follow us on social media to hear about the next one.',
    hackathon_open = true,
    hackathon_closed_message = 'Hackathon applications are closed. You can still register for the forum.',
    organiser_name = 'AIESEC',
    contact_email = 'hello@youthspeakforum.example',
    instagram_url = 'https://www.instagram.com/',
    linkedin_url = 'https://www.linkedin.com/',
    facebook_url = 'https://www.facebook.com/',
    privacy_policy_url = ''
  where id = 1;

  -- -------------------------------------------------------------------------
  -- Speakers
  -- -------------------------------------------------------------------------
  insert into public.speakers (sort_order, is_published, slug, name, role, organisation, bio, photo, linkedin_url, instagram_url, website_url) values
  (1, true, 'amara-okafor', 'Amara Okafor', 'Head of Sustainability', 'Verdant Grid Co.',
   'Amara leads the energy transition programme at Verdant Grid Co., connecting renewable projects with the communities around them. She started her career as an AIESEC volunteer in Lagos and has since worked on three continents.',
   '{"bucket":"speakers","path":"seed/amara-okafor","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Amara Okafor"}',
   'https://www.linkedin.com/', '', ''),
  (2, true, 'lucas-verbeke', 'Lucas Verbeke', 'Founder & CEO', 'Brightpath Labs',
   'Lucas founded Brightpath Labs straight out of university to help young people find their first job through skills, not diplomas. He mentors student founders and has pitched more times than he can count.',
   '{"bucket":"speakers","path":"seed/lucas-verbeke","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Lucas Verbeke"}',
   'https://www.linkedin.com/', '', 'https://example.org/'),
  (3, true, 'sofia-marchetti', 'Sofia Marchetti', 'Policy Advisor', 'Open Harbour Foundation',
   'Sofia advises European institutions on youth participation and digital rights. Before joining Open Harbour, she coordinated a network of youth councils across twelve cities.',
   '{"bucket":"speakers","path":"seed/sofia-marchetti","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Sofia Marchetti"}',
   'https://www.linkedin.com/', '', ''),
  (4, true, 'yusuf-demir', 'Yusuf Demir', 'Lead Data Scientist', 'Kestrel Analytics',
   'Yusuf builds machine-learning tools that help cities plan public transport. He is passionate about making data skills accessible and teaches a free evening course for students.',
   '{"bucket":"speakers","path":"seed/yusuf-demir","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Yusuf Demir"}',
   'https://www.linkedin.com/', '', ''),
  (5, true, 'elise-janssens', 'Elise Janssens', 'Director of People & Talent', 'Meridian Health Group',
   'Elise has hired and developed thousands of early-career professionals. At Meridian she redesigned the graduate programme around mentoring, flexibility and wellbeing.',
   '{"bucket":"speakers","path":"seed/elise-janssens","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Elise Janssens"}',
   'https://www.linkedin.com/', '', ''),
  (6, true, 'mateo-alvarez', 'Mateo Álvarez', 'Climate Researcher', 'Northfield Institute',
   'Mateo studies how cities can adapt to heatwaves and flooding. His research has shaped climate plans in several European regions, and he loves explaining complex science in plain language.',
   '{"bucket":"speakers","path":"seed/mateo-alvarez","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Mateo Álvarez"}',
   'https://www.linkedin.com/', '', ''),
  (7, true, 'hana-kobayashi', 'Hana Kobayashi', 'Senior Product Designer', 'Lumen & Lark',
   'Hana designs digital services that people actually enjoy using. She runs design-thinking workshops for non-profits and believes every good product starts with a good question.',
   '{"bucket":"speakers","path":"seed/hana-kobayashi","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Hana Kobayashi"}',
   'https://www.linkedin.com/', 'https://www.instagram.com/', ''),
  (8, true, 'noah-dubois', 'Noah Dubois', 'Social Entrepreneur', 'Fieldnote Studio',
   'Noah co-founded Fieldnote Studio, a social enterprise that trains young people from underrepresented backgrounds in media and storytelling. He was named one of the region''s young changemakers last year.',
   '{"bucket":"speakers","path":"seed/noah-dubois","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Noah Dubois"}',
   'https://www.linkedin.com/', 'https://www.instagram.com/', '');

  -- -------------------------------------------------------------------------
  -- Agenda
  -- -------------------------------------------------------------------------
  insert into public.agenda_days (sort_order, is_published, day_date, label)
  values (1, true, '2027-03-13', 'Day 1 · Forum')
  returning id into day1;

  insert into public.agenda_days (sort_order, is_published, day_date, label)
  values (2, true, '2027-03-14', 'Day 2 · Hackathon & action')
  returning id into day2;

  insert into public.sessions (day_id, sort_order, is_published, start_time, end_time, title, description, session_type, room) values
  (day1, 1, true, '08:30', '09:15', 'Registration & coffee', 'Pick up your badge, grab a coffee and meet the people around you.', 'break', 'Foyer'),
  (day1, 2, true, '09:15', '09:45', 'Opening keynote: Why youth voices matter', 'What changes when young people are in the room where decisions are made, and how to get there.', 'keynote', 'Main stage'),
  (day1, 3, true, '09:45', '10:45', 'Panel: The future of work is already here', 'Hiring, skills and careers are changing fast. Our panel shares what employers really look for and how to stay ahead.', 'panel', 'Main stage'),
  (day1, 4, true, '10:45', '11:15', 'Coffee break', '', 'break', 'Foyer'),
  (day1, 5, true, '11:15', '12:30', 'Workshop: Design thinking for social impact', 'A hands-on introduction to turning a big problem into a small, testable idea.', 'workshop', 'Room A'),
  (day1, 6, true, '12:30', '13:30', 'Lunch & networking', 'Meet partners, speakers and fellow participants over lunch.', 'networking', 'Foyer'),
  (day1, 7, true, '13:30', '14:15', 'Keynote: Climate action that scales', 'From research to city plans: what works when we adapt to a changing climate.', 'keynote', 'Main stage'),
  (day1, 8, true, '14:15', '15:30', 'Workshop: Your personal leadership plan', 'Map your strengths, set goals for the next year and leave with a concrete plan.', 'workshop', 'Room B'),
  (day1, 9, true, '15:30', '16:30', 'Panel: Policy needs young people at the table', 'How young people can influence policy today, with examples from councils, NGOs and institutions.', 'panel', 'Main stage'),
  (day1, 10, true, '16:30', '17:00', 'Hackathon kick-off & challenge reveal', 'The partner challenges are revealed and the 24-hour clock starts.', 'hackathon', 'Main stage'),
  (day2, 1, true, '09:00', '09:30', 'Morning check-in', 'Breakfast and a quick stand-up with your team.', 'break', 'Foyer'),
  (day2, 2, true, '09:30', '12:30', 'Hackathon build sprint', 'Teams build their prototypes with support from partner mentors.', 'hackathon', 'Hack zone'),
  (day2, 3, true, '10:00', '11:00', 'Workshop: Pitch your idea in three minutes', 'Structure, storytelling and delivery for a pitch the jury remembers.', 'workshop', 'Room A'),
  (day2, 4, true, '12:30', '13:30', 'Lunch', '', 'break', 'Foyer'),
  (day2, 5, true, '13:30', '15:00', 'Mentoring & final sprint', 'Last feedback round with mentors before the pitches.', 'hackathon', 'Hack zone'),
  (day2, 6, true, '15:00', '16:00', 'Panel: Entrepreneurship for the next generation', 'Three founders on starting young, failing fast and building something that lasts.', 'panel', 'Main stage'),
  (day2, 7, true, '16:00', '17:00', 'Hackathon pitches', 'The finalist teams pitch their solutions to the jury.', 'hackathon', 'Main stage'),
  (day2, 8, true, '17:00', '17:30', 'Closing keynote & awards', 'The jury announces the winners and we close the forum together.', 'keynote', 'Main stage'),
  (day2, 9, true, '17:30', '19:00', 'Closing reception', 'Drinks, music and a last chance to connect.', 'networking', 'Foyer');

  insert into public.session_speakers (session_id, speaker_id, sort_order)
  select s.id, sp.id, x.ord
  from (values
    ('Opening keynote: Why youth voices matter', 'amara-okafor', 1),
    ('Panel: The future of work is already here', 'elise-janssens', 1),
    ('Panel: The future of work is already here', 'yusuf-demir', 2),
    ('Panel: The future of work is already here', 'lucas-verbeke', 3),
    ('Workshop: Design thinking for social impact', 'hana-kobayashi', 1),
    ('Keynote: Climate action that scales', 'mateo-alvarez', 1),
    ('Workshop: Your personal leadership plan', 'elise-janssens', 1),
    ('Panel: Policy needs young people at the table', 'sofia-marchetti', 1),
    ('Panel: Policy needs young people at the table', 'noah-dubois', 2),
    ('Workshop: Pitch your idea in three minutes', 'lucas-verbeke', 1),
    ('Panel: Entrepreneurship for the next generation', 'noah-dubois', 1),
    ('Panel: Entrepreneurship for the next generation', 'lucas-verbeke', 2),
    ('Panel: Entrepreneurship for the next generation', 'hana-kobayashi', 3),
    ('Closing keynote & awards', 'sofia-marchetti', 1)
  ) as x(title, slug, ord)
  join public.sessions s on s.title = x.title
  join public.speakers sp on sp.slug = x.slug;

  -- -------------------------------------------------------------------------
  -- Partners (fictional companies with generated logos)
  -- -------------------------------------------------------------------------
  insert into public.partners (sort_order, is_published, name, tier, website_url, logo, description) values
  (1, true, 'Verdant Grid Co.', 'main', 'https://example.org/', '{"bucket":"partners","path":"seed/verdant-grid","widths":[300,600],"width":600,"height":200,"alt":"Verdant Grid Co. logo"}', 'Renewable energy for growing cities.'),
  (2, true, 'Brightwater Bank', 'main', 'https://example.org/', '{"bucket":"partners","path":"seed/brightwater-bank","widths":[300,600],"width":600,"height":200,"alt":"Brightwater Bank logo"}', 'Banking built around the next generation.'),
  (3, true, 'Kestrel Analytics', 'gold', 'https://example.org/', '{"bucket":"partners","path":"seed/kestrel-analytics","widths":[300,600],"width":600,"height":200,"alt":"Kestrel Analytics logo"}', ''),
  (4, true, 'Meridian Health Group', 'gold', 'https://example.org/', '{"bucket":"partners","path":"seed/meridian-health","widths":[300,600],"width":600,"height":200,"alt":"Meridian Health Group logo"}', ''),
  (5, true, 'Lumen & Lark', 'gold', 'https://example.org/', '{"bucket":"partners","path":"seed/lumen-lark","widths":[300,600],"width":600,"height":200,"alt":"Lumen & Lark logo"}', ''),
  (6, true, 'Fieldnote Studio', 'silver', 'https://example.org/', '{"bucket":"partners","path":"seed/fieldnote-studio","widths":[300,600],"width":600,"height":200,"alt":"Fieldnote Studio logo"}', ''),
  (7, true, 'Atlas Civic Lab', 'silver', 'https://example.org/', '{"bucket":"partners","path":"seed/atlas-civic-lab","widths":[300,600],"width":600,"height":200,"alt":"Atlas Civic Lab logo"}', ''),
  (8, true, 'Copperleaf Consulting', 'silver', 'https://example.org/', '{"bucket":"partners","path":"seed/copperleaf","widths":[300,600],"width":600,"height":200,"alt":"Copperleaf Consulting logo"}', ''),
  (9, true, 'Halcyon Mobility', 'silver', 'https://example.org/', '{"bucket":"partners","path":"seed/halcyon-mobility","widths":[300,600],"width":600,"height":200,"alt":"Halcyon Mobility logo"}', ''),
  (10, true, 'Open Harbour Foundation', 'community', 'https://example.org/', '{"bucket":"partners","path":"seed/open-harbour","widths":[300,600],"width":600,"height":200,"alt":"Open Harbour Foundation logo"}', ''),
  (11, true, 'Student Union Network', 'community', 'https://example.org/', '{"bucket":"partners","path":"seed/student-union-network","widths":[300,600],"width":600,"height":200,"alt":"Student Union Network logo"}', ''),
  (12, true, 'Greenline Collective', 'community', 'https://example.org/', '{"bucket":"partners","path":"seed/greenline","widths":[300,600],"width":600,"height":200,"alt":"Greenline Collective logo"}', '');

  -- -------------------------------------------------------------------------
  -- Gallery
  -- -------------------------------------------------------------------------
  insert into public.gallery_photos (sort_order, is_published, image, caption) values
  (1, true, '{"bucket":"gallery","path":"seed/gallery-01","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Participants listening to a keynote in a full auditorium"}', 'Opening keynote, last edition'),
  (2, true, '{"bucket":"gallery","path":"seed/gallery-02","widths":[480,960,1600],"width":1600,"height":1067,"alt":"A group of students working together around a table with sticky notes"}', 'Design-thinking workshop'),
  (3, true, '{"bucket":"gallery","path":"seed/gallery-03","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Panel of speakers in conversation on stage"}', 'Future of work panel'),
  (4, true, '{"bucket":"gallery","path":"seed/gallery-04","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Young people networking and laughing during a break"}', 'Networking lunch'),
  (5, true, '{"bucket":"gallery","path":"seed/gallery-05","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Hackathon participants working together on their laptops"}', 'Hackathon night'),
  (6, true, '{"bucket":"gallery","path":"seed/gallery-06","widths":[480,960,1600],"width":1600,"height":1067,"alt":"A speaker addressing a packed room"}', 'Keynote Q&A'),
  (7, true, '{"bucket":"gallery","path":"seed/gallery-07","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Students presenting their idea in front of a screen"}', 'Final pitches'),
  (8, true, '{"bucket":"gallery","path":"seed/gallery-08","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Group photo of volunteers and participants"}', 'The team behind the forum'),
  (9, true, '{"bucket":"gallery","path":"seed/gallery-09","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Participants talking with partner representatives during a break"}', 'Meeting the partners');

  -- -------------------------------------------------------------------------
  -- FAQ
  -- -------------------------------------------------------------------------
  insert into public.faqs (sort_order, is_published, category, question, answer) values
  (1, true, 'general', 'Who can attend the forum?', 'The forum is open to students and young professionals aged 18 to 30. You do not need to be a member of AIESEC.'),
  (2, true, 'general', 'How much does it cost?', 'Attending is free. Registration is required because places are limited.'),
  (3, true, 'general', 'What language is the forum in?', 'All sessions are in English.'),
  (4, true, 'general', 'Can I attend only one day?', 'Yes. Register once and join the sessions that interest you on either day.'),
  (5, true, 'general', 'Will I receive a certificate?', 'Yes. Every participant receives a digital certificate of participation after the event.'),
  (6, true, 'general', 'Is the venue accessible?', 'Yes, the venue is step-free and has accessible toilets. Contact us if you need any other support and we will make it work.'),
  (7, true, 'hackathon', 'Do I need a team to apply?', 'No. You can apply alone or with friends. We help solo participants find a team at the kick-off.'),
  (8, true, 'hackathon', 'Do I need to know how to code?', 'No. The best teams combine different skills: design, research, business, storytelling and code.'),
  (9, true, 'hackathon', 'What should I bring?', 'Your laptop, a charger and your curiosity. We provide food, drinks and a place to rest.'),
  (10, true, 'partners', 'When should we confirm a partnership?', 'As early as possible: packages are confirmed in order and some benefits, such as speaking slots, are limited.');

  -- -------------------------------------------------------------------------
  -- Partnership packages
  -- -------------------------------------------------------------------------
  insert into public.partnership_packages (sort_order, is_published, name, price_label, summary, benefits, is_highlighted) values
  (1, true, 'Community', 'On request', 'For NGOs, student associations and start-ups that want to support the forum.',
   array['Logo on the website and partner wall', 'Mention in our social media campaign', '2 forum passes for your team'], false),
  (2, true, 'Gold', '€2,500', 'Visibility on site and direct contact with motivated young talent.',
   array['Everything in Community', 'Logo on stage screens', 'Booth in the networking area', '45-minute workshop slot', '5 forum passes', 'Access to the opt-in CV book'], true),
  (3, true, 'Main partner', '€6,000', 'The strongest presence, including your own hackathon challenge.',
   array['Everything in Gold', 'Your own hackathon challenge', 'Keynote or panel seat', 'Seat on the hackathon jury', 'Premium booth location', '10 forum passes'], false);

  -- -------------------------------------------------------------------------
  -- Key figures
  -- -------------------------------------------------------------------------
  insert into public.key_figures (sort_order, is_published, context, value, label) values
  (1, true, 'home', '500+', 'participants'),
  (2, true, 'home', '30+', 'speakers'),
  (3, true, 'home', '20', 'partners'),
  (4, true, 'home', '24h', 'hackathon'),
  (1, true, 'partners', '500+', 'students and young professionals'),
  (2, true, 'partners', '40+', 'universities and colleges'),
  (3, true, 'partners', '30', 'nationalities'),
  (4, true, 'partners', '85%', 'looking for an internship or first job');

  -- -------------------------------------------------------------------------
  -- Testimonials
  -- -------------------------------------------------------------------------
  insert into public.testimonials (sort_order, is_published, quote, author_name, author_role, organisation, photo) values
  (1, true, 'We met more motivated young talent in two days than in a whole season of career fairs. Two of our current trainees came straight from the hackathon.', 'Charlotte Peeters', 'Talent Acquisition Lead', 'Brightwater Bank', null),
  (2, true, 'Setting a hackathon challenge gave us fresh ideas we are still working on. The organising team was professional from the first call to the final pitch.', 'Daniel Okonkwo', 'Innovation Manager', 'Verdant Grid Co.', null),
  (3, true, 'Our workshop was full within minutes. It was the best-prepared student event we have ever partnered with.', 'Marie Lambert', 'Employer Branding Manager', 'Meridian Health Group', null);

  -- -------------------------------------------------------------------------
  -- Hackathon details
  -- -------------------------------------------------------------------------
  insert into public.hackathon_items (sort_order, is_published, kind, title, subtitle, description, image) values
  (1, true, 'timeline', 'Applications open', '1 December 2026', 'Apply alone or as a team of up to five.', null),
  (2, true, 'timeline', 'Applications close', '28 February 2027', 'Selected participants hear from us within a week.', null),
  (3, true, 'timeline', 'Kick-off & challenge reveal', '13 March, 16:30', 'The partner challenges are revealed on the main stage.', null),
  (4, true, 'timeline', 'Final pitches & awards', '14 March, 16:00', 'Finalist teams pitch to the jury; winners are announced at the closing.', null),
  (1, true, 'prize', '1st place', '€1,500 + mentoring', 'Three months of mentoring by a partner to take your idea further.', null),
  (2, true, 'prize', '2nd place', '€750', 'Plus a workshop day with one of our partners.', null),
  (3, true, 'prize', 'Audience award', 'Fast-track interviews', 'Voted by everyone in the room: fast-track interviews with partner companies.', null),
  (1, true, 'rule', 'Teams of 3 to 5', '', 'Apply alone or as a team; we complete teams at the kick-off.', null),
  (2, true, 'rule', 'Build during the event', '', 'Everything you present must be created during the 24 hours. Ideas and research done beforehand are fine.', null),
  (3, true, 'rule', 'Use what you like', '', 'Any tools, languages and open data are allowed, as long as you respect their licences.', null),
  (4, true, 'rule', 'Be kind', '', 'Our code of conduct applies to everyone: participants, mentors, jury and organisers.', null),
  (1, true, 'jury', 'Inès Laurent', 'Venture Partner, Copperleaf Ventures', '', '{"bucket":"speakers","path":"seed/jury-ines-laurent","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Inès Laurent"}'),
  (2, true, 'jury', 'David Mensah', 'CTO, Halcyon Mobility', '', '{"bucket":"speakers","path":"seed/jury-david-mensah","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of David Mensah"}'),
  (3, true, 'jury', 'Klara Novak', 'Programme Lead, Atlas Civic Lab', '', '{"bucket":"speakers","path":"seed/jury-klara-novak","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Klara Novak"}');

  -- -------------------------------------------------------------------------
  -- Page texts (one row per editable block of copy)
  -- -------------------------------------------------------------------------
  insert into public.page_texts (sort_order, is_published, key, eyebrow, title, body, image) values
  -- Home
  (1, true, 'home.partners', 'Supported by', '', '', null),
  (2, true, 'home.about', 'About the forum', 'Where young people and decision-makers meet',
   E'The Regional YouthSpeak Forum brings together hundreds of students and young professionals with leaders from business, government and civil society. For two days we listen to each other, challenge ideas and turn conversations into action.\n\nYouthSpeak is AIESEC''s global initiative that gives young people a voice on the issues shaping their future, from the future of work to climate action. The forum is where that voice gets a stage.',
   '{"bucket":"gallery","path":"seed/gallery-04","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Young people talking and laughing during a break at the forum"}'),
  (3, true, 'home.figures', 'The forum in numbers', 'A weekend that adds up', '', null),
  (4, true, 'home.speakers', 'Speakers', 'Learn from people shaping change', 'Founders, researchers, policymakers and changemakers share what they have learned, and what they wish they had known at your age.', null),
  (5, true, 'home.agenda', 'Agenda', 'Two days, one programme', 'Keynotes and panels to get inspired, workshops to build skills, and a hackathon to put it all into practice.', null),
  (6, true, 'home.hackathon', 'The hackathon', '24 hours to build something that matters',
   E'Form a team, pick a challenge set by our partners and build a working prototype in 24 hours. Mentors help you along the way, and the best teams pitch to an expert jury on the main stage.\n\nNo coding experience needed: great teams mix designers, storytellers, analysts and builders.',
   '{"bucket":"gallery","path":"seed/gallery-05","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Hackathon team working together on laptops"}'),
  (7, true, 'home.gallery', 'Gallery', 'Moments from last year', '', null),
  (8, true, 'home.practical', 'Practical information', 'Plan your visit', 'The forum is free for students and young professionals aged 18 to 30. Registration is required and places are limited.', null),
  (9, true, 'home.faq', 'FAQ', 'Questions, answered', '', null),
  (10, true, 'home.cta', '', 'Ready to make your voice heard?', 'Registration is free and takes less than a minute. Places are limited, so save your spot today.', null),
  -- Speakers
  (20, true, 'speakers.hero', 'Speakers', 'Meet the people on stage', 'Leaders, founders and young changemakers who will challenge the way you think about work, climate and society.',
   '{"bucket":"gallery","path":"seed/gallery-03","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Speakers in conversation on stage"}'),
  (21, true, 'speakers.cta', '', 'Hear them live', 'Ask your questions in person and meet the speakers during the networking breaks.', null),
  -- Agenda
  (30, true, 'agenda.hero', 'Agenda', 'Two days of ideas and action', 'Keynotes, panels, workshops and a 24-hour hackathon. Pick the sessions that matter to you.',
   '{"bucket":"gallery","path":"seed/gallery-01","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Full auditorium during a keynote"}'),
  (31, true, 'agenda.cta', '', 'Save your spot', 'Registration is free. Some workshops have limited places, so register early.', null),
  -- Partners
  (40, true, 'partners.hero', 'Partners', 'Made possible by our partners', 'Companies and organisations that invest in young people and help us make the forum happen.',
   '{"bucket":"gallery","path":"seed/gallery-09","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Participants talking with partner representatives during a break"}'),
  (41, true, 'partners.why_join', 'Why partners join', 'Meet the talent of tomorrow, today',
   E'Our partners meet hundreds of motivated students and young professionals in a setting that is about real conversations, not brochures.\n\n- Show what your organisation stands for on stage and in workshops\n- Set a hackathon challenge and get fresh ideas from diverse teams\n- Build lasting relationships with future colleagues',
   '{"bucket":"gallery","path":"seed/gallery-06","widths":[480,960,1600],"width":1600,"height":1067,"alt":"A speaker addressing a packed room"}'),
  (42, true, 'partners.cta', '', 'Become a partner', 'Put your organisation in front of the next generation of talent. We will find the format that fits your goals.', null),
  -- Hackathon
  (50, true, 'hackathon.hero', 'The hackathon', '24 hours. Real challenges. Your ideas.', 'Team up with people you have never met, solve a challenge set by our partners and pitch your solution to an expert jury.',
   '{"bucket":"gallery","path":"seed/gallery-05","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Hackathon team coding together"}'),
  (51, true, 'hackathon.challenge', 'The challenge', 'Build a better future of work',
   E'This year''s challenges are set by our main partners and focus on one question: how can we make work fairer, greener and more human for the next generation?\n\nThe exact challenges are revealed at the kick-off. Expect real data, real constraints and mentors who work on these problems every day.',
   '{"bucket":"gallery","path":"seed/gallery-02","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Students working together with sticky notes"}'),
  (52, true, 'hackathon.timeline', 'Timeline', 'From application to award', '', null),
  (53, true, 'hackathon.prizes', 'Prizes', 'What you can win', '', null),
  (54, true, 'hackathon.rules', 'Rules', 'Keep it fair, keep it fun', '', null),
  (55, true, 'hackathon.jury', 'Jury', 'Who decides', '', null),
  (56, true, 'hackathon.eligibility', 'Who can join', 'Teams and eligibility',
   E'- Students and young professionals aged 18 to 30\n- Teams of 3 to 5 people; you can also apply alone\n- No coding experience required\n- Participation is free, including food and drinks', null),
  (57, true, 'hackathon.faq', 'FAQ', 'Hackathon questions', '', null),
  (58, true, 'hackathon.cta', '', 'Apply for the hackathon', 'Applications close on 28 February. Apply alone or with your team.', null),
  -- Partner with us
  (60, true, 'partner_with_us.hero', 'Partner with us', 'Invest in the next generation', 'Connect your organisation with hundreds of motivated young people and show them what you stand for.',
   '{"bucket":"gallery","path":"seed/gallery-07","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Students presenting their idea in front of a screen"}'),
  (61, true, 'partner_with_us.value', 'Why partner', 'More than a logo on a banner',
   E'We build every partnership around your goals: employer branding, recruitment, innovation or social impact.\n\nPartners join the conversation on stage, run workshops, set hackathon challenges and meet participants one-to-one during networking moments.',
   '{"bucket":"gallery","path":"seed/gallery-08","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Volunteers and participants in a group photo"}'),
  (62, true, 'partner_with_us.audience', 'Our audience', 'Who you will meet', 'Ambitious students and young professionals from universities and colleges across the region, most of them looking for an internship or their first job.', null),
  (63, true, 'partner_with_us.packages', 'Packages', 'Choose your partnership', 'Every package can be tailored. Tell us what you want to achieve and we will make it work.', null),
  (64, true, 'partner_with_us.testimonials', 'Testimonials', 'What partners say', '', null),
  (65, true, 'partner_with_us.form', 'Get in touch', 'Send a partnership inquiry', 'Tell us a little about your organisation and we will get back to you within two working days.', null),
  (66, true, 'partner_with_us.success', '', 'Thank you, we will be in touch', 'Your inquiry has been sent. Our partnerships team will reply within two working days.', null),
  -- Registration & hackathon application
  (70, true, 'register.hero', 'Register', 'Save your spot', 'Registration is free and takes less than a minute.',
   '{"bucket":"gallery","path":"seed/gallery-01","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Full auditorium during a keynote"}'),
  (71, true, 'register.success', '', 'You are registered!', 'Thank you for registering. We will email you practical information before the forum. See you there!', null),
  (72, true, 'hackathon_apply.hero', 'Hackathon', 'Apply for the hackathon', 'Apply alone or with your team. We will let you know within a week after applications close.',
   '{"bucket":"gallery","path":"seed/gallery-05","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Hackathon team coding together"}'),
  (73, true, 'hackathon_apply.success', '', 'Application received!', 'Thank you for applying. We will let you know within a week after applications close.', null);
end;
$seed$;
