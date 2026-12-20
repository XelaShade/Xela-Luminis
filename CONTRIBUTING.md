# Contributing

For bug reports, include the builder version, browser, expected result, actual result and steps to reproduce. Use synthetic samples or a minimal description of the material layout. Remove identifying paths and character details.

For patches, branch from main and run `python3 tests/check.py`. Include a regression test for behavior changes. Keep the browser tool offline. Label any shader findings with the tested version, program index and whether the result was measured in game or inferred from code.

Keep personal presets, screenshots, exported game assets, third-party mods and compiled shaders outside the repository. Put local experiments in the ignored `local/` directory. Review staged changes before committing.
