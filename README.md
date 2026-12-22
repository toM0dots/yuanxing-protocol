# 远星协议 · ECHO–9

[Play the game](https://tom0dots.github.io/yuanxing-protocol/)

A science-fiction exploration game with AI learning missions. Anyone can play from the link without an account or invitation.

## East Branch · v120

[Play the expedition](https://tom0dots.github.io/yuanxing-protocol/?v=120). Choose **沿途工具 → 试玩东支井** for a separate practice save. In the campaign, restore the relay and calibrate all six beacons. An active delivery keeps its route home. The last beacon and 沿途工具 also connect directly to the rover.

- **16–20** Inspect pixel patches, compare two Sobel filters and label four training photographs. Test a nearest-neighbour classifier on ten shifted camera frames, then recover the converter.
- **21–24** Set a one-time valve reward, try different exploration rates and inspect learned Q values. The rover must reach the second door with the valve open within 16 moves. A collapse blocks its own successful route.
- **25** Challenge a possible echo twice. Teach a local assistant to queue two dispatches and keep the identities unconfirmed. Review and sign the result. No messages leave the game.

Run `node tests/east-v120.cjs` to check the lesson models, both choices, progress recovery and practice isolation.

## The evacuation trail in v119

[Play v119](https://tom0dots.github.io/yuanxing-protocol/?v=119). Follow the damaged power line around the east lip of the washout. The oxygen cart, stretcher markings and field radio lead to K–09. Reading one lamp message is enough. If you reach the rest stop first, inspect the transfer order on the cart. Its copy gives no credit for unvisited lamps.

At the firing terminal, press E or tap the prompt. In guided practice, hold F or the fire button to take two shots at the fixed target and three each at the moving targets. Press E or tap the movement control for the next position, or drive into its lit circle. Shots use measured angles, including misses. The workshop compares the original and recalculated error for each distance. Only new assisted shots count toward validation. Winning the defense preserves that victory, even if one distance still needs a test.

The installation lift is directly north of the range, on the way to the depot. The original workshop remains an installation point for returning pilots. The southern trail leaves the depot to the west.

Run `node tests/route-v119.cjs` to exercise the first-act handoff, the range, live defense, validation, the camera and the new route.

## Frame pacing in v118

[Play with the frame meter](https://tom0dots.github.io/yuanxing-protocol/?v=118&fps=1). The optional readout shows the rolling frame rate, the 95th percentile frame interval and the actual WebGL drawing buffer. It samples up to 120 rendered gameplay intervals. Pausing or switching resolution starts a fresh sample. The default link keeps the field interface unchanged.

The engine joins neighboring opaque draws on the animated armor, checks camera and shadow visibility separately, streams adjacent terrain detail levels and skips repeated HUD paints. Shader preparation includes hidden materials and the close-camera armor variant. Standard keeps its original dynamic resolution limits, antialiasing request, shadow settings, view distances, vegetation density and texture assets.

The 30 FPS target remains open on Intel Iris Plus. A foreground browser comparison at 阿满 (1786, 9350) used Standard, a 1280 × 720 viewport and a 998 × 561 drawing buffer. After warmup, three 60-frame samples gave the following results. Frame rates use the total sampled time. Competing system load and startup stalls make these single-machine results variable.

| Release | Gameplay FPS | Mean GPU time | Mean triangles submitted per frame |
| --- | ---: | ---: | ---: |
| v117 | 8.3 | 34.5 ms | 608,303 |
| v118 | 9.7 | 23.8 ms | 416,979 |

To reproduce locally, serve `dist` on localhost, open `/?profile&playtest=firstlook111` on a fresh origin, and choose **自由探索 → 再等一声**. Keep the camera at the camp and compare the same resolution in the console’s `EXO PROFILE` samples. The region shortcuts and GPU query profiler are available only on localhost.

## The second knock in v117

**继续冒险** resumes your existing route on the v116 map. On a new run, choose **开始冒险** and listen to the two replies from the cockpit. At the broken road, stop at the amber sign. Press **E** or tap **调谐警戒灯**. You can record the first knock and move on, or drag the receiver control past 0.93 seconds. **E** also extends the recording. Confirm to answer the caller. The detour, your entry in **N** and the voices at K–09 follow that decision. Prior saves beyond the crossing keep their progress.

On **再等一声**, 小鱼 wants the evacuation lights bright enough to guide walkers whose radios went dead. 阿满 wants to keep the nest quiet. A lit memory lamp that you have read will also repair armor on the public channel or recharge energy on the quiet channel when you stop beside it outside combat. Drained lamps cannot supply power.

The firing station uses actual training coverage, installed model quality, independent test shots and the three heavy targets. The HUD suggests the next missing shot. If you clear the gate first, you can return to fill in a distance without repeating the fight. The mission hands you back to 老林, then the parts depot and the southern relay. There are nine playable first-act objectives.

## The western relay in v116

Choose **开始冒险** for the signal through the cracked cockpit glass. **自由探索 → 再等一声** takes you directly to the rescue trail. The transfer ring sits beyond the western boundary of K–09. Turn the camera as you walk and the ridge moves across the station, while the gas giant stays on the celestial sphere. Two orbital couriers circle above the pass. The transfer port is scenery outside the playable area.

EV–04 carries its batteries on a folding frame. The frame deploys when you pick up the first cell and retracts after the last one leaves the rack. The cyan field lamps mark the trail. In conversation, the helmet radio lights follow the crew’s speech. Reduced motion stops the couriers, visor animation and swaying flowers.

The terrain worker, map and collision code share the revised western saddle. Existing saves, the two signal choices, the creature encounter and the AI training missions remain compatible.

## Story delivery in v115

The first act connects the cockpit, **再等一声** and the road to K–09 through the sound of two knocks.

Choose **开始冒险** to hear the signal in the cockpit. Two strokes on screen carry the rhythm when sound is off. The second knock comes a little late. Answer with **E** or the on-screen control. Once outside, follow the amber marker to 阿满. Ask her who answered. She remembers whether you knocked back.

Use **1** or **2** to choose a line or action. At the copper nest, press **1** twice with a pause between taps, or press **2** to listen. After connecting the shelter, find 小鱼 at the antenna. The register and the next conversation reflect what you did.

Along the main road, the photograph and the intercom each unlock a keepsake. Select the image beside a transmission or open **N → 沿途记录** to examine it. Try the folded calendar behind the photograph. **Enter** advances a caption. **N** pauses to show recent shortwave messages, conversations and choices. Select **重放** to show a line again in the field. The game resumes the interrupted exchange. Story dialogue uses Chinese captions, visual cues and sound effects.

### A shorter route into the valley

Choose **自由探索**, walk forward with **W** until the prompt names 阿满, then press **E** or tap the prompt. Follow the amber diamonds to the recorder, the nest, the shelter and the antenna. Use **Y** or the second interaction button when someone stands near a main-story interaction. The field notes let you return to the main adventure. An unfinished cockpit sequence keeps its progress during the detour.

Picking the public signal lights the shelter and restores armor and energy nearby. Picking the quiet signal reduces a successful decoy call from 8 energy to 4. Outside safe areas, aim the camera toward open ground beside a creature and press **L**. Break line of sight first if it is chasing you. Its indicator shows what it is doing. The four species respond differently to noise and cover.

The new road surfaces use the actual trail network for wheel ruts and drainage. Local rainfall affects the armor, ground, sound and haze. Low quality keeps the wet surfaces and reduces geometry. Reduced motion suppresses falling rain and moving ripples.

### Field layout

Start with **自由探索** for free exploration, or **开始冒险** for the cockpit opening. Drag the scene to orbit EV–04. Press **G** to change view. Nearby lamps, stops and discoveries have a small diamond that can be clicked or tapped. **E** and the on-screen prompt still work. Actions that require holding a button retain that control.

Click the compass or press **M** to preview the route. The main trail and the three detours have selectable markers. Selecting a preview keeps the current destination until you explicitly choose to track it. The small plus or minus on the compass changes its range. North stays fixed and the light cone turns with the camera.

The sky, meadow shading and roadside flowers apply outdoors. The flowers use a single instanced mesh and thin out at Low quality. The terrain map is a static rendering of the ground data with live canvas markers. After changing the terrain, regenerate it with `node tools/field-relief.cjs`.

### Portable build

Run these commands from the repository root with a recent Node release. The single HTML file embeds the existing game modules, terrain worker, WebGL assets, fonts and video.

```sh
node tools/test.mjs
node tools/portable-build.mjs ECHO9-v117.html
node --experimental-vm-modules tools/verify-portable.mjs ECHO9-v117.html
```

An optional second argument to the build command supplies a directory of smaller archive WebPs with the original names. The review build uses the original pixel dimensions at WebP quality 84 for the 36 full gallery images. The original archive in `dist` is unchanged.

Open the generated file in a modern browser with WebGL 2 and gzip decompression support. A local file has separate browser storage from the web edition. Use **设置 → 存档备份** to move a save between them. The verifier exercises the packaged scripts, worker, asset decoding and game loop in Node. Browser and GPU checks are separate.

## Playability and three-player test in v111

[Open the playtest guide](https://tom0dots.github.io/yuanxing-protocol/playtest.html?v=20261204-playability111c). It links to a fresh cockpit opening and a post-EP09 depot session. Each uses separate browser storage; neither replaces the normal journey or the older `systems110` test. No sign-in or participant email is required. Settings → 试玩反馈 downloads a local JSON report with timings, milestones, approximate route positions, graphics/FPS samples and optional comments. Nothing is uploaded automatically. Reports contain no raw saves or account identifiers.

**Three independent human sessions are still pending. M4–M7 remain gated.** Follow [the facilitator brief](tests/playtest-v111.md), let each person play without help, and collect both reports from each player. Browser QA and automated tests do not count as those sessions.

Players can now choose Standard or Low in Settings, including before starting. Low disables dynamic shadows and the depth pre-pass, reduces terrain/view range, and thins/fades distant ground vegetation. Nearby tree meshes, materials, gameplay collisions and interaction ranges are unchanged. Standard remains the default; the selection persists. At the same woodland pose, submitted work fell from 190 draws / 567,295 triangles to 99 draws / 271,669 triangles. These are workload counts, not a whole-game 30 FPS claim. The December 4 Intel Iris Plus measurements were affected by competing CPU/GPU workloads; earlier and later frame-rate samples are not a controlled speedup comparison.

The hatch view now faces the lamp, and the escape instruction contracts after movement. E takes a maintenance-pack battery in the world; full racks still refuse without consuming it. Locked equipment disappears from the HUD and control guide; battery and tow controls appear when relevant. The worn diary gains a calibration page only after installing the fitted correction and trying a held-out throw.

Settings → 存档备份 exports all 18 known current/legacy game storage entries (including Things, migration flags, survey, story, calibration and preferences). Import validates the file, previews it and asks the player to explicitly replace the current save. A write-ahead journal rolls back interrupted or failed imports before game state loads. Unrelated Academy/site data and playtest reports are excluded. Download a backup before clearing browser data or moving to another browser.

Run `node tools/test.mjs` for all game and render-budget suites. GitHub Pages now depends on that same Node test job, so a failed test prevents publication. The renderer, woodland, hardware-shadow, terrain-LOD, weapon/monster VFX and startup suites from `game_source` are included here.

## Physical world systems in v110

[Try the parts depot](https://tom0dots.github.io/yuanxing-protocol/?playtest=systems110&v=20261123-systems110e). This explicit playtest starts after EP09 and saves separately from the story game. The normal game also unlocks the depot after Old Lin installs the stabilizer.

Batteries are persistent objects. EV–04 has four visible rack slots; Z drops or retrieves a cell, E picks one up or transfers it at a socket. One larger item fits in the hand slot. Metal contact, cables and shallow water conduct power; removing a source cuts power immediately. A second cell overloads a single socket. Remove the cells, hold E to rewire, then reconnect. Non-hostile 缝针 creatures drain live equipment and can be drawn away with a dropped battery. Legacy batteries migrate once; overflow is left at the K–09 door, without rewriting the old saves.

Collect the reel at the depot. Hold X to aim and release to throw; once attached, hold X to reel or tap X to detach. Hold R to brace for heavy loads, or toggle the on-screen brace control. Phone players hold and drag the tow button to aim. Early throws have a repeatable distance bias. Fit a correction from four throws at different distances, install it, and use new throws for an independent test. The same spring moves debris and carts, topples a pylon into a bridge, operates pressure plates and winches the mech onto a ledge. A cable wrapped around a powered metal anchor also conducts power.

This is the M1–M3 checkpoint, with depot arrangements 1–8 and 11–12. Creature perception, weather, the event director and Act 1 integration (M4–M7) await a player playtest. New rules run at 10 Hz near the player, cap activation at 300 objects, and add no real-time lights. The existing integrated-GPU renderer remains below the 30 FPS target; this release is not a whole-game performance fix. See [checkpoint validation](tests/world-systems-status.md) for measurements and test coverage.

## Opening and interface in v109

The cockpit now overlays cracked glass on the actual crash gully. While the world loads, an unavailable-view/static display replaces the mismatched canyon concept painting. After connecting power, answer two knocks with two separate presses of E (or clicks); a filtered pair of knocks answers before the hatch release. This exchange resumes between controls and replay preserves campaign saves.

Walking uses one destination-and-distance line. Route recall appears only after leaving the story route, and the nearby E/touch prompt replaces floating interaction labels. AEGIS captions fade after 3.2–6.5 real seconds, including at low frame rates or while paused; hatch release clears cockpit speech. Active repair consoles suppress the surrounding objective/prompt/caption overlays. Lamp inspection is one sentence and its action; the wiring puzzle and last-battery confirmation retain their consequences.

The first filter delivery uncovers a larger fan on the approach-facing façade, sets its fabric strips moving and lights the doorway. The repair panel closes to reveal the result, a motor-start sound plays, and the uneven ventilation settles. Seedlings and beds remain separate later deliveries. These additions reuse existing textures and stay within nine material batches / 4,368 submitted triangles for the refuge and nearby beacon.

Mac measurement on 2026-11-23: Intel i5-1038NG7, 16 GB, Intel Iris Plus through Chrome/ANGLE Metal. At the crash site `(1950,9880)`, heading `-0.48`, camera distance `560`, pitch `0.2`, a 1200 × 728 viewport rendered at 840 × 509 (70%). Settings showed **18 FPS** before pause; five warmed 60-frame windows had a **16.3 FPS median**, 15.1–19.0 FPS range, 35.49 ms median GPU time, 9.12 ms CPU time and 100.3 ms median p95 frame interval. The v108 baseline median was 15.9 FPS; the difference does not establish a rendering speedup. Disabling MSAA gave no reliable improvement and was reverted. Integrated-GPU performance remains below the 30 FPS target. Settings now exposes the actual render dimensions as well as FPS.

Validation: opening timing/debounce/resume/replay and loading-without-audio tests; real-time subtitle expiry; off-route recall; lamp inventory/wiring cancellation and completion; first-delivery visibility and render budgets; existing Act 1 / mountain-route / beacon and save regressions; browser play through the opening and wiring, first delivery, and a 390 px repair-panel layout. Web Audio scheduling is tested; subjective sound balance still needs a listening pass.

## Survey beacons and a growing refuge in v108

After the south relay answers, the next objective leads to six survey beacons spread across the existing road network. Read two ground measurements, adjust the old elevation datum, then validate against a third measurement before publishing the survey. During Act 1 the local K–09 trail stays first; distant survey coverage is a collapsed old chart. The later map links directly to the river, bridge and mountain sketch. The map distinguishes unverified pencil routes from surveyed roads, lamps and facility/cave entrances. An unlocked map is not a guarantee of safe terrain. Previously visited camps remain available for return travel; an old scan keeps its discovery credit without silently completing a new calibration.

Three beacon lockers contain a filter, a pump seal and folding berths. Bring these back to Old Lin at K–09 to uncover the fan, restore the growing trays and shelter two returning technicians. The fan becomes quieter and steadier, the supply lockers stay open after collection, and the repairs persist. The refuge offers repair/save, building entry and a next destination. Its props sit beside the walking path. Shared player traces and the later novel chapters are still future work.

The new state lives in `exo-survey-v1`; the existing campaign, diary and Academy saves are preserved. Edit beacon positions/coverage and supply rules in `dist/exo-survey.js`, panels and the fog map in `dist/exo-survey-ui.js`, and physical props in `dist/exo-survey-render.mjs`. The new models reuse existing textures and add eight material batches / 4,308 submitted triangles around the refuge, with distance culling and no extra lights. The integrated-GPU frame-rate bottleneck remains unresolved.

Validation: all six routes sampled for clearance (2,614 points), 10,174 real ground-motion frames, calibration and independent measurement checks, remote/airborne action rejection, one-time supplies/rewards, save restoration, building access, material budgets, and desktop browser interactions through all three repairs. Run `node tests/beacons-v108.cjs`, `node tests/survey-traversal.cjs` and `node tests/survey-render.mjs`, alongside the existing campaign, guidance and relay checks.

## Playable opening and south relay in v107

**开始冒险** starts inside the damaged cockpit. Restore auxiliary power, release the hydraulic lock when the world is ready, and walk the mech out of the wreck. A maintenance pack and a dark lamp sit along the first bend. **重温迫降** replays this opening without overwriting campaign progress.

One evacuation clue is enough to pick up the trail. Other lamp memories remain optional discoveries. The photo, receiver and workshop interactions play short captions while movement stays active; the diary contains the longer recap. Old Lin now works beside the workshop entrance. The pause screen shows the present objective and completed memories, rather than a nine-item checklist and unplayable chapter roadmap.

Finishing Act 1 opens a complete southbound relay mission: follow the existing bridge and mountain trails, power the summit antenna, align it toward K–09 and make contact. Temporary mech power costs energy; leaving a battery keeps the beacon lit. The physical dish rotates with its controls and the outcome persists. This is a playable continuation, not a claim that all 40 planned episodes are finished.

The new actors reuse existing textures and are batched to six material draws for the mechanic and four for the relay. The previous rendering/performance fixes remain; this release does not claim that the low frame rate on integrated graphics is solved.

Validation includes the cockpit state/save/replay tests, complete ground-route traversal through Act 1 and the mountain relay, physical interaction/resource/alignment gates, legacy-save isolation, bounded render geometry, desktop browser play and a mobile layout check. Run the `tests/*.cjs` files with Node and the renderer tests with `node tests/field-story-render.mjs`, `node tests/guidance-render.mjs` and `node tests/guide-light-integration.mjs`.

## Guidance and standalone game in v106

The main story route starts automatically and stays visible as a named destination, distance, ground chevrons and a persistent objective. Checkpoints detect grounded movement between frames. Story objects remain available until inspected, and the **E** key and touch prompt select the same nearby object. Optional paths still loop back to the main road; **重新指路** restores story guidance after a detour.

Green lamps can be inspected, story lamps reveal the evacuation through nearby belongings, and damaged lamps open the wiring puzzle. A maintenance pack on the crash trail supplies the first repair battery. Taking or returning batteries is an explicit choice; reading a clue never drains its lamp, and cancelling a repair keeps the battery.

`dist/index.html` now boots the game directly through its own UI lifecycle, base styles and saved progress. It does not load Academy scripts, mount the course home page or use Academy progress. The old lesson app is retained only at the separate `academy.html` entry. Existing game saves and the latest terrain, cockpit and staged mech development are preserved.

## Visual assets and editing sources

Browse the [visual asset library](VISUAL_ASSETS.md) for concept art, editable Blender models, terrain tiles, textures, fonts and their provenance. The [file manifest](visual-assets-manifest.json) lists every included asset and its checksum. Runtime game files remain in `dist/`.

## Broken-up open ground in v105

Open ground no longer reads as one flat sheet. The terrain scans repeat every 3 m and the colour drift spans about 200 m; the ground shader now fills the gap with 15–130 m patches of stony pavement, drained paler grit and mineral staining, graded to the wet basalt palette. The patches follow the existing regional masks: thinner under grass, colder in the ash basin, absent under snow and standing puddles, more stone on the exposed summit, less on roads. Cave floors and steep rock faces are unchanged.

The layer reuses the existing rock and trail scans: two extra low-frequency texture reads per ground pixel, with no new textures or downloads.

## Staged mech development in v103

The mech now starts with only the **pulse gun (F)**. The other systems are developed one at a time, in a fixed order, from two kinds of material:

| Stage | Unlocks | Cost |
|---|---|---|
| 1 | Jet pack: flight (**V**) and jet boost (**Space**). Before it, Space is a slower leg sprint | 6 能源晶核 energy cores · 8 合金 alloy |
| 2 | Beam saber (**J**) | 10 energy cores · 14 alloy |
| 3 | Missile cannon (**K**) | 16 energy cores · 22 alloy |

Defeated creatures drop modelled loot: an energy core in a cobalt cage and a strapped alloy salvage bundle. Each kind drifts to the mech when it is close. Tougher creatures drop more. First-time discoveries, such as regions, facilities, records, power relays, beacons and cores, also give materials. Existing saves receive a one-time credit for exploration they had already done. Develop systems in **Esc › 我的机甲**. Alloy can still be spent on field repairs. Progress is saved in the browser (`exo-armory-v1`). The drop models are generated by `tools/build-material-drops.py`.

## Combat and presentation in v92

Targets now distinguish detection, obstruction and actual firing range. Use **T** / **换目标** to switch targets. Optional aim assistance, automatic combat framing and a distance slider are available in Settings; the mouse wheel also adjusts distance. Branches close to the camera fade to keep the pilot visible.

Enemy hits now produce directional flinches, guarded stagger and a visible collapse. The existing detailed hero has clearer material contrast, slope-aligned feet, turning steps and more weight in movement and recoil. Enemy armor and windups are easier to read against the ground.

An abandoned maintenance stop on the existing freight road provides a compact encounter with clear escape lanes, outcrops, a damaged cart and scattered equipment. To try it immediately, open **暂停 → 沿途工具 → 想换个玩法？ → 战斗练习**, then choose an enemy. It also exists in the open world. Existing story progress, the v91 route and detailed vegetation remain intact.

## Story route in v91

The first act follows the crash valley, broken road, woodland clues, two memory stops, K–09 and its eastern defense approach. Three optional loops hold environmental discoveries and rejoin the main path. The local map highlights the story destination; the wider world stays available in the regional overview.

Major landmarks are farther apart, with wider lamp spacing and natural vegetation transitions. Existing detailed models, textures, startup improvements and browser saves are preserved. This reorganizes the existing first nine playable episodes; it does not add the planned later chapters.

## Loading improvements in v90

The game prepares the detailed world in short stages with visible progress, instead of rebuilding a fallback world while loading. Models and textures use smaller lossless downloads, with original files retained for compatibility. Model detail, texture resolution, vegetation and quality settings remain unchanged.

The final local startup check reached the world in 12.3 seconds (previously 30.2 seconds), with the longest main-thread pause reduced from 8.23 to 0.84 seconds. Actual loading time depends on device and connection.

## Run locally

Run `python3 -m http.server 8000 --directory dist`, then open http://localhost:8000/ .

## Publish an update

Replace `dist/` with the next validated game build and push to `main`. The included GitHub Actions workflow deploys `dist/` to GitHub Pages. In Settings → Pages, the publishing source is **GitHub Actions**.

Progress is saved in each player's browser. The GitHub Pages address uses separate saved progress from the [original game address](https://ai-academy-tom.tom0dota.chatgpt.site/).
