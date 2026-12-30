# FB Character Studio
**A free, browser-based anatomy and character-development laboratory by FB Software Solutions.** Learn how a digital human develops from neutral geometry, through particle rendering, to carefully verified motion.

## Explore the work
Download the repository ZIP, extract the complete folder (including LICENSE, LICENSES.md and licenses/), then open index.html in a WebGL-capable browser. GitHub's source viewer does not execute HTML. The classic-script demos bundle local assets. Direct file:// opening is intended but was not verified by the browser controller. The verified alternative is local HTTP: from the extracted root run node serve-local.cjs (or python -m http.server 8000 --bind 127.0.0.1), then open http://127.0.0.1:8000/ in Chrome. No internet connection is required after extraction.

| Study | What you can explore | Demo |
|---|---|---|
| Khoa V10 full body | Real 360° geometry, sculpted proportions, red particle heart, Standard/Premium rendering, close-up | [HTML](khoa/10-Premium-Render-V10/index.html) |
| Khoa V5 half body | Experimental weighted 16-bone idle, breathing, glances and skeletal overlay | [HTML](khoa/03A-Idle-V5/index.html) |
| Female F020-public | Five shared render levels, source-weighted hands, diaphragm breathing, smooth treadmill walk with natural hip transfer and upper-body counterrotation, real stair ascent and four hairstyles | [HTML](female/index.html) |

## Development milestones
Khoa: V1 turntable, V2 neutral skeleton, V3/V4 red cardiac study, V5 weighted half-body idle, V6–V9 procedural full-body studies, V10 rendering refinement. Full-body skinning/walking is not complete.
Female: F003 anatomy-study workflow combines licensed MakeHuman CC0 geometry, statically baked weighted pose, modest fitted clothing and synchronized three-angle comparison. F004-public established and F005-public preserves the F003 human body, face, eyes, top and landmarks byte-for-byte; refits only briefs, adds natural soft body shading, more detailed graphite facial rendering and four genuine 3D hairstyles. Use the HAIR STYLE selector in the top bar; long hair is the default. Portrait → Face Detail → Full Body cycles synchronized zoom. F005 adds a dedicated HAIR DETAIL camera for crown, profile, rear and tapered ends; long hair has refined fringe, crown refinement, alpha coverage and licensed normal-map strand highlights. It is not an exact private reference reconstruction or tested animation rig.

## Reproduce the demos
Node.js, no npm packages needed:
    cd female
    node build-geometry.cjs
    node build-hairstyles.cjs
    cd ..
    node build-demos.cjs
For the tested route, run node serve-local.cjs from the extracted repository root and open http://127.0.0.1:8000/; Python fallback: python -m http.server 8000 --bind 127.0.0.1. Direct file opening remains unverified.
No API keys, network runtime or account needed. To regenerate the optimized CC BY diffuse/alpha and normal-map derivatives from the included original PNGs, optionally run python build-hair-texture.py in female/ with Pillow installed before geometry/hairstyle generation.

## Learn with the workflow
[Build workflow](docs/WORKFLOW.md) · [Character anatomy study skill v1.0.0](skills/character-anatomy-study/SKILL.md) · [Verification](docs/QA.md)
The skill teaches neutral anatomy, continuous licensed topology, posture landmarks, synchronized graphite rendering, real particle studies, and honest separation of static turntable, neutral bones and weighted motion. Keep past versions, change only one feature per review, verify visuals and controls, and avoid claiming untested capabilities.

## License and acknowledgments
Original code, documentation and skills are MIT. Khoa mesh is Diego Luján García's Male Full Body Ecorche, CC BY 4.0, cropped/decimated/quantized by the upstream project. Three.js is MIT. MakeHuman core meshes/targets/eyes/weights, Wolgade fitted clothes and MRT bob assets are CC0. Long hair by 04saken is CC BY 4.0, including fitted mesh, diffuse/alpha texture and derivatives. See [LICENSES.md](LICENSES.md) for detailed provenance and required attribution and [LICENSE](LICENSE) for original code terms. Free use includes commercial reuse under each applicable license; preserve credits. This release is not a production rig, medical model or live FB Server deployment.
## F006 movement proof
On the Female study press IDLE OFF to enable restrained upper-body idle: gentle breathing/shoulder motion and slow head glances. LOOK LEFT/RIGHT ease toward a small anatomical head turn independently of the camera. NEUTRAL eases back; RESET restores exact neutral and front. The head/breath displays are animation-control values, not physiological measurements. Keep the camera paused to see actual movement. All three graphite stages and the optional selected-hair particle view use the same source-derived weighted transforms. Hair and eyes follow the head as rigid local surfaces; clothes receive barycentric source weights. Feet, pelvis and knees are stationary. Four-joint upper-body proof only; no lower-body gait, IK, independent fingers, facial expressions, hair physics or production rig claims. Historical internal comparison: verify-motion.cjs compares the exact F005 female folder for neutral source data, planted feet, finite transforms and weight normalization. No user-specific photo or private reference included.

