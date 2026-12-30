# Render layers workflow — read first
One approved character, five separate display levels. Each model/motion update must simultaneously propagate to every layer before review. No new rig, duplicate canvas, incompatible body copies or separate physics loops.
1. Construction / Rig single view: actual source landmarks and ghost mesh.
2. Black & White three-stage: original graphite (default; shader unchanged).
3. Color Study three-stage: original color materials, construction guides.
4. Realistic Render Studio single viewport: distinct authored studio material and lighting, one large viewport, same orthographic vertical framing and motion; independent materials, not a separate character. Face/Portrait detail available. No claim of photorealism.
5. Hologram: original three-stage with cyan particles and heart; same shared deform.
Shared state: source geometry, motion and rig data, hair, body-fit, camera angle, detail/scale, pause/animation phase, eyelid. Switch layer without resetting any. Only selected layer rendered, one WebGL renderer/canvas. At fixed paused pose switch all layers to visually compare. Original graphite round-trip must be pixel exact and no drawing-buffer resize. For future materials add a separate layer, retain all previous styles. Read PANEL-CODING-RULES.md before coding. Rebuild generated HTML, update hub/README/MD/QA/licenses/checksums together. Test all layers at same fixed view/pose. Only publish user-approved candidate. Merge localized edits onto newest stage; never overwrite motion changes with older files.

F017: all layers use actual F016 stairs, F015 gait, F014 diaphragm, F013 relaxed hands. Keep canonical three-column vertical framing in single view (horizontal frustum only expands).

F018: Natural hip movement joins shared gait, same phase/positions across all five layers. Verify neutral graphite round-trip exact, paused natural and original gait comparison, second tread and selectors; no material changes.

F019 upper-body coordination: verify the same paused torso motion against the original gait, and preserve neutral layer round-trip and all lower-body transforms.

F020: inspect the same paused phase across Construction/Graphite/Color/Realistic/Hologram and all four hairstyles; toggling Hair motion does not change gait phase or camera. Sampled hologram hair membership comes from source triangles, not inferred particle colors.

F021: test generated line/particle parameter parity, same paused phase across styles/layers, second-tread regression, neutral reset, and no added external assets. The additional curves use actual shared head transforms and source hair deformation.

F022: preserve previous five layers, add sixth Gym mode with an independent fragment shader over exact shared vertex deformation. Use six-layer same paused gait and neutral graphite round-trip QA, verify ponytail points and strands, exercise Gym stair/idle/breath, document any untested controls and limitations.

F023: verify monochrome prior-to-current comparison at exact same 45-degree torso/camera/hair; test selected red and Legs detail, all six paused layers, actual stair bend, neutral pixel round-trip. Record true shading relief vs mesh/medical claims.
