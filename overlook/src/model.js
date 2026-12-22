/* The valley's facts, places and decisions. No drawing code in here: valley.js turns this into land and water,
   app.js turns it into words, and model.test.mjs checks that the water really reaches what rests on each fact. */
(function (root) {
  const people = {
    you: { n: 'You' }, priya: { n: 'Priya' }, marcus: { n: 'Marcus' }, ren: { n: 'Ren' },
    scout: { n: 'Scout', job: 'research' }, forge: { n: 'Forge', job: 'builds' }, quill: { n: 'Quill', job: 'copy' },
    ledger: { n: 'Ledger', job: 'finance' }, atlas: { n: 'Atlas', job: 'infrastructure' }, echo: { n: 'Echo', job: 'support' },
    sable: { n: 'Sable', job: 'security' }, tally: { n: 'Tally', job: 'analytics' }, relay: { n: 'Relay', job: 'customer comms' },
    harbor: { n: 'Harbor', job: 'testing' }
  };

  // Facts are springs. Everything downstream of one was built on it.
  const springs = {
    plan:   { at: [-52, -94], n: 'launch-plan', says: 'We launch on Oct 14', filed: 'scout', sure: 'ren', from: [['ren', 'We go Oct 14. The announcement goes out that morning.'], ['priya', 'Agreed. The QBR can preview it.']] },
    stripe: { at: [-98, -54], n: 'stripe-webhook-retry-policy', says: 'Stripe retries failed payments for {retry} days', filed: 'forge', sure: 'marcus', from: [['forge', 'Stripe’s docs: failed webhooks retry for up to three days.'], ['marcus', 'And we ignore repeats, right?'], ['forge', 'Yes. We check the event ID before writing anything.']] },
    price:  { at: [-108, 14], n: 'pricing-v3-tiers', says: 'Team tier: {tier}', filed: 'ledger', sure: null, from: [['ledger', 'Team at $24 keeps 91% of accounts whole.'], ['priya', 'Good. Hold the enterprise number until the QBR.']] },
    pii:    { at: [16, -98], n: 'pii-retention', says: 'Customer emails expire within 24 hours', filed: 'sable', sure: 'priya', from: [['priya', 'Anything holding customer emails gets a 24-hour limit. No exceptions without an admin.']] }
  };

  // What each agent is allowed to do without asking, and who said so.
  const may = {
    scout: ['Answer questions from facts on file', 'Priya'], forge: ['Change the webhook settings', 'Ren'], quill: ['Draft copy, never publish it', 'you'],
    ledger: ['Model prices, never set them', 'Priya'], echo: ['Answer Northwind’s tickets from confirmed facts', 'Marcus'], relay: ['Edit customer decks before they’re sent', 'Priya'],
    harbor: ['Add tests', 'Ren'], sable: ['Stop a copy that breaks a privacy rule', 'Priya']
  };

  // Overnight chatter: lights, never fires.
  const chatter = [
    ['forge', 'forge', 'Build at 71%.'], ['website', 'tally', 'Signups are holding at 1,284 an hour.'], ['halcyon', 'atlas', 'Copied 2.4M more rows. The checksums match.'],
    ['fleet', 'harbor', 'Ran the smoke tests again. All green.'], ['onboard', 'echo', 'SAML details sent. Waiting on their IT lead.'], ['qbr', 'relay', 'Added a slide: seat growth by team.'],
    ['launch', 'scout', 'A competitor changed their pricing page. I saved the before and after.'], ['pricing', 'ledger', 'Ran the model again with last quarter’s churn. Same answer.'],
    ['design', 'quill', 'B, warmer. Two adjectives cut.'], ['tickets', 'echo', 'Answered two more tickets from facts on file.'], ['forge', 'forge', 'Preview is up.'], ['fleet', 'tally', 'The ten of us have spent $31 of today’s $96.']
  ];

  // Places are conversations. `at` never changes, which is the point.
  const places = {
    launch:   { at: [-58, -28], n: 'launch-ops', ch: '#launch-ops', homes: 5 },
    website:  { at: [-8, -58], n: 'Website relaunch', ch: '#launch-ops', homes: 4 },
    forge:    { at: [-18, -14], n: 'Forge', ch: 'Direct message', homes: 2 },
    fleet:    { at: [-42, 14], n: 'agent-fleet', ch: '#agent-fleet', homes: 4 },
    qbr:      { at: [32, -34], n: 'Northwind QBR', ch: '#cust-northwind', homes: 4 },
    tickets:  { at: [38, -4], n: 'Northwind support', ch: '#cust-northwind', homes: 5 },
    onboard:  { at: [15, 12], n: 'Northwind onboarding', ch: '#cust-northwind', homes: 3 },
    halcyon:  { at: [36, -68], n: 'Halcyon migration', ch: '#cust-halcyon', homes: 3 },
    pricing:  { at: [-72, 36], n: 'Pricing v3', ch: '#launch-ops', homes: 3 },
    bramble:  { at: [18, 50], n: 'Bramble renewal', ch: '#cust-bramble', homes: 3 },
    design:   { at: [-90, -14], n: 'design-review', ch: '#design-review', homes: 2 },
    secure:   { at: [12, -76], n: 'Halcyon security review', ch: '#cust-halcyon', homes: 2 },
    expand:   { at: [38, 66], n: 'Bramble seats', ch: '#cust-bramble', homes: 2 }
  };

  // Water. `via` bends a stream; `arm` marks the two courses of the pricing decision.
  const streams = [
    { id: 'plan-website', a: 'plan', b: 'website', via: [[-40, -74], [-22, -70]] },
    { id: 'website-qbr', a: 'website', b: 'qbr', via: [[6, -48], [18, -46]] },
    { id: 'stripe-launch', a: 'stripe', b: 'launch', via: [[-86, -40], [-70, -40]] },
    { id: 'launch-forge', a: 'launch', b: 'forge', via: [[-46, -20], [-32, -22]] },
    { id: 'launch-fleet', a: 'launch', b: 'fleet', via: [[-62, -10], [-52, 0]] },
    { id: 'forge-qbr', a: 'forge', b: 'qbr', via: [[-2, -16], [12, -30]] },
    { id: 'forge-tickets', a: 'forge', b: 'tickets', via: [[0, -6], [18, -8]] },
    { id: 'fleet-tickets', a: 'fleet', b: 'tickets', via: [[-24, 16], [-4, 2]] },
    { id: 'price-pricing', a: 'price', b: 'pricing', via: [[-96, 26], [-84, 26]] },
    { id: 'arm-24', a: 'pricing', b: 'bramble', via: [[-52, 34], [-30, 34], [-8, 44]], arm: 'a' },
    { id: 'arm-29', a: 'pricing', b: 'bramble', via: [[-58, 54], [-34, 62], [-8, 60]], arm: 'b' },
    { id: 'pii-secure', a: 'pii', b: 'secure', via: [[13, -90], [11, -84]] },
    { id: 'pii-halcyon', a: 'pii', b: 'halcyon', via: [[22, -88], [32, -80]] },
    { id: 'qbr-sea', a: 'qbr', b: 'sea', via: [[46, -32], [62, -34]] },
    { id: 'tickets-sea', a: 'tickets', b: 'sea', via: [[50, 0], [68, 0]] },
    { id: 'halcyon-sea', a: 'halcyon', b: 'sea', via: [[48, -66], [66, -66]] },
    { id: 'bramble-sea', a: 'bramble', b: 'sea', via: [[34, 48], [64, 46]] }
  ];

  const m = (f, t, x, fact) => ({ f, t, x, fact });
  const talk = {
    launch: [
      m('forge', 'Tue', 'Filed a fact from this channel: Stripe retries failed webhooks for three days. Our handler is safe to retry.'),
      m('marcus', '2:45', 'Payments webhook: is that us or Stripe?'),
      m('scout', '2:46', 'Stripe. They [retry for {retry} days], so nothing is lost. I read what Forge filed on Tuesday, so I didn’t have to ask anyone.', 'stripe')
    ],
    website: [
      m('tally', '2:40', 'Preview traffic is up 38% since the soft launch.'),
      m('quill', '2:47', 'Hero copy, version three: “Ship it. We’ll handle the scale.” It’s timed for [the launch].', 'plan'),
      m('ren', '2:48', 'Engineering starts the moment you approve. Nothing else is waiting on you.')
    ],
    forge: [
      m('forge', '2:36', 'Set the webhook [retry window to {hours} hours].', 'stripe'),
      m('forge', '2:38', 'Moving the edge cache takes a week. My notes say we can go live on Oct 21.'),
      m('forge', '2:44', 'The build is at 62%. I’ll leave the preview link here.')
    ],
    fleet: [
      m('harbor', '2:10', 'Nightly run: 212 of 214 tests green. Two flaky ones passed on a second try.'),
      m('harbor', '2:11', 'Added a test that pins the [retry window at {retry} days].', 'stripe'),
      m('atlas', '2:12', 'Replica lag is 40 ms. Nothing to report.')
    ],
    qbr: [
      m('relay', '2:31', 'Seats went from 212 to 248. Two support tickets hint at more.'),
      m('priya', '2:36', 'Lead with the growth. The outage is a slide, not the story.'),
      m('relay', '2:40', 'Slide 7: “[Failed payments recover within {retry} days].”', 'stripe')
    ],
    tickets: [
      m('echo', '2:20', 'Told Northwind on #4471 and #4475 that [a failed payment is retried for three days], so nothing is lost.', 'stripe'),
      m('relay', '2:22', 'Their renewal is in Q1. The QBR and onboarding are next door.')
    ],
    onboard: [
      m('echo', '2:39', 'Started with four facts already on file. Nobody had to brief me.'),
      m('marcus', '2:44', 'Their IT lead wants SAML, not OIDC.'),
      m('echo', '2:44', 'Already on file. Priya confirmed it on Sept 3. Sending the SAML details now.')
    ],
    halcyon: [
      m('atlas', '2:50', 'Copying. Orders and invoices are across and the checksums match.'),
      m('sable', '2:52', 'I stopped the contacts copy. [Customer emails have to go within 24 hours], and this bucket keeps them forever. I need an admin to allow a 24-hour limit.', 'pii')
    ],
    pricing: [
      m('ledger', '2:21', '[The Team tier] at $24 keeps 91% of accounts whole. At $29 it keeps this month’s revenue whole.', 'price'),
      m('priya', '2:30', 'Good. Hold the enterprise number until the QBR.')
    ],
    bramble: [
      m('relay', '2:20', 'The renewal is drafted: three years, 12% uplift, same service terms. It needs your signature before it leaves.'),
      m('ledger', '2:22', '[Margin at that uplift is 71%]. Our floor is 65%.', 'price')
    ],
    design: [
      m('quill', '1:58', 'Three hero options are up. Ren’s pick is B.'),
      m('ren', '2:02', 'B, but warmer.')
    ],
    secure: [
      m('sable', '2:10', 'Their questionnaire has 26 questions. I’ve answered 22 from facts on file.'),
      m('sable', '2:49', 'Question 14 asks how long we keep customer emails. I can say [24 hours], once the migration stops breaking that rule.', 'pii')
    ],
    expand: [
      m('relay', '2:27', 'The order for 60 seats is ready. It goes in when the renewal is signed.')
    ]
  };

  /* How the org is laid out. A node has one main channel and the projects under it; Customers holds a node per customer.
     `main` is a place in the valley, or the node's own id when the channel has no place of its own. */
  const org = ['customers', 'product', 'platform'];
  const nodes = {
    customers: { n: 'Customers', nodes: ['northwind', 'halcyonco', 'brambleco'] },
    northwind: { n: 'Northwind', up: 'customers', main: 'northwind', kids: ['qbr', 'onboard', 'tickets'], about: ['248 seats', 'renews in Q1', 'Priya looks after them'], next: 'QBR on Thursday, Oct 8' },
    halcyonco: { n: 'Halcyon', up: 'customers', main: 'halcyonco', kids: ['halcyon', 'secure'], about: ['90 seats', 'moving off their old system', 'Marcus looks after them'], next: 'Cutover on Oct 15' },
    brambleco: { n: 'Bramble', up: 'customers', main: 'brambleco', kids: ['bramble', 'expand'], about: ['140 seats', 'wants 60 more', 'you look after them'], next: 'Contract ends Oct 31' },
    product: { n: 'Product launch', main: 'launch', kids: ['website', 'pricing', 'design'], about: ['launching {launch}', 'Ren runs it'] },
    platform: { n: 'Platform', main: 'fleet', kids: ['forge'], about: ['ten agents', 'Ren runs it'] }
  };

  // Each project in a few words. `after` replaces `state` once the named decision is made.
  const projects = {
    qbr: { n: 'QBR', state: 'Deck drafted, 11 slides', due: 'Thursday, Oct 8' },
    onboard: { n: 'SAML sign-in', state: 'Waiting on their IT lead', due: 'Oct 12' },
    tickets: { n: 'Support', state: 'All three tickets answered', due: '' },
    halcyon: { n: 'Data migration', state: 'Stopped at the contacts table', after: ['ttl', 'Copying contacts'], due: 'Cutover Oct 15' },
    secure: { n: 'Security review', state: '22 of 26 questions answered', due: 'Auditor starts Oct 12' },
    bramble: { n: 'Renewal', state: 'Drafted, not signed', after: ['sign', 'Signed and sent'], due: 'Oct 31' },
    expand: { n: '60 more seats', state: 'Can’t start until the renewal is signed', after: ['sign', 'Ready to order'], due: '' },
    website: { n: 'Website relaunch', state: 'Copy needs approval', after: ['copy', 'Copy approved'], due: '{launch}' },
    pricing: { n: 'Pricing v3', state: 'Two prices worked out', after: ['price', 'Team tier set at {tier}'], due: '' },
    design: { n: 'Design review', state: 'Option B picked, making it warmer', due: '' },
    forge: { n: 'The build', state: '62% built, no errors', due: '' },
    launch: { n: 'launch-ops', state: '', due: '' }, fleet: { n: 'agent-fleet', state: '', due: '' }
  };

  // Main channels that aren't places of their own.
  const mains = {
    northwind: [['priya', '1:50', 'The QBR is Thursday. Dana from their IT team will be in the room.'], ['relay', '2:05', 'Three things are moving for them: the review, SAML, and support. I’m keeping one page on all of it.'], ['marcus', '2:41', 'Dana asked if the new pricing touches them. I said we’d know by the review.']],
    halcyonco: [['marcus', '2:02', 'Cutover is booked for Oct 15. They close their books the next day, so it can’t slip.'], ['sable', '2:48', 'Their auditor starts on Oct 12 and will ask how long we keep customer emails.']],
    brambleco: [['relay', '2:03', 'They said yes to three years on Monday.'], ['priya', '2:26', 'They want 60 more seats the day it’s signed.']]
  };

  /* Smoke: what each open decision would change somewhere else. `cols` are the ways it can go, and each effect is
     one way. `told` marks an effect the decision already announces itself. */
  const smoke = {
    copy: { cols: ['Oct 14', 'Oct 21'], hits: [
      { p: 'qbr', by: 'relay', x: ['Slide 9 stays as it is', 'Slide 9 changes before Thursday'], told: 1 },
      { p: 'halcyon', by: 'atlas', x: ['Cutover lands in launch week', 'Cutover is done a week before launch'] },
      { p: 'expand', by: 'relay', x: ['New seats open on Oct 14', '60 new seats wait another week'] },
      { p: 'forge', by: 'forge', x: ['The edge cache has to start today', 'The edge cache fits easily'], told: 0 }] },
    ttl: { cols: ['If you allow it', 'If it waits'], hits: [
      { p: 'secure', by: 'sable', x: ['Their auditor sees a 24-hour limit', 'Their auditor finds emails with no expiry'] },
      { p: 'onboard', by: 'atlas', x: ['Atlas is free to set up SAML', 'Atlas can’t start their SAML setup'] }] },
    sign: { cols: ['If you sign', 'If it waits'], hits: [
      { p: 'expand', by: 'relay', x: ['60 more seats can be ordered', 'Seats stay on hold'] },
      { p: 'pricing', by: 'ledger', x: ['Bramble’s margin rides on the price: 71%, or 64% at $24', 'You can settle the price first'] }] },
    price: { cols: ['$24', '$29'], hits: [
      { p: 'bramble', by: 'ledger', x: ['Margin falls to 64%, under our floor', 'Margin stays at 71%'] },
      { p: 'qbr', by: 'relay', x: ['New slide: they pay 17% less', 'Nothing changes for them'] },
      { p: 'website', by: 'quill', x: ['The pricing page changes to $24', 'The pricing page stays as it is'] }] }
  };

  // Routine updates. The app folds these into one line, because nobody has to read them.
  const routine = {
    launch: [['scout', '1:15', 'Checked four competitor launch pages. Nothing new.'], ['scout', '2:05', 'Saved the press list to this channel.']],
    website: [['tally', '1:10', 'Signups are at 1,240 an hour.'], ['tally', '1:40', 'Signups are at 1,262 an hour.'], ['quill', '2:15', 'Cut the hero copy from 14 words to 7.'], ['tally', '2:20', 'Signups are at 1,284 an hour.']],
    forge: [['forge', '1:20', 'Build at 18%.'], ['forge', '1:45', 'Build at 31%.'], ['forge', '2:10', 'Build at 44%.'], ['forge', '2:30', 'Build at 55%.']],
    fleet: [['atlas', '12:40', 'Backups finished.'], ['tally', '1:00', 'The ten of us have spent $24 of today’s $96.'], ['harbor', '1:30', 'Started the nightly run.']],
    qbr: [['relay', '1:25', 'Pulled the seat numbers.'], ['relay', '1:50', 'Drafted slides 1 to 6.'], ['relay', '2:15', 'Drafted slides 7 to 11.']],
    tickets: [['echo', '1:05', 'Answered #4471.'], ['echo', '1:35', 'Answered #4475.'], ['echo', '2:00', 'Answered #4480.']],
    onboard: [['echo', '2:10', 'Created the workspace.'], ['echo', '2:25', 'Imported their 248 seats.']],
    halcyon: [['atlas', '1:30', 'Orders copied. 11.2M rows.'], ['atlas', '2:05', 'Invoices copied. 3.8M rows.'], ['atlas', '2:40', 'Started on contacts.']],
    pricing: [['ledger', '1:40', 'Loaded last quarter’s accounts.'], ['ledger', '2:00', 'Ran both prices against them.']],
    bramble: [['relay', '1:55', 'Pulled their current terms.']],
    design: [['quill', '1:30', 'Rendered the three options on a phone.']]
  };

  // What Today says once nothing needs you.
  const digest = [['tickets', 'Every Northwind ticket has an answer.'], ['website', 'Signups are steady at 1,284 an hour.'], ['forge', 'The build is past 62%, with no errors.']];

  // Questions an agent can answer from a fact on file.
  const answers = [
    { on: /stripe|retr(y|ies)|webhook|payment/i, by: 'scout', fact: 'stripe', x: 'Stripe [retries failed payments for {retry} days].' },
    { on: /launch|ship|go live|when|date/i, by: 'scout', fact: 'plan', x: '[{plan}].' },
    { on: /pric|tier|cost|\$/i, by: 'ledger', fact: 'price', x: 'The [Team tier] is {tier}.' },
    { on: /email|privacy|pii|expire|retention/i, by: 'sable', fact: 'pii', x: '[Customer emails expire within 24 hours].' }
  ];

  const decisions = {
    copy: { at: 'website', by: 'quill', ask: 'Approve the new hero copy?', why: '“Ship it. We’ll handle the scale.” It announces Oct 14, but Forge’s notes next door say Oct 21.',
      yes: 'Approve for Oct 14', no: 'Approve for Oct 21', undo: true, did: 'Approved the hero copy for Oct 14', didNo: 'Approved the hero copy and moved the launch to Oct 21' },
    ttl: { at: 'halcyon', by: 'sable', ask: 'Let contact emails wait here for 24 hours?', why: 'It costs nothing and fits the privacy rule. Without it the copy loses an hour.',
      yes: 'Allow it once', always: 'Always allow this', undo: true, did: 'Allowed a 24-hour limit on the contacts copy' },
    sign: { at: 'bramble', by: 'relay', ask: 'Sign the Bramble renewal?', why: 'Three years at a 12% uplift. Once it leaves, it’s binding.',
      yes: 'Sign it', undo: false, did: 'Signed the Bramble renewal' },
    margin: { at: 'bramble', by: 'ledger', ask: 'Accept a 64% margin on Bramble?', why: 'The $24 tier pulls it under the 65% floor. You saw this one coming before you chose.',
      yes: 'Accept it', undo: true, did: 'Accepted a 64% margin on Bramble' }
  };

  const recall = {
    fact: 'stripe', from: 3, to: 5,
    fixes: {
      launch:  { by: 'scout', what: 'Answer to Marcus', was: '“They retry for three days”', now: '“They retry for five days”' },
      forge:   { by: 'forge', what: 'Webhook settings', was: '72 hours', now: '120 hours' },
      fleet:   { by: 'harbor', what: 'Retry test', was: 'expects 3 days', now: 'expects 5 days' },
      qbr:     { by: 'relay', what: 'QBR, slide 7', was: '“within 3 days”', now: '“within 5 days”' },
      tickets: { by: 'echo', what: 'Two replies to Northwind', was: 'already sent', now: 'a correction, ready to send', sent: true }
    }
  };

  const seats = 248;
  const futures = {
    a: { price: 24, arm: 'arm-24', nums: [['Revenue', '−$' + (seats * 5).toLocaleString('en-US') + ' a month'], ['People leaving', '3 points fewer'], ['Fires it will light', '1']],
      marks: { website: 'Page changes to $24', forge: 'Preview built, not shipped', qbr: 'New slide: 17% less', tickets: '6 replies drafted, held', bramble: 'Margin 64%, under the floor' }, lights: 'margin' },
    b: { price: 29, arm: 'arm-29', nums: [['Revenue', 'No change'], ['People leaving', '3 points more'], ['Fires it will light', '0']],
      marks: { website: 'No change', fleet: '41 accounts at risk', qbr: 'No change', tickets: '6 replies drafted, held', bramble: 'Margin stays at 71%' } }
  };

  const day = { agents: 10, perHour: 12, hours: 8, needed: 7 };
  day.all = day.agents * day.perHour * day.hours;
  day.quiet = day.all - day.needed;

  /** Everything the water from `id` reaches, in the order it arrives, with the streams it takes. */
  function downstream(id) {
    const seen = new Map([[id, 0]]), via = [], q = [id];
    while (q.length) {
      const at = q.shift();
      for (const s of streams) if (s.a === at) {
        via.push({ id: s.id, step: seen.get(at) });
        if (s.b !== 'sea' && !seen.has(s.b)) { seen.set(s.b, seen.get(at) + 1); q.push(s.b); }
      }
    }
    seen.delete(id);
    return { places: [...seen.keys()], streams: via };
  }

  const M = { people, may, chatter, org, nodes, projects, mains, smoke, routine, digest, answers, springs, places, streams, talk, decisions, recall, futures, day, downstream };
  if (typeof module !== 'undefined' && module.exports) module.exports = M; else root.Overlook = M;
})(typeof window === 'undefined' ? globalThis : window);
