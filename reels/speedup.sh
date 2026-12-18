#!/bin/bash
# Make a 1.1x-speed copy of a reel in out_fast/. If it falls under 60 s, it loops
# back to the start (the reels loop seamlessly) and fades out at exactly 60 s.
f=$1; src=out/$f; dst=out_fast/$f
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$src")
nd=$(python3 -c "print(max($d/1.1, 60.0))")
fo=$(python3 -c "print($nd-0.8)")
ffmpeg -y -v error -stream_loop 1 -i "$src" \
  -filter_complex "[0:v]setpts=PTS/1.1[v];[0:a]atempo=1.1,afade=t=out:st=$fo:d=0.8[a]" \
  -map "[v]" -map "[a]" -t "$nd" -r 30 -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p \
  -c:a aac -b:a 160k -movflags +faststart "$dst" && echo "$f $d -> $nd"
