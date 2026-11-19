"""Drive the local ComfyUI (http://127.0.0.1:8188) to make one still with FLUX.2 Klein 4B (Apache-2.0).

Text-to-image when no --ref is given; reference editing when one or more --ref images are given
(each reference is VAE-encoded and attached with ReferenceLatent, as in ComfyUI's official
"image_flux2_klein_image_edit_4b_distilled" template). Use it for the style key, the Operator sheets,
POI plates and the first/last frames that tools/comfy/wan_flf.py animates.

  python tools/comfy/klein_image.py --prompt "..." --ref assets/operator/operator.png --out out.png
"""
import argparse, json, os, shutil, sys, time, uuid, urllib.request, urllib.error

HOST = 'http://127.0.0.1:8188'
COMFY_OUT = r'C:\Users\chahb\AI\ComfyUI_windows_portable\ComfyUI\output'


def upload(path):
    boundary = uuid.uuid4().hex
    name = uuid.uuid4().hex[:8] + '_' + os.path.basename(path)
    with open(path, 'rb') as f:
        data = f.read()
    body = (f'--{boundary}\r\nContent-Disposition: form-data; name="image"; filename="{name}"\r\n'
            f'Content-Type: application/octet-stream\r\n\r\n').encode() + data + f'\r\n--{boundary}--\r\n'.encode()
    req = urllib.request.Request(f'{HOST}/upload/image', data=body,
                                 headers={'Content-Type': f'multipart/form-data; boundary={boundary}'})
    return json.load(urllib.request.urlopen(req))['name']


def graph(a, refs, prefix):
    g = {
        '1': {'class_type': 'UNETLoader', 'inputs': {'unet_name': 'flux-2-klein-4b.safetensors', 'weight_dtype': 'default'}},
        '2': {'class_type': 'CLIPLoader', 'inputs': {'clip_name': 'qwen_3_4b.safetensors', 'type': 'flux2', 'device': 'default'}},
        '3': {'class_type': 'VAELoader', 'inputs': {'vae_name': 'flux2-vae.safetensors'}},
        '4': {'class_type': 'CLIPTextEncode', 'inputs': {'clip': ['2', 0], 'text': a.prompt}},
        '5': {'class_type': 'ConditioningZeroOut', 'inputs': {'conditioning': ['4', 0]}},
    }
    pos, neg = ['4', 0], ['5', 0]
    for i, r in enumerate(refs):
        b = 100 + i * 10
        g[str(b)] = {'class_type': 'LoadImage', 'inputs': {'image': r}}
        g[str(b + 1)] = {'class_type': 'ImageScaleToTotalPixels', 'inputs': {'image': [str(b), 0], 'upscale_method': 'lanczos', 'megapixels': a.ref_mp, 'resolution_steps': 16}}
        g[str(b + 2)] = {'class_type': 'VAEEncode', 'inputs': {'pixels': [str(b + 1), 0], 'vae': ['3', 0]}}
        g[str(b + 3)] = {'class_type': 'ReferenceLatent', 'inputs': {'conditioning': pos, 'latent': [str(b + 2), 0]}}
        g[str(b + 4)] = {'class_type': 'ReferenceLatent', 'inputs': {'conditioning': neg, 'latent': [str(b + 2), 0]}}
        pos, neg = [str(b + 3), 0], [str(b + 4), 0]
    g.update({
        '6': {'class_type': 'CFGGuider', 'inputs': {'model': ['1', 0], 'positive': pos, 'negative': neg, 'cfg': 1.0}},
        '7': {'class_type': 'EmptyFlux2LatentImage', 'inputs': {'width': a.width, 'height': a.height, 'batch_size': 1}},
        '8': {'class_type': 'Flux2Scheduler', 'inputs': {'steps': a.steps, 'width': a.width, 'height': a.height}},
        '9': {'class_type': 'RandomNoise', 'inputs': {'noise_seed': a.seed}},
        '10': {'class_type': 'KSamplerSelect', 'inputs': {'sampler_name': 'euler'}},
        '11': {'class_type': 'SamplerCustomAdvanced', 'inputs': {'noise': ['9', 0], 'guider': ['6', 0], 'sampler': ['10', 0], 'sigmas': ['8', 0], 'latent_image': ['7', 0]}},
        '12': {'class_type': 'VAEDecode', 'inputs': {'samples': ['11', 0], 'vae': ['3', 0]}},
        '13': {'class_type': 'SaveImage', 'inputs': {'images': ['12', 0], 'filename_prefix': prefix}},
    })
    return g


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--prompt', required=True)
    p.add_argument('--ref', action='append', default=[], help='reference image; repeat for several')
    p.add_argument('--width', type=int, default=1920); p.add_argument('--height', type=int, default=1088)
    p.add_argument('--steps', type=int, default=4); p.add_argument('--seed', type=int, default=7)
    p.add_argument('--ref-mp', type=float, default=1.0, help='megapixels each reference is scaled to')
    p.add_argument('--out', required=True)
    a = p.parse_args()

    t0 = time.time()
    refs = [upload(r) for r in a.ref]
    prefix = 'comphub/stills/' + os.path.splitext(os.path.basename(a.out))[0] + '_' + uuid.uuid4().hex[:6]
    req = urllib.request.Request(f'{HOST}/prompt', data=json.dumps({'prompt': graph(a, refs, prefix), 'client_id': 'claude'}).encode(),
                                 headers={'Content-Type': 'application/json'})
    try:
        pid = json.load(urllib.request.urlopen(req))['prompt_id']
    except urllib.error.HTTPError as e:
        sys.exit('rejected: ' + e.read().decode()[:3000])
    while True:
        time.sleep(2)
        h = json.load(urllib.request.urlopen(f'{HOST}/history/{pid}'))
        if pid in h:
            st = h[pid]['status']
            if st.get('status_str') == 'error':
                sys.exit('render failed: ' + json.dumps(st)[:3000])
            if st.get('completed'):
                break
    im = [im for o in h[pid]['outputs'].values() for im in o.get('images', [])][0]
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    shutil.copy(os.path.join(COMFY_OUT, im['subfolder'], im['filename']), a.out)
    print(json.dumps({'out': a.out, 'seconds': round(time.time() - t0, 1)}))


if __name__ == '__main__':
    main()
