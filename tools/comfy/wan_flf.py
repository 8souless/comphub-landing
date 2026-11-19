"""Drive the local ComfyUI (http://127.0.0.1:8188) to render one Wan 2.2 first/last-frame clip.

Chaining rule for the scroll film: every segment's --start is the previous segment's exact last frame,
so the clips join with no visible cut.

  python tools/comfy/wan_flf.py --start a.png --end b.png --prompt "..." --out renders/seg01

Writes <out>/frames/*.png (interpolated) and <out>/clip.mp4 at --fps (default 30), and prints timings.
Models (in ComfyUI/models): Wan 2.2 i2v 14B high/low noise fp8, umt5 xxl fp8, wan 2.1 VAE,
LightX2V 4-step LoRAs, RIFE 4.26 (frame_interpolation).
"""
import argparse, json, os, shutil, subprocess, sys, time, uuid, urllib.request

HOST = 'http://127.0.0.1:8188'
COMFY_OUT = r'C:\Users\chahb\AI\ComfyUI_windows_portable\ComfyUI\output'

NEG = ('blurry, low detail, smeared, warped body, extra limbs, melting, flicker, text, watermark, logo change, '
       'static frame, cartoon, oversaturated, jpeg artifacts')


def upload(path):
    boundary = uuid.uuid4().hex
    name = os.path.basename(path)
    with open(path, 'rb') as f:
        data = f.read()
    body = (f'--{boundary}\r\nContent-Disposition: form-data; name="image"; filename="{name}"\r\n'
            f'Content-Type: image/png\r\n\r\n').encode() + data + \
           f'\r\n--{boundary}\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n--{boundary}--\r\n'.encode()
    req = urllib.request.Request(f'{HOST}/upload/image', data=body,
                                 headers={'Content-Type': f'multipart/form-data; boundary={boundary}'})
    return json.load(urllib.request.urlopen(req))['name']


