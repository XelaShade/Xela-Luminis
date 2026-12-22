# ✦ Xela Luminis — Eye Studio 1.3

I've been cooking a little. ♡

I wanted to push the glow without losing the fine lines that give each eye its character. While testing the amber eyes in daylight and at night, I could still see the little diamond around the pupil. That’s why **Adaptive Darkness is now on by default with Adaptive Mask**.

+ Independent iris and sclera glow
+ Build an eye pack from a single Base or Mask
+ Redesigned desktop and mobile controls with live previews

[Launch Eye Studio](https://xelashade.github.io/Xela-Luminis/) · [Download Eye-Studio-1.3.html](https://github.com/XelaShade/Xela-Luminis/releases/download/v1.3.0/Eye-Studio-1.3.html) · [Report an issue](https://github.com/XelaShade/Xela-Luminis/issues)

## Upgrading from 1.1

**Eye Studio 1.3 uses Luminis Core 1.2.0.** If you already installed Core 1.2.0 during testing, keep it. Core 1.1 supports iris-only Adaptive Mask. Generate Core 1.2.0 for sclera glow and the updated Night boost response. Existing boosted eyes may look brighter. Try Soft first.

Start with the original eye mod when retuning a mask. Eye Studio writes the mask into the exported Multi texture. Reapplying it to a converted pack can darken the same details twice. Existing packs do not change automatically.

## Full changes since 1.1

### Iris glow

- Adaptive Darkness gives shadowed pixels an extra reduction in emission. Select **Adaptive Mask** to enable it. Uncheck it for artwork that loses too much glow.
- **Shadow threshold** replaces the Dark protection label. Raise it to keep more of the artwork dark. **Mask softness** controls the transition. **Iris edge softness** fades glow near the outer edge independently.
- Preview the actual emission mask before export. Black blocks glow. Brighter areas allow more. The exported mask updates the Multi red channel and its mip levels while preserving the other channels.
- Keep Original, Donut or Full emission, choose a color swatch or custom tint, or turn iris glow off while editing the sclera.

### Sclera and lighting

- Switch between Iris and Sclera. Set the sclera color, intensity, edge softness and Night boost independently. Color pairs enable sclera glow and set both regions together.
- Core 1.2.0 adds sclera support on surfaces using the iris material. A separate sclera material may stay unchanged. The exported sclera color uses 32 levels per channel.
- Choose the initial Penumbra night setting in Live preview. Converted packs include Reference, Soft, Strong and Fixed. Fixed ignores Night boost.

### Imports and texture tools

- Drop a compatible PMP, experimental TTMP or TTMP2, or loose PNG, DDS or TEX files into one picker. Reset beside Choose File clears the source.
- Build from a Base, legacy Multi, Dawntrail Mask or a Base and Mask together. Review the detected map type, artwork channel and iris-only or full-eye layout.
- The artwork builder generates the Normal and estimates missing maps. It skips recognized loose Normal inputs. Generated details are estimates. Supply the original Base when available.
- Select race, gender, clan and face for the target material. Pack imports show available faces, styles and supported texture patterns. Manual setup and path inspection remain available for custom cases.
- Adjust artwork scale, horizontal and vertical position and Normal strength. Auto align and Reset alignment help center the pupil. These adjustments affect generated maps. Save the three TEX maps separately as a ZIP.

### Preview, layout and export

- Desktop follows Import → Customize glow → Export, with Live preview above Export. The responsive layout adapts to smaller screens and expanded controls. Mobile includes a compact preview while scrolling.
- Switch between Eye and Texture, compare daylight and night, check the original artwork in Eye view and save a preview PNG.
- Circular iris fitting avoids stretching. Smooth curved eyelids replace pixel-based sclera boundaries. Neutral whites and colored sclera shading are visible in both views.
- Align and Reset fit are available in both views for readable artwork. These controls change only the preview. Use Artwork alignment to change generated textures.
- Save, load and reset iris and sclera settings together. Earlier 1.2 presets retain their saved behavior.
- Mod name and Creator now live in Export for all sources. Imported credits are editable. Conversions retain source attribution in the description and avoid duplicate [XL] prefixes. Textures only skips shader and material changes.

## Installation

1. Open the standalone HTML in a modern browser or launch the website. Files are processed locally.
2. Expand Luminis Core. In TexTools, use Tools → File Operations → Export File to export the original `shader/sm5/shpk/iris.shpk`. Select it in Eye Studio and download Core.
3. Disable older or conflicting iris shaders. Import Core into your Penumbra collection at priority **3**. Restart FFXIV after changing Core.
4. Import your artwork or eye mod, confirm the target face, customize both regions and review the preview.
5. Check the name, original creator and permissions. Download the converted PMP and enable it at priority **4** in the same collection. Disable conflicting eye replacements and keep required face dependencies enabled.

## Compatibility and known issues

- Extract ordinary ZIP archives first. Loose textures must use a supported square power-of-two size. Use PNG, uncompressed 32-bit DDS or BGRA8 TEX. Adaptive Mask requires readable Base and Multi maps.
- Complex mod dependencies, custom UVs and nonstandard materials may require manual setup. Shared paths can affect other characters. Preview lighting and surface relief are simulated.
- ReShade Effect Shader Toggler (REST) may cause instability during redraws. Test with it disabled if you encounter problems.
- Conversion does not grant redistribution rights. Please respect the original creator’s permissions.

Thanks for testing and sending feedback! Please include the input format, face, Core version and settings in bug reports. ♡

Made by Xela Shade · Inspired by Atramentum Luminis
