# Dual Lab v0.6b • experimental

Use an unmodified local DX11 iris.shpk matching the [Adaptive Lab revision](LAB.md). Keep generated PMPs outside the repository. The shader is shared and can affect other characters. The browser material builder remains separate.

## Windows setup

From the updated repository, with Python 3.10+ and Tk, run `py research/pick_color.py`. Select your clean shader, choose Yes, then pick the iris color and strength followed by the sclera color and strength. Choose a new private output filename. The custom pack has Original and one paired option. Choose No for the older v0.6a palette.

## Command line

Run from the project root. Substitute your own paths. Omit --pair for the nine preset comparisons. For a custom pair use six-digit sRGB hex values and whole percentages from 0 to 100, iris first.

```sh
py research/dual.py "C:/Lab/iris.shpk" "C:/Lab/dual.pmp"
py tests/verify_lab.py "C:/Lab/iris.shpk" "C:/Lab/dual.pmp"
py research/dual.py "C:/Lab/iris.shpk" "C:/Lab/custom.pmp" --pair 12FF82 100 FF2040 35
py tests/verify_lab.py "C:/Lab/iris.shpk" "C:/Lab/custom.pmp"
```

## What to expect

Each zone blends light toward its linear RGB target using the adaptive v0.6 response multiplied by the selected strength. Zero retains the original lighting in that zone. Black reduces light while existing additive effects and reflections may remain. The v0.6a radius mask blends the zones along the iris edge. Custom eye sizes may show a ring or color spill.

Disable older shader packs in a separate test collection. Import the PMP and choose one entry under Iris / Sclera. With ReShade off and a fixed camera, look sideways and compare Original, Windea / Original, Windea / Ruby 35%, Windea / Ruby 100% and Original / Ruby. Check that only the intended area changes. Repeat in daylight. Disable and restart if rendering breaks.
