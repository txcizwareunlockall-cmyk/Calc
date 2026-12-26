# Toy 3D style: the prompts

Blender models: `kit/blender/set*.py` build them, `kit/models/*.json` are the finished files, `kit/src3/<slug>.js` is a drawn game's 3D version. Look at every model with `python3 kit/qa/models.py out.png <set>`. Aim for under 40,000 triangles on screen and test `?lite`.

Copy a prompt, fill in the [brackets], and use it as it is. Prompt 1 always comes first. Every game must be original: no characters, names, logos, music or level layouts from other games.

## 1. Master style prompt
Build [GAME] as a bright, glossy toy world in real-time 3D, played in portrait with one thumb. Everything looks like a chunky plastic or vinyl toy you could pick up: fat proportions, every edge rounded, no thin or sharp parts, no fine texture noise. Colours are clean and saturated, with one clear colour for each thing the player can touch, a calmer background, and white used for highlights. One warm sun from the top left throws soft shadows down and to the right. Plastic catches a soft white reflection; wood, cloth and grass stay matt. The board fills the middle of the screen, menus sit at the top and bottom, and the player can tell what to do in three seconds without reading. Each tap gets an answer within a tenth of a second: a squash, a sound, a small burst and a tiny buzz. Nothing in the 3D view may move the place where a tap counts.

## 2. Camera and light
Use a long-lens camera about 1300 units away, so shapes barely bend. Lean it one way only and keep it there. For tables and roads seen from above, look from below centre so the front faces show. For rooms, shelves and towers seen from the side, look slightly from above so the tops show. Sun power 1.0 to 1.2, sky light 0.3, a soft white studio reflection on plastic. Check a screenshot: no surface may burn out to pure white, and dark areas must still show their colour.

## 3. Materials
- Plastic: roughness 0.2 to 0.35, bevelled edges, a lighter shade on top parts and a darker one on the base.
- Wood: roughness 0.55, two close browns, plank lines, no photo texture.
- Metal: roughness 0.2, a little metalness, light grey, never black.
- Glass and ice: see-through, almost no roughness, strong reflection, a bright rim.
- Cloth, grass and snow: roughness 0.8 or more.
- Goo, water and food: very shiny, rounded, one highlight.
Limit each object to 3 or 4 colours.

## 4. People and creatures
Chunky toy person, about three heads tall. Round head as wide as the shoulders, no neck, pill-shaped body, stubby arms and legs, big shoes. Two black oval eyes with a white glint, thick eyebrows, a small nose, pink cheeks, a simple mouth. Mix skin tones, hair and ages. Give each one a job you can read from the hat alone. Four moods: calm, shocked, cross, delighted. When they fall, they flop as a real ragdoll. No blood.

## 5. Screen layout and menus
Top row: pause on the left, level name and goal in the middle, coins on the right. Bottom row: three boosters with a green number badge. Home screen: game name in big outlined letters, a small moving 3D scene from the game, one large PLAY button, one offer card, five tabs. Buttons are thick, with a dark outline, a light top edge and a darker bottom lip, and they press down when tapped. Smallest tap target 48 pixels. Text never sits on busy art without an outline.

## 6. Movement and feel
Things squash when they land and stretch when they jump. Pieces travel in arcs, never straight lines. New things pop in slightly too big and settle. Big moments get 0.2 seconds of slow motion, a small shake and one large word. Sound pitch climbs with each good move in a row. The win moment lasts about 2 seconds, shows the finished thing being enjoyed, then opens the results. Respect the reduced-motion setting.

## 7. Win and lose screens
Win: full-screen colour from the game's own palette, a ribbon with a short joke that fits the game, three stars, what was unlocked, the coins, a huge NEXT button, then the optional double-coins ad. Lose: the same layout in darker colours, one plain sentence saying what went wrong, continue by ad or coins, a big TRY AGAIN. Never shame the player.

## 8. Looks hand-made (do this for every game)
The giveaway of a machine-made game is sameness. Before finishing, check each line:
- Its own font, colours, button shape and background pattern. Nothing shared with the last three games.
- Its own helper character, made from something in that game, not a generic mascot.
- Names a person would come up with: levels, items, characters and skins each get one that's specific, a bit odd, and fits the world.
- Words sound like someone talking. No "Level complete!", "Oops!", "Unleash", "Embark" or "Get ready". Say what happened: "Kitchen closed!", "Nobody breathe".
- Three or more small jokes or details nobody asked for, such as a snowman in the corner or a car called Bent Ken.
- Uneven on purpose: vary spacing, sizes and angles of trees, pictures and props. No perfect rows unless the thing would be in a row.
- Every number tuned by playing. Harder levels feel different, not only faster.
- Icons and covers are made from the game's real 3D models.
- No leftover template words, unused buttons, stock icons or emoji.
This is about quality. If a store form asks how the game was made, answer it truthfully.

