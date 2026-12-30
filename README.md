# FB Character Studio
**A free, browser-based anatomy and character-development laboratory by FB Software Solutions.** Learn how a digital human develops from neutral geometry, through particle rendering, to carefully verified motion.

## Explore the work
Download or clone this repository, then open [index.html](index.html) in a WebGL-capable browser. GitHub's source viewer doesn't itself execute HTML. Each demo bundles its code and assets for offline use.

| Study | What you can explore | Demo |
|---|---|---|
| Khoa V10 full body | Real 360° geometry, sculpted proportions, red particle heart, Standard/Premium rendering, close-up | [HTML](khoa/10-Premium-Render-V10/index.html) |
| Khoa V5 half body | Experimental weighted 16-bone idle, breathing, glances and skeletal overlay | [HTML](khoa/03A-Idle-V5/index.html) |
| Female F003-public | Synchronized construction, soft/deep graphite and hologram on real adult topology | [HTML](female/index.html) |

## Development milestones
Khoa: V1 turntable, V2 neutral skeleton, V3/V4 red cardiac study, V5 weighted half-body idle, V6–V9 procedural full-body studies, V10 rendering refinement. Full-body skinning/walking is not complete.
Female: F003 anatomy-study workflow combines licensed MakeHuman CC0 geometry, statically baked weighted pose, modest fitted clothing and synchronized three-angle comparison. Public edition replaces third-party hairstyle with an original procedural scalp/bun. It is not an exact private reference reconstruction or tested animation rig.

## Reproduce the demos
Node.js, no npm packages needed:
    cd female
    node build-geometry.cjs
    cd ..
    node build-demos.cjs
Open index.html or serve locally: python -m http.server 8000
No API keys, network runtime or account needed.

## Learn with the workflow
[Build workflow](docs/WORKFLOW.md) · [Character anatomy study skill v1.0.0](skills/character-anatomy-study/SKILL.md) · [Verification](docs/QA.md)
The skill teaches neutral anatomy, continuous licensed topology, posture landmarks, synchronized graphite rendering, real particle studies, and honest separation of static turntable, neutral bones and weighted motion. Keep past versions, change only one feature per review, verify visuals and controls, and avoid claiming untested capabilities.

## License and acknowledgments
Original code, documentation and skills are MIT. Khoa mesh is Diego Luján García's Male Full Body Ecorche, CC BY 4.0, cropped/decimated/quantized by the upstream project. Three.js is MIT. MakeHuman core meshes/targets/eyes/weights and Wolgade fitted clothes are CC0. See [LICENSES.md](LICENSES.md) for detailed provenance and required attribution and [LICENSE](LICENSE) for original code terms. Free use includes commercial reuse under each applicable license; preserve credits. This release is not a production rig, medical model or live FB Server deployment.