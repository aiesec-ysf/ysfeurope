-- Placeholder content for YouthSpeak Forum Europe 2027.
--
-- People, companies, quotes and figures are fictional and meant to be replaced through the
-- admin panel. Image paths point at files uploaded by `npm run seed:images`.
--
-- Safe to run more than once: it does nothing if speakers already exist.

do $seed$
declare
  day1 uuid;
  day2 uuid;
  track_policy uuid;
  track_jobs uuid;
  track_skills uuid;
begin
  if exists (select 1 from public.speakers) then
    raise notice 'Content already present, seed skipped.';
    return;
  end if;

  -- -------------------------------------------------------------------------
  -- Event settings
  -- -------------------------------------------------------------------------
  update public.event_settings set
    event_name = 'YouthSpeak Forum Europe 2027',
    hero_eyebrow = 'AIESEC in Belgium, the Netherlands & Germany present',
    -- **words** are shown highlighted on the site.
    hero_text = 'A two-day forum and **hackathon** on intergenerational fairness in policy making and youth employment, where 200+ young people build solutions with policymakers and employers.',
    hero_image = '{"bucket":"site","path":"hero/landscape","widths":[960,1600],"width":1600,"height":1000,"alt":"An audience of young people listening to a speaker on stage","portrait":{"path":"hero/portrait","widths":[600,900],"width":900,"height":1600},"focal":{"x":0.5,"y":0.5}}',
    starts_at = '2027-04-23 08:30:00+02',
    ends_at = '2027-04-24 20:00:00+02',
    timezone = 'Europe/Brussels',
    city = 'Brussels',
    venue_name = 'Venue to be announced',
    venue_address = 'Brussels, Belgium',
    venue_map_url = '',
    registration_open = true,
    registration_note = 'Free to participate · Registration mandatory · Limited places',
    registration_closed_message = 'Registrations for this edition are closed. Follow us on social media to hear about the next one.',
    hackathon_open = true,
    hackathon_closed_message = 'The hackathon is full. You can still register for the forum.',
    organisers = '[{"name":"AIESEC in Belgium","url":"https://aiesec.be"},{"name":"AIESEC in the Netherlands","url":"https://aiesec.nl"},{"name":"AIESEC in Germany","url":"https://aiesec.de"}]',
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
  (1, true, 'amara-okafor', 'Amara Okafor', 'Director', 'Generations Policy Lab',
   'Amara leads a think tank that measures how today''s policies affect tomorrow''s generations. She advises parliaments on future-generations impact assessments and started her career as an AIESEC volunteer in Lagos.',
   '{"bucket":"speakers","path":"seed/amara-okafor","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Amara Okafor"}',
   'https://www.linkedin.com/', '', ''),
  (2, true, 'lucas-verbeke', 'Lucas Verbeke', 'Founder & CEO', 'Brightpath Labs',
   'Lucas founded Brightpath Labs to help young people land their first job through skills, not diplomas. He mentors student founders and campaigns for paid, fair internships.',
   '{"bucket":"speakers","path":"seed/lucas-verbeke","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Lucas Verbeke"}',
   'https://www.linkedin.com/', '', 'https://example.org/'),
  (3, true, 'sofia-marchetti', 'Sofia Marchetti', 'Youth Policy Advisor', 'Open Harbour Foundation',
   'Sofia advises European institutions on youth participation in policy making. Before joining Open Harbour, she coordinated a network of youth councils across twelve cities.',
   '{"bucket":"speakers","path":"seed/sofia-marchetti","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Sofia Marchetti"}',
   'https://www.linkedin.com/', '', ''),
  (4, true, 'yusuf-demir', 'Yusuf Demir', 'Labour Market Economist', 'Kestrel Analytics',
   'Yusuf studies why some young people get stuck between education and work. He turns labour-market data into clear answers and teaches a free evening course on data for students.',
   '{"bucket":"speakers","path":"seed/yusuf-demir","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Yusuf Demir"}',
   'https://www.linkedin.com/', '', ''),
  (5, true, 'elise-janssens', 'Elise Janssens', 'Director of People & Talent', 'Meridian Health Group',
   'Elise has hired and developed thousands of early-career professionals. At Meridian she rebuilt the graduate programme around fair pay, mentoring and real responsibility from day one.',
   '{"bucket":"speakers","path":"seed/elise-janssens","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Elise Janssens"}',
   'https://www.linkedin.com/', '', ''),
  (6, true, 'mateo-alvarez', 'Mateo Álvarez', 'Public Finance Researcher', 'Northfield Institute',
   'Mateo researches pensions, public debt and climate spending through the lens of fairness between generations. He loves explaining complex budgets in plain language.',
   '{"bucket":"speakers","path":"seed/mateo-alvarez","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Mateo Álvarez"}',
   'https://www.linkedin.com/', '', ''),
  (7, true, 'hana-kobayashi', 'Hana Kobayashi', 'Senior Service Designer', 'Lumen & Lark',
   'Hana designs public services together with the people who use them. She runs co-creation workshops for governments and non-profits and believes every good policy starts with a good question.',
   '{"bucket":"speakers","path":"seed/hana-kobayashi","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Hana Kobayashi"}',
   'https://www.linkedin.com/', 'https://www.instagram.com/', ''),
  (8, true, 'noah-dubois', 'Noah Dubois', 'Social Entrepreneur', 'Fieldnote Studio',
   'Noah co-founded Fieldnote Studio, a social enterprise that trains young people from underrepresented backgrounds and helps them into their first job in media.',
   '{"bucket":"speakers","path":"seed/noah-dubois","widths":[480,960],"width":960,"height":1200,"alt":"Portrait of Noah Dubois"}',
   'https://www.linkedin.com/', 'https://www.instagram.com/', '');

  -- Square logos of their organisations (generated by `npm run seed:images`).
  update public.speakers s set organisation_logo = jsonb_build_object(
    'bucket', 'speakers',
    'path', 'seed/org-' || x.mark,
    'widths', jsonb_build_array(64, 128),
    'width', 128,
    'height', 128,
    'alt', s.organisation || ' logo')
  from (values
    ('amara-okafor', 'generations-policy-lab'),
    ('lucas-verbeke', 'brightpath-labs'),
    ('sofia-marchetti', 'open-harbour'),
    ('yusuf-demir', 'kestrel-analytics'),
    ('elise-janssens', 'meridian-health'),
    ('mateo-alvarez', 'northfield-institute'),
    ('hana-kobayashi', 'lumen-lark'),
    ('noah-dubois', 'fieldnote-studio')
  ) as x(slug, mark)
  where s.slug = x.slug;

  -- -------------------------------------------------------------------------
  -- Agenda: every day starts and ends together; in between, three parallel tracks
  -- -------------------------------------------------------------------------
  insert into public.tracks (sort_order, is_published, name, description)
  values (1, true, 'Fair policy', 'Intergenerational fairness in policy making: pensions, public budgets, housing, climate and who gets a say.')
  returning id into track_policy;

  insert into public.tracks (sort_order, is_published, name, description)
  values (2, true, 'Youth employment', 'First jobs, fair pay and the skills young people need in a changing labour market.')
  returning id into track_jobs;

  insert into public.tracks (sort_order, is_published, name, description)
  values (3, true, 'Skills lab', 'Hands-on workshops that get your hackathon team ready, from research to pitch.')
  returning id into track_skills;

  insert into public.agenda_days (sort_order, is_published, day_date, label)
  values (1, true, '2027-04-23', 'Day 1 · Learn & team up')
  returning id into day1;

  insert into public.agenda_days (sort_order, is_published, day_date, label)
  values (2, true, '2027-04-24', 'Day 2 · Build & pitch')
  returning id into day2;

  insert into public.sessions (day_id, track_id, sort_order, is_published, start_time, end_time, title, description, session_type, room) values
  -- Day 1
  (day1, null, 1, true, '08:30', '09:30', 'Registration & breakfast', 'Pick up your badge, have breakfast and meet the people around you.', 'break', 'Foyer'),
  (day1, null, 2, true, '09:30', '10:00', 'Opening: a fair deal between generations', 'The co-organisers open the forum and introduce the two themes and the hackathon.', 'keynote', 'Main stage'),
  (day1, null, 3, true, '10:00', '10:45', 'Keynote: Who pays for the future?', 'How decisions on pensions, debt, housing and climate shift costs and chances between generations, and what fairer policy looks like.', 'keynote', 'Main stage'),
  (day1, null, 4, true, '10:45', '11:15', 'Coffee break', '', 'break', 'Foyer'),
  (day1, track_policy, 5, true, '11:15', '12:30', 'Panel: Who speaks for the next generation?', 'Youth councils, future-generations commissioners and impact assessments: what works when young people want a real say in policy.', 'panel', 'Main stage'),
  (day1, track_jobs, 6, true, '11:15', '12:30', 'Panel: First jobs, fair jobs', 'Unpaid internships, short contracts and skills-first hiring: employers and young workers on what a fair start looks like.', 'panel', 'Room A'),
  (day1, track_skills, 7, true, '11:15', '12:30', 'Workshop: From problem to proposal', 'Turn a big problem into a concrete proposal you can test: the method your team will use in the hackathon.', 'workshop', 'Room B'),
  (day1, null, 8, true, '12:30', '13:30', 'Lunch', '', 'break', 'Foyer'),
  (day1, null, 9, true, '13:30', '14:15', 'Hackathon kick-off & team matching', 'The challenges are revealed and every participant joins a team of five. Signed up alone or in a smaller group? This is where you meet your team.', 'hackathon', 'Main stage'),
  (day1, track_policy, 10, true, '14:15', '15:30', 'Challenge briefing: fair policy', 'Context, data and questions with the experts behind the fair policy challenges.', 'hackathon', 'Main stage'),
  (day1, track_jobs, 11, true, '14:15', '15:30', 'Challenge briefing: youth employment', 'Context, data and questions with the employers and researchers behind the youth employment challenges.', 'hackathon', 'Room A'),
  (day1, track_skills, 12, true, '14:15', '15:30', 'Workshop: Research like a policymaker', 'Find the evidence that matters, fast: sources, data and interviews for your challenge.', 'workshop', 'Room B'),
  (day1, null, 13, true, '15:30', '18:00', 'Hackathon sprint 1', 'Your team chooses its approach and starts building, with mentors from our partners on hand.', 'hackathon', 'Hack zone'),
  (day1, track_policy, 14, true, '18:00', '19:00', 'Mentor clinic: policy experts', 'Book a slot with your team and test your idea with people who write and assess policy.', 'workshop', 'Room A'),
  (day1, track_jobs, 15, true, '18:00', '19:00', 'Mentor clinic: employers & HR', 'Book a slot with your team and test your idea with recruiters and HR leaders.', 'workshop', 'Room B'),
  (day1, null, 16, true, '19:00', '21:00', 'Dinner & networking', 'Dinner with speakers, mentors and partners.', 'networking', 'Foyer'),
  -- Day 2
  (day2, null, 1, true, '08:30', '09:00', 'Breakfast & team stand-ups', 'Breakfast, coffee and a quick check-in with your team.', 'networking', 'Foyer'),
  (day2, null, 2, true, '09:00', '11:00', 'Hackathon sprint 2', 'Build, test and improve your solution with feedback from mentors.', 'hackathon', 'Hack zone'),
  (day2, track_policy, 3, true, '11:00', '12:00', 'Workshop: Write a one-page policy brief', 'Structure, evidence and a clear ask: how to write a brief that decision-makers actually read.', 'workshop', 'Room A'),
  (day2, track_jobs, 4, true, '11:00', '12:00', 'Workshop: Design a youth employment programme', 'What makes employment programmes work for young people, and how to show it in your solution.', 'workshop', 'Room B'),
  (day2, track_skills, 5, true, '11:00', '12:00', 'Workshop: Pitch in three minutes', 'Storytelling, structure and delivery for a pitch the jury remembers.', 'workshop', 'Main stage'),
  (day2, null, 6, true, '12:00', '13:00', 'Lunch', '', 'break', 'Foyer'),
  (day2, null, 7, true, '13:00', '15:00', 'Final sprint & submission', 'Last improvements, then every team submits its solution.', 'hackathon', 'Hack zone'),
  (day2, track_policy, 8, true, '15:00', '16:30', 'Semi-final pitches: fair policy', 'Teams working on fair policy challenges pitch to a jury, which picks the finalists.', 'hackathon', 'Main stage'),
  (day2, track_jobs, 9, true, '15:00', '16:30', 'Semi-final pitches: youth employment', 'Teams working on youth employment challenges pitch to a jury, which picks the finalists.', 'hackathon', 'Room A'),
  (day2, null, 10, true, '16:45', '17:45', 'Final pitches', 'The finalist teams pitch to the jury, with policymakers and employers in the room.', 'hackathon', 'Main stage'),
  (day2, null, 11, true, '17:45', '18:30', 'Awards & closing', 'The jury announces the winners: cash prizes, internships, goodies from partners and mentoring.', 'keynote', 'Main stage'),
  (day2, null, 12, true, '18:30', '20:00', 'Closing reception', 'Drinks, music and a last chance to connect.', 'networking', 'Foyer');

  insert into public.session_speakers (session_id, speaker_id, sort_order)
  select s.id, sp.id, x.ord
  from (values
    ('Keynote: Who pays for the future?', 'amara-okafor', 1),
    ('Panel: Who speaks for the next generation?', 'sofia-marchetti', 1),
    ('Panel: Who speaks for the next generation?', 'mateo-alvarez', 2),
    ('Panel: Who speaks for the next generation?', 'noah-dubois', 3),
    ('Panel: First jobs, fair jobs', 'elise-janssens', 1),
    ('Panel: First jobs, fair jobs', 'lucas-verbeke', 2),
    ('Panel: First jobs, fair jobs', 'yusuf-demir', 3),
    ('Workshop: From problem to proposal', 'hana-kobayashi', 1),
    ('Challenge briefing: fair policy', 'mateo-alvarez', 1),
    ('Challenge briefing: youth employment', 'yusuf-demir', 1),
    ('Workshop: Research like a policymaker', 'sofia-marchetti', 1),
    ('Mentor clinic: policy experts', 'amara-okafor', 1),
    ('Mentor clinic: policy experts', 'sofia-marchetti', 2),
    ('Mentor clinic: employers & HR', 'elise-janssens', 1),
    ('Mentor clinic: employers & HR', 'lucas-verbeke', 2),
    ('Workshop: Write a one-page policy brief', 'mateo-alvarez', 1),
    ('Workshop: Design a youth employment programme', 'noah-dubois', 1),
    ('Workshop: Pitch in three minutes', 'hana-kobayashi', 1)
  ) as x(title, slug, ord)
  join public.sessions s on s.title = x.title
  join public.speakers sp on sp.slug = x.slug;

  -- -------------------------------------------------------------------------
  -- Partners (fictional companies with generated logos)
  -- -------------------------------------------------------------------------
  insert into public.partners (sort_order, is_published, slug, name, tier, website_url, linkedin_url, logo, description) values
  (1, true, 'verdant-grid-co', 'Verdant Grid Co.', 'main', 'https://example.org/', 'https://www.linkedin.com/', '{"bucket":"partners","path":"seed/verdant-grid","widths":[300,600],"width":600,"height":200,"alt":"Verdant Grid Co. logo"}',
   E'Verdant Grid Co. builds solar and wind networks for growing cities, and runs one of Europe''s largest graduate programmes in clean energy.\n\nAs a main partner, Verdant Grid sets one of the hackathon challenges, sends engineers and policy experts to mentor the teams and has a seat on the jury.'),
  (2, true, 'brightwater-bank', 'Brightwater Bank', 'main', 'https://example.org/', 'https://www.linkedin.com/', '{"bucket":"partners","path":"seed/brightwater-bank","widths":[300,600],"width":600,"height":200,"alt":"Brightwater Bank logo"}',
   E'Brightwater Bank is a cooperative bank built around the next generation, with free accounts for students and money lessons in schools across the Benelux.\n\nAs a main partner, Brightwater sets a hackathon challenge on fair pensions and public debt, mentors the teams on both days and sits on the jury.'),
  (3, true, 'kestrel-analytics', 'Kestrel Analytics', 'gold', 'https://example.org/', 'https://www.linkedin.com/', '{"bucket":"partners","path":"seed/kestrel-analytics","widths":[300,600],"width":600,"height":200,"alt":"Kestrel Analytics logo"}',
   E'Kestrel Analytics helps public bodies use open data to see who their policies reach, and who they miss.\n\nKestrel''s data scientists run a workshop on evidence for policy making and help hackathon teams back their ideas with numbers.'),
  (4, true, 'meridian-health-group', 'Meridian Health Group', 'gold', 'https://example.org/', 'https://www.linkedin.com/', '{"bucket":"partners","path":"seed/meridian-health","widths":[300,600],"width":600,"height":200,"alt":"Meridian Health Group logo"}',
   E'Meridian Health Group runs clinics and digital health services in six European countries, with a strong focus on young people''s mental health.\n\nAt the forum, Meridian hosts a panel on well-being in a first job and meets participants in the networking area.'),
  (5, true, 'lumen-lark', 'Lumen & Lark', 'gold', 'https://example.org/', 'https://www.linkedin.com/', '{"bucket":"partners","path":"seed/lumen-lark","widths":[300,600],"width":600,"height":200,"alt":"Lumen & Lark logo"}',
   E'Lumen & Lark is a creative agency that designs campaigns for good causes, from voter registration to climate action.\n\nIts designers run the storytelling workshop and help hackathon teams turn their solution into a clear, convincing pitch.'),
  (6, true, 'fieldnote-studio', 'Fieldnote Studio', 'silver', 'https://example.org/', 'https://www.linkedin.com/', '{"bucket":"partners","path":"seed/fieldnote-studio","widths":[300,600],"width":600,"height":200,"alt":"Fieldnote Studio logo"}',
   E'Fieldnote Studio is a research and design studio that listens to young people before anything gets built.\n\nFieldnote''s mentors show hackathon teams how to test their ideas with the people they are meant for.'),
  (7, true, 'atlas-civic-lab', 'Atlas Civic Lab', 'silver', 'https://example.org/', 'https://www.linkedin.com/', '{"bucket":"partners","path":"seed/atlas-civic-lab","widths":[300,600],"width":600,"height":200,"alt":"Atlas Civic Lab logo"}',
   E'Atlas Civic Lab is a think tank on democratic participation and how young people get a say in policy making.\n\nIts researchers share their work on intergenerational fairness and help teams shape their ideas into policy proposals.'),
  (8, true, 'copperleaf-consulting', 'Copperleaf Consulting', 'silver', 'https://example.org/', 'https://www.linkedin.com/', '{"bucket":"partners","path":"seed/copperleaf","widths":[300,600],"width":600,"height":200,"alt":"Copperleaf Consulting logo"}',
   E'Copperleaf Consulting advises cities and companies on the future of work and the skills a changing labour market asks for.\n\nCopperleaf''s consultants mentor the teams working on youth employment and give feedback on their pitches.'),
  (9, true, 'halcyon-mobility', 'Halcyon Mobility', 'silver', 'https://example.org/', 'https://www.linkedin.com/', '{"bucket":"partners","path":"seed/halcyon-mobility","widths":[300,600],"width":600,"height":200,"alt":"Halcyon Mobility logo"}',
   E'Halcyon Mobility runs shared bikes and electric scooters in twelve European cities and hires young people in tech and operations.\n\nAt the forum, Halcyon talks with participants about first jobs in sustainable mobility.'),
  (10, true, 'open-harbour-foundation', 'Open Harbour Foundation', 'community', 'https://example.org/', 'https://www.linkedin.com/', '{"bucket":"partners","path":"seed/open-harbour","widths":[300,600],"width":600,"height":200,"alt":"Open Harbour Foundation logo"}',
   E'Open Harbour Foundation supports young refugees and newcomers on their way into education and work.\n\nThe foundation helps the forum reach young people who are often left out of policy debates, and shares its experience with the hackathon teams.'),
  (11, true, 'student-union-network', 'Student Union Network', 'community', 'https://example.org/', 'https://www.linkedin.com/', '{"bucket":"partners","path":"seed/student-union-network","widths":[300,600],"width":600,"height":200,"alt":"Student Union Network logo"}',
   E'Student Union Network connects student unions from across Europe to speak up for students'' rights.\n\nThe network spreads the word about the forum on campuses and brings student representatives to the debates.'),
  (12, true, 'greenline-collective', 'Greenline Collective', 'community', 'https://example.org/', 'https://www.linkedin.com/', '{"bucket":"partners","path":"seed/greenline","widths":[300,600],"width":600,"height":200,"alt":"Greenline Collective logo"}',
   E'Greenline Collective is a youth-led network of climate activists working for a fair transition in their own cities.\n\nGreenline''s members take part in the hackathon and share how young people can campaign for change.');

  -- -------------------------------------------------------------------------
  -- Gallery
  -- -------------------------------------------------------------------------
  insert into public.gallery_photos (sort_order, is_published, image, caption) values
  (1, true, '{"bucket":"gallery","path":"seed/gallery-01","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Participants listening to a keynote in a full auditorium"}', 'Opening keynote'),
  (2, true, '{"bucket":"gallery","path":"seed/gallery-02","widths":[480,960,1600],"width":1600,"height":1067,"alt":"A group of students working together around a table with sticky notes"}', 'Co-creation workshop'),
  (3, true, '{"bucket":"gallery","path":"seed/gallery-03","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Panel of speakers in conversation on stage"}', 'Panel on youth employment'),
  (4, true, '{"bucket":"gallery","path":"seed/gallery-04","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Young people networking and laughing during a break"}', 'Networking lunch'),
  (5, true, '{"bucket":"gallery","path":"seed/gallery-05","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Hackathon participants working together on their laptops"}', 'Hackathon sprint'),
  (6, true, '{"bucket":"gallery","path":"seed/gallery-06","widths":[480,960,1600],"width":1600,"height":1067,"alt":"A speaker addressing a packed room"}', 'Keynote Q&A'),
  (7, true, '{"bucket":"gallery","path":"seed/gallery-07","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Students presenting their idea in front of a screen"}', 'Final pitches'),
  (8, true, '{"bucket":"gallery","path":"seed/gallery-08","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Group photo of volunteers and participants"}', 'The team behind the forum'),
  (9, true, '{"bucket":"gallery","path":"seed/gallery-09","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Participants talking with partner representatives during a break"}', 'Meeting the partners');

  -- -------------------------------------------------------------------------
  -- FAQ
  -- -------------------------------------------------------------------------
  insert into public.faqs (sort_order, is_published, category, question, answer) values
  (1, true, 'general', 'Who can attend the forum?', 'Students and young professionals aged 18 to 30. You do not need to be a member of AIESEC.'),
  (2, true, 'general', 'What is the forum about?', 'Two themes: intergenerational fairness in policy making, and youth employment. Every keynote, workshop and hackathon challenge is built around them.'),
  (3, true, 'general', 'Do I have to take part in the hackathon?', 'Yes. The hackathon is the heart of the forum and every participant is part of a team of five. The talks and workshops prepare you for it.'),
  (4, true, 'general', 'Can I sign up with friends?', 'Yes. Sign up as a full team of five, as a smaller group or on your own. At the kick-off we complete every group and match solo participants into teams of five.'),
  (5, true, 'general', 'How much does it cost?', 'Attending is free, including the hackathon, meals and drinks. Registration is required because places are limited.'),
  (6, true, 'general', 'What language is the forum in?', 'All sessions are in English.'),
  (7, true, 'general', 'Is the venue accessible?', 'Yes, the venue is step-free and has accessible toilets. Contact us if you need any other support and we will make it work.'),
  (8, true, 'hackathon', 'Do I need to know how to code?', 'No. Policy proposals, campaigns, services and prototypes are all welcome. Strong teams mix research, design, storytelling and tech.'),
  (9, true, 'hackathon', 'What can we win?', 'Cash prizes, internships with partner organisations, goodies from our partners and mentoring to take your solution further.'),
  (10, true, 'hackathon', 'What should I bring?', 'Your laptop, a charger and your curiosity. We provide food, drinks and a place to rest.'),
  (11, true, 'partners', 'When should we confirm a partnership?', 'As early as possible: packages are confirmed in order and some benefits, such as speaking slots, are limited.');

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
  (1, true, 'home', '200+', 'participants'),
  (2, true, 'home', '40', 'hackathon teams of five'),
  (3, true, 'home', '3', 'co-organising countries'),
  (4, true, 'home', '20+', 'speakers and mentors'),
  (1, true, 'partners', '200+', 'students and young professionals'),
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
  (1, true, 'step', 'Sign up your way', 'Until 28 March 2027', 'Register for free: alone, as a group of two to four or as a full team of five. Registering for the forum is all it takes.', null),
  (2, true, 'step', 'Meet your team', '23 April · Kick-off', 'The challenges are revealed and we complete every group, so everyone starts in a team of five.', null),
  (3, true, 'step', 'Build your solution', '23–24 April', 'Pick a challenge on fair policy or youth employment and build your solution, with mentors from our partners at your side.', null),
  (4, true, 'step', 'Pitch to the jury', '24 April · Final', 'Finalist teams pitch to a jury of policymakers and employers. The winners are announced at the closing.', null),
  (1, true, 'timeline', 'Registration opens', '1 December 2026', 'Sign up alone, as a group or as a full team of five.', null),
  (2, true, 'timeline', 'Registration closes', '28 March 2027', 'Or earlier, if all places are taken.', null),
  (3, true, 'timeline', 'Kick-off & team matching', '23 April, 13:30', 'The challenges are revealed and every participant joins a team of five.', null),
  (4, true, 'timeline', 'Final pitches & awards', '24 April, 16:45', 'Finalist teams pitch to the jury; the winners are announced at the closing.', null),
  (1, true, 'prize', 'Cash prizes', 'For the winning teams', 'Prize money for the best solution on each theme.', null),
  (2, true, 'prize', 'Internships', 'With partner organisations', 'Internship offers from partners in policy, business and civil society.', null),
  (3, true, 'prize', 'Goodies from partners', 'Gear and treats to take home', 'Goodies from our partners for the teams that make it to the final.', null),
  (4, true, 'prize', 'Mentoring', 'From partner experts', 'Three months of mentoring to turn your solution into a pilot.', null),
  (1, true, 'rule', 'Teams of five', '', 'Sign up alone, as a smaller group or as a full team; we complete every team at the kick-off.', null),
  (2, true, 'rule', 'Pick a theme', '', 'Every challenge sits under one of the two themes: intergenerational fairness in policy making, or youth employment.', null),
  (3, true, 'rule', 'Build during the forum', '', 'Everything you present must be created during the forum. Ideas and research done beforehand are fine.', null),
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
  (2, true, 'home.about', 'About the forum', 'Where generations meet to shape fairer policy',
   E'YouthSpeak Forum Europe brings 200+ young people together with policymakers, employers and civil society for two days around two themes: **intergenerational fairness in policy making** and **youth employment**.\n\nThe forum is co-organised by AIESEC in Belgium, AIESEC in the Netherlands and AIESEC in Germany. It is part of YouthSpeak, AIESEC''s global initiative that gives young people a voice on the issues shaping their future.',
   '{"bucket":"gallery","path":"seed/gallery-04","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Young people talking and laughing during a break at the forum"}'),
  (3, true, 'home.themes', 'Two themes', 'Everything at the forum starts from two questions', 'Every keynote, track and hackathon challenge is built around one of these themes.', null),
  (4, true, 'home.theme_fairness', 'Theme 1', 'Intergenerational fairness in policy making', 'Pensions, public debt, housing and climate: today''s decisions shape tomorrow''s chances. How do we make policy fair to every generation, and give young people a real say in it?', null),
  (5, true, 'home.theme_employment', 'Theme 2', 'Youth employment', 'First jobs, fair pay and the skills a changing labour market asks for. What does it take for every young person to get a fair start at work?', null),
  (6, true, 'home.figures', 'The forum in numbers', 'Two days that add up', '', null),
  (7, true, 'home.hackathon', 'The hackathon', 'Everyone takes part in the hackathon',
   'The hackathon is the heart of the forum. Every participant joins a team of five and tackles a real challenge on fair policy or youth employment, with mentors from our partners at their side.',
   '{"bucket":"gallery","path":"seed/gallery-05","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Hackathon team working together on laptops"}'),
  (9, true, 'home.speakers', 'Speakers', 'Learn from people shaping policy and work', 'Policymakers, researchers, employers and young changemakers share what they know about fair policy and fair jobs.', null),
  (11, true, 'home.gallery', 'Gallery', 'Moments from previous forums', '', null),
  (12, true, 'home.faq', 'FAQ', 'Questions, answered', '', null),
  (13, true, 'home.cta', '', 'Ready to make your voice heard?', 'Registration is free and includes the hackathon. Sign up alone, with friends or as a full team of five.', null),
  -- Speakers
  (20, true, 'speakers.hero', 'Speakers', 'Meet the people on stage', 'Policymakers, researchers, employers and young changemakers who will challenge how you think about fair policy and fair work.',
   '{"bucket":"gallery","path":"seed/gallery-03","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Speakers in conversation on stage"}'),
  (21, true, 'speakers.cta', '', 'Hear them live', 'Ask your questions in person and meet the speakers as mentors during the hackathon.', null),
  -- Agenda
  (30, true, 'agenda.hero', 'Agenda', 'Two days, two themes, parallel tracks', 'We start and end every day together and split into parallel tracks in between. Every participant also takes part in the hackathon.',
   '{"bucket":"gallery","path":"seed/gallery-01","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Full auditorium during a keynote"}'),
  (31, true, 'agenda.cta', '', 'Save your spot', 'Registration is free and includes the hackathon. Places are limited, so register early.', null),
  -- Partners
  (40, true, 'partners.hero', 'Partners', 'Made possible by our partners', 'Companies and organisations that invest in young people, and in fairer policy and work.',
   '{"bucket":"gallery","path":"seed/gallery-09","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Participants talking with partner representatives during a break"}'),
  (41, true, 'partners.why_join', 'Why partners join', 'Meet the talent of tomorrow, today',
   E'Our partners meet 200+ motivated young people from across Europe in a setting built for real conversations, not brochures.\n\n- Share your view on fair policy and youth employment on stage and in workshops\n- Set a hackathon challenge and get fresh ideas from 40 diverse teams\n- Offer internships and meet your future colleagues',
   '{"bucket":"gallery","path":"seed/gallery-06","widths":[480,960,1600],"width":1600,"height":1067,"alt":"A speaker addressing a packed room"}'),
  (42, true, 'partners.cta', '', 'Become a partner', 'Put your organisation in front of the next generation of talent. We will find the format that fits your goals.', null),
  -- Hackathon
  (50, true, 'hackathon.hero', 'The hackathon', 'Two days. Real challenges. Your ideas.', 'Every participant joins a team of five, tackles a real challenge on fair policy or youth employment and pitches the solution to a jury of policymakers and employers.',
   '{"bucket":"gallery","path":"seed/gallery-05","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Hackathon team working together on laptops"}'),
  (51, true, 'hackathon.concept', 'The concept', 'What is the hackathon?',
   E'A hackathon is a short, intense sprint in which small teams turn an idea into a real solution. At YouthSpeak Forum Europe it is the heart of the event: **every participant takes part**.\n\nYou join a team of five and take on a challenge set by one of our partners, under one of the forum''s two themes: intergenerational fairness in policy making or youth employment. The talks and workshops feed your ideas, and mentors help you shape them.\n\nYour solution can be a policy proposal, a campaign, a service or a prototype. **No coding needed**: the strongest teams mix research, design, storytelling and tech.',
   '{"bucket":"gallery","path":"seed/gallery-02","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Students working together with sticky notes"}'),
  (52, true, 'hackathon.steps', 'How it works', 'From sign-up to final pitch', '', null),
  (52, true, 'hackathon.timeline', 'Timeline', 'From sign-up to award', '', null),
  (53, true, 'hackathon.prizes', 'Prizes', 'What you can win', '', null),
  (54, true, 'hackathon.partners', 'Main partners', 'The partners behind the challenges', 'Our main partners set the hackathon challenges, mentor the teams and sit on the jury.', null),
  (54, true, 'hackathon.rules', 'Rules', 'Keep it fair, keep it fun', '', null),
  (55, true, 'hackathon.jury', 'Jury', 'Who decides', '', null),
  (56, true, 'hackathon.eligibility', 'Who can join', 'Teams of five',
   E'- Every forum participant takes part in the hackathon\n- Sign up alone, as a group of two to four, or as a full team of five\n- We complete groups and match solo participants into teams of five\n- No coding experience needed\n- Free, including food and drinks', null),
  (57, true, 'hackathon.faq', 'FAQ', 'Hackathon questions', '', null),
  (58, true, 'hackathon.cta', '', 'Join the hackathon', 'Registering for the forum includes the hackathon. Sign up alone, with friends or as a full team of five.', null),
  -- Partner with us
  (60, true, 'partner_with_us.hero', 'Partner with us', 'Invest in the next generation', 'Connect your organisation with 200+ motivated young people and show them what you stand for.',
   '{"bucket":"gallery","path":"seed/gallery-07","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Students presenting their idea in front of a screen"}'),
  (61, true, 'partner_with_us.value', 'Why partner', 'More than a logo on a banner',
   E'We build every partnership around your goals: employer branding, recruitment, innovation or social impact.\n\nPartners join the conversation on stage, run workshops, set hackathon challenges on fair policy or youth employment, and meet participants one-to-one.',
   '{"bucket":"gallery","path":"seed/gallery-08","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Volunteers and participants in a group photo"}'),
  (62, true, 'partner_with_us.audience', 'Our audience', 'Who you will meet', 'Ambitious students and young professionals from Belgium, the Netherlands, Germany and beyond, most of them looking for an internship or their first job.', null),
  (63, true, 'partner_with_us.packages', 'Packages', 'Choose your partnership', 'Every package can be tailored. Tell us what you want to achieve and we will make it work.', null),
  (64, true, 'partner_with_us.testimonials', 'Testimonials', 'What partners say', '', null),
  (65, true, 'partner_with_us.form', 'Get in touch', 'Send a partnership inquiry', 'Tell us a little about your organisation and we will get back to you within two working days.', null),
  (66, true, 'partner_with_us.success', '', 'Thank you, we will be in touch', 'Your inquiry has been sent. Our partnerships team will reply within two working days.', null),
  -- Registration
  (70, true, 'register.hero', 'Register', 'Save your spot', 'Registration is free and includes the hackathon. Sign up alone, as a group or as a full team of five.',
   '{"bucket":"gallery","path":"seed/gallery-01","widths":[480,960,1600],"width":1600,"height":1067,"alt":"Full auditorium during a keynote"}'),
  (71, true, 'register.success', '', 'You are registered!', 'Thank you for registering. We will email you practical information and your team details before the forum. See you there!', null),
  (72, true, 'register.info', 'Good to know', 'Who can join', E'- Students and young professionals aged 18 to 30\n- Free, including food and drinks\n- Every participant takes part in the hackathon\n- Sign up alone, as a group of two to four, or as a full team of five\n- No coding experience needed', null),
  -- Privacy policy (draft: complete the parts in square brackets before the forms go live)
  (80, true, 'privacy.page', '', 'Privacy policy', E'This policy explains what personal data YouthSpeak Forum Europe collects, why, and what your rights are. **Draft: the details in square brackets must be completed and the text reviewed before the forms go live.**\n\n## Who is responsible\n\nYouthSpeak Forum Europe 2027 is organised by AIESEC in Belgium, AIESEC in the Netherlands and AIESEC in Germany. The data controller is **[legal name of the organisation]**, [address], [registration number]. For anything about your data, write to [privacy contact email].\n\n## What we collect\n\n- **When you register:** your name, email address, date of birth, country and city, university or organisation, what you do, how you join the hackathon (alone, as a group or as a team) and your team name. If you choose to, also your dietary requirements, your accessibility needs and how you heard about the forum.\n- **When you send a partnership inquiry:** your company, your name, email address and phone number (if you give it), the package you are interested in and your message.\n- **In both forms:** the moment you agreed to this policy, and which version of it applied.\n- **When you visit the site:** see *Statistics and cookies* below.\n\n## Why we use it\n\n- To organise your participation: confirm your place, form the hackathon teams, prepare catering and access, and send you practical information before the forum.\n- To answer partnership inquiries and prepare partnerships.\n- To protect the forms against spam and abuse.\n- To understand, in totals, how the site is used, so we can improve it.\n\nWe do not sell your data and we do not use it for advertising.\n\n## Legal basis\n\nWe use your registration or inquiry because you ask to take part or to be contacted (Article 6(1)(b) GDPR), and with your consent (Article 6(1)(a)). Dietary and accessibility information can reveal health or religious information: we only use it with your explicit consent (Article 9(2)(a)), and only for catering and accessibility. Protecting the forms against abuse is our legitimate interest (Article 6(1)(f)). Visitor statistics are only collected with your consent, which you give or refuse in the cookie banner (Article 6(1)(a)); we keep a record of that choice to show that we respect it (Article 7(1)).\n\n## Who receives it\n\n- The organising teams of AIESEC in Belgium, AIESEC in the Netherlands and AIESEC in Germany, only as far as they need it to organise the forum.\n- Service providers who process data for us: Supabase (database, file storage and the server functions that receive statistics, all in Ireland, EU) and [hosting provider] (website hosting, [country]).\n- We never share your personal data with partners or speakers without asking you first.\n\n## How long we keep it\n\nWe keep registrations until **[6 months]** after the forum and partnership inquiries for **[2 years]**, then delete them, or sooner if you ask. Website statistics are kept in detail for 90 days, then only as daily totals that identify nobody. Records of cookie choices are kept for two years.\n\n## Statistics and cookies\n\nThe site sets no cookies. It keeps a few strictly necessary items in your browser, such as your cookie choice and a copy of the page content so pages open faster.\n\nVisitor statistics are only collected if you accept analytics in the cookie banner, and stop as soon as you withdraw. They count which pages are seen and for how long, which website or campaign brought you here, your country (from your device’s time zone) and the type of device, browser and screen. Our server turns your IP address and browser name into a code that changes every day and keeps only that code, never the address. A random number in your browser groups the pages of one visit and is deleted when you close the tab. When you send a form, we count that a form was sent, not who sent it. If your browser sends Global Privacy Control or Do Not Track, statistics stay off.\n\nLike most online services, our providers keep technical logs of requests, which include IP addresses, for a few days for security and troubleshooting.\n\nYou can change your choice at any time with Cookie settings at the bottom of every page. The [cookie policy](/cookies) lists every item the site stores.\n\n## Your rights\n\nYou can ask to see, correct or delete your data, to limit or object to its use, or to receive it in a portable format. You can withdraw your consent at any time; this does not affect what happened before. Write to [privacy contact email]: we answer within one month.\n\nIf you think we handle your data wrongly, you can complain to the Belgian Data Protection Authority ([www.dataprotectionauthority.be](https://www.dataprotectionauthority.be)) or to the authority of the country where you live.\n\n## Changes\n\nWe update this policy when our practices change. The date at the top shows when it last changed.', null),
  -- Cookie policy (draft); the list of stored items comes from cookie_items
  (81, true, 'cookies.page', '', 'Cookie policy', E'This page explains what this website stores in your browser, and why. **Draft: review it together with the privacy policy before the site goes live.**\n\n## No cookies, a few necessary items\n\nThe site sets no cookies. It keeps a few small items in your browser’s storage that it needs to work: your cookie choice, a copy of the page content so pages open faster, and, for the organising team only, the admin sign-in. These are always on.\n\n## Visitor statistics, only with your consent\n\nIf you accept analytics, we count visits with our own statistics tool, never with Google Analytics or an advertising service. We see which pages are visited and for how long, which website or campaign brought visitors here, their country (from the device’s time zone), and the type of device, browser and screen.\n\n- **Your IP address is never stored.** Our server combines it with your browser’s name into a code that changes every day, and keeps only that code. A visit cannot be traced back to you or linked to another day.\n- A random number in your browser groups the pages of one visit. It disappears when you close the tab.\n- When you send a form, we count that a form was sent, never who sent it.\n- The details are kept for 90 days, then only as daily totals.\n\n## External media\n\nVideos, maps or posts from other websites can set their own cookies. The site has none at the moment. If we add some, they will only load after you allow them.\n\n## Your choice\n\nYou choose in the cookie banner, and you can change your mind at any time with the button below or with **Cookie settings** at the bottom of every page. If your browser sends Global Privacy Control or Do Not Track, analytics stay off.\n\nWe keep a record of each choice for two years, to show that we respect it: a random number, the choice, the policy version and the time. No IP address.\n\nFor everything else about your personal data, read our [privacy policy](/privacy).', null);
end;
$seed$;
