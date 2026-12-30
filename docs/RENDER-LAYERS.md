# Render layers — one shared model, every format
User rule: whenever the character is updated, update all supported formats. Shared geometry, skin weights, finger/eyelid/body-fit and breathing deltas, hairstyle and motion state are authoritative. Visual layers only control material/lighting/presentation. Use one active renderer, no independent duplicate characters or rigs.
- Level 1: Construction / anatomy rig (actual shared geometry, visible joint guides).
- Level 2: Graphite study (approved warm-paper shading; default).
- Level 3: Color study (separate visual style; integrated F017).
- Level 4: Realistic render studio (separate realistic material/lighting; integrated F017).
- Level 5: Hologram (shared sampled particles and same deformation, explicitly limited fine detail).
A new visual style must not alter approved older layer output. Motion/anatomy updates must propagate to all; test selected hair, Original body fit, relaxed hands, blink safety, breathing, gait, stairs when available, front/side/reset and each layer. Record exact version, manifest and test results. If a layer isn't integrated or tested, label it pending; never claim all modes verified. Preserve previous stages, no public push before approval.
F016 adds true stair geometry and ascent state. All current construction/graphite/hologram share fixed stairs and exact pose. F017 integrates Color Study and Realistic Studio using the same stair groups and shared animation state. Vertical framing is computed from canonical three-column aspect even in single viewport; only horizontal projection expands. See RENDER-LAYERS-WORKFLOW.md.

F018 natural pelvic sway propagates across all five integrated visual levels from one shared WalkEngine root and weighted pose. Same paused phase and pelvis diagnostic confirmed across layers, staircase pose unchanged. No visual-only reshaping of anatomy.

F019 - source-weighted torso motion is shared by all five layers; no duplicated geometry or layer-specific pose. Original gait remains preserved.

F020 adds exact hair source masks and shared phase-based tip deformation, plus style-specific strand shading. All five layers use same hair pose; visual styling differs only. Preserve F019.

F021 adds exact-anchor tapered 3D flyaways, distinct delayed tips and grouped hair deformation in shared motion. Solid layers use line curves, hologram uses corresponding ten samples each. Natural retains F020, Off disables motion. One renderer.

F022 adds 06 Gym Mode as independent single studio view, white background, original procedural anatomy fibers, black athletic garments and selectable focus. Shared source high ponytail works in every mode. Entering temporarily chooses ponytail, exiting restores earlier hairstyle; no other geometry/rig change.

F023 improves only Gym material via original tapered chart fields, directional fascicles and surface-gradient normals. Shared six-layer pose and prior materials unchanged; Legs detail and direct Gym link provided.
