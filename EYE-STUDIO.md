# Eye Studio 1.1

## Night boost

Core 1.1 changes the shared boosted response for all previously boosted packs. Keep your previous Core to roll back. Unboosted packs and Fixed retain their old response. The shader estimates scene lighting, so the game clock alone cannot determine the result. The preview is illustrative.

The Aurora example uses the unconverted source at 150% with Night boost on, Adaptive Mask at 0% protection and 80% softness. Begin with Soft, then compare Strong and Fixed without moving the camera. Intensity is relative to the loaded RGB. Applying 200% to a previous 75% export produces 150% of the original RGB. Reload the original to avoid layering masks.

## Adaptive Mask

Build Core 1.1 from a clean shader, switch off earlier Core versions, enable the new Core and restart. Load the original eye pack. Select Adaptive Mask under Emission shape, then turn on Preview mask. Verify that the pupil, dark lines and area outside the iris are black. The automatic circular fit can miss irregular eyes. If the edge is wrong, switch back to Original.

Dark protection sets the brightness below which glow is blocked. Mask softness controls how gradually emission increases above that threshold. Try 12% and 35% with 75% intensity and Night boost off. Check Reference in game before increasing intensity. Strong emission can still wash out highlights.

This mode requires one readable BGRA8 Base and one Multi map with recognized paths. It uses the strongest color channel and luminance to cap the red channel of a copy of Multi, then regenerates red mip levels. Base, Normal and other Multi channels stay intact. The mask is baked into the exported pack and uses the Original shader mode. Reopen the original input for adjustments. Preview mask only changes the display. Textures only bypasses masking.

Enable two Luminis components. Keep Core 1.1 at priority 3 and use the converted eyes at 4, above any overlapping face material. Keep the character's normal face dependencies. Disable the original eye mod, older overlays, Boost Check and competing iris shader packs. Restart after changing shaders. Keep REST disabled during testing due to earlier redraw crashes.

On desktop, Import eyes expands in the left column. Adjust emission in the middle and watch Eye preview on the right. On smaller screens, the preview sits beside or directly above Customize glow.

Open the standalone HTML or `builder/index.html` in a modern browser. Load a compatible ZIP-format eye PMP, TTMP or TTMP2. Select your race, gender, clan and face in Character. Each menu uses the available faces in the pack. Check the selection when changing packs. Select the eye style and, if present, the texture pattern. Material inspection shows the exact path. Download the converted eyes. Each export contains that variant's referenced textures plus Reference, Soft, Strong and Fixed materials. Recognized XL night presets load together automatically. Choose one in Penumbra. New conversions default to Reference. For another artwork variant, export again. Preserve the original archive. To revert, disable converted eyes and Core, restore the original and restart.

For Windea select Teal Mint and select the Roselia Mint preset at 100% to match the calibrated overlay. This sets diffuse RGB to 1 and emission RGB to 0.055, 0.36, 0.285. Otherwise the source tint stays unchanged unless customized. Compare Reference and Fixed at midnight. Check other characters as the shader is shared.

Only standard mapped iris materials with three required emission controls and resolvable textures are supported. Texture maps come from default mappings, the selected style and up to one independent single-choice texture group. Missing textures, ambiguous independent groups and texture swaps block conversion. No unrelated assets, additional faces, other variants or manipulations carry over. Conversion cannot verify the rendered appearance or creator permissions. Use authorized files only. Keep converted packs private. Original author, website and description are carried into metadata. Input size limit 256 MiB, individual texture limit 96 MiB, combined texture limit 192 MiB.

## One-time Core setup

Disable all earlier Core versions before enabling Core 1.1. See RELEASE.md for shape settings and rollback.

1. In FFXIV TexTools, open **Tools → File Operations → Export File**.
2. Paste `shader/sm5/shpk/iris.shpk` and save the original file to your Desktop.
3. In Eye Studio, expand **Luminis Core** at the top. Choose the saved `iris.shpk` and click **Download Core** after verification.
4. Import the Core PMP into Penumbra, enable it in your character’s collection and restart the game.

If verification fails, check that you exported the unmodified game file. A different game revision may need a newer Eye Studio build. 
## Individual textures

Choose Individual textures and fill in the title and original creator. If you already have a working eye pack for the same face, choose it under Face setup. Eye Studio copies the material settings, keeps a credit in the description and connects your own base, normal and mask images by role. Use only packs you have permission to adapt. The setup pack does not need to be enabled separately. Check color and glow because its emission and diffuse settings carry over.

If you only have a material, open Advanced to import it. In Penumbra open Advanced Editing → Import from Screen, refresh the list, expand your character’s face and export its iris.shpk material as a .mtrl file. Supply each requested texture, verify the exact target face path and confirm before export. A standard material filename suggests a path. Check it against your face. Loose inputs support square power-of-two BGRA8 TEX, uncompressed 32-bit DDS and PNG from 4 to 4096 px. For texture-only packs with standard eye paths, choose the texture set and use the same Face setup picker. All referenced paths must resolve.

Textures only exports a separate texture pack with no glow edits or Core requirement. It needs valid texture paths but no material. The guide suggests common paths, which can be shared between characters. Verify custom paths separately.

Preview uses a 2D simulation with a sample iris when the base cannot be decoded. Radius and softness adjust the preview only. Emission intensity scales the material RGB. Test the final result in game.

Converted eye packs use **[XL] Original Name**. Eye Studio replaces its legacy Xela Luminis prefix and keeps the variant and material in the description. Different conversions of one source share a name. Rename separate copies if keeping several.

Use Align in Eye preview to fit the simulated glow to a readable base map. Reset restores the default preview. Adjust radius, offsets and softness under Advanced for irregular eyes. None of these preview adjustments change the exported files.

## TexTools import (experimental)

Use Eye mod for standard ZIP archives containing one MPL manifest and one MPD data file. The reader handles line-based legacy entries, simple mod lists and independent single-choice options with SqPack binary or texture data. Older files may lack creator metadata. Check attribution before using them. Conversion still needs a compatible iris material and its referenced textures. Multi-select dependencies, legacy material upgrades and arbitrary option combinations are unsupported. The MPD limit is 256 MiB after decompression. All exported mods are PMP files.

Run node tests/ttmp.cjs for synthetic TexTools fixtures.

## Regression tests

Use Node.js 24. Start with an empty OUTPUT directory for each fixture. Test files are private and excluded from the source.

- Run `node tests/convert.cjs iris.shpk OUTPUT Windea.pmp` with the Windea Dual Tone fixture. An optional fourth argument accepts an incomplete overlay.
- Run `node tests/aurora.cjs iris.shpk AURORA Windea-Aurora.pmp` with a second empty directory. Then run `node tests/shapes.cjs AURORA` to check the four preset tags with and without Night boost.
- Run the adaptive, boost, naming, pack, start, studio, texture and ttmp scripts with Node. For example, run `node tests/boost.cjs` to check the Core response.

Run `node tests/state.cjs OUTPUT/loose.pmp mt_c0801f0002_iri_a.mtrl` after the conversion test. Keep its plain.pmp beside loose.pmp and supply a second compatible three-map material with its original game filename. Run `node tests/pack.cjs` for archive and texture integrity checks. This exercises replacement, naming, preview and error states. Run `node tests/start.cjs` for the source or pass the standalone HTML as its argument. UI tests use simulated DOM events. Check rendering, file dialogs, clipboard and PNG decoding in a browser before a public release.

Run `node tests/faces.cjs Tingyun.pmp` with the two-face Tingyun test pack to check face selection, style switching, pattern choice and all four output presets.
