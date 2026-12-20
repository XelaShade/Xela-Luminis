# Adaptive Lab v0.6a (0.6.0-alpha.2)

Private in-game experiment. The repository contains a generator only. Supply your own unmodified unpacked DX11 iris.shpk. The generated PMP contains modified game data and belongs outside the public repo.

## Build and verify

Run from the project root with Python 3.10 or newer. Choose a new output filename for each build.

```sh
python3 research/build_lab.py /path/to/iris.shpk lab.pmp --rgb FF2040
python3 tests/verify_lab.py /path/to/iris.shpk lab.pmp
```

Only the reference revision is supported. Check your current clean export against this SHA-256 before using any previously generated pack.

```text
ea385c20a5868019c1389a14b1588f2fafa0d8848575b2a3df7bc2d51116ef13
```

If it differs, stop and review the new package with probe.py. Never substitute a hash to force compatibility.

## Color selection

On Windows with Python 3.10+ and Tk, run `py research/pick_color.py` from the updated repository. Choose the clean shader, a color and a new output file outside the repo. Wait for the success dialog. Verify the resulting pack with `py tests/verify_lab.py "path/to/iris.shpk" "path/to/output.pmp"`.

The CLI example adds ruby red (#FF2040) as Custom. Omit --rgb for Neutral (white) and Windea (#12FF82) only. Duplicate colors are skipped. Each color has all four strengths in one dropdown because every selection redirects the same shader path. Original and grayscale remain available.

The shader converts sRGB to linear RGB and blends lighting toward that target before the original pigment multiply and additive term. This simulates colored emission. Some channels can darken. Black suppresses light, so use Original to disable the effect. Pigment, scene lighting and post-processing can shift the displayed hue. The Neutral Full eye shaders reproduce v0.5b.

## Sclera coverage

Choose a pair in Eye glow, for example Full eye | Windea 100% and Iris only | Windea 100%. All colors and strengths include both choices. The shader path is shared, so one dropdown controls area, color and strength together.

- Full eye preserves the v0.6 shader. The sclera can pick up the same tint as the iris.
- Iris only is an experimental radius mask. The shader captures the radius used for the native UV remap, then multiplies the adaptive weight by clamp(10 - 10 × radius, 0, 1). This leaves the original lighting outside radius 1 and feathers the last 10% inside the boundary. Custom iris sizes may leave spill or a narrow ring. Existing material emission remains active.
- Test with ReShade off. Hold camera and lighting fixed. Compare Original, Full eye and Iris only at the same color and strength. Look sideways to expose the sclera. Compare the inner and outer corners against Original, then repeat in brighter light.

## Intensity presets

Import v0.6a separately and disable all previous Adaptive Lab versions in the test collection. The default Original option leaves the shader path untouched. Choose one option in Eye glow.

| Preset | Fraction of v0.5a compensation |
| --- | ---: |
| Natural | 35% |
| Subtle | 60% |
| Balanced | 80% |
| Radiant | 100% |

Neutral Radiant uses the original Adaptive Mild instructions. The three lower settings multiply the blend weight after clamping. The percentages describe the lighting adjustment. Final pixel brightness depends on lighting, pigment, existing emission and downstream shading.

## Test protocol

Use a separate test collection with default eyes, no other iris shader or material overrides and fixed camera and exposure. The single redirected shader path is shared, so other characters can be affected. Keep a clean baseline and avoid testing during gameplay. Disable the mod and restart if rendering breaks. If shader caching obscures switches, test each mode from a fresh client launch.

1. Original passes through with zero redirects. Capture a baseline in bright light and in shade.
2. Lighting signal writes half the raw candidate luminance to all three RGB channels at the chosen stage. Compare the same two scenes. Later shading may tint the view. A flat or unchanged result needs investigation.
3. Each preset blends the candidate light toward the chosen linear RGB target with weight strength × clamp(0.45 - 0.30 × luminance, 0, 1). With ReShade off in Ultima Thule, compare Original, Neutral Balanced, Windea Balanced and Custom Balanced. Then compare the four Windea strengths. Repeat in direct sunlight and indoors. Record pupil detail, unwanted brightening and changes outside the iris.

## Scope

The generator directly rewrites existing Shader Model 5 instructions. It adds one temporary register per matched program, rebuilds metadata and checksums, and preserves the existing shader interfaces. It has no per-material opt-in or separate left and right eye settings. The adaptive mode retains the original additive term. The signal mode deliberately replaces the selected RGB multiply-add for visualization. The coverage mask applies only to Iris only presets.

Local checks cover the archive, directory offsets, resource declarations, instruction structure and synthetic math. Direct3D acceptance, Penumbra loading and visual behavior still require in-game testing. No release compatibility is claimed.
