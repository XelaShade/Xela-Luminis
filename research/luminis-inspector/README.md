# Xela Luminis · Inspector 0.9.4a

Open [the standalone inspector](Xela-Luminis-Inspector-v0.9.4a.html) locally. See the [field guide](Xela-Luminis-Field-Guide-v0.9.4a.md) for a worked example. This is a read-only companion to the existing builder. Copy the folder under research/ in a checkout to keep it separate from existing tools.

## Developer checks

Use Python 3.10+ to assemble the page and Node 18+ to run tests. No packages or game files are needed for the synthetic checks.

    python pack.py
    node test.js
    node ui-test.js

For the reference checks, supply the original iris.shpk identified in the guide and a locally unpacked Mint Controls C material.

    node test.js iris.shpk C.mtrl
    node ui-test.js iris.shpk C.mtrl

The optional reference run exercises the actual key counts, bindings, material layout, pairing and JSON export. The page harness simulates browser APIs. It cannot validate the browser layout or a game session.

## Integration

The CommonJS exports in audit.js include inspect(bytes, extraNames), pair(shaderReport, materialReport), crc(name), dictionary(extraNames) and lookup(report, hexId). Pass a Buffer or Uint8Array. The CLI example below writes metadata only.

    node -e "const fs=require('fs'),a=require('./audit');console.log(JSON.stringify(a.inspect(fs.readFileSync(process.argv[1])),null,2))" iris.shpk > report.json

The parser covers the tested DX11 0x0E01 program, resource, key and 24-byte pass layout and raw 0x01030000 materials. It does not validate bytecode, resolve node aliases, inspect live settings or support every shader revision. Use trusted files. Importing names affects labels only. Retain independent compatibility checks for any binary writer.

Source under MIT. No original or modified game binaries, third-party dictionaries, private messages or user textures are bundled.

## Changes in 0.9.4a

The inspector adds candidate ranking, file context, manual review, notes and review-only JSON export. The example button loads the six identifiers listed in examples.txt. The inspector runs entirely offline using explicit rules. No language model, token or remote endpoint is needed.

Call review(id, dictionary(text), reports) with a canonical ID such as 0xF52CCF05 as a string. It returns context, sorted candidates and an ambiguity flag. Ranks 0 through 3 represent evidence categories. The UI never preselects the top name. Saved choices live in a separate reviews array. A null selected field records a deliberate unresolved choice. An absent review means no decision was recorded. The example flag identifies sessions with example names loaded.

Tests cover the six-way collision, equal weak alternatives, unknown IDs, embedded names, unchanged input bytes, separate review exports and canceling a reset. Use the local example without supplying any game assets.
