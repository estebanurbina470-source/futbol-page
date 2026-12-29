How `js/vendor/player-1.js` was made. Not needed to run or update the site. Python with `bpy` 5.3 (Blender as a module) and numpy.

1. Inputs, in `/home/user/src`: from MakeHuman (CC0) `base.obj`, `default.mhskel`, `default_weights.mhw` and the targets named in `body.py`; from the CMU motion capture conversion (free for commercial use) `bvh/09_02`, `16_35`, `78_25`, `33_01`.
2. In `/home/user/build`: `body.py` mixes the body, `kit1.py` cuts the clothes and builds the pads, `sim.py jersey` and `sim.py pants` drape them, `helmet.py` and `helmet.py lo` model the helmet, `asm.py` puts it all together, `bake.py NORMAL 2048` and `bake.py AO 1024` move the folds into two textures (then convert to `n.webp` and `ao.webp`), `export.py` packs the shapes, `clips.py` adds the movement and writes the file.

`three-entry.js` lists the parts of three.js r188 in `js/vendor/three-188.js` (built with esbuild).
