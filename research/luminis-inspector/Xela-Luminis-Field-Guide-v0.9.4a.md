# Xela Luminis / Shader field guide

**Xela Shade · Research tools 0.9.4a · 20 December 2026**

This companion to the v1.0 eye glow baseline documents a specific Dawntrail shader and the Teal Mint test material. It leaves Adaptive and Stronger unchanged. Use the inspector before assuming a missing map, a shader name or a lighting effect explains a result.

## 01 / Start with the material

1. Open `Xela-Luminis-Inspector-v0.9.4a.html` in a desktop browser. Everything runs locally. No install, game connection or Penumbra redraw is required.
2. Select your own raw `iris.shpk` and the active iris `.mtrl` together in one file picker. A PMP archive must be unpacked first. For Mint Controls 0.9.2 option C, the file inside the archive is `materials/C.mtrl`. The tool cannot determine which mod wins a Penumbra conflict.
3. Check the shader filename in the material section. With exactly one package open, the inspector combines its defaults with each material's explicit overrides. Only interpret the pairing if the package matches the material. Matching nodes are possible configurations, not the pass currently rendering your eye.
4. Read **Texture bindings** to see the paths referenced by the material. Check those paths against your actual textures. The browser cannot verify that the game loaded them.
5. Select **Export JSON** to keep a snapshot. Reports include filenames, texture paths and inferred labels. Review them before sharing.

**Quick check without game files.** Enter `0xF52CCF05` in the lookup field. The label should resolve to `SelectVertexColorUsage`. Enter `g_EmissiveColor` to get `0x38A64362`. Names are case-sensitive. Use eight hexadecimal digits with an optional 0x prefix for IDs.

## 02 / What the iris file shows

Reference SHA-256 for the supplied iris.shpk

`ea385c20a5868019c1389a14b1588f2fafa0d8848575b2a3df7bc2d51116ef13`

The package has 72 vertex programs, 96 pixel programs and 288 nodes. Each node records a combination of keys and references one or more passes. The table below counts each distinct pixel program once per row.

| Material key | ID | Default | Values in the 288 nodes |
|---|---|---|---|
| GetDiffuseTex | 0x63030C80 | Off | Off 160, On 128 |
| GetDecalColor | 0xD2777173 | Off | Off 288 |
| SelectVertexColorUsage | 0xF52CCF05 | Color | Color 288 |

Ny identified Mask as a possible vertex-color mode. No node in this file selects it. Keep Mask as a lookup candidate. There is no basis here for enabling it on an iris.

| Diffuse | Nodes | Pixel programs | Diffuse binding | Mask | Normal | Sphere map |
|---|---:|---:|---:|---:|---:|---:|
| Off | 160 | 48 | 0 | 40 | 40 | 32 |
| On | 128 | 68 | 48 | 64 | 64 | 48 |

**Why two maps can be valid.** None of the Off programs declare the diffuse resource. In the On group, 48 programs do. A declaration tells us a binding is available. Only the active path and texture samples establish what contributes to a particular pixel. Twenty programs occur in both groups, so 48 + 68 counts them twice.

**Why this matters to Adaptive.** Cross-checking the 0.9.3 locator against the reference shows 32 targeted programs in Off and 48 in On, with 16 shared. That gives 64 distinct targets. Changing a shared program can affect both settings. A future patch meant only for On needs an explicit plan for the shared programs. Keep the existing binary fingerprint and instruction checks in place.

## 03 / Teal Mint worked example

The 0.9.2 C material selects `GetDiffuseTexOn` (0xEFDEA8F6). It inherits decal Off (0x4242B842) and vertex Color (0xDFE74BAC). This leaves 128 matching nodes before runtime filtering. The shader default alone would select diffuse Off (0x3839C7E4).

| Constant | ID | SHPK offset | MTRL C offset | MTRL C float values |
|---|---|---:|---:|---|
| g_DiffuseColor | 0x2C2A34DD | 0 | 4 | 1, 1, 1 |
| g_EmissiveColor | 0x38A64362 | 48 | 40 | 0.055, 0.360, 0.285 |
| g_SphereMapIndex | 0x074953E9 | 76 | 68 | 2 |

