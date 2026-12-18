/**
 * Prototype content for the IOL Weekend experience.
 *
 * EVERYTHING in this file is representative placeholder content written for
 * the prototype. It is not IOL journalism and does not report real events.
 * Photography is placeholder imagery served by picsum.photos (Unsplash
 * licence) and should be replaced by the CMS image pipeline.
 */

/** Single place to swap the image provider for the real CMS/CDN. */
export const IMG = (id, w = 1200, h = 800) => `https://picsum.photos/id/${id}/${w}/${h}`;

/* ------------------------------------------------------------------ */
/* Weekday navigation — mirrors the live iol.co.za primary navigation. */
/* ------------------------------------------------------------------ */
export const WEEKDAY_NAV = [
  { label: 'News', slug: 'news', children: [
    ['Crime and Courts', 'crime-and-courts'], ['South Africa', 'south-africa'], ['Africa', 'africa'],
    ['World', 'world'], ['BRICS', 'brics'], ['Education', 'education'], ['Energy', 'energy'],
    ['Environment', 'environment'], ['Feel Good', 'feel-good'], ['Government at Work', 'government-at-work'],
    ['Opinion', 'opinion'] ] },
  { label: 'LGE2026', slug: 'lge2026', flag: true, children: [] },
  { label: 'Politics', slug: 'politics', children: [['Opinion', 'opinion']] },
  { label: 'Opinion', slug: 'opinion', children: [
    ['News', 'news'], ['Politics', 'politics'], ['Entertainment', 'entertainment'],
    ['Lifestyle', 'lifestyle'], ['Tech', 'tech'], ['Sport', 'sport'] ] },
  { label: 'Business', slug: 'business', children: [
    ['Jobs', 'jobs'], ['Economy', 'economy'], ['Property', 'property'],
    ['Window on China', 'window-on-china'], ['Hybrid Working', 'hybrid-working'] ] },
  { label: 'Entertainment', slug: 'entertainment', children: [
    ['Celebrity News', 'celebrity-news'], ['Streaming', 'streaming'], ['Movies', 'movies'],
    ['Music', 'music'], ['Books', 'books'], ['Whats On', 'whats-on'],
    ['Whats On: Joburg', 'whats-on/joburg'], ['Whats On: Durban', 'whats-on/durban'],
    ['Whats On: Cape Town', 'whats-on/cape-town'], ['Whats On: Pretoria', 'whats-on/pretoria'],
    ['Opinion', 'opinion'] ] },
  { label: 'Lifestyle', slug: 'lifestyle', children: [
    ['Health', 'health'], ['Beauty', 'beauty'], ['Fashion', 'fashion'], ['Food', 'food'],
    ['Relationships', 'relationships'], ['Parenting', 'parenting'], ['Competitions', 'competitions'],
    ['Opinion', 'opinion'], ['Black Friday', 'black-friday'] ] },
  { label: 'Travel', slug: 'travel', children: [['Local', 'local'], ['International', 'international']] },
  { label: 'Tech', slug: 'tech', children: [
    ['Software and Internet', 'software-and-internet'], ['Esports', 'esports'], ['Opinion', 'opinion'] ] },
  { label: 'Sport', slug: 'sport', children: [
    ['Soccer', 'soccer'], ['Soccer: PSL', 'soccer/psl'], ['Rugby', 'rugby'], ['Cricket', 'cricket'],
    ['MMA', 'mma'], ['Hollywoodbets iGaming', 'betting'], ['Opinion', 'opinion'], ['Horse Racing', 'horse-racing'] ] },
  { label: 'Motoring', slug: 'motoring', children: [
    ['Reviews', 'reviews'], ['Launches', 'launches'], ['Industry News', 'industry-news'], ['Motorsport', 'motorsport'] ] },
];

/** Which content category feeds each weekday section page. */
export const SECTION_CATEGORY = {
  news: 'news', lge2026: 'politics', politics: 'politics', opinion: 'opinion', business: 'business',
  entertainment: 'entertainment', lifestyle: 'lifestyle', travel: 'discover', tech: 'tech',
  sport: 'sport', motoring: 'motoring',
};

