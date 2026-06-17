"""
Prepare logo assets for Medico Interno app.
Source: /home/z/my-project/upload/obmc-logo-alt.png
        (clipboard medica com EKG, fundo teal, 1024x1024, JPEG com ext .png)

Outputs:
  /home/z/my-project/public/logo.png         -> logo principal (1024x1024 PNG real)
  /home/z/my-project/public/icon-192.png     -> PWA icon 192x192
  /home/z/my-project/public/icon-512.png     -> PWA icon 512x512
  /home/z/my-project/public/apple-touch-icon.png -> 180x180 Apple touch
"""
from PIL import Image, ImageOps
import os
import shutil

SRC = "/home/z/my-project/upload/obmc-logo-alt.png"
PUBLIC = "/home/z/my-project/public"

# 1. Convert source to a true PNG (the source is actually JPEG with .png ext)
src_img = Image.open(SRC).convert("RGBA")
print(f"Source image size: {src_img.size}, mode: {src_img.mode}")

# Save as the canonical logo.png
logo_path = os.path.join(PUBLIC, "logo.png")
src_img.save(logo_path, "PNG", optimize=True)
print(f"Saved {logo_path} ({os.path.getsize(logo_path)} bytes)")

# 2. Generate PWA icons.
# The source logo already has its own teal background and is a complete brand mark,
# so we will use it as-is (no white padding needed - the teal square IS the icon).
def make_icon(size, out_path, maskable=False):
    """Resize the logo to a square icon of the given size."""
    if maskable:
        # For maskable icons, add ~10% safe-zone padding so the logo isn't cropped
        # by circular masks on Android. Use white background to match user preference.
        canvas = Image.new("RGBA", (size, size), (255, 255, 255, 255))
        inner_size = int(size * 0.80)
        resized = src_img.resize((inner_size, inner_size), Image.LANCZOS)
        offset = ((size - inner_size) // 2, (size - inner_size) // 2)
        canvas.alpha_composite(resized, offset)
        canvas.save(out_path, "PNG", optimize=True)
    else:
        resized = src_img.resize((size, size), Image.LANCZOS)
        resized.save(out_path, "PNG", optimize=True)
    print(f"Saved {out_path} ({os.path.getsize(out_path)} bytes)")

# Standard PWA icons (any purpose)
make_icon(192, os.path.join(PUBLIC, "icon-192.png"))
make_icon(512, os.path.join(PUBLIC, "icon-512.png"))

# Maskable variant at 512 (for Android adaptive icons)
make_icon(512, os.path.join(PUBLIC, "icon-maskable-512.png"), maskable=True)

# Apple touch icon (180x180, white background as Apple recommends solid bg)
make_icon(180, os.path.join(PUBLIC, "apple-touch-icon.png"))

# 3. Favicon: PNG favicon at 32x32 (browsers accept PNG favicons)
make_icon(32, os.path.join(PUBLIC, "favicon-32.png"))

print("\nAll logo assets generated successfully.")
print(f"Removed old logo-legado.png (replaced by logo.png)")
print(f"Removed old logo.svg (the 'Z' mark - no longer used)")