Offsets are bytes relative to each file's respective parameter block. **Never copy an SHPK offset into a material writer.** Find the constant by ID in the destination table and check its size. The inspector displays a float interpretation of raw words. Some constants may have other types.

The material binds diffuse at index 0, normal at 1 and mask at 2. The baseline traces emission weighting to mask red in this eye path. The material provides RGB. Ny described catchlights as a sphere-map array slice. The embedded sphere-map resource and material index support investigating this separately. They do not prove which slice or lighting term produces a particular highlight.

| 0.9.2 choice | Emission RGB | Diffuse RGB |
|---|---|---|
| A · Original | Mint | 1.678 each |
| B · Emission zero | Zero | 1.678 each |
| C · Diffuse 1.0 | Mint | 1 each |
| D · Both changes | Zero | 1 each |

Compare A with B or C with D to isolate emission. Compare A with C or B with D to isolate diffuse strength. A bright eye can remain visible with zero emission.

## 04 / Name evidence and collisions

Ny's main caution was that several plausible names can yield the same numeric ID. Treat labels as hypotheses until other evidence supports them. The inspector uses CRC32 with an initial accumulator of zero and no final inversion, applied to case-sensitive UTF-8 names. A value such as GetDiffuseTexOn uses the complete joined name.

| Inspector label | Evidence | How to use it |
|---|---|---|
| embedded | The package contains a resource name and its ID matches | Strong evidence for that binding in this package |
| embedded • ID differs | Stored name and calculated ID disagree | Preserve both and investigate |
| reference | A curated identifier matches | Check the table type, key values and bindings |
| candidate | A local imported name matches | Verify independently before adding to the reference set |
| ambiguous | Several names match one ID | Keep every label and the raw ID |
| unknown | No local match | Continue inspection with the numeric ID |

