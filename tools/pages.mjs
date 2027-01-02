// Text for the site's own pages and the update log. After editing, run:
//   node tools/build-pages.mjs

// Newest first. Add a line here whenever something players will notice goes live.
export const UPDATES = [
  ["2027-01-01", ["New weekly game night in <a href=\"/guides/emberglyph/\">Emberglyph</a>: <a href=\"/game-night/\">Lantern Night</a>, Saturdays at 5 PM Pacific. Light four lanterns together for an hour, earn gear and a lantern that stays with you, and face the Great Spill."]],
  ["2027-01-01", ["New game: <a href=\"/guides/duskmoss/\">Duskmoss</a>, a side-scrolling adventure. Carry the last lantern through the ruins, the lava forge and the crystal cave, with wall jumps, a dash and three bosses."]],
  ["2026-12-29", ["New <a href=\"/#daily\">daily challenge</a>: one short challenge a day, the same for everyone, with its own scoreboard, three goals and a streak to keep up.", "You can now <a href=\"/contact/\">send us a message</a> without an account.", "The home page has a \"Keep playing\" row with your latest games, and you get three suggestions for what to play next when you leave a game."]],
  ["2026-12-28", ["<a href=\"/guides/dead-acre/\">Dead Acre</a> has been rebuilt: a new look with moonlight and real flashlight shadows, trick cards, seven upgradable guns, nine kinds of husk, three bosses, rescues, saved runs and an ending at sunrise.", "Big update to <a href=\"/guides/meadow-forager/\">Meadow Forager</a>: saved runs, 14 blessings to choose from, a spin attack, combos, bushes and pots to smash, two new bosses and an ending. Text no longer overlaps or runs off the screen.", "New game: <a href=\"/guides/emberglyph/\">Emberglyph</a>, our first online game. Explore, fight, fish and race with other players in a world drawn entirely from text.", "Every game now has its own <a href=\"/guides/\">guide</a> with controls, strategy and tips.", "The leaderboard now ranks best scores in each game.", "Added <a href=\"/about/\">About</a>, <a href=\"/contact/\">Contact</a> and <a href=\"/terms/\">Terms</a> pages, and rewrote the <a href=\"/privacy/\">privacy policy</a>.", "Every game has a 🔗 button that copies a link to send to a friend.", "Removed the preview banner and sample figures."]],
  ["2026-12-21", ["New game: <a href=\"/guides/dead-acre/\">Dead Acre</a>, a top-down zombie shooter set on a farm at night."]],
  ["2026-12-20", ["Fixed a black screen that some players with ad blockers saw when starting a game.", "Games now show a clear message if a browser cannot run them."]],
  ["2026-12-19", ["New game: <a href=\"/guides/blob-haven/\">Blob Haven</a>, followed by an update with friendships, trade, elections, new landscapes and wild animals.", "New game: <a href=\"/guides/rewild/\">Rewild</a>, an idle game about restoring a valley.", "<a href=\"/guides/meadow-forager/\">Meadow Forager</a> gained a story, Pip's Shop, pets, goblins and bounties.", "<a href=\"/guides/reef-rescue/\">Reef Rescue</a> gained waves, power-ups and submarine upgrades.", "<a href=\"/guides/bee-line/\">Bee Line</a> gained hive banking, seasons and wasps.", "Games run more smoothly on phones, and the site can be installed as an app.", "Accounts are live, so progress can follow you between devices."]],
  ["2026-12-18", ["Verdant Arcade opened.", "New games: <a href=\"/guides/overgrowth/\">Overgrowth</a>, <a href=\"/guides/rootbound/\">Rootbound</a>, <a href=\"/guides/trail-rover/\">Trail Rover</a>, <a href=\"/guides/seed-drop/\">Seed Drop</a>, <a href=\"/guides/bee-line/\">Bee Line</a> and <a href=\"/guides/wildfire-watch/\">Wildfire Watch</a>.", "<a href=\"/guides/grove-guardians/\">Grove Guardians</a> was rebuilt with eight stages, a hero, spells and star upgrades.", "Added controller support, fullscreen, sound and music to every game."]]
];

