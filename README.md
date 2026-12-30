# Xela Luminis

## ✦ Eye Studio 1.3

Give your Final Fantasy XIV eyes a glow that responds to in-game lighting. Eye Studio converts compatible eye mods into Penumbra packs. Choose a color and intensity, compare daylight and nighttime previews, then export a new PMP.

[**Launch Eye Studio 1.3 →**](https://xelashade.github.io/Xela-Luminis/)

<p align="center">
  <img src="assets/windea.png" width="240" alt="Windea emerald iris">
</p>

Eye Studio is free and open source. It processes your files locally in your browser. You don’t need an account or Python to convert an eye mod.

## Evercold compatibility

**Eye Studio 1.3 and Core 1.2.0 are untested on Evercold.** Before launching the updated client, disable Luminis Core and converted [XL] eye packs in every collection that uses them. Keep your original eye pack and saved presets. If the game is running, restart it after changing shaders.

This applies to the bundled Core PMP and copies generated in Eye Studio. The browser cannot disable an installed PMP. Verification checks the selected shader file only. An older export can still pass after a game update.

Wait for a [release](https://github.com/XelaShade/Xela-Luminis/releases) that confirms support for your client before re-enabling XL. For compatibility reports, include your game build, Core version and the verification message. Keep game files and private mods out of public reports.

## What’s new in 1.3

- **Adaptive Darkness** is enabled by default with Adaptive Mask. It protects dark pupil outlines and iris details at high emission. Adjust Shadow threshold, Mask softness and Iris edge softness, or disable protection if an eye looks too dim.
- **Independent sclera glow** lets you control the color, intensity, edge softness and night boost separately on supported materials. Use Core 1.2.0.
- **Build from artwork** accepts a Base, a Mask or both. Eye Studio estimates missing maps and generates a Normal. Check the artwork channel, layout and alignment before exporting.
- **Live preview** lets you compare Eye and Texture views, adjust the fit, save a PNG and save or load your settings. Review the mod name and creator in Export.

**Upgrading from 1.1?** Generate Core 1.2.0 for sclera glow and the updated Night boost. Start with Soft. Reopen your original eye pack before retuning a baked mask to avoid compounding the effect.

[Latest release](https://github.com/XelaShade/Xela-Luminis/releases/latest) · [Installation and change notes](RELEASE.md) · [Developer guide](EYE-STUDIO.md)

## Getting started

[**Watch the Eye Studio 1.3 walkthrough**](https://xelashade.github.io/Xela-Luminis/assets/eye-studio-1.3-walkthrough.mp4) (3:45, silent with on-screen instructions) · [Download the MP4](https://raw.githubusercontent.com/XelaShade/Xela-Luminis/main/assets/eye-studio-1.3-walkthrough.mp4)

Follow along in the offline edition as you import an eye mod, fine-tune the iris and sclera glow, export a PMP and set it up in Penumbra. Check [Evercold compatibility](#evercold-compatibility) before enabling the packs.

You’ll need Penumbra and a compatible eye mod or loose artwork. Start in a test collection and keep a copy of your original pack.

### 1. Set up Luminis Core

On a supported client, if you already have **Core 1.2.0** enabled, skip to **Convert your eyes**.

1. In FFXIV TexTools, choose **Tools → File Operations → Export File**. Export the original game shader from `shader/sm5/shpk/iris.shpk`.
2. Open [Eye Studio](https://xelashade.github.io/Xela-Luminis/) and expand **Luminis Core**. Select the clean `iris.shpk` file. Once it passes verification, download the Core PMP.
3. Import the PMP into Penumbra. Disable competing iris shaders and older Core versions. Enable Luminis Core at **priority 3** in your test collection.
4. Restart FFXIV after switching shaders.

If verification fails, check that you exported the original shader. A game update may require a newer build of Eye Studio.

### 2. Convert your eyes

1. Import your original eye PMP. For supported packs, Eye Studio detects race, gender, clan and face. Confirm the selections and choose your preferred style.
2. Choose an emission shape and optionally enable Night boost. Choose a color preset and adjust emission intensity. Switch between **Day** and **Night** to simulate lighting without changing export settings. In game, brightness depends on the surrounding light.
3. Check the target paths, confirm you have permission to use the files and download your converted PMP.
4. Import the converted pack into the same Penumbra collection. Enable it at **priority 4**. Check that it also wins any conflicting face material paths.
5. Disable the original eye pack and old glow overlays. Keep any required face dependencies enabled.

**Loose artwork** can be a square power-of-two PNG, uncompressed 32-bit DDS or BGRA8 TEX. Confirm the target face. Manual mode also supports individual textures with a matching face setup. TTMP and TTMP2 support is experimental. Packs with complex options, custom shaders or unsupported materials may fail to convert.

### 3. Choose a lighting preset in Penumbra

| Preset | In-game effect |
| --- | --- |
| **Reference** | The baseline for comparing the other presets. |
| **Soft** | A subtle boost in darker scenes. |
| **Strong** | A more pronounced boost in darker scenes. |
| **Fixed** | Keeps the adaptive boost off. |

To compare presets, keep the camera and lighting the same while switching between them. Then move from a bright area into shade to see how the glow responds.

**To revert**, disable the converted eyes and Core, restore your previous eye pack and shader, then restart FFXIV.

## ⚠️ Known compatibility issues

**Shared iris shader.** Other characters using matching materials may also respond to Core. Test your setup in several scenes before enabling it in your main collection.

### ReShade Effect Shader Toggler (REST)

During testing, REST v1.3.22.633 was associated with crashes, temporary freezes and stuttering when Penumbra redrew characters. If you encounter these symptoms, open the ReShade overlay, select **Add-ons**, disable **ReShade Effect Shader Toggler** and restart FFXIV.

This warning applies specifically to REST. General ReShade compatibility is still under evaluation.

When [reporting an issue](https://github.com/XelaShade/Xela-Luminis/issues), include your Eye Studio and Core versions, face selection, lighting preset and steps to reproduce the problem. Leave private mods and game files out of public reports.

## Tools and research

| Tool | What it does |
| --- | --- |
| [Open Shader Inspector v0.9.4a](https://xelashade.github.io/Xela-Luminis/research/luminis-inspector/Xela-Luminis-Inspector-v0.9.4a.html) | Inspect shader keys, texture bindings and emission values in local `.shpk` and `.mtrl` files. |
| [Open Eye Studio v1.3](https://xelashade.github.io/Xela-Luminis/) | Convert compatible eye mods into Xela Luminis packs with adaptive glow, customizable emission, live previews and four lighting presets. |
| [Open Material Builder](https://xelashade.github.io/Xela-Luminis/builder/material.html) | Adjust emission on a compatible iris material. |
| [Iris Controls v0.9.5](research/iris-controls/README.md) | Use Python to build a five-option test pack for ring and secondary emission. |

To try the inspector without game files, choose **Load vertex color example**. See the [shader field guide](research/luminis-inspector/Xela-Luminis-Field-Guide-v0.9.4a.md) for a worked example or the [inspector README](research/luminis-inspector/README.md) for offline setup.

## Material builder

1. Download the source and open [`builder/material.html`](builder/material.html) locally in a modern browser.
2. Select the active, uncompressed iris `.mtrl` for your face. It must use `iris.shpk` and expose a three-float `g_EmissiveColor`.
3. Verify the full game path. Choose an emission preset or enter custom RGB material values from 0 to 1.
4. Export the PMP and import it into Penumbra. Keep the source textures enabled. If another mod supplies the same material path, give the generated pack higher priority in your test collection.
5. Compare **Source** and **Zero emission** under the same lighting before tuning color. Disable the generated pack to return control to the original mod.

The builder changes only the emission constant. Color depends on the existing artwork, shader and mask. Zero emission clears that constant only. Missing textures may produce black eyes. Check the required texture paths first.

## Development

Run `python3 build.py` from the repository root to regenerate the standalone `index.html` and source ZIP. Run `node tests/check.cjs` with Node.js 24. See the [developer guide](EYE-STUDIO.md).

For the separate research checks on Linux, run `python3 tests/check.py` with Python 3.10+, Node.js 18+ and a C++17-capable g++. No game files or package installation are needed. The tests exercise export logic with a minimal DOM harness and synthetic material data, then run the lighting calculation on the CPU. Browser rendering and in-game behavior require separate testing.

### Browser and in-game testing

Serve the repository root locally so relative links and assets resolve correctly. Check that the browser rejects an unsupported shader and accepts a supported clean copy. Convert a compatible eye pack, change the intensity and export again. Confirm that the second export reflects the change.

In a Penumbra test collection, compare all four presets under the same lighting. Check the converted eyes and an unrelated character during a redraw and after restarting the game.

### Research and validation

See the [lighting probe](research/README.md) for candidate lighting calculations, the [shader reference](research/LAB.md) for earlier shader experiments and the [desktop generator](research/DUAL.md) for the reference implementation.

### Roadmap

- Compare adaptive glow across scenes and rendering passes.
- Check for unintended changes to other materials.
- Validate additional face layouts with reproducible test cases.

## Credits and scope

Created by Xela Shade. Creative direction, feature design, visual calibration and in-game testing by Xela Shade. Development included AI assistance with programming, shader modifications, debugging, interface development and documentation. Inspired by Nylfae’s Atramentum Luminis 3.4.0. Xela Luminis is an independent community project unaffiliated with Square Enix.

This repository includes no game assets, third-party mod packs or compiled game shaders. The [MIT license](LICENSE) covers the project code and documentation. Users supply their own materials. Respect each creator’s permissions when converting or sharing eye mods.

See the [contributing guide](CONTRIBUTING.md) to get involved.
