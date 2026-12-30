# Mixed licenses and provenance
Original project code, new demo code, workflow and skill documentation: MIT (LICENSE). Khoa renderer adapted from [face-of-the-server](https://github.com/fatihborasoftware-sudo/face-of-the-server), MIT; retain original notice.
Khoa bust: "Male Full Body Ecorche" by Diego Luján García, [source](https://sketchfab.com/3d-models/male-full-body-ecorche-ab11ebff89224f03bd75efede1164cf6), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Mesh file khoa/01-Turntable/mesh-data.js and embedded copies retain CC BY 4.0. Upstream cropped bust, decimated and quantized; release samples as particles, adds original procedural lower-body extension, heart and separate motion/render code. No full uncropped source included. Keep attribution; no endorsement implied.
Three.js r128 MIT, copyright 2010–2021 three.js authors, [notice](https://github.com/mrdoob/three.js/blob/r128/LICENSE); licenses/THREE-MIT.txt.
Female F003-public: MakeHuman Community [official source](https://github.com/makehumancommunity/makehuman), CC0 1.0 bundled assets per [license](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md); full text included. Base mesh Git blob d26635e9326e3cca30778fd7b9c00062b03cce09, macro targets, skeleton/weights, official low-poly eyes. Wolgade top/briefs geometry and maps CC0 from [official underwear pack](https://files.makehumancommunity.org/asset_packs/underwear01/underwear01_cc0.zip), original headers retained. No MakeHuman application code imported. Original pose/fitting/sample/viewer code. Procedural scalp/bun uses core CC0 geometry and original code; third-party hairstyle with ambiguous license excluded, including any derived mesh/HTML. Generated geometry retains applicable asset terms. No private references or original full project history included. No trademark grants.
## Female F004-public hairstyle and rendering additions
- Original procedural swept bun uses the CC0 MakeHuman scalp topology and project code, smoothed hairline and denser original bun. No ambiguous Elvaerwyn asset or derivative from the private study.
- MRT (Toigo), Bob_Blunt and inverted bob with bangs, individual MakeClothes headers CC0. Original maps/meshes retained from [official hair asset pack](https://files.makehumancommunity.org/asset_packs/hair01/hair01_cc0.zip), [pack index](https://static.makehumancommunity.org/assets/assetpacks/hair01.html). Fitted and rendered in graphite; no source texture assets used for these bobs.
- 04saken, "o4saken_long01", long hair mesh and diffuse/alpha texture, same official hair asset pack/index. Individual map header explicitly [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), retain author, source, license and modification notice even though pack listing groups assets more broadly. Modifications: fitted to adult posed mesh, UV seam-preserving repack, texture resized from 2048 to 1024, grayscale shading and alpha cutout, deterministic alpha-aware particle sampling. Original map, OBJ, material metadata and diffuse PNG retained in female/source/; original normal map was not used in F004; F005 includes this matching source normal map and resized derivative with the same CC BY 4.0 creator/source/license attribution. Generated styles.js, long-hair texture/alpha derivatives and embedded female/index.html contain CC BY 4.0 derived assets; original project code remains MIT. No endorsement implied.
- Exact hashes retained in SHA256SUMS.txt. Khoa license and source unchanged. No private reference files, private paths, or ambiguous hairstyle sources distributed.

F005 hair-only additions: 04saken's o4saken_long01_nrm.png from the same official pack and original material metadata; copied with original attribution and CC BY 4.0, resized normal derivative hair-long-normal.png, embedded hair-texture.js and female/index.html. Modified long-hair vertices near crown/fringe; dithered alpha cutout and matching probabilistic particle sampling. Original code remains MIT. No ambiguous or new third-party hairstyle introduced.

F006 motion proof uses the already-included MakeHuman CC0 official adult default.mhskel and default_weights.mhw, aggregated into root/chest/neck/head influences on the baked approved neutral mesh. Original GPU skinning, animation, QA and source-derived weight processing code MIT; source and existing hair asset licenses/attribution unchanged. No new third-party assets or MakeHuman application code imported.

F007 adds original MIT code for localized 3D breathing displacement, morph normals, controls and verification. Existing MakeHuman CC0 weights, adult anatomy/garments, CC BY 4.0 hair and prior attribution unchanged. No new external asset.

F008 original walk-engine.js, GPU deformation and QA code MIT. Official MakeHuman CC0 adult skeleton/weights already included; additional 14-joint aggregate and source-sole clearance data derive only from existing source and approved rest mesh. No new external asset. Existing garment and hairstyle asset credits/licenses unchanged.

F009 adds no new upstream assets. The separate toe-chain aggregates and foot pivots are derived from the already-included official MakeHuman CC0 rig joint data and weights. The contact and deformation code is original MIT; existing third-party licenses and credits unchanged.

F010 optional rest-space fitting variation is original MIT code; no added third-party assets. Existing CC0 and CC BY 4.0 attribution remains unchanged.

F011 includes MakeHuman official face pose-unit data authored by Data Collection AB, Joel Palmius, Jonas Hauquier (2020), license CC0 in the source JSON and bundled assets license. Source: https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data/poseunits (face-poseunits.json and face-poseunits.bvh); source SHA256 recorded in female/SOURCE-SHA256.txt. These are graphical pose assets only, not MakeHuman AGPL application code. Original parsing, weighted deformation, timing and verification code is MIT.

F013 derives hand-pose deltas from existing official MakeHuman CC0 skeleton and weights; no new source assets. Original hand posing code MIT.

F014 modifies original MIT breathing-mask and upper-body motion code only; no new external assets.

F015 smooth motion refinement modifies original MIT gait code only; no new external assets.

F016 stair engine, physical box treads and contact verifier are original MIT code, reusing existing CC0 source rig data. No new third-party assets.

F017 adds only original MIT UI/material shader code, no new external assets, skin photos or private reference materials. Earlier verified MakeHuman CC0 and credited hair textures and mesh licenses unchanged.

F018 original MIT gait timing/rotation and geometry clearance verifier; no new third-party assets.

F019 changes original animation code and documentation only (MIT); existing licensed geometry, textures and credits unchanged.

F020 original hair-motion and shader code is MIT; no new external assets. Existing CC0 MakeHuman/Wolgade/MRT hair and 04saken CC BY 4.0 asset/texture credits preserved.

F021 adds original MIT procedural strand geometry and shared shader code. No new third-party asset; F020 credits preserved.

F021 final strand root mask is a derived boolean eligibility table generated from previously credited 04saken CC BY 4.0 alpha/UV assets; attribution retained. Crown/end curves are original MIT procedural code.

F022 uses existing MakeHuman CC0 scalp topology with original authored procedural ponytail geometry and strand code (MIT), original procedural Gym rendering code (MIT), existing licensed clothing, mesh, hair/texture credits unchanged. No supplied reference images, artwork, logos or watermarks bundled.

F023 original MIT shader/material/measurement and QA code, no external assets or copied reference images. Previous geometry/rig/hair/texture licenses unchanged.
