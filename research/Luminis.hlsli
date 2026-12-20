#ifndef XELA_LUMINIS_RESPONSE
#define XELA_LUMINIS_RESPONSE
// Input is the shader's diffuse lighting before iris tint, specular and emission.
// Reference for ALum 3.4.0 default conversion. Brightness can exceed one.
float XLConversion(float lightR, float lightG, float lightB,
                   float wellLit, float dark, float multiAlpha)
{
    float brightness = lightR*0.29891f + lightG*0.58661f + lightB*0.11448f;
    return (1.0f-multiAlpha)*max(0.0f, dark + brightness*(wellLit-dark));
}
// Invoke once per linear RGB channel. Preserve the original emissive term.
// Separate from the game's postprocessing, fog, catchlights and specular.
float XLRemainingDiffuse(float diffuse, float conversion)
{
    return diffuse * max(0.0001f, 1.0f-conversion);
}
float XLAddEmission(float existingEmission, float irisPigment, float conversion)
{
    return existingEmission + irisPigment*conversion;
}
#endif