## F007 visible breathing comparison
Breathing demo starts automatically on the female study. Keep camera fixed, especially PROFILE, and watch the INHALE/EXHALE meter cycle approximately every 4.8 seconds. INHALE HOLD lets you inspect peak expansion, NEUTRAL eases all breathing away, and RESET immediately restores exact neutral/front. IDLE mode retains subtle head glances with the same breathing. A localized actual 3D ribcage and abdomen displacement field runs before the existing source-weighted transforms; garment and selected particle surfaces use that same field, and normals are recomputed from tangent differences. It is not an image stretch or camera effect. At peak, recorded model surface displacement is about 25mm chest forward, 7mm back, 9mm side, 13mm abdomen and 8mm shoulder rise; stationary pelvis/knees/feet. These are prototype geometry measurements, not medical physiology. F006 neutral assets, hair and skin bindings are unchanged. Historical internal comparison: verify-breath.cjs requires the exact unpublished F006 female folder; see the included breathing-numeric-qa.json.

## F008 treadmill walking proof
On opening, the female viewer starts a slow in-place walk in PROFILE. The model is not navigating a real-world environment: moving ground marks are the treadmill reference, and feet move relative to that belt. WALK toggles gait, PAUSE WALK freezes it, STEP A/B show opposite planted support and swing poses, SPEED controls both gait and belt (0.75×, 1×, 1.25× available), FRONT/PROFILE independently change camera, and RESET restores exact neutral/front. Breath Demo and head glances remain separate modes. Fourteen source-derived joint transforms use adult official source weights on unchanged approved F007 mesh; two-bone leg IK targets heel-strike, stance, toe-off and swing, with source-sole pitch compensation, root height fitted to reach and opposite arm swing. Garment proxy weights and selected hair particles share deformation; head-local hair has no physics. The 1× prototype is deliberately slow: 1.32s cycle and 0.452m/s virtual belt, not an average-speed claim. Numeric fixed-belt contact QA and actual Chrome poses checked, but no production collision, independent fingers, or environment navigation claim. See docs/QA.md.

## F009 ankle and toe articulation
This separate improvement preserves the approved anatomy from F008. Select WALK, pause, then choose HEEL STRIKE, MID STANCE or TOE OFF. FEET DETAIL gives a synchronized profile close-up. Separate source-derived ankle and toe-chain deformation, with actual weighted sole-sample contact correction, makes heel roll and toe push-off visible. It remains an in-place slow treadmill study, not motion capture, clinical biomechanics, a production rig or root locomotion. Historical internal comparison: verify-walk.cjs expects the exact F007 female folder (not F008); see walk-numeric-qa.json.

## F010 optional body fit
Use BODY FIT in the top controls: Original remains the default; Slightly fuller applies a subtle localized upper-torso fitting variation to the existing adult model and its fitted top, with no changed clothing coverage. The same shared real 3D deformation is applied before breathing and gait skinning in all graphite panels and particle mode. Select Original to return exactly to the earlier form. Historical internal comparison: verify-body-fit.cjs requires the exact unpublished F009 female folder; see body-fit-numeric-qa.json. This is an optional fit demonstration, not a physical garment simulation.

## F011 natural eyelid blinking
Blinking starts enabled. To see it clearly, RESET, select Original swept bun or Blunt bob, FRONT and PORTRAIT then FACE DETAIL. BLINK NOW plays a slowed eyelid motion; LIDS CLOSED freezes the actual modeled closure; LIDS OPEN returns to open and disables automatic blinking. BLINK ON/OFF toggles natural 295ms blinks at varied 3.0–6.2s intervals with occasional doubles. It continues independently of posture or the camera. Upper and lower eyelids deform using official CC0 source pose-unit rotations and skin weights, instead of hiding, recoloring or scaling eyeballs. The 84K particle variant receives interpolated lid deltas but the scattered points cannot resolve the crease as clearly as shaded graphite. Use shaded views for eyelid inspection. Historical comparison: verify-blink.cjs requires the exact F010 female folder, published at commit bf13a5f2681d64cc7be971b0c890c0ad2dc84f4f. This is not a single-ZIP check; see blink-numeric-qa.json.

## Checks from one extracted ZIP
Run these from the extracted repository root before rebuilding:
```sh
node verify-offline-links.cjs
node -e "const fs=require('fs'),c=require('crypto');for(const l of fs.readFileSync('SHA256SUMS.txt','utf8').trim().split(/\r?\n/)){const [h,p]=l.split('  ');if(c.createHash('sha256').update(fs.readFileSync(p)).digest('hex')!==h.toLowerCase())throw Error(p);}console.log('PASS all checksums')"
```
These check relative demo links, inline scripts, and integrity of the complete downloaded release. The numeric QA reports are included under female/. Historical compare scripts require their exact earlier input folder; some inputs were internal and never published, so those scripts are not promised to run from a single ZIP. Do not substitute an arbitrary baseline. After regeneration, generated-file hashes may change; compare the original download before rebuilding.
## F012 safer, simpler panel
Read [Panel coding rules](docs/PANEL-CODING-RULES.md) before making changes. Appearance, Movement and View are grouped; choose Rest/Idle/Breathing/Walking, pause/resume motion independently of Rotate, choose Detail, and open Advanced inspection for gait phases, breathing/head, eyelid holds and speed. Blink defaults off; reset returns to neutral and disables auto blink. Earlier shape, skinning, body fit, gait and eyelid data unchanged. Fixed-height status and dimension-checked renderer resizing prevent needless layout/buffer resets. Exact user-device flicker was not reproduced; real local frame tests verify eyelid changes stay within the eye region.

