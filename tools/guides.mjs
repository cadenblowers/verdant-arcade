// The written guides, one per game. Every number here comes from the game's own
// code, so when you rebalance a game, update its guide too, then run:
//   node tools/build-pages.mjs
// search: what the game is in a few words (page title) and a summary of at most
// 160 characters. Search engines show both, so keep them true and plain.
// Section shape: [heading, block, block, ...] where a block is a paragraph
// string, { ul: [...] } or { table: [header row, ...rows] }.
export const GUIDES = {
  "meadow-forager": {
    search: ["free pixel-art adventure game", "Forage mushrooms, fight monsters and beat five bosses in a pixel-art adventure. Play free in your browser, with a guide to blessings and bosses."],
    best: "exploring, sword fights and unlocking things between runs", time: "10 to 30 minutes a run",
    intro: "Meadow Forager is a pixel-art adventure about carrying light into dark places. You are the last apprentice of the Mycel Circle, and every level hides a chest that stays locked until you have picked every glowing mushroom on the map. Your run is saved at the start of each level, so you can close the game and carry on later.",
    sections: [
      ["How a run is built", "A run is a chain of levels that gets longer and stranger the deeper you go. The number of mushrooms grows with the level, up to 22, and the scenery changes every three levels: Meadow, Autumn Woods, Snowfield, Sunbaked Desert and Misty Swamp.",
        { table: [["Level", "What to expect"], ["Ending in 3", "A dungeon, where skeletons start to appear"], ["Ending in 8", "The Crystal Caverns, full of bats"], ["5", "The King Slime, who splits off smaller slimes and leaps at you"], ["10", "The Bone King, in his crypt"], ["15", "A goblin camp run by the Goblin Warlord"], ["20", "Thornmother, whose vines strike where you stand"], ["25", "The Gloom, in the Hollow, where the story ends"]] },
        "After level 25 the path goes on forever, and the five bosses come back in the same order, one every five levels."],
      ["Blessings", "Clear a normal level and you choose one of three blessings that last for the rest of the run. Many can be picked more than once to make them stronger.",
        { table: [["Blessing", "What it does"], ["Ember Edge", "Sword hits set monsters on fire"], ["Sunlit Blade", "At full hearts, every swing throws a blade of light"], ["Thorn Dash", "Dashing through monsters hurts them"], ["Bloodroot", "Defeating enough monsters restores a heart"], ["Phoenix Cap", "Gets you back up once when you fall"]] },
        "There are 14 in all. Bosses give a sword upgrade instead."],
      ["Beating the bosses", "Every boss gets faster below half health.",
        { ul: ["King Slime: when it squashes down it is about to leap. Dash through the ring it makes on landing, then hit it while it rests.", "Thornmother: red circles on the ground show where vines will come up. Keep moving, and hit her when she surfaces.", "The Gloom: it cannot be hurt in the dark. Swing at three lanterns to light them, then attack until it blows them out."] }],
      ["Spend your coins well", "Coins carry over between runs. Pip's Shop sells permanent upgrades and pets.",
        { ul: ["Mossy Boots (50 coins) add 10% walking speed, and the first level is one of the cheapest ways to feel stronger.", "The Heartroot Charm (80 coins) adds a heart to every future run.", "The Old Whetstone costs more (150 coins) but adds sword damage for good, which shortens every boss fight.", "Lumi the Firefly (130 coins) is the cheapest pet. Shelby the Turtle (260 coins) blocks one hit on every level."] }],
      ["Tips that make a difference",
        { ul: ["Hold the sword button, then let go, for a spin attack that hits all around you and does more damage.", "Cut down bushes and smash pots. Some hide coins or a heart.", "Defeat monsters within about three seconds of each other to build a combo that multiplies your score, up to three times.", "Beating a boss wakes a waystone, so you can start a later run from the level after it with some upgrades already chosen.", "Follow the arrow at the screen edge. It always points to the nearest mushroom.", "Each level offers a bounty, such as clearing it without being hit. The reward grows by 2 coins per level.", "Hunt for Whisperstones. There are 18, and each one adds a page to your journal.", "Each boss you beat also makes the next boss tougher, so learn to dodge as well as hit."] }]
    ]
  },
  "emberglyph": {
    search: ["free online RPG made of text", "A free multiplayer RPG drawn entirely in glowing text. Explore, fish and fight bosses with other players in your browser, with a guide and tips."],
    best: "exploring and fighting alongside other people", time: "as long as you like, your character is saved",
    intro: "Emberglyph is an online world where everything you see, from the grass to the bosses, is drawn with letters and symbols. Everyone plays in the same place at the same time, so the person fishing next to you is real.",
    sections: [
      ["Where to go, and when", "The village of Lanternrest is safe. Everything outside it gets harder the further you walk, and the jobs Maren gives you lead you through it in order.",
        { table: [["Place", "What lives there", "Levels"], ["Bell Meadow, south", "Inkblots", "1 to 3"], ["Rosebriar, west", "Bristlewolves", "3 to 5"], ["Hollow Wood, east over the bridge", "Lost Wisps, who attack from a distance", "5 to 7"], ["Cairnfield, north", "Cairn Guards", "7 to 10"], ["The King's Ring, far north", "Old Antler, the first boss", "12"], ["The Drowned Library, under the well", "Moths, quills and tomes, then the Unwriter", "12 to 18"]] },
        "The library opens once you have helped to beat Old Antler. The highest level is 25."],
      ["Things that happen to everyone", "Two events bring the whole world together. Everyone who helps is paid in full, so extra people never cost you anything.",
        { ul: ["<b>The Ink Tide</b> sends three waves of monsters at the village about every 12 minutes. Stop them before they put out the light at the well.", "<b>The Spill</b> is a giant inkblot that rises somewhere in the open about every 15 minutes and stays for 6. A purple dot marks it on your map. It splits into smaller blots twice, and when a red circle appears under it, step out before it lands. Helping to beat it always earns a Rare item or better."] }],
      ["Lantern Night, once a week", "On <a href=\"/game-night/\">Lantern Night</a>, Saturdays at 5 PM Pacific, everyone online spends an hour lighting four lanterns together. Almost anything you do adds light, each lantern pays everyone who helped, and the Great Spill rises for the last ten minutes. The game's first screen shows the next one in your own time zone."],
      ["Your four skills",
        { table: [["Skill", "Learned at", "What it does"], ["Slash", "Level 1", "Your basic attack. Costs nothing"], ["Ember bolt", "Level 1", "Nearly double damage from up to 11 metres away"], ["Mend", "Level 2", "Heals you and everyone near you by about a third"], ["Cleave", "Level 3", "Hits everything around you at once"]] }],
      ["When you do not feel like fighting", "Pell lends you a fishing rod, and there are eight kinds of fish to find. Any campfire turns fish into a meal that makes you stronger for a while, and a stew shares its bonus with everyone around the fire. Juno, south of the village, runs a horse race with a gold medal for laps under 28.5 seconds. There is also a long mystery to solve, about a name that someone scratched off the village stone."],
      ["Tips",
        { ul: ["Get on your horse for any long walk. It is almost twice as fast, and it costs nothing.", "Pull a fishing line only when the float goes right under. The small dips are nibbles.", "Mend heals other players too, so stand close to your friends when you use it.", "Tap another player to invite them to a party. Up to five people share job progress when they stay close.", "Visit every day. The gift by the well grows for seven days in a row, and every seventh day adds a Rare item.", "Sign in to Verdant Arcade before you start, and your character will follow you to your other devices."] }]
    ]
  },
  "duskmoss": {
    search: ["free action platformer", "Run, wall jump, dash and fight through ruins, a lava forge and a crystal cave. A free side-scroller for phone or computer, with boss tips."],
    best: "running, climbing and learning a boss's moves", time: "about 5 to 10 minutes a level, saved at every rune stone",
    intro: "Duskmoss is a side-scrolling action game with three large levels. You are a small figure in a red hood carrying the last lantern, and each level ends with a boss standing between you and the light.",
    sections: [
      ["The three levels", "You begin with a jump, a wall jump and a sword, and find two more abilities on the way. Finishing a level opens the next, and you can replay any level you have opened.",
        { table: [["Level", "What is new", "Boss", "Relics"], ["Overgrown Ruins", "Wall jumping, a locked gate, and the dash", "Thornmother", "41"], ["Lava Forge", "Steam vents, lava, hammer guards, and the double jump", "Kilnmaster", "31"], ["Crystal Cave", "Bouncy mushrooms, ledges that crumble, and diving bats", "Stone Guardian", "42"]] }],
      ["Moving well",
        { ul: ["<b>Wall jump:</b> jump at a wall and you cling to it. Jump again to spring across to the next one. In a narrow shaft, keep jumping from side to side to climb.", "<b>Bounce:</b> hold down and strike while in the air. Hitting an enemy or spikes throws you back up, and gives you your dash and double jump again.", "<b>Dash:</b> works once in the air, and comes back when you land, jump off a wall or bounce.", "<b>Falling in water or on spikes</b> costs one of your five hearts and puts you back on the last safe ground."] }],
      ["Finding the way", "The gate in the ruins needs a key. Climb the tower before it and follow the high path to find it. The gate in the forge has no keyhole: look for a lever on a ledge in the same hall and strike it."],
      ["Beating the bosses", "All three get faster below half health. The Kilnmaster and the Stone Guardian also drop a healing orb when they reach it.",
        { ul: ["<b>Thornmother</b> shakes just before she charges at where you are standing. Move, then strike while she drifts tired afterwards. Every third attack she calls two small thornseeds instead.", "<b>Kilnmaster</b> sends a wave along the floor when his hammer lands, so jump as it comes down. When he crouches to leap, run away from the spot where you were standing.", "<b>Stone Guardian</b> drops its fists, then rocks, then fires a beam, and rests after each round. Glowing marks on the floor show where rocks will land, so step between them. The first beam is low: stand on a ledge. The next is high: stay on the floor. Save your strikes for when its head sinks down to rest."] }],
      ["How scoring works", "Your score is the best result from each level added together.",
        { table: [["What", "Points"], ["Each relic", "100"], ["Every relic in a level", "1,000 extra"], ["Each enemy beaten", "50"], ["Each second under 10 minutes", "5"], ["Each fall", "50 taken away, up to 500"]] },
        "Relics are worth more than speed, so explore first. Look above you: many are on high ledges you reach by wall jumping or bouncing."]
    ]
  },
  "blob-haven": {
    search: ["free god game in your browser", "Watch over an island of blobs with names, jobs, friends and grudges. A free god game for phone or computer, with a guide to helping them thrive."],
    best: "watching a tiny world run itself", time: "as long as you like, it saves as you go",
    intro: "Blob Haven is a cosy god game. You look after an island of blobs who have names, jobs, friendships, grudges and good memories. You can guide them carefully, spoil them, or simply watch what they do.",
    sections: [
      ["From camp to kingdom", "Every tribe starts as a Camp and moves up as it builds.",
        { table: [["Rank", "What the tribe needs"], ["Hamlet", "Its first finished building"], ["Village", "Five finished buildings"], ["Town", "A Town Hall"], ["Kingdom", "A Castle"]] },
        "Huts and farms need only wood. Bigger buildings also need stone: 8 for a Town Hall and 20 for a Castle. Dropping stone near a growing village is one of the most useful things you can do."],
      ["Your powers", "Powers cost sparks, which blobs create when they pray. Quests raise your god level and unlock more.",
        { table: [["Power", "Sparks", "God level"], ["Food", "2", "1"], ["Wood or Tree", "3", "1"], ["Stone", "4", "2"], ["Rain", "5", "2"], ["Bless", "4", "3"], ["New Blob", "12", "3"], ["Fresh Air", "5", "4"], ["Lightning", "6", "4"], ["Gloomlings", "6", "5"]] }],
      ["Tips for a happy island",
        { ul: ["Start with the hand. Tapping trees, rocks, bushes and critters is free, and shaking a tree is an early quest.", "Bread needs a farm and a bakery. Cheese also needs a cow pen.", "Plant trees near villages. They give wood and clean the smog.", "Save Lightning for Gloom vents. It works, but it frightens any blob standing nearby.", "Blobs remember. A blob you toss for fun will not forget it, and one you feed will not either."] }]
    ]
  },
  "rewild": {
    search: ["free idle game about nature", "Bring a dead valley back to life, from moss to wolves, in a calm idle game that keeps growing while you're away. Free in your browser, guide included."],
    best: "a calm game to check in on", time: "a few minutes at a time",
    intro: "Rewild is an idle game about bringing a dead valley back to life. You tap bare ground to grow Life, spend it on moss, flowers and bees, and slowly work your way up to rivers, wolves and an old-growth forest.",
    sections: [
      ["What each species gives you", "Each copy of a species costs 15% more than the last one, so prices climb quickly. These are the starting prices and the Life each one grows per second before upgrades.",
        { table: [["Species", "First price", "Life per second"], ["Moss", "15", "0.2"], ["Wildflowers", "110", "1.2"], ["Bees", "1,200", "8"], ["Shrubs", "13,000", "47"], ["Trees", "140,000", "260"], ["Songbirds", "1.5 million", "1,400"], ["Deer", "20 million", "7,800"]] },
        "Streams, Wolves and Old-growth Forest follow. Their prices run from 330 million to 75 billion."],
      ["When to replant", "Replanting resets your valley and moves you to a new region, but gives you Seeds that each add 5% to everything, forever. Your first Seed arrives at 100 million total Life. The number of Seeds follows a cube root, so 800 million gives you two and 2.7 billion gives you three. Waiting for a few Seeds makes the first restart feel much better than leaving with one."],
      ["Tips",
        { ul: ["Aim for 10, 25, 50, 100, 150 and 200 of a species. Each step unlocks an upgrade that doubles what that species grows.", "Catch the golden butterfly. Half the time it multiplies Life by 7 for 30 seconds, and otherwise it drops a lump of Life.", "Check in at least every 8 hours. The valley grows at half speed while you are away, and stops counting after that.", "Each achievement adds 2%, so the easy ones, such as tapping 100 times, are worth doing early."] }]
    ]
  },
  "trail-rover": {
    search: ["free physics driving game", "Drive 30 steep trails without running out of fuel or flipping over. A free physics driving game for phone or computer, with upgrade tips."],
    best: "physics driving with a real challenge", time: "under a minute a level",
    intro: "Trail Rover is a side-on driving game across 30 trails. The hills are steep, the fuel is limited and landing on your roof ends the attempt, so it rewards a light touch on the pedals.",
    sections: [
      ["Earning stars", "Every level has three stars: one for finishing, one for beating the par time and one for collecting all three bags of litter. You do not need them all in the same run, but the game keeps your best single result, so a perfect level means doing everything at once. Par is set at 85% of a careful driver's time, so you have to push.",
        "The scenery changes every six levels, from Meadow to Autumn, Canyon, Snow and Night, and each area leans on different hazards. Expect mud and logs in autumn, rope bridges in the canyon and ice in the snow."],
      ["The three rovers",
        { table: [["Rover", "Unlocks at", "What it is good for"], ["Solar Rover", "Start", "Balanced and forgiving"], ["Mud Monster", "15 stars", "The most pull and grip, with a tank 25% bigger"], ["Dune Buggy", "40 stars", "The fastest and quickest to spin, but with the smallest tank"]] }],
      ["What to upgrade first", "Upgrades cost 120 coins at first and rise to 1,900. If you keep flipping, buy Tires and the Roll Cage before the Engine, because more speed makes crashes worse. Each Fuel Tank level adds about five seconds of full throttle.",
        { ul: ["Coasting uses only a quarter of the fuel, so lift off when you roll downhill.", "In the air, gas tips the nose up and brake tips it down. Land with the nose slightly down.", "Do not brake on oil. Roll across it and brake once you have grip again."] }]
    ]
  },
  "overgrowth": {
    search: ["free survival roguelite game", "Survive 12 minutes of smog hordes with weapons that fire themselves. A free roguelite in your browser, with a guide to upgrades and bosses."],
    best: "building a powerful character run after run", time: "up to 12 minutes a run",
    intro: "Overgrowth is a survival game where your weapons fire by themselves and all you control is where you stand. Smog creatures pour in from every side, and you have 12 minutes and three bosses to get through.",
    sections: [
      ["How to evolve every weapon", "Raise a weapon to level 5 while you own its partner upgrade, and it can evolve into something much stronger. This is the most important thing to plan for.",
        { table: [["Weapon", "Partner", "Evolves into"], ["Thorn Shot", "Sap Flow", "Bramble Storm"], ["Leaf Orbit", "Tailwind", "Gale Ring"], ["Pollen Aura", "Regrowth", "Sacred Bloom"], ["Root Spike", "Heartwood", "Earthshaker"], ["Seed Boomerang", "Full Bloom", "Twin Moons"], ["Firefly Bolt", "Four-Leaf", "Storm Choir"]] }],
      ["The three bosses", "The Smokestack Golem arrives at 4 minutes, the Excavator at 8 and the Smog King at 12. Each one has about three times the health of the last, so try to have your first evolution ready before the Excavator turns up."],
      ["Choosing a spirit",
        { table: [["Spirit", "Acorns", "Style"], ["Fern", "Free", "Balanced, starts with Thorn Shot"], ["Mossback", "150", "More health and armor, but slower"], ["Volt", "300", "Fast and lucky, with less health"], ["Briar", "500", "Hits harder over a wider area"], ["Sunny", "750", "Heals over time and picks up from further away"]] },
        { ul: ["Walk in wide circles. Enemies bunch up behind you, where area weapons hit them all.", "Vitality (50 acorns) and Power (60 acorns) are cheap permanent upgrades that help every spirit.", "Revival costs 800 acorns and brings you back once per run."] }]
    ]
  },
  "dead-acre": {
    search: ["free top-down zombie shooter", "Hold a farm through 15 waves of zombies until sunrise. A free top-down shooter for phone or computer, with a guide to guns, husks and bosses."],
    best: "tense twin-stick shooting with a new build every run", time: "20 to 30 minutes a night, saved after every wave",
    intro: "Dead Acre is a top-down shooter set on a farm at night. Husks come in waves from dusk until sunrise. Between waves you pick a free trick card, spend scrap on guns, and decide how you will survive the next one.",
    sections: [
      ["How a night works", "The night lasts 15 waves, with a boss every fifth. Survive wave 15 and the sun comes up: you can finish the run there or stay for another, harder night. The game saves each time the shop opens, so you can stop and continue later."],
      ["Know the husks", "New types join as the waves climb.",
        { table: [["Husk", "First seen", "How to handle it"], ["Walker", "Wave 1", "Slow. Save your better ammo"], ["Runner", "Wave 2", "Fast but fragile. Let it come to you"], ["Crawler", "Wave 3", "Low and quick, even in the corn. Look for its eyes"], ["Bloater", "Wave 4", "Bursts into acid, so shoot it from range"], ["Spitter", "Wave 6", "Lobs acid where you are heading. Change direction"], ["Screamer", "Wave 7", "Its shriek speeds up every husk nearby. Drop it first"], ["Brute", "Wave 8", "Its eyes turn yellow before it charges. Roll aside"], ["Burrower", "Wave 9", "Bullets cannot reach it underground. Move away, then shoot when it surfaces"], ["Plated", "Wave 11", "Armor stops most of a bullet from the front. Get behind it, or use fire and explosions"]] },
        "A husk with a golden ring has three times the health and drops three times the scrap."],
      ["The three bosses",
        { ul: ["The Husk King (wave 5) stomps out a ring that travels across the ground. Roll through the ring as it reaches you.", "The Harvester (wave 10) shows a red path, then charges down it. Lure it into a tree or a building: the crash stuns it, and it takes 60% more damage until it recovers.", "Mother Rot (wave 15) sprays spirals of spores and plants pods that hatch into runners after five seconds. Shoot the pods early."] }],
      ["What to buy",
        { table: [["Gun", "Scrap", "Why"], ["Pistol", "Free", "Never runs out of spare ammo"], ["Shotgun", "200", "Seven pellets, huge up close"], ["SMG", "360", "Hold to spray, good against runners"], ["Rifle", "600", "Passes through up to five husks"], ["Flamethrower", "850", "Burns crowds at short range"], ["Thumper", "1100", "Lobs exploding shells"], ["Arc Coil", "1400", "Lightning that jumps between husks"]] },
        "Every gun can be improved twice. Mk II adds damage and refills its ammo, and Mk III adds a special effect such as piercing pellets or bomblets. Improving a gun you like is often cheaper than buying the next one.",
        "A sentry turret costs 280 scrap at first and stands where you are when you buy it, so end the wave somewhere you want to defend."],
      ["Trick cards worth pairing",
        { ul: ["Hot Lead and Cold Snap both work on every hit, so they suit the SMG and Arc Coil.", "Deadeye and Double Tap make slow, heavy guns such as the rifle better.", "Short Fuse sets off chains when husks bunch up. Lead them around in a circle first.", "Good Boy brings Biscuit, a farm dog who bites husks and slows them down."] }],
      ["Getting stronger for good", "Each run earns medals: two for every wave survived, six for every boss and 30 for reaching sunrise. Spend them in the Homestead on permanent upgrades or on three more farmhands, who each start differently. Reaching waves 5, 10, 15 and 20 also unlocks lasting perks.",
        { ul: ["Red barrels explode. Shoot one when husks crowd around it, and stand well back.", "Follow the yellow arrow during a wave. It leads to a supply drop, a neighbour who will fight beside you, or the generator when the lights go out.", "Nothing can hurt you in the middle of a roll, so roll through a gap instead of backing into a corner.", "The barn has three doors, so it is a good place to hold as long as you keep a way out."] }]
    ]
  },
  "grove-guardians": {
    search: ["free tower defense game", "Defend your grove across eight stages with four tower families, a hero and spells. Free tower defense in your browser, with a strategy guide."],
    best: "planning a defense and tuning it", time: "5 to 10 minutes a stage",
    intro: "Grove Guardians is a tower defense game across eight stages. Smog creatures follow the road to your grove, and you hold them back with four families of towers, a hero you move yourself and two spells.",
    sections: [
      ["The four towers", "Each tower has three levels, then a choice of two final forms.",
        { table: [["Tower", "Gold", "Good at", "Final forms"], ["Sprout Archers", "70", "Quick shots, hits flyers", "Thornstorm or Elder Pine"], ["Bramble Den", "80", "Soldiers who block the road", "Ent Wardens or Wolf Pack"], ["Mist Fern", "100", "Magic that slows, hits flyers", "Frost Lotus or Storm Fern"], ["Boulder Oak", "120", "Splash damage on the ground", "Seed Mortar or Pinecone Cluster"]] }],
      ["Matching towers to enemies",
        { ul: ["Oil Slugs ignore half of all physical damage. Mist Ferns use magic and cut straight through.", "Smog Priests are the opposite. They resist magic and heal their friends, so point archers at them.", "Soot Bats fly over soldiers and boulders. Keep at least one archer or mist tower near the end of the road.", "Bulldozers appear from stage 5 and cost three lives if they get through.", "The Smog Colossus on stage 8 costs all 20 lives, so nothing matters more than stopping it."] }],
      ["Three-star runs", "You start with 20 lives. Finishing with 18 or more earns three stars, and 10 or more earns two. Stars buy permanent upgrades, and the Seed Fund (2 stars) is a strong first pick because it adds 80 gold at the start of every stage.",
        "Selling a tower returns 60% of what you spent, so a wrong early choice is not a disaster. Seed Rain recharges in 60 seconds and Sapling Call in 30. Use them often instead of saving them."]
    ]
  },
  "rootbound": {
    search: ["free roguelike deckbuilder", "Climb a branching map, build a small, sharp deck and beat both bosses. A free roguelike card game in your browser, with a strategy guide."],
    best: "card players who like hard choices", time: "20 to 40 minutes a run, saved as you go",
    intro: "Rootbound is a deck-building game played one battle at a time. You climb a branching map, add a card after each win, and try to shape a small deck that can beat the boss at the top of both acts.",
    sections: [
      ["Three decks that work", "There are 26 cards. The strongest decks pick one idea and stick with it.",
        { ul: ["Blight: stack it with Nettle Sting, Spore Cloud and Mycelium, then multiply it with Fungal Bloom. The Toadstool relic adds 1 to every Blight you apply.", "Block: Hedge Wall, Ironbark and Canopy keep you safe, and Wild Growth turns that Block into damage. Thornmail hurts anyone who attacks you.", "Strength: Photosynthesis adds to every hit, so pair it with cards that hit several times, such as Pine Volley (3 hits) and Wolf Pack (4 hits)."] }],
      ["Reading a battle", "The icon above an enemy shows its next move, so you always know whether to attack or defend. Vulnerable targets take 50% more damage, and Weak ones deal 25% less. Blight hurts at the start of the enemy's turn, then drops by one, so it is best applied early."],
      ["Picking your path",
        { ul: ["You start with 72 health, 99 gold and the Dewdrop relic, which heals 6 after every battle. That makes easy early fights nearly free.", "Skipping a card is fine. A thin deck draws its best cards more often, and shops can remove weak ones.", "Elites are hard, but they are the way to grow stronger before a boss. Take one when your health is high.", "The Smokestack Titan (170 health) builds Strength, so end that fight quickly. The Black Tide (320 health) surges at half health, so keep Block ready."] }]
    ]
  },
  "rootwar": {
    search: ["free real-time strategy game", "Harvest sap, raise a forest army and shut down the Smog Works. A quick, free real-time strategy game in your browser, with a guide to winning."],
    best: "a quick strategy battle", time: "5 to 10 minutes a battle",
    intro: "Rootwar is a small real-time strategy game on a single screen. Your Great Tree stands on the left, the Smog Works on the right, and three pools of golden sap lie between them.",
    sections: [
      ["Your army",
        { table: [["Unit", "Sap", "Health", "Role"], ["Gatherer", "40", "30", "Carries sap home. Cannot fight"], ["Warden", "60", "90", "Front line, fights up close"], ["Archer", "75", "45", "Fires from a safe distance"]] },
        "You begin with 120 sap, two gatherers and one warden."],
      ["A strong opening", "Spend your first 80 sap on two more gatherers. The first attack comes at about 40 seconds, so have a warden or two near the tree by then. Your tree also shoots at anything close, so fight early battles beside it, where you have extra help."],
      ["Winning the long game", "Attacks come faster as time passes, from every 40 seconds down to every 22, and the Smog Works earns more the longer it stands. Waiting forever does not work.",
        { ul: ["Keep wardens in front. Archers have half their health and fall quickly.", "Attack straight after beating back a wave, while the enemy is short of units.", "Move as one group. Units that arrive one at a time are lost one at a time.", "Two of the pools are near your side. The third sits in the middle of the map, so guard any gatherers you send there."] }]
    ]
  },
  "thornblade": {
    search: ["free hack-and-slash game", "Slash, dash and chain combos through endless waves, then face the Rot Titan. A free hack-and-slash game in your browser, with a guide and tips."],
    best: "fast fights and quick reactions", time: "3 to 10 minutes a run",
    intro: "Thornblade is an arena fighter with one blade, one dash and no end to the waves. It is simple to learn, and staying alive comes down to timing.",
    sections: [
      ["What is trying to get you",
        { table: [["Enemy", "First seen", "What it does"], ["Imp", "Wave 1", "Runs straight at you in groups"], ["Brute", "Wave 3", "Slow and tough. Hits for two hearts"], ["Spitter", "Wave 4", "Keeps its distance and shoots"], ["Rot Titan", "Every 5th wave", "Its eyes glow, then a shockwave spreads out"]] }],
      ["Using the dash", "You cannot be hurt during a dash, and it recharges in just under a second. That makes it a way through danger as well as away from it. When the Titan's shockwave reaches you, dash through the ring instead of running from it."],
      ["Tips for a longer run",
        { ul: ["You have 10 hearts. Green leaves heal 2, and enemies drop them now and then. At full health, leave one on the ground until you need it.", "Leaves fade after 8 seconds. Plan your path past them.", "Beating a Titan heals 3 hearts and adds 250 points.", "Deal with spitters first. A few shots from the edge are worse than a crowd you can see.", "Keep circling. A cornered player has only one direction to dash."] }]
    ]
  },
  "wildfire-watch": {
    search: ["free firefighting game", "Put out forest fires before they spread, with eight drops of water and a shifting wind. A quick, free strategy game in your browser, with tips."],
    best: "quick thinking under pressure", time: "2 to 5 minutes",
    intro: "Wildfire Watch gives you 42 trees, eight drops of water and a wind that will not sit still. Put fires out early and the forest holds. Fall behind and it spreads.",
    sections: [
      ["How fire spreads", "A fire grows until it can jump to a neighbouring tree. The tree downwind is four times as likely to catch as any other, so the arrow at the top of the screen tells you where the next fire will be. The wind changes every 20 to 35 seconds."],
      ["Managing your water", "The tank holds eight drops and refills by one a little faster than every 1.2 seconds. A small fire needs one drop and a large one needs two, so waiting doubles the cost.",
        { ul: ["Put a fire out while it is small and you earn a Quick bonus: 15 points, rising to 35 as your streak grows. A late save earns 10.", "Do not tap trees that are not burning. It does nothing, and every second counts.", "If two fires are burning, take the one with trees downwind of it first."] }],
      ["When it gets busy", "The rain cloud first drifts by after about 22 seconds and returns roughly every half minute. Tapping it soaks the whole forest. If only one small fire is burning, hold on for a few seconds so the rain puts out more, but do not let the cloud drift off the screen.",
        "Burnt trees grow back, so a bad moment is not the end. The game finishes only when fewer than 40% of the trees are standing."]
    ]
  },
  "reef-rescue": {
    search: ["free ocean cleanup game", "Steer a small submarine, catch sinking litter and let the wildlife swim past. A free arcade game for phone or computer, with a guide and tips."],
    best: "a relaxed arcade break", time: "2 to 6 minutes a dive",
    intro: "In Reef Rescue you slide a small submarine along the sea floor, catching litter before it settles on the coral and letting the wildlife swim past.",
    sections: [
      ["How waves work", "The first wave needs 12 pieces of trash. Later waves need more, and everything falls faster. Clearing a wave repairs the reef by 15%, so a strong finish can rescue a poor start.",
        { ul: ["Jellyfish arrive in wave 2. Catching one costs a heart, just like catching a fish or turtle.", "Oil drums arrive in wave 4. They count as three pieces and are worth far more, but do heavy damage if they land."] }],
      ["Power-ups", { table: [["Item", "Effect"], ["Star", "A giant net for a short time"], ["Magnet", "Pulls trash towards you"], ["Bubble", "Forgives one wrong catch"], ["Hourglass", "Slows everything down"]] }],
      ["Spending pearls", "Every dive earns pearls based on your score and how deep you went, so even a short run helps.",
        { ul: ["Faster engine (25 pearls) and Wider net (30 pearls) are cheap and improve every catch.", "Tough coral (40 pearls) makes missed trash hurt the reef 15% less.", "An extra heart costs 80 pearls and is worth saving for.", "Protect your streak. Each catch in a row adds a point to the next, up to 15."] }]
    ]
  },
  "bee-line": {
    search: ["free snake-style bee game", "Grow a swarm, gather pollen and get it home to the hive before you crash. A free snake-style game in your browser, with a guide and tips."],
    best: "quick games with a gamble in them", time: "2 to 5 minutes",
    intro: "Bee Line takes the classic snake idea and adds a choice. Pollen is worth nothing until you bring it home to the hive, and the longer you wait, the more it is worth.",
    sections: [
      ["Bank it or risk it", "Each pollen you bank is worth 10 points, multiplied by the size of your swarm. A swarm of 10 doubles the value and a swarm of 20 triples it. If you crash first, all the pollen you are carrying is lost. The hive moves after each visit, so look for its new place before you set off."],
      ["The four seasons", "Seasons change as you score, roughly every 220 points.",
        { table: [["Season", "What changes"], ["Spring", "A gentle start"], ["Summer", "Wasps begin to patrol"], ["Autumn", "Pesticide clouds drift in more often"], ["Winter", "The swarm flies faster"]] }],
      ["Tips",
        { ul: ["Golden flowers give three pollen for one trip.", "Honey gives you a shield that survives one crash. Pick it up before a long run with a full load.", "A sunflower slows time for six seconds, which is a good moment to thread through a tight gap.", "Bank small loads in winter. With the swarm flying faster, a long detour is much harder to finish.", "Travel along the edges and leave the middle open, so your own swarm does not block the way home."] }]
    ]
  },
  "seed-drop": {
    search: ["free merge puzzle game", "Drop seeds, match them and grow from a sprout to a whole planet. A free merge puzzle with real physics for phone or computer, with tips."],
    best: "a gentle puzzle that is hard to put down", time: "5 to 10 minutes",
    intro: "Seed Drop is a merging puzzle with real physics. Drop two matching things together and they become the next one up, from a tiny sprout to a whole planet.",
    sections: [
      ["The growing order", "There are 11 steps: sprout, chestnut, blueberries, daisy, mushroom, apple, sunflower, cactus, pumpkin, tree and planet. Each is bigger than the one before, so the last few take up a large part of the planter. Later merges are worth far more points than early ones."],
      ["Chains", "If one merge sets off another within about half a second, the points multiply: double for the second, triple for the third and so on. Arrange pieces in order of size, and one small drop can roll up the whole line."],
      ["Tips",
        { ul: ["Keep your largest piece in a corner and build downwards in size from there.", "Look at the next piece before you drop this one. Two drops planned together beat one good drop.", "Avoid burying small pieces under big ones. They are difficult to reach again.", "Pieces roll. Dropping one on the side of a round shape is a good way to nudge it into a gap.", "Crossing the dashed line does not end the game at once. You have about two seconds to make a merge that brings the pile down."] }]
    ]
  }
};

// Order used on the guides page and in "more games" links.
export const ORDER = Object.keys(GUIDES);
