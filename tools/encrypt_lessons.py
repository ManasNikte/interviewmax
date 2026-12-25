#!/usr/bin/env python3
"""Encrypt finished lesson videos for the live site (AES-128 HLS, one file per lesson) and print the SQL that stores
their keys in Supabase.

    python3 tools/encrypt_lessons.py ../player/lessons OUT_DIR [lesson-id ...]

For each <id>.mp4 (all of them, or the ids given) this writes OUT_DIR/<id>.m3u8 and OUT_DIR/<id>.ts (stream copy, no
re-encode) with a fresh random 16-byte key, and writes OUT_DIR/keys.sql (mode 600). Then:
  1. gh release upload lessons-v4 OUT_DIR/*.m3u8 OUT_DIR/*.ts --clobber
  2. run OUT_DIR/keys.sql once in the Supabase SQL editor, then delete it (it holds the keys; never commit it)
OUT_DIR must be outside this repository. ffmpeg comes from imageio_ffmpeg (the studio's kvenv) or PATH.
"""
import os, secrets, shutil, subprocess, sys, glob

MEDIA = "https://interviewmax-media.manas-nikte.workers.dev"

def ffmpeg():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return shutil.which("ffmpeg") or sys.exit("ffmpeg not found")

def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    src, out = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
    repo = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    if out == repo or out.startswith(repo + os.sep):
        sys.exit("OUT_DIR must be outside the repository (it will hold keys).")
    os.makedirs(out, exist_ok=True)
    ids = sys.argv[3:] or sorted(os.path.basename(p)[:-4] for p in glob.glob(os.path.join(src, "*.mp4")))
    ff, rows = ffmpeg(), []
    for i in ids:
        key = secrets.token_bytes(16)
        kf, info = os.path.join(out, f".{i}.key"), os.path.join(out, f".{i}.keyinfo")
        with open(kf, "wb") as f: f.write(key)
        with open(info, "w") as f: f.write(f"{MEDIA}/k/{i}\n{kf}\n")
        subprocess.run([ff, "-y", "-loglevel", "error", "-i", os.path.join(src, f"{i}.mp4"), "-c", "copy", "-f", "hls",
                        "-hls_time", "6", "-hls_playlist_type", "vod", "-hls_flags", "single_file", "-hls_key_info_file", info,
                        "-hls_segment_filename", f"{i}.ts", f"{i}.m3u8"], cwd=out, check=True)
        os.remove(kf); os.remove(info)
        rows.append(f"('{i}', decode('{key.hex()}', 'hex'))")
        print("encrypted", i)
    sql = os.path.join(out, "keys.sql")
    with open(sql, "w") as f:
        f.write("insert into public.video_keys (lesson_id, key) values\n" + ",\n".join(rows) +
                "\non conflict (lesson_id) do update set key = excluded.key;\n")
    os.chmod(sql, 0o600)
    print(f"\n{len(rows)} lessons. Upload {out}/*.m3u8 and *.ts to lessons-v4, run {sql} in Supabase, then delete it.")

if __name__ == "__main__":
    main()