## F013 relaxed hand pose
The default relaxed pose uses 30 official source finger joints with graded MCP/PIP/DIP flex and mild thumb opposition, and source-weighted gentle wrist abduction to keep the fingers clear of thighs. Detail → Hands shows both hands at the same scale across the three stages. Advanced inspection → Hand pose offers Original straight or Relaxed curl. Original anatomy assets remain byte-identical. The chosen rest-space hand pose follows weighted arm swing in walking and particle mode; this is not a grasping or individually animated finger controller. Verify from female/ with node verify-hands.cjs <F012 female folder>. Blink defaults off and the F012 controls retained.

## F014 diaphragmatic breathing correction
Select Movement → Breathing, Side and Detail → Torso. The abdomen expands gently on inhale and relaxes on exhale; lower ribs accompany it and upper torso rises subtly, but the selected chest fit does not inflate. Advanced inspection → Inhale hold and Rest pose for direct comparison. All approved source geometry, fit selection, hand, blink and walk are preserved. Verify numerical deformations from female/ with node verify-diaphragm.cjs <F013 female folder>. This is a natural-looking limited kinematic study, not clinical breathing simulation.

## F015 smooth weighted walking
Side → Movement: Walking shows a slower 1.50s cycle with controlled pelvis excursion, matched-velocity swing and continuously eased heel/toe rotation; relaxed arms, hand pose and weighted sole contacts retained. Front and optional hologram share the exact motion. Numeric comparison against F014 uses node verify-smooth-walk.cjs <F014 female folder>, plus verify-walk.cjs for geometry/contacts. See [Render layers](docs/RENDER-LAYERS.md): updates must propagate across every supported format; color and realism are not included/verified in this stage yet.

## F016 true stair ascent
Movement → Stair climb opens the fixed Side view with two physical 15cm risers and 32cm tread. The 4.35s sequence alternates left first tread, right second tread, left closes on top; ends on the landing. Pause/resume, Replay stairs and Reset pose. Advanced inspection → First tread / Second tread / Top landing, plus Feet detail for contact. Real root moves ~0.605m forward and 0.289m up; two-bone IK places feet on real, static stairs. No treadmill belt or camera-follow trick in this mode. Verify from female/ with node verify-stairs.cjs <F015 female folder>. One limited predefined ascent, not a general stair/pathfinding/physics controller.

## F017 five synchronized render layers
Select Construction/Rig, Black & White (default), Color Study, Realistic Render Studio or Hologram. All share F016 stair world motion, F015 gait, F014 diaphragmatic breathing, F013 hand poses, hair, body fit and eyelids. [Open Realistic Render Studio](female/index.html?layer=realistic) or switch levels in the same panel while paused to compare. Realistic Studio uses authored procedural material and existing credited hair textures, no photo skin textures. [Read render layer workflow](docs/RENDER-LAYERS-WORKFLOW.md). Verified F017 release; publication is recorded in the repository commit history.

## F018 natural hip weight transfer
Default Walking now includes subtle alternating pelvic translation, small axial rotation and controlled stance-side hip lift with compensating torso and shoulder swing. Use Front or a three-quarter view (Advanced inspection +15° increments), Movement → Walking. Advanced → Hip movement compares Natural weight transfer versus Original gait at the same paused phase; resume if desired. Original gait mathematically preserved; stair mode unchanged. All five shared layers carry the same pose and motion. Verify from female/ with node verify-hip-sway.cjs <F017 female folder>, verify-walk.cjs and verify-stairs.cjs. A natural slow walking study, not motion capture or clinical biomechanical simulation.

## F019 natural upper-body motion
Choose Walking, Natural gait, and Torso or Portrait detail. Source-weighted chest and shoulders counterrotate with the pelvis, with stabilized head and cleared hands. Original gait remains available. Five layers share the same motion. This is a restrained learning proof, not independent breast or hair physics.

## F020 hair flow and strand detail
All four styles now have distinct rest-space tip flexibility with scalp roots fixed, including submillimeter swept bun, restrained bobs, and longer shoulder-length shag with softly lagged tips. Select Walking and Hair detail; toggle Hair motion to compare at the same paused pose. Long hair keeps its credited diffuse/alpha and normal assets; the bobs and bun gain directional procedural strand shading. The same source hair masks drive all five visual layers, including the actual sampled hair points. This is a bounded procedural animation proof, not simulated strand physics or a collision solver.