/* ------------------------------------------------------------------ */
/* Weekend navigation                                                  */
/* ------------------------------------------------------------------ */
export const WEEKEND_NAV = [
  { label: 'Discover', slug: 'discover', kicker: 'Road trips, wild places and South Africa at its best' },
  { label: 'News', slug: 'news', kicker: 'The stories that matter, explained at weekend pace' },
  { label: 'Lifestyle', slug: 'lifestyle', kicker: 'Slow mornings, good food and better company' },
  { label: 'Entertainment', slug: 'entertainment', kicker: 'What to watch, hear and talk about' },
  { label: 'Culture', slug: 'culture', kicker: 'Art, heritage and the people shaping it' },
  { label: 'Sport', slug: 'sport', kicker: 'Matchdays, weekend warriors and the outdoors' },
  { label: 'Events', slug: 'events', kicker: 'Where to be this weekend' },
  { label: 'Watch', slug: 'watch', kicker: 'IOL video from YouTube and TikTok' },
];

export const CATEGORY_LABEL = {
  news: 'News', politics: 'Politics', business: 'Business', sport: 'Sport', entertainment: 'Entertainment',
  lifestyle: 'Lifestyle', culture: 'Culture', events: 'Events', discover: 'Discover SA', tech: 'Tech',
  motoring: 'Motoring', opinion: 'Opinion',
};

/* ------------------------------------------------------------------ */
/* Stories                                                             */
/* ------------------------------------------------------------------ */
const S = (id, cat, img, title, dek, time, read = 4) => ({ id, cat, img, title, dek, time, read });

