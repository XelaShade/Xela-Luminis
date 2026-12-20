# Xela Luminis • Adaptive iris research
An HLSL reference for the conversion stage of Nylfae's Atramentum Luminis 3.4.0. This is source code for framework development. There is no Penumbra package or game shader inside.

## What the reference models
In the old default path, pass diffuse lighting RGB before iris color, a well-lit value of 0.70, a dark value of 1.00 and the normalized multi-map alpha to XLConversion. Use the returned fraction to reduce diffuse and add the iris pigment to emission. At full coverage a brightness of 0 gives 1, 1 gives 0.7 and 2 gives 0.4. The interpolation has a lower floor but no upper brightness clamp. These are shader units, not measured day/night values or screen luminance. The alpha convention is specific to this path. Other modes can repurpose alpha.

## Evidence
Indices count embedded DXBC programs and SHEX instructions from zero, including declarations. In old iris.shpk program 14, instructions 124–126 combine lighting then calculate luminance. Instructions 167–177 interpolate material values at bytes 104 and 108, invert the sampled mask alpha, retain a small diffuse floor and add colored emission. The ambient-aware programs share the luminance and interpolation pattern. The exact per-channel split here follows program 14. This is a reconstruction of one stage, not the complete shading equation.

## Dawntrail integration
In the supplied Dawntrail iris.shpk, program 85 uses instructions 71–73 for squared emission color times mask red. Instruction 539 calculates luminance from r6.xyz before instruction 540 floors it at 1. Instruction 542 multiplies that lighting by r3.xyz and adds the result to the working color. Use the raw lighting as a candidate input. Do not feed the floored value into XLConversion. Do not invert an existing Dawntrail mask by default. For a separately authored coverage mask, pass 1 minus coverage as multiAlpha. Keep the unmodified material path as the default.

The next integration test is to measure this input across lighting conditions before choosing scales or applying conversion across variants. The old material offsets and temporary registers are local to those programs. Never assume register numbers match across variants. The CSV lists candidate program locations for review, not patch addresses.

## Arithmetic check
Run `g++ -std=c++17 check.cpp -o check && ./check` in this directory. This exercises the scalar HLSL source as C++ against independent expected values. It does not compile a GPU shader, establish visual equivalence or test a game client.

## v0.5 development • Lighting probe

Run `python3 research/probe.py /path/to/iris.shpk > local-sites.csv` from the repository root with an unpacked local copy. Compare the output to [sites.csv](sites.csv). The probe reads the file without modifying it. It looks for a weighted RGB dot product, an immediate floor of 1, and a nearby RGB multiply-add using the same unmodified input. A match identifies a candidate for testing, not a guarantee of material semantics. The exact instruction forms can change between game versions.

The reference package has 96 pixel programs. All 64 candidates in variants.csv match this stricter check. 58 read the second multiplier from xyz and six read yzw (86, 102, 116, 118, 132, 134). Each register number in sites.csv is local to its program. The remaining 32 programs have no match and should remain untouched.

[Adaptive.hlsli](Adaptive.hlsli) models the multiply-add on the CPU through check.cpp. Pass the unmodified RGB lighting to XLConversion with multiAlpha = 1 minus artist coverage and apply XLAdaptiveChannel per component. Disabled or zero coverage preserves the original multiply-add in this model. The additive term remains intact, so existing glow could stack with conversion. Start with zero static emission for controlled measurements.

### Next experiment

Instrument one matched pass to display pre-floor luminance. Keep camera, exposure, material and time fixed, then compare sun and shade. Repeat in dark conditions. Verify that the other multiplier is the expected pigment before using it. Compare disabled and zero-coverage outputs to the unmodified render. There is no compiled shader, in-game binding or automatic deployment in this source milestone.
