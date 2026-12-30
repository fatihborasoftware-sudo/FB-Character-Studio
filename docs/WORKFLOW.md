# Public learning workflow
1. Read the source licenses, preserve credits and verify hashes.
2. Establish neutral anatomy, joint landmarks and ground. Inspect front, side, rear. Do not substitute a private photo or copyrighted reference.
3. Use original geometry for actual 3D turntables and deterministic particle samples. Compare render modes at a fixed angle, one WebGL renderer where possible.
4. Verify neutral bone alignment, normalized skin weights and isolated deformation before claiming a rig. Static posed geometry and turntable are not full animation.
5. Keep previous versions, rebuild generated HTML, update master, docs and QA together. Test all controls. Audit data, sources and licenses before any public release.
6. Female F003-public static pose and procedural scalp/bun are distinct from private hairstyle. Khoa V5 limited half-body motion; V10 neutral full body only.
F004-public: isolate approved anatomy from hairstyle, garment and shader iterations. Source weights and landmarks are static. The female build-geometry.cjs refits only the briefs surface; verify-baseline.cjs compares body/eyes/top/landmarks to earlier release. build-hairstyles.cjs asserts exact shared body buffers for each hairstyle. Long hair preserves original UV seams and alpha-aware sampling (84,000 points), with CC BY 4.0 attribution. One renderer/scissor views, shared scale, soft directional key/fill and local natural shadow approximation, no expensive post-process. Confirm every option from front/side/rear, mode switch and zoom. Use source headers, not pack label alone. No tested rig, hair simulation or medical claims.

Navel detail: enhance existing anatomical depression through local front-surface shader contrast; no silhouette or pose changes. Review neutral front and three-quarter.

F005: preserve exact F004 human, eyes, garment and shader branches; modify only long-hair geometry/material, retain CC0 bob/bun geometry, licensed source normal map and attribution. Rebuild texture derivatives, geometry and hairstyle datasets, compare SHA equality with previous release via verify-f005.cjs. Use Hair Detail camera and matched Face Detail camera to inspect front, side, rear, crown, fringe and ends. No simulated strands or hair physics claim.
