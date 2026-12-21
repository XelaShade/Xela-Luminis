# Xela Luminis — Eye Studio 1.1

[Open Eye Studio](https://xelashade.github.io/Xela-Luminis/) or download **Eye-Studio-1.1.html** below and open it in your browser. Conversions run locally.

## New in 1.1

- **Adaptive Mask** preserves dark pupils and iris detail while brighter areas glow. Tune dark protection and softness, then preview the mask before exporting.
- Choose **Original**, **Donut**, **Full** or **Adaptive Mask** to control where the iris glows.
- **Night boost** increases emission in dim scenes. Compare Reference, Soft and Strong in Penumbra. Fixed leaves the boost off.

## Upgrading

1. Export a clean `shader/sm5/shpk/iris.shpk` from FFXIV TexTools. Open Luminis Core in Eye Studio, select that file and download Core 1.1.
2. Disable your previous Core and competing iris shaders. Import Core 1.1 into Penumbra at priority 3 and restart FFXIV.
3. Start from the original eye pack to avoid stacking masks and intensity changes. Import your conversion at priority 4, disable the original eye mod and keep required face dependencies enabled.

Core 1.1 also changes the response of previously boosted packs. Keep the old Core and matching eyes if you need to roll back. To revert, disable both new mods, restore the previous pair and restart FFXIV.

## Compatibility

Adaptive Mask requires readable BGRA8 Base and Multi maps. If the mask misses an irregular pupil, switch to Original. TTMP and TTMP2 import remains experimental. The preview simulates lighting. Results depend on the scene and other characters can share the shader.

If character redraws cause freezing or crashes with ReShade Effect Shader Toggler enabled, disable that add-on and restart FFXIV.

[Read the guide](https://github.com/XelaShade/Xela-Luminis/blob/v1.1.0/EYE-STUDIO.md) · [Report a problem](https://github.com/XelaShade/Xela-Luminis/issues)
