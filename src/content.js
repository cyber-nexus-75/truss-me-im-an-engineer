/* Truss Me, I'm An Engineer — content.
 *
 * Every name, blurb and review in here is the fan-service layer. The engine
 * (src/engine.js) knows nothing about bridges being funny; it only knows costs,
 * rates and weights. Keep it that way: balance lives in the engine, lore lives
 * here.
 *
 * Grounding, so the jokes land and nothing is invented:
 *   - Real Civil Engineer = Matt, UK civil engineer, channel started June 2020.
 *   - Real slogan on the merch: "Truss Me, I'm An Engineer". Bio: "I am a child
 *     stuck in an Engineer's body...". Sign-off: "Peace, Love and Bridges".
 *     Exclamation: "BOOSH".
 *   - Paddy: black Labrador, billed as "RCE's new apprentice", has his own
 *     channel (@PaddyTheApprentice), interrupts recordings, likes giant sticks.
 *   - Civil Draft: his own trading card game, 3 Objectives to win, card types
 *     Engineer / Objective / Location / Item / Material / Architect, rare
 *     "Blueprint" cards, products called "Booshter Box" and "Booshter Pack".
 *     Real card names used here: Highway Interchange, Fish Arch Bridge,
 *     "076 — The Incident", "012 — Matt and Paddy", "016 — SIXTEEN",
 *     "The Second Strongest Shape". Editors: Bird, Schmichael, Cole, Scarecrow.
 *   - Series pillars: Poly Bridge 2/3, Cities: Skylines, Timberborn
 *     ("Timberborners"), Bridge Review, Civil Draft pack openings, and lately
 *     GTA 6 road inspections. 696969 is the sacred subscriber number.
 */
