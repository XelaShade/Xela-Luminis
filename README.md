# Xela Luminis

Open-source tools and shader research for glowing irises in Final Fantasy XIV.

**Working tool** — [Iris Builder](builder/index.html) generates a Penumbra material pack for one compatible face. It runs locally in a browser and keeps the original texture references.

**Experimental** — [Adaptive lighting](research/README.md) reconstructs one brightness-dependent stage of Atramentum Luminis. The reference has CPU arithmetic tests. The [Adaptive Lab](research/LAB.md) generates a version-specific shader test pack locally. Version 0.6a pairs Full eye and experimental Iris only coverage for each strength. The palette includes a Windea emerald target and an optional custom RGB target at four strengths. See [build and test instructions](research/LAB.md) for the desktop color picker. The iris boundary needs in-game verification on each eye design.

**Dual Lab v0.6b** — [Build a two-color pack](research/DUAL.md) with separate iris and sclera strengths. The experimental shader applies to the shared eye shader path. In-game testing is pending.

## Try the builder

1. Download the source and open `builder/index.html` locally in a modern browser.
2. Select the active, uncompressed iris `.mtrl` for your face. It must use `iris.shpk` and expose a three-float `g_EmissiveColor`.
3. Verify the full game path. Choose an emission preset or enter custom RGB material values from 0 to 1.
4. Export the PMP and import it into Penumbra. Keep the source textures enabled. If another mod supplies the same material path, give the generated pack higher priority in your test collection.
5. Compare **Source** and **Zero emission** under the same lighting before tuning color. Disable the generated pack to return control to the original mod.

The builder changes only the emission constant. Color depends on the existing artwork, shader and mask. Zero emission clears that constant only. Missing textures may produce black eyes. Check the required texture paths first.

## Development

From the repository root on Linux, run `python3 tests/check.py` with Python 3.10+, Node.js 18+ and a C++17-capable g++. No game files or package installation are needed. The tests exercise export logic with a minimal DOM harness and synthetic material data, then run the lighting calculation on the CPU. Browser rendering and in-game behavior require separate testing.

**v0.5 development** — The [lighting probe](research/README.md) identifies candidate diffuse calculations. The adaptive math has CPU tests. The public builder remains at v0.4.

### Roadmap

- Measure the candidate lighting input across scenes and rendering passes.
- Prototype opt-in adaptive emission with unchanged behavior for other materials.
- Validate more face layouts with reproducible test cases.

## Credits and scope

Created by Xela Shade. Inspired by Nylfae's Atramentum Luminis 3.4.0. Independent community project, unaffiliated with Square Enix. No game assets, third-party mod packages or compiled game shaders are included. The project license covers the code and documentation here. Users supply their own materials and remain responsible for permissions on any assets they share.

See [contributing](CONTRIBUTING.md) and [license](LICENSE).