def graph(a, start, end, prefix):
    half = a.steps // 2
    g = {
        '1': {'class_type': 'UNETLoader', 'inputs': {'unet_name': 'wan2.2_i2v_high_noise_14B_fp8_scaled.safetensors', 'weight_dtype': 'default'}},
        '2': {'class_type': 'UNETLoader', 'inputs': {'unet_name': 'wan2.2_i2v_low_noise_14B_fp8_scaled.safetensors', 'weight_dtype': 'default'}},
        '3': {'class_type': 'LoraLoaderModelOnly', 'inputs': {'model': ['1', 0], 'lora_name': 'wan2.2_i2v_lightx2v_4steps_lora_v1_high_noise.safetensors', 'strength_model': 1.0}},
        '4': {'class_type': 'LoraLoaderModelOnly', 'inputs': {'model': ['2', 0], 'lora_name': 'wan2.2_i2v_lightx2v_4steps_lora_v1_low_noise.safetensors', 'strength_model': 1.0}},
        '5': {'class_type': 'ModelSamplingSD3', 'inputs': {'model': ['3', 0], 'shift': 5.0}},
        '6': {'class_type': 'ModelSamplingSD3', 'inputs': {'model': ['4', 0], 'shift': 5.0}},
        '7': {'class_type': 'CLIPLoader', 'inputs': {'clip_name': 'umt5_xxl_fp8_e4m3fn_scaled.safetensors', 'type': 'wan', 'device': 'default'}},
        '8': {'class_type': 'CLIPTextEncode', 'inputs': {'clip': ['7', 0], 'text': a.prompt}},
        '9': {'class_type': 'CLIPTextEncode', 'inputs': {'clip': ['7', 0], 'text': a.negative}},
        '10': {'class_type': 'VAELoader', 'inputs': {'vae_name': 'wan_2.1_vae.safetensors'}},
        '11': {'class_type': 'LoadImage', 'inputs': {'image': start}},
        '12': {'class_type': 'LoadImage', 'inputs': {'image': end}},
        '13': {'class_type': 'WanFirstLastFrameToVideo', 'inputs': {
            'positive': ['8', 0], 'negative': ['9', 0], 'vae': ['10', 0], 'width': a.width, 'height': a.height,
            'length': a.length, 'batch_size': 1, 'start_image': ['11', 0], 'end_image': ['12', 0]}},
        '14': {'class_type': 'KSamplerAdvanced', 'inputs': {
            'model': ['5', 0], 'add_noise': 'enable', 'noise_seed': a.seed, 'steps': a.steps, 'cfg': 1.0,
            'sampler_name': 'euler', 'scheduler': 'simple', 'positive': ['13', 0], 'negative': ['13', 1],
            'latent_image': ['13', 2], 'start_at_step': 0, 'end_at_step': half, 'return_with_leftover_noise': 'enable'}},
        '15': {'class_type': 'KSamplerAdvanced', 'inputs': {
            'model': ['6', 0], 'add_noise': 'disable', 'noise_seed': a.seed, 'steps': a.steps, 'cfg': 1.0,
            'sampler_name': 'euler', 'scheduler': 'simple', 'positive': ['13', 0], 'negative': ['13', 1],
            'latent_image': ['14', 0], 'start_at_step': half, 'end_at_step': 10000, 'return_with_leftover_noise': 'disable'}},
        '16': {'class_type': 'VAEDecode', 'inputs': {'samples': ['15', 0], 'vae': ['10', 0]}},
    }
    last = ['16', 0]
    if a.interp > 1:
        g['17'] = {'class_type': 'FrameInterpolationModelLoader', 'inputs': {'model_name': 'rife_v4.26.safetensors'}}
        g['18'] = {'class_type': 'FrameInterpolate', 'inputs': {'interp_model': ['17', 0], 'images': last, 'multiplier': a.interp}}
        last = ['18', 0]
    g['19'] = {'class_type': 'SaveImage', 'inputs': {'images': last, 'filename_prefix': prefix}}
    return g


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--start', required=True); p.add_argument('--end', required=True)
    p.add_argument('--prompt', required=True); p.add_argument('--negative', default=NEG)
    p.add_argument('--width', type=int, default=1280); p.add_argument('--height', type=int, default=720)
    p.add_argument('--length', type=int, default=81, help='4n+1 frames at 16 fps (81 = ~5 s)')
    p.add_argument('--steps', type=int, default=4); p.add_argument('--seed', type=int, default=42)
    p.add_argument('--interp', type=int, default=2, help='RIFE multiplier (16 fps x2 = 32 fps)')
    p.add_argument('--fps', type=int, default=30); p.add_argument('--out', required=True)
    a = p.parse_args()

    t0 = time.time()
    start, end = upload(a.start), upload(a.end)
    prefix = 'comphub/' + os.path.basename(os.path.normpath(a.out)) + '_' + uuid.uuid4().hex[:6]
    req = urllib.request.Request(f'{HOST}/prompt', data=json.dumps({'prompt': graph(a, start, end, prefix), 'client_id': 'claude'}).encode(),
                                 headers={'Content-Type': 'application/json'})
    try:
        resp = json.load(urllib.request.urlopen(req))
    except urllib.error.HTTPError as e:
        sys.exit('rejected: ' + e.read().decode()[:3000])
    pid = resp['prompt_id']
    print('queued', pid, flush=True)
    while True:
        time.sleep(5)
        h = json.load(urllib.request.urlopen(f'{HOST}/history/{pid}'))
        if pid in h:
            st = h[pid]['status']
            if st.get('status_str') == 'error':
                sys.exit('render failed: ' + json.dumps(st)[:3000])
            if st.get('completed'):
                break
    gen = time.time() - t0
    imgs = [im for o in h[pid]['outputs'].values() for im in o.get('images', [])]
    frames = os.path.join(a.out, 'frames'); os.makedirs(frames, exist_ok=True)
    for i, im in enumerate(sorted(imgs, key=lambda x: x['filename'])):
        shutil.copy(os.path.join(COMFY_OUT, im['subfolder'], im['filename']), os.path.join(frames, f'f{i:04d}.png'))
    src_fps = 16 * a.interp
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(src_fps), '-i', os.path.join(frames, 'f%04d.png'),
                    '-vf', f'fps={a.fps}', '-c:v', 'libx264', '-crf', '16', '-pix_fmt', 'yuv420p', os.path.join(a.out, 'clip.mp4')], check=True)
    print(json.dumps({'frames': len(imgs), 'render_seconds': round(gen), 'out': a.out}))


if __name__ == '__main__':
    main()