## 9. One prompt per game
**Sushi Jam.** A cosy sushi bar in cream tile, red awning and warm wood. An oval navy conveyor carries plates out of a red hatch. Chefs in white hats queue below in lines, each with an apron in their colour. Tap one and he hops onto a stool, grabs three matching plates and leaves happy. The belt clogs if the wrong chefs sit.
**Bee Line.** A sunny lawn with a wooden flower bed, nine across. Every flower starts as a grey bud. Straw beehives with coloured doors wait underneath with a bee count. Fat little bees fly up in arcs, and buds pop open until a picture appears.
**Bag Check.** An airport scanner in safety yellow. Suitcases slide down and turn see-through behind dark blue glass, with orange, green and blue objects like a real X-ray. Pull the banned ones. Items are silly: lobster, garden gnome, trumpet.
**Stair Flop.** Side view of a wallpapered stairwell with carpeted steps, a wooden rail and wonky pictures. Hold to wind up, let go, and a toy person tumbles down as a ragdoll past trampolines, vases and a paddling pool.
**Last Punch.** A boxing ring at night with a packed crowd and spotlights. You see your own two gloves. A ring closes on the target; tap when it lands. The last hit drops into slow motion and sends a silly fighter flying.
**Crane Drop.** Blue sky, pale city, sandy building site. A yellow crane swings sofas, pianos and fridges on a hook. Drop them to build a leaning tower up to the flag.
**Pressure King.** A clean driveway with a white picket fence. One big object covered in real mud stands on a round pad. Drag a water jet and shiny colour appears wherever it goes. It spins round when it's spotless.
**Ice Breaker.** A snowy valley. A big block of pale blue ice, split into numbered chunks, with something dark inside. Chunks burst into shards and crack their neighbours. Pink chunks with hearts must not be hit.
**Tow Boss.** Seen from above: grey road with a white edge through desert, grass, snow and neon city. A toy tow truck drags a wreck on a chain. Hold to hook a post and swing round it; the wreck slides wide and clips cones.
**Snack Heist.** Gran's hallway at night, a long rug on floorboards, snacks on little tables, a cake at the far end. Gran sleeps in a red wing chair with her back to you. A burglar in stripes tiptoes while you hold.
**Cut the Tower.** Bright hills, a stone pillar, a tower of cake, jelly, wood and ice, and a cardboard box with a face. One swipe slices it for real.
**Unscrew It.** A warm wooden workbench. Thick coloured plates held by chrome screws with symbols, and toolboxes that fill up and leave.
**Parking Panic.** A toy car park from above with kerbs, lamps and trees. Buses, cars and bikes with arrows on their roofs, and traffic that will not wait.
**Untangle.** A night-blue plug board with fat glossy cables lying over each other. Behind it a little city lights up window by window.
**Goo Sort.** A purple lab with glass jars on wooden shelves. Shiny goo pours in a thick stream; finished jars wake up a slime.
**Suitcase Jam.** An open suitcase on a blue quilt. Holiday things with sleepy faces that turn, squash and fit.
**Fridge Fill.** An open fridge in a yellow-tiled kitchen, puffy groceries in threes, a bag underneath that never seems to empty.
**Ragbox.** Charcoal and slime-green menus round a padded 3D room. The ragdoll physics stay exactly as they are.

## 10. Prompt for a brand-new game
Using prompts 1 to 8, make [GAME]: [one-line idea]. Control: [tap, hold or drag]. The player wins by [goal] and loses by [mistake]. Things that make later levels different: [three twists and the level each one starts]. Setting: [place], main colours [three], materials [two]. Helper character: [object or person from the game]. Collection to fill: [what]. Three boosters: [names]. Continue offer: [what it does]. Every level must be proven winnable by an automatic player, and random tapping must win less than half the time by level 30.

# How to build one
1. Add the game to `kit/themes.json` with its own font, colours, shape and pattern. Free fonts are in `kit/fonts`.
2. Write `kit/src/<slug>.js`: a `GAME` object holding the rules, the 3D drawing and the words. Copy the shape of an existing one. Menus, shop, ads, sound and saving come from `kit/shell.html`.
3. Run `node kit/make.mjs <slug>`. 3D helpers are in `kit/toy3d.js`: `box`, `ball`, `cap`, `ring`, `lathe`, `toy`, `puff`, `guy`, `put`, `world`, `snap`. Ragdolls are `Rag` in the shell.
4. `GAME.guide()` returns the next good move. It shows the helping hand, and it lets a test player prove each level.
5. Open the game at phone size with `?dev=1` to jump to any level.

# Bug hunt (every game, before it's called done, and after every change)
1. `python3 kit/qa/bughunt.py <slug>` uses every booster, skin, screen, continue, undo and resize, mashes random input, and presses boosters in the middle of every animation. Fix everything it prints until it says `clean`.
2. `python3 kit/qa/album.py <slug>` photographs seven levels and moments. Look at each picture for: things hidden behind other things, text touching an edge, blank white areas, objects seen edge-on, labels that no longer fit the state, floating or frozen pieces, and hard lines across the sky.
3. Fix, then run both again. A fix often breaks something else.