export const STORIES = [
  // Discover SA
  S('drakensberg-weekend', 'discover', 1018, 'Drakensberg weekend: the hikes, the views and where to slow down',
    'A slow-travel guide to the amphitheatre country, from first light on the escarpment to fireside evenings in the foothills.', '2 hours ago', 7),
  S('first-self-drive-safari', 'discover', 1074, 'Into the bush: what to expect on your first self-drive safari',
    'Gate times, game-viewing etiquette and the quiet patience that makes a sighting unforgettable.', '3 hours ago', 6),
  S('garden-route-slow', 'discover', 13, 'The Garden Route by road: a slow three-day itinerary',
    'Forest walks, lagoon towns and the coastal stops worth pulling over for.', '5 hours ago', 6),
  S('karoo-stargazing', 'discover', 46, 'Karoo nights: why the dark skies keep drawing stargazers',
    'Wide horizons, small towns and a sky that rewards anyone willing to switch off the headlights.', 'Yesterday', 5),
  S('wild-coast-trails', 'discover', 37, 'Wild Coast walking: secluded beaches and clifftop trails',
    'What to pack, how to plan and why this coastline asks you to take your time.', 'Yesterday', 6),
  S('mpumalanga-waterfalls', 'discover', 1039, 'Waterfalls of Mpumalanga: a road-tripper’s guide',
    'Misty viewpoints, short hikes and the best times of day to arrive.', '2 days ago', 5),

  // News
  S('road-trip-checklist', 'news', 1067, 'Heading out of town? A practical checklist before you hit the N1, N2 or N3',
    'Rest stops, route planning and the official channels worth checking before a long weekend drive.', '19:42', 4),
  S('how-councils-work', 'news', 61, 'Explainer: how ward councillors and municipal councils actually work',
    'Who does what in local government, and how residents can follow decisions that affect their streets.', '18:55', 5),
  S('weather-warning-levels', 'news', 38, 'Weekend weather: how to read SA Weather Service warning levels',
    'Colour codes, impact levels and where to find the official forecast for your area.', '18:20', 3),
  S('water-wise-homes', 'news', 16, 'Water-wise at home: simple habits households are adopting this summer',
    'Small changes in the kitchen, bathroom and garden that add up over a season.', '17:05', 4),
  S('park-volunteers', 'news', 28, 'Community heroes: the neighbourhood volunteers looking after local parks',
    'A look at how residents organise clean-ups, plantings and weekend watch groups.', '15:30', 5),

  // Politics
  S('council-first-100-days', 'politics', 1081, 'What happens in a newly elected council’s first 100 days?',
    'From swearing-in to the first budget conversations: a plain-language guide to the early weeks.', '18:10', 5),
  S('coalition-agreements', 'politics', 43, 'How coalition agreements are negotiated in South African municipalities',
    'An explainer on the process, the paperwork and why the details matter to residents.', '16:40', 6),
  S('reading-a-manifesto', 'politics', 24, 'Reading a manifesto: five questions any voter can ask',
    'A simple framework for comparing promises, priorities and plans.', 'Yesterday', 4),
  S('how-a-bill-becomes-law', 'politics', 22, 'Inside Parliament: how a bill becomes law, step by step',
    'Committees, public participation and the stages every proposed law passes through.', '2 days ago', 6),

  // Business
  S('switching-banks', 'business', 2, 'Five questions to ask before you switch banks',
    'Fees, features and the fine print worth reading before you move your salary.', '17:48', 4),
  S('weekend-market-makers', 'business', 42, 'Side hustle to storefront: the weekend markets where small makers start out',
    'How stallholders test ideas, find regulars and decide when it is time to grow.', '14:15', 5),
  S('understanding-payslip', 'business', 0, 'Understanding your payslip: a plain-language guide',
    'Gross, net and everything in between, explained line by line.', 'Yesterday', 4),
  S('whatsapp-small-business', 'business', 3, 'How small businesses are using WhatsApp to reach customers',
    'Catalogues, broadcast lists and the etiquette of selling in a chat window.', '2 days ago', 4),

  // Sport
  S('matchday-guide', 'sport', 18, 'Matchday guide: how to plan a great day out at the stadium',
    'Getting there, getting in and getting the most out of the afternoon.', '16:30', 4),
  S('trail-running-beginners', 'sport', 29, 'Trail running for beginners: routes and gear to get started',
    'Start small, stay safe and learn to love the climbs.', '13:20', 5),
  S('cycling-clubs', 'sport', 145, 'Why weekend cycling clubs are finding new riders in our cities',
    'Group rides, café stops and the social side of two wheels.', 'Yesterday', 5),
  S('parkrun-first-timer', 'sport', 17, 'Parkrun etiquette: a first-timer’s guide to Saturday mornings',
    'Barcodes, volunteers and why nobody minds if you walk.', 'Yesterday', 3),
  S('sports-braai-watch-party', 'sport', 35, 'Watch party: how to host the perfect weekend sports braai',
    'Screens, seating and a fire timed to the final whistle.', '2 days ago', 4),

  // Entertainment
  S('streaming-saturday', 'entertainment', 158, 'Streaming this weekend: South African series worth your Saturday night',
    'A representative watchlist format for local drama, documentary and comedy picks.', '15:10', 4),
  S('amapiano-global', 'entertainment', 56, 'How amapiano found an audience far beyond South Africa',
    'Log drums, dance floors and the producers who carried a local sound around the world.', '12:45', 7),
  S('comedy-night-backstage', 'entertainment', 1082, 'Behind the scenes: what it takes to stage a live comedy night',
    'Line-ups, sound checks and the nerves before the first laugh.', 'Yesterday', 5),
  S('vinyl-revival', 'entertainment', 39, 'Vinyl revival: the record shops worth a weekend visit',
    'Crate-digging, listening booths and the joy of the B-side.', 'Yesterday', 4),
  S('book-club-picks', 'entertainment', 1073, 'Book club picks: South African novels for a long weekend',
    'A representative reading-list format for local fiction and memoir.', '2 days ago', 4),

  // Lifestyle
  S('slow-sunday-lunch', 'lifestyle', 1080, 'Slow Sunday: how to build the perfect long lunch',
    'Seasonal produce, a generous table and nowhere else to be.', '14:40', 5),
  S('summer-wardrobe', 'lifestyle', 21, 'Summer wardrobe: five pieces that work from beach to braai',
    'Easy layers and the accessories that carry an outfit from morning to evening.', '11:30', 4),
  S('joburg-coffee-roasters', 'lifestyle', 1060, 'The roasters changing how Joburg drinks its morning cup',
    'Small batches, single origins and the baristas behind the counter.', 'Yesterday', 5),
  S('wellness-reset', 'lifestyle', 65, 'Wellness weekend: easy rituals to reset before Monday',
    'Sleep, sunlight and the small routines that make the week feel lighter.', 'Yesterday', 4),
  S('small-space-living', 'lifestyle', 76, 'Home edit: small-space ideas for city apartments',
    'Storage, light and furniture that works twice as hard.', '2 days ago', 4),
  S('wine-regions-guide', 'lifestyle', 75, 'A beginner’s guide to South Africa’s wine regions',
    'From cool-climate coastal vineyards to inland valleys: what to taste and where.', '2 days ago', 6),

  // Culture
  S('gallery-hopping', 'culture', 78, 'Gallery hopping: how to spend a Saturday in a city art district',
    'Openings, studios and the coffee stops in between.', '13:55', 5),
  S('folklore-storytellers', 'culture', 104, 'The storytellers keeping folklore alive for new generations',
    'Oral traditions, family memory and the craft of telling a tale well.', 'Yesterday', 6),
  S('architecture-walk', 'culture', 57, 'Architecture walk: reading the history in your city’s buildings',
    'Facades, foundations and the stories hidden in plain sight.', 'Yesterday', 5),
  S('community-theatre', 'culture', 1043, 'Why community theatre still matters',
    'Small stages, big ideas and the volunteers who keep the lights on.', '2 days ago', 5),
  S('heritage-recipes', 'culture', 30, 'Heritage recipes: the family dishes worth writing down',
    'Why a handwritten recipe card can be as precious as a photograph.', '2 days ago', 4),

  // Tech
  S('sim-swap-guide', 'tech', 1, 'Protecting your phone number from SIM-swap fraud: a practical guide',
    'The settings, habits and warning signs every mobile user should know.', '12:20', 4),
  S('esports-audiences', 'tech', 26, 'Esports in South Africa: how local teams are building audiences',
    'Streams, sponsors and the community nights that keep players connected.', 'Yesterday', 5),
  S('photo-backup', 'tech', 48, 'Back up your photos: a simple weekend tech tidy-up',
    'Cloud, local drives and a routine you will actually stick to.', '2 days ago', 3),

  // Motoring
  S('pre-holiday-car-check', 'motoring', 88, 'Road-trip ready: a pre-holiday car check you can do yourself',
    'Tyres, fluids and lights: the ten-minute routine before a long drive.', '11:05', 4),
  S('classic-car-clubs', 'motoring', 133, 'Classic car clubs and the joy of a Sunday drive',
    'Chrome, conversation and the people who keep old engines running.', 'Yesterday', 5),
  S('ev-buyer-questions', 'motoring', 111, 'Thinking about an electric car? The questions buyers are asking',
    'Range, charging and running costs, explained without the jargon.', '2 days ago', 5),

  // Opinion
  S('unhurried-saturday', 'opinion', 27, 'Column: In defence of the unhurried Saturday',
    'A representative opinion column on the lost art of doing very little.', '10:30', 4),
  S('local-news-weekend', 'opinion', 1047, 'Column: Why local news still matters at the weekend',
    'A representative opinion column on community, attention and slow reading.', 'Yesterday', 4),
];

