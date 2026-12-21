# Xela Luminis

## ✦ Eye Studio 1.0 — Now Available

<p align="center">
  <img src="assets/windea.png" width="240">
</p>

<p align="center">
  <a href="https://xelashade.github.io/Xela-Luminis/">
    <img src="assets/eye-studio-1.0.webp" width="900">
  </a>
</p>

[**Launch Eye Studio →**](https://xelashade.github.io/Xela-Luminis/)

Convert your favorite compatible eye mods into glowing eyes that respond dynamically to in-game lighting.

- Adaptive glow and customizable emission
- Live daylight and nighttime previews
- Automatic race, gender, clan and face detection for supported packs
- Four lighting presets in Penumbra
- PMP, TTMP, TTMP2 and individual texture support
- Local processing — your files stay on your device

Free and open source.

Open-source tools and shader research for glowing irises in Final Fantasy XIV.

## Tools and research

| Tool | What it does |
| --- | --- |
| [Open Shader Inspector v0.9.4a](https://xelashade.github.io/Xela-Luminis/research/luminis-inspector/Xela-Luminis-Inspector-v0.9.4a.html) | Inspect shader keys, texture bindings and emission values in local `.shpk` and `.mtrl` files. |
| [Open Eye Studio v1.0](https://xelashade.github.io/Xela-Luminis/) | Convert compatible eye mods into Xela Luminis packs with adaptive glow, customizable emission, live previews and four lighting presets. |
| [Open Material Builder](https://xelashade.github.io/Xela-Luminis/builder/material.html) | Adjust emission on a compatible iris material. |
| [Iris Controls v0.9.5](research/iris-controls/README.md) | Use Python to build a five-option test pack for ring and secondary emission. |

To try the inspector without game files, choose **Load vertex color example**. See the [shader field guide](research/luminis-inspector/Xela-Luminis-Field-Guide-v0.9.4a.md) for a worked example or the [inspector README](research/luminis-inspector/README.md) for offline setup.

## ⚠️ Known compatibility issues

### ReShade Effect Shader Toggler (REST)

REST v1.3.22.633 has been associated with the following issues
during Xela Luminis testing:

- Game crashes during Penumbra character redraws.
- Temporary freezing and stuttering during redraws.
- Potential conflicts with modified shader packages.

**Recommended workaround**

1. Open the ReShade overlay.
2. Navigate to the Add-ons tab.
3. Disable ReShade Effect Shader Toggler.
4. Restart Final Fantasy XIV.

This warning specifically concerns REST. General ReShade
compatibility is still under evaluation.

## Eye Studio v0.7 alpha

Open [Eye Studio](https://xelashade.github.io/Xela-Luminis/builder/) in a current browser after extracting the entire ZIP, or use the deployed GitHub Pages site. The app processes files locally with JavaScript and Web Crypto. No Python, account, installation or external dependencies are needed for browser generation.

1. Choose a preset. Adjust the iris and sclera with the color swatches, six-digit HEX and strength sliders. Full eye copies the iris settings to both regions. Iris only and Sclera only keep original lighting in the other region. Independent uses both controls.
2. Select Day or Night to change the illustrated preview. These buttons have no effect on the generated shader. Adaptive uses the v0.6b lighting response. Turning it off holds the blend at 45% times the strength. Fixed mode is experimental.
3. Drop a clean unpacked DX11 iris.shpk onto the file button. Only the [reference revision](research/LAB.md) is supported. If local Web Crypto is unavailable, use the HTTPS version. Do not bypass a revision mismatch.
4. Download and import the .pmp in a separate Penumbra test collection. Disable other iris shader mods. Enable the new pack and select the second option under Iris / Sclera. Original is the default. To revert, choose Original or disable the pack and restart if needed.
5. The shader is shared across characters. Colors depend on textures, reflections and lighting. Black reduces lighting. The radius mask can vary by face or mod. Keep generated packs and game exports private.

### Publishing and testing

Serve the repository root or the complete builder directory. Keep index.html, engine.js, studio.js and material.html together. No build step is needed. Test an invalid file, a clean shader, a download and a second export after changing colors. Verify the output offline with `python3 tests/verify_lab.py /path/to/iris.shpk /path/to/export.pmp`. Client-side validation and generated shader parity have been tested with Node. Real browser, operating system and game compatibility require user testing.

The [desktop generator](research/DUAL.md) remains a reference implementation. The [material builder](builder/material.html) is also available for compatible .mtrl files.

## Material builder

1. Download the source and open `builder/material.html` locally in a modern browser.
2. Select the active, uncompressed iris `.mtrl` for your face. It must use `iris.shpk` and expose a three-float `g_EmissiveColor`.
3. Verify the full game path. Choose an emission preset or enter custom RGB material values from 0 to 1.
4. Export the PMP and import it into Penumbra. Keep the source textures enabled. If another mod supplies the same material path, give the generated pack higher priority in your test collection.
5. Compare **Source** and **Zero emission** under the same lighting before tuning color. Disable the generated pack to return control to the original mod.

The builder changes only the emission constant. Color depends on the existing artwork, shader and mask. Zero emission clears that constant only. Missing textures may produce black eyes. Check the required texture paths first.

## Development

From the repository root on Linux, run `python3 tests/check.py` with Python 3.10+, Node.js 18+ and a C++17-capable g++. No game files or package installation are needed. The tests exercise export logic with a minimal DOM harness and synthetic material data, then run the lighting calculation on the CPU. Browser rendering and in-game behavior require separate testing.

The [lighting probe](research/README.md) documents candidate diffuse calculations. The material builder retains its v0.4 interface.

### Roadmap

- Measure the candidate lighting input across scenes and rendering passes.
- Prototype opt-in adaptive emission with unchanged behavior for other materials.
- Validate more face layouts with reproducible test cases.

## Credits and scope

Created by Xela Shade. Inspired by Nylfae's Atramentum Luminis 3.4.0. Independent community project, unaffiliated with Square Enix. No game assets, third-party mod packages or compiled game shaders are included. The project license covers the code and documentation here. Users supply their own materials and remain responsible for permissions on any assets they share.

See [contributing](CONTRIBUTING.md) and [license](LICENSE).
