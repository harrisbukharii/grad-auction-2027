"""Resize auction photos for the web.

Usage:  py tools/resize_photos.py "C:\\path\\to\\photos" [--width 1400]
Saves compressed JPEG copies into images/items/ with the same file names.
Requires Pillow:  py -m pip install pillow
"""
import argparse
import sys
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("Pillow is not installed. Run:  py -m pip install pillow")

EXTS = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".tif", ".tiff"}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("source", type=Path)
    ap.add_argument("--width", type=int, default=1400)
    ap.add_argument("--quality", type=int, default=80)
    args = ap.parse_args()

    out_dir = Path(__file__).resolve().parent.parent / "images" / "items"
    out_dir.mkdir(parents=True, exist_ok=True)

    files = [p for p in sorted(args.source.iterdir()) if p.suffix.lower() in EXTS]
    if not files:
        sys.exit(f"No photos found in {args.source}")

    for p in files:
        try:
            with Image.open(p) as im:
                im = ImageOps.exif_transpose(im).convert("RGB")
                im.thumbnail((args.width, args.width))
                target = out_dir / (p.stem.lower() + ".jpg")
                im.save(target, "JPEG", quality=args.quality, optimize=True, progressive=True)
                print(f"{p.name} -> {target.name} ({target.stat().st_size // 1024} KB)")
        except Exception as exc:  # keep going if one file is bad
            print(f"Skipped {p.name}: {exc}")


if __name__ == "__main__":
    main()