// The public contact address. js/app.js also uses it for replies from the inbox.
const EMAIL = "verdantarcade@gmail.com";
const MAILTO = `<a href="mailto:${EMAIL}">${EMAIL}</a>`;
const ISSUES = "https://github.com/cadenblowers/verdant-arcade/issues";

export const PAGES = [
  {
    url: "/game-night/", title: "Lantern Night: weekly game night in Emberglyph | Verdant Arcade", desc: "A free weekly game night in Emberglyph, Saturdays at 5 PM Pacific. Light four lanterns with other players for an hour. No download or account.",
    head: `<meta property="og:image" content="https://verdantarcade.com/img/guides/emberglyph.jpg">\n<script type="module" src="/js/night.js"></script>\n`,
    body: ({ sections }) => `<article class="article"><h1>Lantern Night</h1>
<p class="lead">One hour a week when everyone plays <a href="/guides/emberglyph/">Emberglyph</a>, our free online world made of text, at the same time.</p>
<div class="callout"><b>Next one:</b> <span data-night="when">Saturday at 5 PM Pacific</span></div>
<div class="guide-cta"><a class="btn btn-primary" href="/#play-emberglyph" data-night="play">▶ Play Emberglyph</a> <a class="btn btn-ghost" href="/game-night/lantern-night.ics">Add to calendar</a></div>
${sections([
  ["What happens", "For an hour, everyone online works on the same thing: lighting four lanterns by the well in Lanternrest. Beating monsters, catching fish, riding laps and picking petals all add light, so you can help without fighting.", { ul: ["<b>Every lantern pays everyone who helped.</b> You get xp, gold and potions for each one, and the second and fourth add a piece of gear.", "<b>It is a busier hour than usual.</b> There is a quarter more xp, and the Ink Tide and the Spill come more often.", "<b>The Great Spill rises for the last ten minutes</b>, in Bell Meadow, close to the village. It is tougher than the usual one and leaves two rewards."] }],
  ["Do I need other people?", "No. The lanterns need less light when fewer people are helping, so one person can light all four. With friends it goes faster, because everyone who helps to beat a monster adds light for it. Tap another player in the game to invite them to your party."],
  ["Can I come late?", "Yes. Help a little and you are paid for every lantern, including the ones lit before you arrived. New characters can join in from the start: the monsters near the village are easy, and so is fishing."],
  ["Something to keep", "Your first Lantern Night earns a small lantern that floats beside your character for good. Each night after that adds one more, up to five."],
  ["When it is", "Saturdays at 5 PM Pacific time, every week. The time at the top of this page and on the game's first screen is shown in your own time zone. There is nothing to sign up for: open the game and you are in."]
])}</article>`
  },
  {
    url: "/about/", title: "About | Verdant Arcade", desc: "What Verdant Arcade is, how the games are made and how the site is paid for.",
    body: ({ count, sections }) => `<article class="article"><h1>About Verdant Arcade</h1>
<p class="lead">Verdant Arcade is a small, independent site with ${count} original browser games, most of them with a nature theme. You can play all of them free, on a phone, tablet or computer, without installing anything.</p>
${sections([
  ["What we care about", { ul: ["<b>Games with some depth.</b> We would rather keep improving one game than add ten thin ones. Most have upgrades, bosses, levels or a story to work through.", "<b>Playing your way.</b> Every game supports touch, keyboard and controller, and has a how-to-play screen.", "<b>No tricks.</b> There are no loot boxes, no paid advantages and no fake download buttons."] }],
  ["Do I need an account?", "No. You can play everything as a guest, and your progress stays in your browser. A free account is for players aged 13 and over. It saves your progress across devices and puts your best scores on the leaderboards."],
  ["How the site is paid for", "The site is free to play. We plan to pay for it with advertising, but no ads are running yet. We have promised to give 90% of the advertising revenue we receive to environmental charities, and use 10% for running costs. The <a href=\"/giving/\">giving page</a> explains how that works and where things stand."],
  ["Always changing", "Games are updated often. The <a href=\"/updates/\">updates page</a> lists what is new, and the <a href=\"/guides/\">guides</a> explain each game in detail. If you find a bug or have an idea, <a href=\"/contact/\">tell us</a>."]
])}</article>`
  },
  {
    url: "/giving/", title: "Giving | Verdant Arcade", desc: "Our promise to give 90% of advertising revenue to environmental charities, how we choose them and where things stand.",
    body: ({ charities, criteria, esc }) => `<article class="article"><h1>Giving</h1>
<p class="lead">We have promised to donate 90% of the advertising revenue the site receives to environmental charities. The other 10% goes on running costs such as the domain and hosting.</p>
<h2>Where things stand</h2>
<p>The site has not received any advertising revenue yet, so nothing has been donated yet. Once it does, this page will show what came in each month, what was given, and a receipt for each donation.</p>
<p>"Revenue the site receives" means the amount the ad network actually pays us, after it keeps its own share.</p>
<div class="callout"><b>Please play because you enjoy the games.</b> Donations do not depend on what any one player does. You never need to look at or click an ad to support a charity. If you want to help directly, give to the charity yourself, and all of it goes to them without passing through us.</div>
<h2>How we choose charities</h2>
<ul>${criteria.map(c => `<li>${esc(c)}</li>`).join("")}</ul>
<h2>Charities on our list</h2>
<p>We only list a charity after it has given us permission, and we will add more as they say yes. Being listed does not mean a charity endorses Verdant Arcade or has partnered with us, and we will remove any that would rather not be here. Ratings were checked in December 2026.</p>
<p>Each Donate button opens that charity's own site. Your gift goes straight to them, we never handle it, and we cannot see who gave or how much.</p>
<div class="controls">${charities.map(c => `<div class="panel charity"><div class="top"><div class="ico" style="background:${c.color}22">${c.icon}</div><div><h3>${esc(c.name)}</h3><div class="cause">${esc(c.cause)}</div></div></div>${c.logo ? `<img src="${c.logo}" alt="${esc(c.name)} logo" loading="lazy" style="display:block;width:100%;height:96px;object-fit:contain;background:#fff;border-radius:12px"><div class="cause">Logo used with permission</div>` : ""}<p class="note">${esc(c.what)}</p><div class="checks">${c.checks.map(([s, t]) => `<div class="${s}">${esc(t)}</div>`).join("")}</div><div style="display:flex;gap:8px;margin-top:auto"><a class="btn btn-primary btn-sm" style="flex:1;margin:0" href="${c.donate}" target="_blank" rel="noopener" aria-label="Donate to ${esc(c.name)} on their website">Donate ↗</a><a class="btn btn-ghost btn-sm" style="flex:1;margin:0" href="${c.url}" target="_blank" rel="noopener" aria-label="Visit the ${esc(c.name)} website">Website ↗</a></div></div>`).join("")}</div>
<h2>Why the environment?</h2>
<p>Computing uses a lot of electricity. According to the International Energy Agency, data centres used about 415 TWh in 2024, around 1.5% of all electricity used worldwide. In its base case, demand roughly doubles to about 945 TWh by 2030, with AI as the biggest driver.</p>
<p>That is still a small share of the world's electricity, and the IEA notes that AI could also help cut emissions elsewhere. We cannot make computing carbon-free, and we will not claim that this site, or anything you do on it, is carbon neutral. Playing games uses a little energy too. We simply think supporting clean energy, forests, wildlife and oceans is a good use of the money.</p>
<p class="sources">Source: IEA (2025), <a href="https://www.iea.org/reports/energy-and-ai" target="_blank" rel="noopener">Energy and AI</a>, CC BY 4.0.</p></article>`
  },
  {
    url: "/contact/", title: "Contact | Verdant Arcade", desc: "Send Verdant Arcade a message: report a bug, share an idea or tell us what you think of a game. No account needed.",
    body: ({ sections, games, live, esc }) => `<article class="article"><h1>Send us a message</h1>
<p class="lead">Found a bug, have an idea, or want to tell us what you liked or hated? We read every message, and you don't need an account. You can also email us at ${MAILTO}.</p>
<form class="panel msg-form" id="msgForm">
<div class="row2"><div><label class="lbl" for="mKind" style="margin-top:0">What is it about?</label><select class="field" id="mKind"><option value="feedback">What I think of a game</option><option value="bug">Something is broken</option><option value="idea">An idea</option><option value="question">A question</option><option value="other">Something else</option></select></div>
<div><label class="lbl" for="mGame" style="margin-top:0">Which game?</label><select class="field" id="mGame"><option value="">Not about one game</option>${live.map(id => `<option value="${id}">${esc(games[id].title)}</option>`).join("")}</select></div></div>
<label class="lbl" for="mBody">Your message</label><textarea class="field" id="mBody" maxlength="2000" required></textarea>
<label class="hp" aria-hidden="true">Leave this empty<input id="mSite" tabindex="-1" autocomplete="off"></label>
<label class="tick" id="mReplyRow" hidden><input type="checkbox" id="mReply"><span>I'd like a reply, sent to my account's email address</span></label>
<p class="note" id="mNote">Your message is private. Please don't include your full name, address, phone number or passwords.</p>
<div class="err" id="mErr" role="alert"></div>
<button class="btn btn-primary" type="submit">Send message</button>
<noscript><p class="note">Sending a message needs JavaScript switched on.</p></noscript>
</form>
${sections([
  ["Getting a reply", `To hear back, email us at ${MAILTO}, or use the form while signed in to a free account: sign in on your <a href="/#profile">profile</a>, come back here and tick the reply box. Without an account we still read what you send with the form, but have no way to answer it. If you are under 13, please ask a parent or guardian to email us for you.`],
  ["Account and privacy questions", { ul: ["<b>Forgot your password?</b> Choose Sign in, then Forgot password, and we will email you a reset link. Check your spam folder too.", "<b>Delete your account.</b> Open your <a href=\"/#profile\">profile</a> while signed in and choose Delete account. This erases your account, saved progress, daily scores and any messages you sent while signed in.", `<b>Something else about your data?</b> Email ${MAILTO}, from your account's email address if you have one.`] }],
  ["Before you write", `Many questions about how a game works are answered in its <a href="/guides/">guide</a>, and recent changes are on the <a href="/updates/">updates page</a>. If you use GitHub, you can also post on our <a href="${ISSUES}" target="_blank" rel="noopener">public feedback page ↗</a>.`]
])}</article>
<script src="/js/config.js?v=rc2"></script>
<script src="/js/contact.js?v=dc1"></script>`
  },
  {
    url: "/privacy/", title: "Privacy policy | Verdant Arcade", desc: "What information Verdant Arcade collects, how cookies and advertising work here, and the choices you have.",
    body: ({ sections }) => `<article class="article"><h1>Privacy policy</h1>
