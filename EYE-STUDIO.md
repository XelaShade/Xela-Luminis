# Eye Studio 1.3 developer guide

Use Python 3.10+ and Node.js 24. Run these commands from the repository root. No package installation is needed.

```sh
python3 build.py
node tests/check.cjs
```

On Windows, use `py -3 build.py` if Python is installed through the launcher. The builder inlines six scripts, recalculates the Content Security Policy hashes, embeds the license and emits the Pages entry point and both release assets in dist/. Commit index.html with source changes. The source ZIP includes the generated entry point for immediate use.

## Source map

| File under builder/ | Responsibility |
| --- | --- |
| index.html | UI, responsive styles, embedded emblem and CSP template |
| texture.js | Archive parsing, image formats, adaptive emission and mip generation |
| engine.js | Core construction, shader checks and ZIP writer |
| guide.js | Character choices and path guide |
| align.js | Iris fit estimation |
| preview.js | Texture and mask rendering |
| convert.js | Materials, artwork generation, eye composite, presets and Penumbra export |

Keep Core 1.2.0 and the eye pack version 1.3.0 separate. Existing eyeStudio12 preset keys intentionally remain compatible. A preset without the darkness flag loads with protection off to preserve its appearance.

## Verification

The test runner creates synthetic files in qa/. It covers texture decoding, archive handling, mask output, simulated controls and scrolling, preset migration, protection on/off at 200% and a converted pack round trip. DOM and canvas tests use stubs. CI also checks that the generated page matches the committed file.

Before publishing, open the standalone build in a desktop and mobile browser. Try a real PNG, a DDS or TEX, and a pack you have permission to use. Check face and pattern choices, export credits, round pupil fit, white sclera, reset, preset loading and PNG capture. Verify the generated packs in a separate Penumbra collection in daylight and at night. Compare the same camera angle across all four night settings. Keep local game files and private packs out of commits.