export const byId = Object.fromEntries(STORIES.map((s) => [s.id, s]));
export const byCat = (cat) => STORIES.filter((s) => s.cat === cat);
export const pick = (...ids) => ids.map((id) => byId[id]).filter(Boolean);

/* ------------------------------------------------------------------ */
/* Events — representative listings, not real events                   */
/* ------------------------------------------------------------------ */
export const EVENTS = [
  { id: 'ev-makers-market', day: '05', month: 'Dec', weekday: 'Sat', title: 'Saturday makers’ market', city: 'Cape Town', type: 'Market', img: 42, story: 'weekend-market-makers' },
  { id: 'ev-sunset-jazz', day: '05', month: 'Dec', weekday: 'Sat', title: 'Sunset jazz on the lawns', city: 'Johannesburg', type: 'Music', img: 158, story: 'amapiano-global' },
  { id: 'ev-family-fun-run', day: '06', month: 'Dec', weekday: 'Sun', title: 'Family fun run and picnic', city: 'Durban', type: 'Sport', img: 17, story: 'parkrun-first-timer' },
  { id: 'ev-open-air-cinema', day: '05', month: 'Dec', weekday: 'Sat', title: 'Open-air cinema night', city: 'Pretoria', type: 'Film', img: 1043, story: 'streaming-saturday' },
  { id: 'ev-food-trucks', day: '04', month: 'Dec', weekday: 'Fri', title: 'Food truck Friday', city: 'Gqeberha', type: 'Food', img: 1080, story: 'slow-sunday-lunch' },
  { id: 'ev-gallery-late', day: '04', month: 'Dec', weekday: 'Fri', title: 'Gallery late night', city: 'Cape Town', type: 'Art', img: 78, story: 'gallery-hopping' },
  { id: 'ev-trail-day', day: '06', month: 'Dec', weekday: 'Sun', title: 'Beginners’ trail day', city: 'Stellenbosch', type: 'Outdoors', img: 29, story: 'trail-running-beginners' },
];

