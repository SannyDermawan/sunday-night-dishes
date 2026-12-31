# Re-rendering the pictures

Every picture and both characters are built from scratch by these Blender scripts, with no outside assets. Needs Blender 5.3. The sign on the stage uses a heavy display serif; pass the path to any such font you have (Caprasimo from `public/fonts` works). Do not add font files to this repo.

- Stage: `blender -b --python natal.py -- bg0s5 1920 64 /path/to/font.ttf`. `bg0` and `bg1` are the two light states, `s5` the stage state, and a `p` suffix makes the portrait version (864 wide).
- Pan, houses, podium: `blender -b --python adegan.py -- pan0 1920 64` (also `pan1`, `rum0`, `rum1`, `pod0`).
- Characters: `blender -b --python natal.py -- glb 1920 64 /path/to/font.ttf`. Create an `out/` folder first.
- Trophy: `blender -b --python piala.py`.
- `lib.py` holds the materials, lights and basic shapes.

The finished pictures are in `public/img/`. Rudy and Bam are `rudy.glb` and `bam.glb`.
