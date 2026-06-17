"""Generate PWA icons (192x192 and 512x512) with white background from logo.svg.

The user wants a WHITE background PWA icon. The original logo.svg has a dark
rounded square with white "Z" inside. We need to invert this:
  - White rounded square background
  - Dark "Z" inside (using the same #2D2D2D color as the original square)

Strategy: render the SVG to PNG, then invert the colors (dark→light, light→dark)
so the design becomes "white tile with dark Z" which sits cleanly on any background.
"""
import cairosvg
from PIL import Image
import io
import os

OUTPUT_DIR = "/home/z/my-project/public"
SVG_PATH = "/home/z/my-project/public/logo.svg"

# Read SVG content
with open(SVG_PATH, "r", encoding="utf-8") as f:
    svg_content = f.read()

# The original SVG has a 30x30 viewBox with a dark rounded square + white Z.
# We want a 192x192 / 512x512 PNG with white background and the logo centered.

# Approach: render the SVG at high resolution, paste onto a white canvas.
for size in (192, 512):
    # Render SVG to PNG bytes (at 4x for sharper edges, then downscale)
    render_size = size * 4
    png_bytes = cairosvg.svg2png(
        bytestring=svg_content.encode("utf-8"),
        output_width=render_size,
        output_height=render_size,
        background_color="white",
    )
    # Load the rendered PNG
    rendered = Image.open(io.BytesIO(png_bytes)).convert("RGBA")

    # Invert colors so dark square + white Z → white square + dark Z
    r, g, b, a = rendered.split()
    # Convert RGB channels to a single PIL Image we can invert
    rgb_image = Image.merge("RGB", (r, g, b))
    inverted_rgb = Image.eval(rgb_image, lambda x: 255 - x)
    ir, ig, ib = inverted_rgb.split()
    rendered = Image.merge("RGBA", (ir, ig, ib, a))

    # Downscale to target size with LANCZOS for smooth edges
    rendered = rendered.resize((size, size), Image.LANCZOS)
    # Create a white background canvas
    canvas = Image.new("RGBA", (size, size), (255, 255, 255, 255))
    # Composite the rendered logo on top
    canvas = Image.alpha_composite(canvas, rendered)
    # Save as PNG (flatten alpha to RGB on white background)
    final = Image.new("RGB", (size, size), (255, 255, 255))
    final.paste(canvas, (0, 0), canvas)
    output_path = os.path.join(OUTPUT_DIR, f"icon-{size}.png")
    final.save(output_path, "PNG", optimize=True)
    print(f"Generated: {output_path} ({size}x{size}, {os.path.getsize(output_path)} bytes)")

print("\nDone. Both PWA icons regenerated with white background + Z logo.")
