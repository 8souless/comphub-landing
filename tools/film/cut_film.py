"""Assemble the scroll film from segment clips with ffmpeg.

  python tools/film/cut_film.py table.json out.mp4 [--crf 28]

table.json: [{"clip": "assets/film/segments/S01-doors-v3/clip.mp4", "in": 0, "out": 151, "join": "start|hard|xfade"}, ...]
Frames are clip-local frame indices at 30 fps (out exclusive). "hard" pieces are simply appended (drop the shared
keyframe yourself by starting at frame 1); "xfade" overlaps the previous piece by XF frames.
Prints each piece's start time in the film. Output: 1280x720, 30 fps, H.264, g 10, no B-frames, faststart, no audio.
"""
import json, subprocess, sys, argparse

XF = 10


def main():
    p = argparse.ArgumentParser(); p.add_argument('table'); p.add_argument('out'); p.add_argument('--crf', type=int, default=28)
    a = p.parse_args()
    t = json.load(open(a.table))
    inputs, filt, labels, starts = [], [], [], []
    for i, s in enumerate(t):
        inputs += ['-i', s['clip']]
        filt.append(f"[{i}:v]trim=start_frame={s['in']}:end_frame={s['out']},setpts=PTS-STARTPTS,fps=30,format=yuv420p,settb=1/30[p{i}]")
    cur, length = 'p0', t[0]['out'] - t[0]['in']
    starts.append(0)
    for i in range(1, len(t)):
        n = t[i]['out'] - t[i]['in']
        if t[i]['join'] == 'xfade':
            off = (length - XF) / 30
            filt.append(f"[{cur}][p{i}]xfade=transition=fade:duration={XF/30}:offset={off},settb=1/30[c{i}]")
            starts.append(length - XF); length += n - XF
        else:
            filt.append(f"[{cur}][p{i}]concat=n=2:v=1:a=0,settb=1/30[c{i}]")
            starts.append(length); length += n
        cur = f'c{i}'
    cmd = ['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', ';'.join(filt), '-map', f'[{cur}]',
           '-c:v', 'libx264', '-preset', 'slow', '-crf', str(a.crf), '-g', '10', '-bf', '0', '-pix_fmt', 'yuv420p',
           '-movflags', '+faststart', '-an', a.out]
    subprocess.run(cmd, check=True)
    for s, st in zip(t, starts):
        print(f"{st/30:7.2f}s  {s['clip']}  [{s['in']}:{s['out']}] {s['join']}")
    print(f'frames {length}  duration {length/30:.2f}s')


if __name__ == '__main__':
    main()