Under **Optional dictionary**, select a local copy of [Penumbra.GameData Names.cs](https://github.com/Ottermandias/Penumbra.GameData/blob/main/Files/ShaderStructs/Names.cs) or a text file containing one full identifier per line. The importer extracts simple quoted identifiers and plain identifier lines. It does not execute C#, expand arbitrary suffix combinations or reproduce the full Penumbra resolver. Add full joined names to a text list for custom keys. To exercise ambiguity, put Probe7uo6uj and Probekixxzh on separate lines and query 0xD6592158. Both are synthetic test names.

Unknown names are acceptable. Broken bounds or an unsupported binary layout stop inspection of that file. Neither a known name nor a valid metadata report certifies a shader patch.

## 04A / Review a disputed label

**What Ny clarified.** The material key 0xF52CCF05 selects how the shader interprets colors attached to mesh vertices, such as those seen in Blender. It does not contain the entire eye color system. The emission RGB, diffuse multiplier, sphere map index and diffuse texture selector each have separate IDs. If the goal is to adjust mint brightness, start with the constants and mask in section 03. Renaming the vertex-color key in a research note has no rendering effect.

**Worked example.** Ny demonstrated two different candidate searches that yielded 13 and 9 matches for the same ID. The second imposed a VertexColor naming pattern. The change introduced useful context and still produced false matches. Those counts describe two searches. They do not describe 22 shader functions or a universal expected count.

1. Click **Load vertex color example**. Six selected names from the demonstration appear, including SelectVertexColorUsage and ExtractorsVertexColorSwitcher. All six match 0xF52CCF05. The example adds names to the working dictionary and leaves your files intact.
2. With no files open, SelectVertexColorUsage has a reference label and a Possible fit. Load the reference iris package. Its material key table supplies a second clue about the role, so the fit becomes Supported. The table should report default 0xDFE74BAC and 288 occurrences of that value.
3. Compare the alternatives. Ask which name fits the role and conventions. A second spelling can share exactly the same numeric ID. Appending the same suffix to two colliding names also preserves the collision here. A matching Color suffix alone adds no independent evidence about the spelling.
4. Choose a name or **Leave unresolved**. Add a research note and click **Record decision**. A useful note might read “Material key in the supplied iris package. Ny identifies mesh vertex color usage. Only Color observed. Mask remains untested.” Record the choice before changing queries.
5. Click **Export reviews** for the review log alone. **Export JSON** includes the loaded reports and recorded reviews. Both exports retain candidate names and reasons. Export before changing inputs or closing the tab. The page has no review import or persistent storage.

### Reading the fit labels

| Fit | Rule |
|---|---|
| Embedded | The name and matching ID occur together in a package resource record. |
| Supported | The curated name also fits a loaded table type. |
| Possible | A built-in name or compatible naming pattern provides a clue. |
| Weak | Only the numeric match supports the name. |

Fit describes the available clues. It is neither a probability nor a claim about runtime behavior. The local rules recognize Get/Select-style keys and g_ parameters in corresponding tables. They do not run an AI model, inspect the mesh, assess English meaning or trace shader instructions. The file evidence table lists all loaded occurrences for the queried ID. Review individual files separately when they imply different roles. A resource can be explicitly named even if the dictionary lacks a label.

**Review policy.** Decisions are annotations keyed by numeric ID across this session. Recording a second decision for the same ID replaces the previous one. Remove a decision to undo it. The analysis retains its original evidence and all competing labels. A decision cannot change bytes, resolve a runtime conflict or authorize a patch. Review notes and filenames before publishing a JSON export.

## 05 / Lighting and crash checks

In 0.9.3, the experimental weight uses a pre-floor lighting scalar L. Compute u = clamp(2.5 − 8L, 0, 1), then multiply u²(3 − 2u) by the gain. The contribution reaches full strength at L ≤ 0.1875 and falls to zero at L ≥ 0.3125. Adaptive uses 4 and Stronger uses 8. These scale the raw masked term. They do not predict displayed brightness. The 0.9.3a package carries the same Adaptive shader without a preset menu.

Ny raised a possible feedback problem if diffuse changes affect the environmental lighting estimate. The footage shows changes during a time sweep. It cannot isolate that dependency. Keep the diffuse multiplier fixed while testing emission. For a stronger check, repeat a fixed scene with different eye coverage and record the input scalar with a separate diagnostic probe. A change in screen brightness alone is inconclusive.

| Capture | What to record |
|---|---|
| Midnight, clear skies | Iris visibility, pupil edges and color |
| Noon shade | Whether glow persists in indirect light |
| Noon sun | Whether pigment remains legible |
| Noon sun, head tilted | Highlight movement and clipping |
| Return to midnight | Whether the starting appearance returns |

Hold camera, weather, exposure and material constant except for the stated change. Record ReShade effects and loaded add-ons separately. Do one continuous time sweep without changing presets or redrawing. Record the game build, package fingerprint, collection and exact options.

**Compatibility note.** A Self redraw with Stronger selected produced a crash with the exception reported in ReShade Effect Shader Toggler. Stronger subsequently ran with the add-on enabled after restart. Cause remains open. Avoid repeated live shader switches. Save the report if the crash recurs and isolate the add-on in a separate run. No crash fix is included here.

## 06 / Skin research remains open

Ny reported that skin.shpk uses SelectVertexColorUsage (Color or Mask), GetDecalColor (Off or Alpha) and GetMaterialValue (Face, Body, BodyJJM, Face2 or FaceEmissive). In the reported FaceEmissive path, normal alpha controls emissive power and g_EmissiveColor controls color.

No matching skin package was validated for this release. Before experimenting with tattoos or scales, inspect a matching skin material and package, confirm the existing alpha use and compare the active passes. Switching a body to FaceEmissive may reinterpret other material data. This tool never changes that key.

## 07 / After a game update

Save a fresh report and compare key IDs, defaults, value counts, resource bindings and constant lengths to the prior report. Record any unsupported layout. Recheck the active material and shader instruction locations before rebuilding. Equal metadata can coexist with different program code.

**Scope and credit.** Technical leads from Ny. Naming reference from Ottermandias/Penumbra.GameData. Measurements from Xela Shade's supplied iris file, Windea Teal Mint, the 0.9.2 controls and the 0.9.3 shader locator. The distribution includes source and research notes only. Supply your own game files locally.
