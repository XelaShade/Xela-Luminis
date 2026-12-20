#ifndef XL_ADAPTIVE_STAGE
#define XL_ADAPTIVE_STAGE
#include "Luminis.hlsli"

// Reference integration at a diffuse multiply-add, once per linear channel.
// The caller owns coverage (0..1) and the opt-in flag. No game binding assumed.
// Keep the original addend, including static emission and unrelated lighting.
float XLAdaptiveChannel(float light, float tint, float addend,
                        float conversion, bool enabled)
{
    if (!enabled || conversion <= 0.0f)
        return light * tint + addend;
    return light * XLRemainingDiffuse(tint, conversion)
           + XLAddEmission(addend, tint, conversion);
}
#endif