<p class="lead">Last updated January 1, 2027. This policy covers verdantarcade.com.</p>
${sections([
  ["What we collect", { ul: ["<b>Without an account:</b> your scores, settings and game saves are stored in your own browser. We do not receive them.", "<b>With an account:</b> your email address, nickname and password (stored in encrypted form by our account provider), your game progress, such as scores, play time and badges, and the fact that you are 13 or older. We ask for your month and year of birth to check this, but do not store them.", "<b>Daily challenge:</b> if you are signed in, your best score for each day is saved with your account.", "<b>Messages you send us:</b> we store what you write, the subject and game you choose, and the time. For bug reports we also store your browser and device type and screen size. If you are signed in, the message is linked to your account, and if you ask for a reply we store your email address with it. Messages are private and are deleted after a year at the latest.", "<b>Emails you send us:</b> we receive your email address and whatever you write, and use them only to answer you and deal with your request.", "<b>In Emberglyph, our online game:</b> your character's name and progress are saved on our server, whether or not you have an account. If another player reports your chat, your last few messages are saved with the report. We use your IP address to limit how many connections come from one place, but do not store it.", "<b>Error reports:</b> if a game breaks, your browser sends us the error message, the name of the game, your browser and device type, and your screen size. Your name, email and account are not included.", "<b>Visitor statistics:</b> our host, Cloudflare, provides general traffic figures, such as page views and countries."] }],
  ["Advertising and cookies", "We use Google AdSense for advertising.", { ul: ["Third-party vendors, including Google, use cookies to serve ads based on your earlier visits to this website or other websites.", "Google's use of advertising cookies lets it and its partners serve ads to you based on your visits to this site and other sites on the internet.", "You can opt out of personalised advertising in <a href=\"https://www.google.com/settings/ads\" target=\"_blank\" rel=\"noopener\">Google's Ads Settings</a>. You can also opt out of some other vendors' use of cookies for personalised advertising at <a href=\"https://www.aboutads.info/choices/\" target=\"_blank\" rel=\"noopener\">aboutads.info</a>."] }, "Google explains more in <a href=\"https://policies.google.com/technologies/partner-sites\" target=\"_blank\" rel=\"noopener\">How Google uses information from sites that use its services</a>. You can also block or delete cookies in your browser's settings. The games will still work, but clearing site data also erases guest progress."],
  ["Services we rely on", { ul: ["<b>Cloudflare</b> hosts the site, and its Turnstile check helps us tell people from robots when you sign up, sign in or reset a password.", "<b>Supabase</b> stores accounts, saved progress, daily challenge scores and messages sent to us.", "<b>Resend</b> sends password reset emails.", "<b>Google</b> provides advertising, fonts and our email inbox.", "<b>jsDelivr</b> delivers a code library used for sign-in.", "<b>Have I Been Pwned</b> tells us if a password you choose has appeared in a known data leak. Your browser sends it only the first five characters of a scrambled version of the password, never the password itself."] }, "Like any website, these services see your IP address when your browser connects to them. They use it under their own privacy policies."],
  ["What other players can see", "If you have an account, your nickname, best scores and daily challenge scores can appear on public leaderboards. In Emberglyph, other players can see your character's name and level, and anything you say in chat. Typing your own chat messages needs an account; guests can use ready-made phrases. Your email address is never shown. Pick a nickname that does not identify you."],
  ["Children", "Everyone can play as a guest. Accounts are only for people aged 13 and over, and we do not knowingly collect personal information from younger children. If you think a younger child has an account, please email " + MAILTO + " and we will delete it."],
  ["Your choices", "You can change your nickname at any time, or delete your account, saved progress, daily scores and the messages linked to it from your <a href=\"/#profile\">profile</a>. We keep account information until you delete it. Depending on where you live, you may also have the right to ask for a copy of your data or for it to be corrected. To ask, email " + MAILTO + ". We do not sell your account information."],
  ["Changes and questions", `If this policy changes, we will update this page and the date at the top. Questions about your privacy can go to ${MAILTO}.`]
])}</article>`
  },
  {
    url: "/terms/", title: "Terms of use | Verdant Arcade", desc: "The simple rules for using Verdant Arcade.",
    body: ({ sections }) => `<article class="article"><h1>Terms of use</h1>
