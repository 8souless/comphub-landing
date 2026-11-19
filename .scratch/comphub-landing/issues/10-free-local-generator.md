Type: task
Status: resolved
Blocked by:

# Set up a free local image and video generator Claude can drive

## Question

Not a decision, but it unblocks every asset. The user asked for a free option, or for Claude to generate the assets itself. Free hosted tiers give about two short watermarked 720p clips a day (Kling's daily credits, Hailuo, Luma, Veo through Google Labs; limits vary and change). That's too slow for a 30 fps chained film.

The user's PC has an **RTX 4070 SUPER (12 GB)**. That's enough for the open-source **Wan 2.2** video model with first and last frame control (quantised 14B, or the 5B model) and a local image model, through **ComfyUI**. Claude can queue jobs through ComfyUI's local HTTP API and pull the outputs.

Checklist (HITL: downloads need the user's go-ahead, roughly 20–40 GB of model weights):

1. Install ComfyUI (portable Windows build) and confirm it runs on the GPU.
2. Download the Wan 2.2 image-to-video / first-last-frame weights that fit 12 GB, plus one image model for stills, character sheets and the style key.
3. Run one test: a 5 s, 720p, 30 fps clip from a start frame and an end frame. Record generation time and quality.
4. Record where the models and outputs live, and which ComfyUI workflow and API endpoint Claude uses.

Resolved when one test clip exists. The answer records timings, limits (resolution, length, VRAM) and paths. Fallback if quality isn't good enough: one month of a paid plan for the final renders only.

## Progress (2026-11-19)

- ComfyUI portable **v0.46.0** (official NVIDIA build) at `C:\Users\chahb\AI\ComfyUI_windows_portable\`. It runs on `cuda:0 RTX 4070 SUPER` (11.6 GB VRAM free). The launch config entry `comfyui` serves it at `http://127.0.0.1:8188`.
- Models (Apache-2.0, from `Comfy-Org/Wan-2.2` and `Comfy-Org/Frame-Interpolation` on Hugging Face):
  - Wan 2.2 i2v 14B high-noise and low-noise (fp8_scaled)
  - umt5-xxl fp8 text encoder
  - Wan 2.1 VAE
  - LightX2V 4-step i2v LoRAs
  - RIFE 4.26 for 16 to 32 fps interpolation
- Driver: [`tools/comfy/wan_flf.py`](../../../tools/comfy/wan_flf.py) uploads the start and end frames and queues the first/last-frame graph through the API. It saves the interpolated frames and a 30 fps `clip.mp4`.
- Test inputs at `C:\Users\chahb\AI\comphub-test\`: the Operator's front view turning to the back view, from the user's own concept sheet. No official imagery.

## Answer

Done 2026-11-19. **A free local generator works, and Claude drives it.**

- **Test:** the Operator's front view (first frame) turning to his back view (last frame), from the user's own concept sheet, no official imagery.
  - Settings: Wan 2.2 i2v 14B fp8 + LightX2V (4 steps), 1280×720, 81 frames at 16 fps, RIFE ×2 to 161 frames, then encoded to **30 fps** (151 frames, 5.03 s).
  - Result: a believable 3D turnaround. Identity, suit details, the cyan trim and the back CH logo held through the full 180°, with real cloth and body motion.
  - Output: `C:\Users\chahb\AI\comphub-test\run01\clip.mp4`, frames in `run01\frames\`.
- **Timing:** about **6 min per 5 s segment at 720p** (356 s including the first model load; each sampler pass takes about 76 s per step). A 60 s film is about 12 segments, roughly 1.5 h of rendering plus retries, and runs unattended.
- **Limits:**
  - About 5 s (81 frames) per segment. Longer shots are chains, which is how the film is built anyway.
  - 720p native. 1080p is possible, but much slower and VRAM-bound, so for desktop the frames should be upscaled.
  - Native 16 fps, so 30 fps comes from RIFE interpolation.
- **Paths:**
  - ComfyUI: `C:\Users\chahb\AI\ComfyUI_windows_portable\`, started via the launch config `comfyui` at `http://127.0.0.1:8188`.
  - Driver: `tools/comfy/wan_flf.py` (`--start`, `--end`, `--prompt`, `--out`).
- **Still missing:** a **text-to-image model** for the style key, the character sheets (realistic and chibi Operator) and the POI plates, since the video model needs a first frame and a last frame to start from. Pick and download one (Apache-licensed, fits 12 GB) as the first step of the asset-production ticket.
