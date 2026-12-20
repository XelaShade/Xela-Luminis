# Adaptive Lab v0.5b (0.5.0-alpha.2)

Private in-game experiment. The repository contains a generator only. Supply your own unmodified unpacked DX11 iris.shpk. The generated PMP contains modified game data and belongs outside the public repo.

## Build and verify

Run from the project root with Python 3.10 or newer. Choose a new output filename for each build.

```sh
python3 research/build_lab.py /path/to/iris.shpk lab.pmp
python3 tests/verify_lab.py /path/to/iris.shpk lab.pmp
```

Only the reference revision is supported. Check your current clean export against this SHA-256 before using any previously generated pack.

```text
ea385c20a5868019c1389a14b1588f2fafa0d8848575b2a3df7bc2d51116ef13
```

If it differs, stop and review the new package with probe.py. Never substitute a hash to force compatibility.

## Intensity presets

Import v0.5b separately and disable v0.5a in the test collection. The default Original option leaves the shader path untouched. Choose one option in Iris lab.

| Preset | Fraction of v0.5a compensation |
| --- | ---: |
| Natural | 35% |
| Subtle | 60% |
| Balanced | 80% |
| Radiant | 100% |

Radiant uses the original Adaptive Mild instructions. The three lower settings multiply the blend weight after clamping. The percentages describe the lighting adjustment. Final pixel brightness depends on lighting, pigment, existing emission and downstream shading.

## Test protocol

Use a separate test collection with default eyes, no other iris shader or material overrides and fixed camera and exposure. The single redirected shader path is shared, so other characters can be affected. Keep a clean baseline and avoid testing during gameplay. Disable the mod and restart if rendering breaks. If shader caching obscures switches, test each mode from a fresh client launch.

1. Original passes through with zero redirects. Capture a baseline in bright light and in shade.
2. Lighting signal writes half the raw candidate luminance to all three RGB channels at the chosen stage. Compare the same two scenes. Later shading may tint the view. A flat or unchanged result needs investigation.
3. Each preset blends the candidate light toward white with weight strength × clamp(0.45 - 0.30 × luminance, 0, 1). With ReShade off, compare Original, Natural, Subtle, Balanced and Radiant in that order in Ultima Thule. Repeat in direct sunlight and indoors. Record pupil detail, unwanted brightening and changes outside the iris.

## Scope

The generator directly rewrites existing Shader Model 5 instructions. It adds one temporary register per matched program, rebuilds metadata and checksums, and preserves the existing shader interfaces. It has no per-material opt-in, coverage mask or separate eye color setting. The adaptive mode retains the original additive term. The signal mode deliberately replaces the selected RGB multiply-add for visualization. Both modes affect all matched pixels.

Local checks cover the archive, directory offsets, resource declarations, instruction structure and synthetic math. Direct3D acceptance, Penumbra loading and visual behavior still require in-game testing. No release compatibility is claimed.