<p class="lead">Last updated January 1, 2027. By using verdantarcade.com you agree to these terms.</p>
${sections([
  ["Playing the games", "The games are free for personal use. You may stream, record and share videos of them. Please do not copy the games to another website or sell them."],
  ["Accounts", "You must be 13 or older to make an account. Keep your password private, and use a nickname that is not offensive and does not pretend to be someone else. We may change a nickname or remove an account that breaks these rules."],
  ["Fair play", "Do not cheat on leaderboards, attack the site or interfere with other players. In games with chat, be kind, and do not share personal details such as your full name, address or phone number. Players can mute and report each other, and chat is switched off for a day after reports from several players. We may remove scores that look false."],
  ["No guarantees", "We work hard to keep the site running and your progress safe, but we provide it as it is. Games may change, and we cannot promise that the site will always be available or that saved progress will never be lost. As far as the law allows, we are not responsible for losses that come from using a free site."],
  ["Links and ads", "The site links to other websites and may show ads. We are not responsible for what is on other sites."],
  ["Changes and questions", "We may update these terms, and will change the date above when we do. Questions are welcome at " + MAILTO + " or through the <a href=\"/contact/\">contact page</a>."]
])}</article>`
  },
  {
    url: "/404.html", noindex: true, title: "Page not found | Verdant Arcade", desc: "That page does not exist.",
    body: () => `<article class="article"><h1>That page isn't here</h1><p class="lead">The link may be old, or there may be a typo in the address.</p><p><a class="btn btn-primary" href="/#games">Browse the games</a> <a class="btn btn-ghost" href="/guides/">Read the guides</a></p></article>`
  }
];