(function (global) {
  'use strict';

  var CONTENT = {
    title: 'Truss Me, I\u2019m An Engineer',
    subtitle: 'a channel sim for a child stuck in an engineer\u2019s body',

    /* ------------------------------------------------------------------ *
     * Formats: the videos that make views. Cost views, produce views/sec.
     * ------------------------------------------------------------------ */
    formats: [
      {
        id: 'phone',
        name: 'Phone on a Tripod',
        cost: 15,
        rate: 0.5,
        blurb: 'June 2020. No commute, so you film a bridge instead. That is the whole plan.',
      },
      {
        id: 'camera',
        name: 'Second-Hand Camera',
        cost: 400,
        rate: 4,
        blurb: 'Focused, mostly. You stop filming the ceiling halfway through a sentence.',
      },
      {
        id: 'ringlight',
        name: 'Ring Light & Green Screen',
        cost: 6000,
        rate: 28,
        blurb: 'You are now legally a studio. The background is a bridge and it does not move.',
      },
      {
        id: 'edit',
        name: 'Editing Rig',
        cost: 9e4,
        rate: 190,
        blurb: 'Editor Bird cuts it. Editor Schmichael polishes it. Nobody sleeps.',
      },
      {
        id: 'drone',
        name: 'Drone B-Roll',
        cost: 1.5e6,
        rate: 1300,
        blurb: 'Slow orbit. Rising strings. A bridge, seen from above, being a bridge.',
      },
      {
        id: 'polybridge',
        name: 'Poly Bridge 3 Series',
        cost: 2e7,
        rate: 9000,
        blurb: 'Two triangles and a prayer. It becomes the spine of the channel.',
      },
      {
        id: 'timberborners',
        name: 'Timberborners, Season 16',
        cost: 3e8,
        rate: 6e4,
        blurb: 'Beavers, dams and a water model with opinions. Sixteen seasons deep.',
      },
      {
        id: 'gta',
        name: 'GTA 6 Road Inspections',
        cost: 8e9,
        rate: 4e5,
        blurb: 'You drive around a fictional city inspecting its junction design. It does numbers.',
      },
      {
        id: 'archive',
        name: 'The Stream Archive Channel',
        cost: 2e11,
        rate: 2.8e6,
        blurb: 'The uncut version, where you say the quiet part about the architect out loud.',
      },
    ],

    /* ------------------------------------------------------------------ *
     * Kit: paid in views. Bonuses of the same kind are ADDED, not multiplied,
     * so a "+40%" on the card is a "+40%" in the bank.
     * ------------------------------------------------------------------ */
    kit: [
      {
        id: 'arrow',
        name: 'Red Arrow on the Thumbnail',
        cost: 120,
        growth: 2.2,
        max: 5,
        mult: { click: 1.5 },
        blurb: 'Points at the thing you want people to look at. Works every single time.',
      },
      {
        id: 'boosh',
        name: 'BOOSH! Sticker',
        cost: 1200,
        growth: 2.6,
        max: 4,
        mult: { click: 1.5 },
        blurb: 'The channel\u2019s own exclamation mark, now available as a sticker.',
      },
      {
        id: 'thumbnail',
        name: 'The Thumbnail Face',
        cost: 300,
        growth: 2.4,
        max: 4,
        mult: { conv: 1.4 },
        blurb: 'Shock, delight, a bridge on fire. The face is doing 40% of the engineering.',
      },
      {
        id: 'clickbait',
        name: 'Title in All Caps',
        cost: 4000,
        growth: 2.8,
        max: 4,
        mult: { conv: 1.4 },
        blurb: '"I BUILT IT WORSE ON PURPOSE" \u2014 and you did, on camera, and it held.',
      },
      {
        id: 'tripod',
        name: 'Tripod That Doesn\u2019t Wobble',
        cost: 900,
        growth: 2.2,
        max: 5,
        mult: { views: 1.4 },
        blurb: 'A stable base. You have professional opinions about a stable base.',
      },
      {
        id: 'gimbal',
        name: 'Gimbal & Lav Mic',
        cost: 30000,
        growth: 2.4,
        max: 5,
        mult: { views: 1.4 },
        blurb: 'No wind noise on the viaduct. Just engineering, cleanly recorded.',
      },
      {
        id: 'merch',
        name: 'Merch: \u201CTruss Me, I\u2019m An Engineer\u201D',
        cost: 200000,
        growth: 3.0,
        max: 5,
        mult: { all: 1.15 },
        blurb: 'The mug, the shirt, the \u201CMerry Bridgemas\u201D sweater. Also an Architect\u2019s Tears mug.',
      },
      {
        id: 'segue',
        name: 'The Sponsor Segue',
        cost: 50000,
        growth: 2.2,
        max: 5,
        mult: { cash: 1.4 },
        blurb: 'You learn to say "and now, a word from BOOSH" without breaking eye contact.',
      },
    ],

    /* ------------------------------------------------------------------ *
     * Channel: upgrades paid in subscribers.
     * ------------------------------------------------------------------ */
    channel: [
      {
        id: 'algo',
        name: 'Algorithm Whisperer',
        cost: 25,
        growth: 1.9,
        max: 6,
        mult: { conv: 1.4 },
        blurb: 'You stop guessing. You are a slave to the algorithm and now a well-informed one.',
      },
      {
        id: 'collab',
        name: 'Collaboration',
        cost: 60,
        growth: 1.8,
        max: 6,
        mult: { views: 1.4 },
        blurb: 'Two creators, one straight line across the map, a suspicious number of detours.',
      },
      {
        id: 'paddyjob',
        name: 'Paddy the Apprentice',
        cost: 150,
        growth: 1,
        max: 1,
        effect: 'autoball',
        blurb: 'He has his own channel now. Regular pupdates. He throws the ball himself.',
      },
      {
        id: 'civildraft',
        name: 'Launch Civil Draft',
        cost: 400,
        growth: 2.0,
        max: 5,
        mult: { cash: 1.5 },
        blurb: 'Your own card game. Three Objectives to win, and a rare Blueprint card to chase.',
      },
      {
        id: 'discord',
        name: 'Discord Server',
        cost: 900,
        growth: 1.9,
        max: 5,
        mult: { conv: 1.4 },
        blurb: 'Fourteen channels, one called #bridge-slander, all of them extremely busy.',
      },
      {
        id: 'live',
        name: 'Twitch Channel',
        cost: 2500,
        growth: 1.8,
        max: 6,
        mult: { views: 1.4 },
        blurb: 'Unedited, unscripted, and you cannot cut out the bit where it sags.',
      },
      {
        id: 'sponsorempire',
        name: 'Sponsorship Department',
        cost: 8000,
        growth: 2.0,
        max: 5,
        mult: { cash: 1.5 },
        blurb: 'Other people read the segue now. You keep the integrity, they keep the script.',
      },
      {
        id: 'writers',
        name: 'Editors\u2019 Room',
        cost: 20000,
        growth: 2.1,
        max: 4,
        mult: { all: 1.2 },
        blurb: 'Bird, Schmichael, Cole and Scarecrow. Four people paid to find new ways to say "structurally questionable".',
      },
    ],

    /* ------------------------------------------------------------------ *
     * Sponsorship deals: paid in subscribers. Each pays cash per second as a
     * fraction of your subscriber count.
     * ------------------------------------------------------------------ */
    deals: [
      {
        id: 'mealkit',
        name: 'Meal Kit Sponsorship',
        cost: 40,
        growth: 1.7,
        rate: 0.02,
        blurb: 'Thirty seconds of a box of vegetables, cut out of a bridge video.',
      },
      {
        id: 'vpn',
        name: 'A VPN, Obviously',
        cost: 250,
        growth: 1.7,
        rate: 0.06,
        blurb: 'Every channel gets one. Yours gets one with a code that is just "RCE".',
      },
      {
        id: 'gamersupps',
        name: 'Gamer Supps (BOOSH)',
        cost: 1200,
        growth: 1.8,
        rate: 0.18,
        blurb: 'You drink it once on camera and never speak of the taste again.',
      },
      {
        id: 'mobilegame',
        name: 'Mobile Game Nobody Plays',
        cost: 6000,
        growth: 1.9,
        rate: 0.5,
        blurb: 'They send a brief. You read the brief. You build a bridge instead.',
      },
      {
        id: 'steelsupplier',
        name: 'Steel Supplier',
        cost: 40000,
        growth: 2.0,
        rate: 1.6,
        blurb: 'Finally, a sponsor whose product is actually in the video.',
      },
    ],

    /* ------------------------------------------------------------------ *
     * Bridges. One job each, paid in cash. You choose the budget and the
     * material split; the engine does the load test; the review is the reward.
     *
     * weights: what the site actually wants. forecast: how much the traffic
     * kicks past the brief (so a perfect mix at 100% budget grades B, and you
     * have to decide whether an A is worth the money).
     * ------------------------------------------------------------------ */
    bridges: [
      {
        id: 'paddyspan',
        name: 'Paddy\u2019s First Footbridge',
        cost: 375,
        forecast: 1.05,
        span: '9 m over a brook',
        weights: { steel: 0.5, concrete: 0.3, cable: 0.2 },
        survey: 'A garden brook. The apprentice needs to get to the other side of it.',
        reviews: {
          A: 'Nine metres of deck, deflection of nothing, and the client \u2014 a black Labrador \u2014 crossed it four times before I finished the sentence. Ten out of ten. Genuinely one of the best small spans I have reviewed.',
          B: 'It works. It is not elegant. There is a plate on it where a plate did not need to be, and I am going to think about that plate all week.',
          C: 'It held. That is the whole review. It held, and I would not send a lorry over it, and there is no lorry for six miles.',
          F: 'The dog went over the side. Not through the deck \u2014 over the side, because there is no railing, because I did not budget for a railing. Structurally: fine. Professionally: I have questions about me.',
        },
      },
      {
        id: 'village',
        name: 'Village River Crossing',
        cost: 1.5e4,
        forecast: 1.1,
        span: '24 m over the river',
        weights: { steel: 0.4, concrete: 0.45, cable: 0.15 },
        survey: 'Stone banks, soft bed, a parish council with opinions and a rota.',
        reviews: {
          A: 'Three arches, four piers, and not one of them is doing a job the others could do. The parish council clapped. I have never been clapped at by a parish council.',
          B: 'Nice line. Slightly heavy in the middle. It will outlive all of us, and one day somebody will widen it badly and blame my drawings.',
          C: 'Concrete, mostly, and where it is not concrete it is a conversation. The flood water will have a say.',
          F: 'It is in the river. Not over it \u2014 in it. I have decided to call this an aqueduct and move on with my life.',
        },
      },
      {
        id: 'aqueduct',
        name: 'Canal Aqueduct',
        cost: 3e5,
        forecast: 1.12,
        span: '60 m over a valley',
        weights: { steel: 0.2, concrete: 0.65, cable: 0.15 },
        survey: 'A canal has to go over a river. Water does not negotiate.',
        reviews: {
          A: 'A trough of water, in the air, doing what water does, over a river doing what rivers do. Two hundred years of this trick and it still looks like cheating.',
          B: 'Solid. Dry. Boring in the way that infrastructure is supposed to be boring. I mean that as the highest compliment I have.',
          C: 'It leaks. Not much. But a canal that leaks a bit is a canal with a project manager.',
          F: 'The aqueduct is now also the river. Congratulations to everybody involved, which is me.',
        },
      },
      {
        id: 'motorway',
        name: 'Highway Interchange',
        cost: 1.8e7,
        forecast: 1.15,
        span: 'Four slip roads, one nightmare',
        weights: { steel: 0.5, concrete: 0.4, cable: 0.1 },
        survey: 'Nobody is allowed to stop. That is the entire design brief, in full.',
        reviews: {
          A: 'Curvature, superelevation, sight lines. Every lorry takes it at speed and every driver thinks it was always there. That is what a good interchange is: invisible.',
          B: 'It works. The signs are wrong. Signs are always wrong. I have started keeping a tally.',
          C: 'The merge is doing something brave. There will be a video about this merge in six months, and it will not be my video.',
          F: 'I have created a roundabout. I did not mean to create a roundabout. Everyone is on it and nobody is leaving. BOOSH.',
        },
      },
      {
        id: 'viaduct',
        name: 'Seaside Viaduct',
        cost: 1.2e9,
        forecast: 1.2,
        span: '400 m of salt and wind',
        weights: { steel: 0.35, concrete: 0.45, cable: 0.2 },
        survey: 'Sea air eats steel. Everything here has to survive being wet forever.',
        reviews: {
          A: 'Forty piers, one line, an horizon behind it. Salt, wind, tide, and it does not care. This is the one I would put on the channel banner.',
          B: 'It stands. The expansion joints are doing overtime, and in twenty years someone will love it enough to fix them.',
          C: 'The corrosion allowance is a prayer with a number attached. It will hold. It will need painting. Forever.',
          F: 'Half of it is in the sea. The other half is also in the sea, which is the problem.',
        },
      },
      {
        id: 'arch',
        name: 'Fish Arch Bridge',
        cost: 4e10,
        forecast: 1.15,
        span: '180 m clear',
        weights: { steel: 0.4, concrete: 0.25, cable: 0.35 },
        survey: 'No piers allowed. Shipping lane on one side, protected mudflat on the other.',
        reviews: {
          A: 'The arch pushes out, the tie pulls in, the deck hangs off both. The whole thing is a held breath. Textbook, and I said BOOSH out loud in an empty car park.',
          B: 'The arch is right. The hangers are a bit chatty. It will ring in the wind and somebody will complain about the noise and I will not blame them.',
          C: 'It is a tied arch in the way that a shed is a house. The tie is doing the work, the arch is doing the look.',
          F: 'The tie snapped. The arch is now two arches. The estuary is now slightly more estuary.',
        },
      },
      {
        id: 'cablestayed',
        name: 'Mountain Cable-Stayed',
        cost: 2e11,
        forecast: 1.25,
        span: '320 m over a gorge',
        weights: { steel: 0.3, concrete: 0.3, cable: 0.4 },
        survey: 'Rock both sides, nothing underneath, wind that changes its mind hourly.',
        reviews: {
          A: 'A fan of cables off a single tower, load going down and out in perfect lines. The mountains did the hard part and we had the decency to be quiet about the rest.',
          B: 'Good tower. Good fan. One cable is not tensioned like its brothers and I can hear it from the car park.',
          C: 'The tower is leaning into the job, which is either clever or a warning. It held, so: clever.',
          F: 'The cables are slack. All of them. It is a very expensive hammock across a gorge.',
        },
      },
      {
        id: 'unit',
        name: 'The Two Kilometre Span',
        cost: 1.5e12,
        forecast: 1.2,
        span: '2 km main span',
        weights: { steel: 0.25, concrete: 0.15, cable: 0.6 },
        survey: 'The sort of span that requires a national conversation about money.',
        reviews: {
          A: 'Two kilometres between towers. The cables are the size of my leg. When the wind hits it the whole deck moves, on purpose, by design, and that is the most terrifying correct thing in engineering.',
          B: 'It stands up, it is enormous, and the toll booth is a shed. Nationally significant, locally embarrassing.',
          C: 'It is a suspension bridge with commitment issues. Some of the cables are a suggestion.',
          F: 'It is doing the wave. There are no lorries on it. There is nobody on it. There is, in fact, quite a lot of it at the bottom of the water.',
        },
      },
      {
        id: 'incident',
        name: 'The Incident',
        cost: 5e12,
        forecast: 1.3,
        span: 'A number of metres, allegedly',
        weights: { steel: 0.34, concrete: 0.33, cable: 0.33 },
        survey: 'There is a card in your own game called this. We do not talk about it.',
        reviews: {
          A: 'Balanced in every direction, which is the correct answer when a bridge has no opinion about what it wants to be. Nobody will ever talk about it. That is the point.',
          B: 'One percent off in two places. Both places are under the plaque. The plaque is staying.',
          C: 'It stands. It is not mentioned. The two facts are now permanent.',
          F: 'We do not talk about The Incident. We are, however, currently looking at it.',
        },
      },
      {
        id: 'comments',
        name: 'The One From The Comments',
        cost: 2e13,
        forecast: 1.35,
        span: 'Whatever they asked for',
        weights: { steel: 0.3, concrete: 0.3, cable: 0.4 },
        survey: 'Four thousand people suggested a design. Two of them were structural engineers.',
        reviews: {
          A: 'Somebody in the comments, four years ago, said the cable anchorage would fail in torsion. They were right, so we fixed it, and now the bridge is named after them. That is the channel. Peace, love and bridges.',
          B: 'The community design held. The community is insufferable about it, and honestly, fair enough.',
          C: 'It stands. It has a bench on it. The bench is not anchored. The bench is the story.',
          F: 'The comments built a bridge. The comments must now review the bridge. The comments have gone quiet, which is a first.',
        },
      },
    ],

    /* Grades -> permanent bonus to everything, and what the video does. */
    grades: [
      { id: 'A+', min: 1.25, bonus: 0.15, note: 'structurally sound and genuinely beautiful' },
      { id: 'A', min: 1.0, bonus: 0.1, note: 'it holds, comfortably' },
      { id: 'B', min: 0.85, bonus: 0.06, note: 'it holds, with a note on the file' },
      { id: 'C', min: 0.7, bonus: 0.03, note: 'it holds. that is all it does' },
      { id: 'D', min: 0.5, bonus: 0.01, note: 'it sags and everybody can see it sag' },
      { id: 'F', min: 0, bonus: 0, note: 'it does not hold' },
    ],

    /* Milestones: subscriber counts that unlock lore, once per save. */
    milestones: [
      { subs: 10, name: 'Your mum subscribes twice', text: 'She made a second account. She has commented on both.' },
      { subs: 100, name: 'First sponsorship offer', text: 'It is a VPN. It is always a VPN. You say yes immediately.' },
      { subs: 1000, name: 'The comments find the truss', text: 'Somebody has drawn a red circle around your worst detail. It has 4,000 likes.' },
      { subs: 10000, name: 'Poly Bridge becomes a series', text: 'Three triangles and a prayer. The channel has a spine now.' },
      { subs: 50000, name: 'Bridge Review is born', text: 'You review a bridge that already exists. Nobody has done this before. Everybody watches it.' },
      { subs: 100000, name: 'Silver play button', text: 'You film the unboxing. Paddy is in shot. Paddy gets more comments than the plaque.' },
      { subs: 696969, name: '696969 sub special', text: 'The sacred number. Nobody has ever explained it and nobody ever will.' },
      { subs: 1000000, name: 'Gold play button', text: 'One million people who want to know how things hold up. You are still, technically, a real civil engineer.' },
      { subs: 2900000, name: 'Where the channel actually is', text: 'About where the real one sits, and climbing. Now go past it.' },
      { subs: 5000000, name: 'Civil Draft sells out', text: 'Booshter Boxes, gone in a weekend. Somebody pulls a Blueprint card and screams.' },
      { subs: 20000000, name: 'The channel is infrastructure', text: 'People send you photos of bridges they drive over, asking if they should be worried. Usually: no.' },
    ],

    /* Paddy. Not a mechanic so much as a colleague with his own channel. */
    paddy: {
      name: 'Paddy',
      lines: [
        'Paddy has brought you a stick. It is the size of a small tree. He is very proud.',
        'Paddy has walked through the shot. It is now the best part of the video.',
        'Paddy has sat on the render queue. The render queue has stopped. He looks pleased.',
        'Paddy has reviewed your foundation and found it delicious.',
        'Paddy slept through the collapse. Paddy sleeps through everything.',
        'Paddy wants to know why the deck is not wide enough to run on.',
        'Paddy has eaten the storyboard. The storyboard was mostly arrows anyway.',
        'Paddy has opinions about the cable anchorage. He has expressed them by barking at it.',
        'Paddy has found a ball under the sofa. Ball is now the project.',
        'Paddy has signed the drawing. It is a paw print. It is countersigned.',
        'Paddy is in the thumbnail again. Views are up. Nobody knows why.',
        'Paddy filed a pupdate. It was mostly a stick. It performed better than your last upload.',
        'Paddy does not care about your deadline. Paddy is right not to care.',
      ],
      ballLines: [
        'You throw the ball. Paddy returns it. Ball: 1, Paddy: 1.',
        'The ball went under the desk. Paddy has recovered it from under the desk.',
        'Ball thrown. Two minutes of running. One very happy black Labrador.',
        'The ball came back wet. You do not ask about the route.',
      ],
      pats: [
        'You pat Paddy. Paddy leans into it. Morale up, views up.',
        'Paddy has accepted one (1) pat and would like it noted on the drawing.',
        'You pat the apprentice. He rolls over. The channel is briefly perfect.',
        'Paddy thumps his tail against the desk leg. It is keeping time with the intro.',
        'Paddy rests his chin on your arm. You are going to have to type around him now.',
        'Paddy has been patted. He has asked for a review of the pat. Nine out of ten.',
      ],
      found: [
        'Paddy has found a stick. It is a chonker log and he can barely carry it.',
        'Paddy has dug up an old survey drawing. Somebody\u2019s bridge, years ago.',
        'Paddy has found a tennis ball in a bag of cement. Somehow wearable.',
      ],
    },

    /* Pitches: the filming decision. Three offers, take one, wait for the next
     * batch. Small money, but it is the only choice in the game that is about
     * what to say rather than what to buy. */
    pitches: [
      { id: 'comments', kind: 'views', name: 'Answer the comments', blurb: 'Somebody has drawn a red circle around your worst detail. Address it.' },
      { id: 'dog', kind: 'subs', name: 'Put Paddy in the video', blurb: 'No script, no truss: the apprentice, a stick, and a puddle.' },
      { id: 'sponsor', kind: 'cash', name: 'Sponsor read, straight face', blurb: 'Thirty seconds of sincerity about a product you have never used.' },
      { id: 'carpark', kind: 'views', name: 'Bridge review: the car park one', blurb: 'You have photos, you have opinions, the parish council has a lawyer.' },
      { id: 'short', kind: 'views', name: 'A 40-second short about culverts', blurb: 'Nobody asked. Everybody watches. The algorithm demanded it.' },
      { id: 'live', kind: 'subs', name: 'Go live and build it badly', blurb: 'On purpose. The chat will not be able to tell the difference.' },
      { id: 'pupdate', kind: 'cash', name: 'Film a pupdate for Paddy', blurb: 'His audience pays better than yours and you both know it.' },
      { id: 'booshter', kind: 'cash', name: 'Open a Booshter Box on camera', blurb: 'You know exactly what is in it. You are still going to react.' },
      { id: 'myth', kind: 'subs', name: 'Myth: paint is structural', blurb: 'It is not. You will demonstrate this with a model and great delight.' },
      { id: 'beavers', kind: 'subs', name: 'Check on the beavers', blurb: 'Season sixteen of a colony that has learned absolutely nothing.' },
      { id: 'architect', kind: 'views', name: 'Respond to the architect', blurb: 'One comment, forty minutes of video, no regrets at all.' },
      { id: 'tidy', kind: 'cash', name: 'The unglamorous drainage video', blurb: 'Nobody clicks it. The people who click it never leave.' },
    ],

    ticker: [
      'COMMENT: "that bridge is going to fall down" \u2014 1.2k likes',
      'COMMENT: "truss me, I\u2019m an engineer" \u2014 every video, forever',
      'COMMENT: "the dog has better structural instincts than you"',
      'COMMENT: "please review the bridge in my town, it is held together by paint"',
      'COMMENT: "we need a video on the truss" (there are eleven videos on the truss)',
      'COMMENT: "why is the red arrow pointing at a lorry"',
      'COMMENT: "my dad is a civil engineer and he says you are wrong (he is wrong)"',
      'COMMENT: "BOOSH"',
      'COMMENT: "I drive over that bridge every day and now I am scared"',
      'A viewer asks the score. Somebody replies: sixteen.',
      'You have said "structurally questionable" four times in one paragraph.',
      'Somebody has edited your bridge into a nature documentary voiceover.',
      'A viewer from the town in the video has offered to buy you a coffee and show you the second bridge.',
      'The algorithm has decided today is a truss day. You do not argue with the algorithm.',
      'An architect has entered the chat. The chat is not pleased.',
      'Paddy\u2019s channel uploaded a pupdate. It is outperforming yours again.',
      'COMMENT: "my bridge got a B in your video and I have not recovered"',
      'COMMENT: "please do NOT review my local footbridge, my mum walks on it"',
      'COMMENT: "the way you say structurally questionable gives me a headache"',
      'COMMENT: "is the dog a civil engineer"',
      'COMMENT: "I have watched this bridge review four times and I still cannot do a truss"',
      'COMMENT: "16"',
      'A viewer has sent a photo of a bridge they are worried about. It is fine. It is always fine.',
      'You have been recognised in a car park next to a footbridge. You reviewed the footbridge.',
      'The comment section is arguing about culverts again.',
    ],

    /* Prestige. */
    prestige: {
      name: 'Start a New Season',
      requirement: 3e13,
      blurb:
        'Give the channel a year off, keep the reputation, and come back with better gear and a shorter memory of what the last season cost you. Like a beaver colony that has learned something.',
      gainLabel: 'Engineer\u2019s Licences',
      bonusPerLicence: 0.1,
      lines: [
        'Season one was a phone and a dog. Look at you now.',
        'New season, same borders, better beavers.',
        'You have signed off on more bridges than you have crossed.',
        'Everyone says the early videos were better. Everyone is wrong. Watch season two.',
      ],
    },

    /* What the audience says when one of those ideas goes out. */
    pitchReplies: {
      views: 'It does numbers, and the numbers are mostly from people who came for the arrow.',
      subs: 'Subscribers arrive in a lump. Somebody says "here for the dog, staying for the trusses".',
      cash: 'The sponsor is delighted. You feel approximately 4% less clean.',
    },

    /* One-liners the UI shows when something first happens. */
    hints: {
      click: 'Press Record to make views. Views become subscribers, subscribers become money, money becomes bridges.',
      firstFormat: 'Views buy formats. Formats make views while you are not looking. That is the whole trick.',
      firstSub: 'Subscribers will buy you better decisions. Spend them.',
      firstDeal: 'A sponsorship deal pays a slice of your subscriber count, every second.',
      firstBridge: 'You have money. Money is for bridges. Go and review something.',
      offline: 'Paddy kept filming while you were out. The footage is mostly floor, but it did fine.',
    },
  };

  global.RCE_CONTENT = CONTENT;
  if (typeof module !== 'undefined' && module.exports) module.exports = CONTENT;
})(typeof globalThis !== 'undefined' ? globalThis : this);
