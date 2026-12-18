"""Generate the social-preview image and the web-app icons.

    python3 scripts/make-images.py

Writes public/og-image.png (1200x630, shown when a link is shared on WhatsApp,
X, Facebook, iMessage...) and public/icon-192.png / icon-512.png (home-screen
icons for the web app manifest). Needs Pillow. Uses the wordmark tile colours
from src/components/WelcomeScreen.tsx and the existing apple-touch-icon.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"

SAND = "#FBF4E8"
UMBER = "#1C1209"
UMBER_SOFT = "#7A6045"
TILES = ["#34495E", "#4A9E8E", "#D9A93C", "#C05E45"]
FONT_BLACK = "/System/Library/Fonts/Supplemental/Arial Black.ttf"
FONT_BOLD = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"


def centered(draw, y, text, font, fill, width):
    w = draw.textlength(text, font=font)
    draw.text(((width - w) / 2, y), text, font=font, fill=fill)


def og_image():
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), SAND)
    d = ImageDraw.Draw(img)

    word = "CHANGAMOTO"
    tile, gap = 92, 12
    total = len(word) * tile + (len(word) - 1) * gap
    x0, y0 = (W - total) // 2, 170
    letter_font = ImageFont.truetype(FONT_BLACK, 56)
    for i, ch in enumerate(word):
        x = x0 + i * (tile + gap)
        d.rounded_rectangle([x, y0, x + tile, y0 + tile], radius=16, fill=TILES[i % len(TILES)])
        lw = d.textlength(ch, font=letter_font)
        bbox = letter_font.getbbox(ch)
        lh = bbox[3] - bbox[1]
        d.text((x + (tile - lw) / 2, y0 + (tile - lh) / 2 - bbox[1]), ch, font=letter_font, fill="white")

    centered(d, 320, "Daily Swahili word puzzles", ImageFont.truetype(FONT_BLACK, 52), UMBER, W)
    centered(d, 400, "Neno moja kwa siku · One new word every day", ImageFont.truetype(FONT_BOLD, 32), UMBER_SOFT, W)
    centered(d, 520, "tatuafumbo.com", ImageFont.truetype(FONT_BOLD, 30), "#BF6E19", W)

    img.save(PUBLIC / "og-image.png", optimize=True)


def icons():
    # The apple-touch-icon is a full-bleed square, so scaling it up keeps the
    # same mark on every platform. It's 180px; LANCZOS keeps the edges clean.
    src = Image.open(PUBLIC / "apple-touch-icon.png").convert("RGB")
    for size in (192, 512):
        src.resize((size, size), Image.LANCZOS).save(PUBLIC / f"icon-{size}.png", optimize=True)


if __name__ == "__main__":
    og_image()
    icons()
    print("wrote og-image.png, icon-192.png, icon-512.png")
