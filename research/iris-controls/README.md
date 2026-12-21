# Iris Controls 0.9.5 • Material experiment

Compare two native emission controls using a local iris material. This experiment requires no shader replacement. Keep the original textures active and disable other experimental iris overlays for the first pass. The comparator does not create a new ring mask or supply a custom secondary color.

## Build locally

Use Python 3.10+ from this folder. Replace the example path with the exact lowercase game path of your source material and choose a fresh output filename.

    python build.py source.mtrl chara/human/c9999/obj/face/f9999/material/mt_c9999f9999_iri_a.mtrl test.pmp
    python test.py source.mtrl test.pmp

The builder accepts raw 0x01030000 iris materials with the three distinct four-byte parameters listed below. It refuses missing, overlapping or duplicate target fields. Numeric IDs drive the edits. Check the path and material yourself before import. The tool does not inspect Penumbra's active collection.

| Test | Ring intensity | Option emission rate | Option intensity |
|---|---:|---:|---:|
| A · Source | Original | Original | Original |
| B · Ring zero | 0 | Original | Original |
| C · Ring one | 1 | Original | Original |
| D · Option zero | 0 | 1 | 0 |
| E · Option one | 0 | 1 | 1 |

Use a test collection with the pack above the source material. Start with A, then compare B with C and D with E. Keep time, angle, weather and camera fixed. Compare B with D separately to see what switching the blend does when option intensity is zero. D can reduce existing masked emission. It does not turn off every lighting contribution. Disable the test to restore the previous material.

A negative source value is retained exactly in A. Do not infer an error from its sign. If B and C look identical, check coverage and active pass before changing intensity. If D and E look identical, check the mask and runtime option color. Record both positive and negative results. In-game behavior is pending.

## What the program reads

| Name | ID | SHPK byte position |
|---|---|---:|
| g_IrisRingEmissiveIntensity | 0x7DABA471 | 208 |
| g_IrisOptionColorEmissiveRate | 0x8EA14846 | 224 |
| g_IrisOptionColorEmissiveIntensity | 0x7918D232 | 228 |

Use iris-names.txt in the inspector's optional dictionary. The positions above belong to the shader layout. The builder resolves the actual material offsets independently. These names follow the Penumbra layout shared by Ny. The example uses the same Dawntrail iris revision as the inspector field guide.

The following is an interpretation of embedded DXBC program 85 (pixel index 13), counting instructions and declarations from zero. Instructions 71–73 form the base masked emission. Instructions 100–102 blend it toward a mask-weighted runtime RGB term multiplied by option intensity. A zero emission rate cancels the influence of option intensity in this calculation. The separate option color rate at instruction 97 affects another color path and is left untouched. Instructions 106–132 compute a ring weight and color. Instructions 133–134 interpolate toward ring color times ring intensity. A zero ring weight can hide intensity changes.

    optionStage = base + rate * (maskRed * runtimeRGB * optionIntensity - base)
    ringStage = optionStage + ringWeight * (ringRGB * ringIntensity - optionStage)

These intermediate expressions do not predict final display brightness. The previous Adaptive experiment moves the base term to a later stage, so native results should be recorded first. The 64 programs with the three operand patterns also match the existing lighting locator. This does not establish identical behavior across all passes.

Run the synthetic checks with python test.py. In a checkout with research/probe.py, run python trace.py iris.shpk against your local reference. The trace checks operand patterns and revision only. No game files, material presets, compiled shaders or PMP archives belong in this public folder.

## Compatibility

A previous live shader switch and Self redraw produced a crash with ReShade Effect Shader Toggler in the stack. The preset later ran after restart. The trigger remains uncertain. This material experiment does not fix that crash. Avoid repeated redraws. Save crash details if it recurs.
