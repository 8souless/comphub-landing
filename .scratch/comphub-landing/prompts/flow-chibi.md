# Google Flow: the chibi Operator (4 images)

Claude made every other keyframe locally (`assets/generated/batch-02/`). The one thing a small local model can't keep consistent is a **new stylised character used across several shots**, which is the chibi. Flow's Nano Banana Pro is built for that: it takes several character references and makes single images, and free accounts can use it at no credit cost (20 a day). See [research/google-flow.md](../research/google-flow.md).

## How to make them

1. Open Flow, choose **image**, and pick the model **Nano Banana Pro**.
2. Attach **`assets/operator/operator.png`** as the character reference, for every image.
3. Generate **one image per prompt**, at 16:9, and download at **2K** (free accounts can upscale to 2K).
4. Make 2 variants of each and keep the best one.
5. Save them to `assets/generated/batch-02/` with the names below, then tell Claude. Claude builds the desk scenes K15–K17 from them.

All four use the same plain background, so the chibi can be cut out and placed in other scenes.

### C1 · `chibi-front.png`: the master (do this one first)

```text
A premium 3D collectible vinyl chibi figure of the operator in the reference image, about 2.5 heads tall: oversized black tactical helmet with a tiny night-vision mount and headset, big glowing cyan goggles that read as friendly eyes, black balaclava covering the whole lower face with no visible mouth or nose, small round body in the same black hooded jacket with white side panels and thin cyan piping, a white CH logo on the chest, black gloves, a utility belt with tiny pouches, black trousers with a white side stripe, chunky black boots with glowing cyan soles. Standing straight, facing the camera, full body, centred, plain dark grey studio background, soft key light and a cyan rim light, smooth satin vinyl material. Single figure only, no text, no grid.
```

### C2 · `chibi-back.png`

```text
The exact same chibi vinyl figure as the reference, seen from directly behind, full body, centred: the white CH logo on the back of the black jacket, oversized helmet with the tiny night-vision mount, utility belt, boots with glowing cyan soles. Plain dark grey studio background, soft key light, cyan rim light. Single figure only, no text.
```
Attach the C1 result as a second reference.

### C3 · `chibi-wave.png`

```text
The exact same chibi vinyl figure as the reference, facing the camera and waving hello with its right hand raised, slight head tilt, goggles glowing cyan, black balaclava with no visible mouth. Full body, centred, plain dark grey studio background, soft key light, cyan rim light. Single figure only, no text.
```
Attach the C1 result as a second reference.

### C4 · `chibi-point.png`

```text
The exact same chibi vinyl figure as the reference, turned three-quarters to the right and pointing forward and to the right with its right arm fully extended, mid-step, goggles glowing cyan, black balaclava with no visible mouth. Full body, plain dark grey studio background, soft key light, cyan rim light. Single figure only, no text.
```
Attach the C1 result as a second reference.

| Setting | Value |
|---|---|
| Tool | Google Flow → image |
| Model | Nano Banana Pro |
| Aspect | 16:9 |
| Download | 2K |
| References | `operator.png` (all four), plus C1 for C2–C4 |

**Check before saving:** no mouth or nose showing (the balaclava covers the face), the CH logo is roughly the right shape (Claude replaces it with the real logo in post anyway), and the cyan soles and the white side stripe are there.
