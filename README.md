# Xela Luminis

Give your FFXIV eyes a glow that adapts to in-game lighting. Customize the iris and sclera, preview day and night, then export a Penumbra pack. Your files stay in your browser.

[**Launch Eye Studio 1.3 →**](https://xelashade.github.io/Xela-Luminis/) · [Latest release](https://github.com/XelaShade/Xela-Luminis/releases/latest) · [Installation guide](RELEASE.md#installation)

<p align="center">
  <img src="assets/windea.png" width="160" alt="Windea emerald iris">
</p>

> [!WARNING]
> **Eye Studio 1.3 and Core 1.2.0 are untested on Evercold.** Before launching Evercold, disable Luminis Core and converted [XL] eyes in every Penumbra collection. Wait for a [release](https://github.com/XelaShade/Xela-Luminis/releases) that confirms support. Shader verification alone can’t confirm compatibility.

## Getting started

https://github.com/user-attachments/assets/ebe87a2f-30cb-4e5e-ae43-08b1ad4f875b

On a supported client, start in a Penumbra test collection and keep your original eye pack.

1. **Enable Luminis Core 1.2.0 at priority 3.** Disable older versions and competing iris shaders. Restart FFXIV after changing shaders.
2. **Convert your eyes.** Import your original PMP or artwork into Eye Studio. Confirm the face, adjust the glow, compare **Day** and **Night**, then download the converted PMP.
3. **Enable the converted [XL] pack at priority 4** in the same collection. Disable the original eyes and old glow overlays. Keep required face mods enabled. Try **Soft** for a subtle night glow.

<details>
<summary>How to generate Core with TexTools</summary>

In TexTools, choose **Tools → File Operations → Export File** and export the original `shader/sm5/shpk/iris.shpk`. In Eye Studio, expand **Luminis Core**, select the clean file and download the verified PMP. Import it into Penumbra.

</details>

<details>
<summary>Troubleshooting and reverting changes</summary>

- **Freezes or crashes during redraws** can occur with ReShade Effect Shader Toggler (REST). Disable it under **ReShade → Add-ons** and restart FFXIV.
- **Other characters’ eyes glow** when they share compatible materials. Test before enabling Core in your main collection.
- **To revert**, disable Core and the converted pack, restore your original eyes and shader, then restart FFXIV.

[Report an issue](https://github.com/XelaShade/Xela-Luminis/issues) with your game build, Eye Studio and Core versions, face, preset and steps to reproduce. Leave private mods and game files out of public reports.

</details>

<details>
<summary>Tools and development</summary>

[Shader Inspector](https://xelashade.github.io/Xela-Luminis/research/luminis-inspector/Xela-Luminis-Inspector-v0.9.4a.html) · [Material Builder](https://xelashade.github.io/Xela-Luminis/builder/material.html) · [Iris Controls](research/iris-controls/README.md) · [Research](research/README.md) · [Developer guide](EYE-STUDIO.md) · [Contributing](CONTRIBUTING.md)

</details>

<details>
<summary>Credits and license</summary>

Created by Xela Shade. Creative direction, feature design, visual calibration and in-game testing by Xela Shade. Development included AI assistance with programming, shader modifications, debugging, interface development and documentation. Inspired by Nylfae’s Atramentum Luminis 3.4.0. Xela Luminis is an independent community project unaffiliated with Square Enix.

This repository includes no game assets, third-party mod packs or compiled game shaders. The [MIT license](LICENSE) covers the project code and documentation. Users supply their own materials. Respect each creator’s permissions when converting or sharing eye mods.

</details>