/* ------------------------------------------------------------------ */
/* Article body copy                                                   */
/* ------------------------------------------------------------------ */
const CAT_COPY = {
  discover: [
    'The best weekends away rarely start with a rigid plan. They start with a direction, a full tank and enough time to stop when the light changes or a farm stall sign catches your eye.',
    'Plan around daylight rather than distance. Arriving before dark, checking access roads and booking ahead in peak season all make the difference between a rushed trip and a restorative one.',
  ],
  news: [
    'Public information is most useful when it is easy to find. Official government, municipal and agency channels remain the most reliable place to confirm details that affect your plans.',
    'A little preparation goes a long way. Save the relevant numbers, check official updates before you leave and share your plans with someone at home.',
  ],
  politics: [
    'Local government touches daily life more directly than any other sphere: refuse removal, water, roads, parks and libraries are all shaped by decisions taken in council chambers.',
    'Council agendas, minutes and budgets are public documents. Knowing where to find them is the first step towards holding representatives to account.',
  ],
  business: [
    'Good financial decisions usually come down to asking the right questions before signing anything, and taking the time to compare like with like.',
    'Small businesses are often built one weekend at a time, testing ideas with real customers long before a storefront or a website exists.',
  ],
  sport: [
    'Weekend sport is as much about community as competition. The routines, the rituals and the people you meet along the way are what keep participants coming back.',
    'Start at a level that feels comfortable, build gradually and remember that consistency matters more than intensity.',
  ],
  entertainment: [
    'South African creators continue to find new ways to reach audiences, whether through streaming platforms, live stages or independent releases.',
    'A good weekend line-up mixes the familiar with something new. Leave room for a recommendation from a friend or a discovery that surprises you.',
  ],
  lifestyle: [
    'The weekend is a chance to reset the pace. Small rituals, a well-planned meal or an hour outdoors can change how the whole week feels.',
    'None of this needs to be elaborate. The most memorable weekends are often the simplest ones, shared with people you care about.',
  ],
  culture: [
    'Culture lives in galleries and theatres, but also in kitchens, neighbourhoods and the stories families pass between generations.',
    'Supporting local artists, makers and storytellers keeps that culture visible, and the weekend is the perfect time to go looking for it.',
  ],
  events: [
    'Weekend events are best enjoyed with a little planning: check opening times, transport options and whether tickets need to be booked in advance.',
    'Smaller community events often offer the most memorable experiences, and they rely on people turning up.',
  ],
  tech: [
    'Most digital security comes down to habits rather than hardware: strong passwords, updated software and a healthy suspicion of unexpected messages.',
    'Set aside half an hour this weekend for a digital tidy-up. Your future self will thank you.',
  ],
  motoring: [
    'A short, regular check of your vehicle is one of the simplest ways to make a road trip safer and more relaxed.',
    'Whether you drive a classic or something brand new, understanding your car makes every journey more enjoyable.',
  ],
  opinion: [
    'Opinion columns invite argument, and that is the point. The weekend gives readers time to sit with an idea, disagree with it and talk it through.',
    'What follows is a representative column format, written to demonstrate how commentary will be presented in the Weekend experience.',
  ],
};

export function articleBody(story) {
  const [a, b] = CAT_COPY[story.cat] || CAT_COPY.news;
  return {
    paragraphs: [
      `${story.dek} This piece is representative prototype copy, written to show how long-form ${CATEGORY_LABEL[story.cat].toLowerCase()} stories will read in the IOL Weekend experience. It does not report real events, people or statistics.`,
      a,
      'In the finished product, this space will carry the reporter’s full story from the IOL content management system, including verified facts, attributed sources and supporting media.',
      b,
    ],
    takeaway: 'Prototype note: headlines, copy and images on this page are placeholders. Real IOL journalism, bylines and photography will be supplied by the existing publishing system.',
    closing: [
      'The Weekend experience is designed for slower, more immersive reading: larger photography, generous typography and related stories that keep readers moving through the edition rather than back to a list.',
      'Use the back button, the Escape key or your browser’s back navigation to return to exactly where you left off.',
    ],
  };
}
