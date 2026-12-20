"""Run from the repository root with Python 3, Node 18+ and g++."""
import json
from pathlib import Path
import struct
import subprocess
import tempfile
import zipfile

with tempfile.TemporaryDirectory() as directory:
    root = Path(directory)
    pack = root / "synthetic.pmp"
    subprocess.run(["node", "tests/builder.cjs", pack], check=True)
    with zipfile.ZipFile(pack) as archive:
        assert archive.testzip() is None
        group = json.loads(archive.read("group_001_glow.json"))
        options = group["Options"]
        assert len(options) == 13 and group["DefaultSettings"] == 0
        materials = {}
        for option in options:
            [(path, file)] = option["Files"].items()
            assert path == "chara/human/c9999/obj/face/f9999/material/mt_c9999f9999_iri_a.mtrl"
            materials[option["Name"]] = archive.read(file)
        source = materials["Source"]
        assert source[48:] == struct.pack("<3f", 0.5, 0, 0)
        assert all(m[:48] == source[:48] and len(m) == 60 for m in materials.values())
        assert materials["Zero emission"][48:] == bytes(12)
        assert materials["Jade"][48:] == struct.pack("<3f", .034, .230, .120)
        print("Builder export passed")
    exe = root / "response"
    subprocess.run(["g++", "-std=c++17", "research/check.cpp", "-o", exe], check=True)
    subprocess.run([exe], check=True)

subprocess.run(["python3", "tests/probe_test.py"], check=True)
subprocess.run(["python3", "tests/lab_test.py"], check=True)
subprocess.run(["node", "tests/studio.cjs"], check=True)
subprocess.run(["node", "tests/ui.cjs"], check=True)
