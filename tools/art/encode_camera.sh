#!/bin/sh
# Re-encode the shipped intro film as an all-intra scrub clip. Run from the project root.
set -e
M=public/media
mkdir -p $M/camera
ffmpeg -y -i $M/hero/intro.mp4 -an -c:v libx264 -crf 22 -g 1 -pix_fmt yuv420p -movflags +faststart $M/camera/camera.mp4
ffmpeg -y -i $M/hero/intro.mp4 -an -vf scale=720:-2 -c:v libx264 -crf 24 -g 1 -pix_fmt yuv420p -movflags +faststart $M/camera/camera-mobile.mp4
ffmpeg -y -i $M/hero/poster.webp -c:v libwebp -quality 80 $M/camera/poster.webp
