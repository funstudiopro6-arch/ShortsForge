#!/usr/bin/env python3
"""
Builds the optional media kit, prompt cards and printable PDFs shipped in the
release archives.

Dev-only: needs Pillow and reportlab (`pip install pillow reportlab`).
The web app itself never requires Python, and these files are committed so the
release workflow can package them without this script.

    python3 tools/build-assets.py            # rebuild everything
    python3 tools/build-assets.py --check    # report sizes only

Targets are intentional: the app archive is ~10 MiB and the skill archive is
~3 MiB, made of genuinely useful downloadable material (handbook, media kit,
example projects, prompt cards) rather than padding.
"""
from __future__ import annotations

import io
import os
import random
import re
import sys

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont
from reportlab.lib import colors
from reportlab.lib.pagesizes import A5
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (BaseDocTemplate, Frame, Image as RLImage,
                                KeepTogether, ListFlowable, ListItem, PageBreak,
                                PageTemplate, Paragraph, Preformatted, Spacer, Table, TableStyle)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

# Size targets in bytes (tuned so the two archives land on 10 MiB / 3 MiB).
KIT_COVER = 2_560_000
KIT_BANNER = 760_000
KIT_SQUARE = 470_000
CARD_TARGET = 470_000
HANDBOOK_ART = 130_000
SKILL_ART = 120_000

PALETTES = [
    ((16, 10, 40), (86, 54, 200), (235, 72, 122)),
    ((6, 18, 32), (26, 110, 168), (46, 214, 176)),
    ((26, 12, 18), (168, 52, 84), (255, 168, 86)),
]


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def gradient_canvas(w: int, h: int, base, c1, c2, seed: int, grain: int = 22) -> Image.Image:
    img = Image.new("RGB", (w, h), base)
    px = img.load()
    for y in range(h):
        t = y / max(1, h - 1)
        row = int(base[0] + (c1[0] - base[0]) * t * 0.55)
        rowg = int(base[1] + (c1[1] - base[1]) * t * 0.55)
        rowb = int(base[2] + (c1[2] - base[2]) * t * 0.55)
        for x in range(0, w, 2):
            u = x / max(1, w - 1)
            k = u * 0.6 + t * 0.4
            r = int(base[0] + (c1[0] - base[0]) * k * 0.55)
            g = int(base[1] + (c1[1] - base[1]) * k * 0.55)
            b = int(base[2] + (c1[2] - base[2]) * k * 0.55)
            px[x, y] = (r, g, b)
            if x + 1 < w:
                px[x + 1, y] = (r, g, b)

    rnd = random.Random(seed)
    glow = Image.new("RGB", (w, h), "#000000")
    gd = ImageDraw.Draw(glow)
    for i in range(5):
        cx = rnd.uniform(-0.1, 1.1) * w
        cy = rnd.uniform(-0.1, 1.1) * h
        rad = rnd.uniform(0.2, 0.52) * min(w, h)
        gd.ellipse([cx - rad, cy - rad, cx + rad, cy + rad], fill=c1 if i % 2 == 0 else c2)
    glow = glow.filter(ImageFilter.GaussianBlur(min(w, h) * 0.09))
    img = Image.blend(img, glow, 0.45)

    if grain:
        noise = Image.effect_noise((w, h), grain).convert("L").filter(ImageFilter.GaussianBlur(0.6))
        noise_rgb = Image.merge("RGB", (noise, noise, noise))
        img = Image.blend(img, ImageChops.add(img, noise_rgb, scale=1.0, offset=-18), 0.5)

    d = ImageDraw.Draw(img, "RGBA")
    step = max(24, w // 30)
    for x in range(0, w, step):
        d.line([(x, 0), (x, h)], fill=(255, 255, 255, 7))
    for y in range(0, h, step):
        d.line([(0, y), (w, y)], fill=(255, 255, 255, 7))

    vig = Image.new("L", (w, h), 0)
    ImageDraw.Draw(vig).ellipse([-w * 0.3, -h * 0.25, w * 1.3, h * 1.25], fill=255)
    vig = vig.filter(ImageFilter.GaussianBlur(min(w, h) * 0.12))
    return Image.composite(img, Image.new("RGB", (w, h), "#000000"), vig)


def brand_mark(img: Image.Image, title: str, sub: str, ratio: float = 0.055) -> None:
    d = ImageDraw.Draw(img, "RGBA")
    w, h = img.size
    pad = int(w * 0.07)
    fs = int(w * ratio)
    d.text((pad, h - pad - fs * 1.9), title, font=font(BOLD, fs), fill=(255, 255, 255, 235))
    d.text((pad, h - pad - fs * 0.95), sub, font=font(REG, int(fs * 0.52)), fill=(255, 255, 255, 150))


def save_to_target(img: Image.Image, path: str, target: int, lo: int = 45, hi: int = 96) -> int:
    """Binary-search JPEG quality so a generated asset lands near its budget."""
    best = None
    os.makedirs(os.path.dirname(path), exist_ok=True)
    for _ in range(7):
        q = (lo + hi) // 2
        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=q, optimize=True, progressive=True, subsampling=1)
        size = buf.tell()
        if best is None or abs(size - target) < abs(best[0] - target):
            best = (size, q, buf.getvalue())
        if size > target:
            hi = q - 1
        else:
            lo = q + 1
    with open(path, "wb") as fh:
        fh.write(best[2])
    return best[0]


def build_images() -> dict[str, int]:
    sizes: dict[str, int] = {}
    for i, pal in enumerate(PALETTES, start=1):
        img = gradient_canvas(2160, 3840, *pal, seed=100 + i)
        brand_mark(img, "ShortsForge", "FORGE BETTER SHORTS · 9:16 COVER")
        path = f"{ROOT}/assets/kit/cover-9x16-0{i}.jpg"
        sizes[path] = save_to_target(img, path, KIT_COVER)

    img = gradient_canvas(1920, 1080, *PALETTES[0], seed=7)
    brand_mark(img, "ShortsForge", "YOUTUBE BANNER · 1920×1080")
    sizes[f"{ROOT}/assets/kit/banner-16x9.jpg"] = save_to_target(img, f"{ROOT}/assets/kit/banner-16x9.jpg", KIT_BANNER)

    img = gradient_canvas(1080, 1080, *PALETTES[2], seed=11)
    brand_mark(img, "ShortsForge", "SOCIAL SQUARE · 1080×1080")
    sizes[f"{ROOT}/assets/kit/square-1080.jpg"] = save_to_target(img, f"{ROOT}/assets/kit/square-1080.jpg", KIT_SQUARE)

    for size, name in [(2048, "logo-2048.png"), (1024, "icon-1024.png")]:
        logo = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        d = ImageDraw.Draw(logo)
        d.rounded_rectangle([0, 0, size, size], radius=int(size * 0.22), fill=(124, 92, 255, 255))
        m = int(size * 0.22)
        d.polygon([(m * 1.55, m * 1.1), (m * 1.55, size - m * 1.1), (size - m * 1.15, size / 2)], fill=(255, 255, 255, 255))
        path = f"{ROOT}/assets/kit/{name}"
        logo.save(path, optimize=True)
        sizes[path] = os.path.getsize(path)

    cards = [
        ("SCRIPT", "One idea per scene", ["Hook under 3 seconds", "2.7 words per second", "Flag claims with [CHECK]"]),
        ("STORYBOARD", "One subject per shot", ["Name the lens and light", "Keep bottom 220 px clear", "No new claims in visuals"]),
        ("THUMBNAIL", "Readable at 120 px", ["3–4 words maximum", "One face, one emotion", "No fake UI or metrics"]),
        ("SEO", "Honest metadata", ["Promise first, no bait", "3–5 relevant hashtags", "No keyword stuffing"]),
        ("QC", "Evidence over vibes", ["Confirmed / unconfirmed", "List every asset's rights", "Watch the export once"]),
        ("SERIES", "Five Shorts, one topic", ["Each part stands alone", "Use only trusted facts", "No filler numbering"]),
    ]
    for i, (title, claim, bullets) in enumerate(cards, start=1):
        img = gradient_canvas(1350, 1688, *PALETTES[(i - 1) % 3], seed=200 + i, grain=30)
        d = ImageDraw.Draw(img, "RGBA")
        pad = 84 * 1.25
        d.text((pad, 96 * 1.25), "SHORTSFORGE · PROMPT CARD " + str(i).zfill(2), font=font(BOLD, 26 * 1.25), fill=(255, 255, 255, 170))
        d.text((pad, 168 * 1.25), title, font=font(BOLD, 104 * 1.25), fill=(255, 255, 255, 255))
        d.text((pad, 300 * 1.25), claim, font=font(REG, 46 * 1.25), fill=(236, 232, 250, 235))
        y = 430 * 1.25
        for b in bullets:
            d.rounded_rectangle([pad, y + 12, pad + 22, y + 34], radius=10, fill=(255, 255, 255, 235))
            d.text((pad + 48, y), b, font=font(REG, 38 * 1.25), fill=(226, 222, 244, 235))
            y += 92 * 1.25
        d.text((pad, 1236 * 1.25), "shortsforge · offline · no api keys", font=font(REG, 26 * 1.25), fill=(255, 255, 255, 130))
        path = f"{ROOT}/skills/prompt-cards/card-{i:02d}-{title.lower()}.jpg"
        sizes[path] = save_to_target(img, path, CARD_TARGET, lo=55, hi=96)
    return sizes


# --------------------------------------------------------------------------- PDF

def plain(text: str) -> str:
    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r"\1", text)
    text = re.sub(r"`([^`]+)`", r"\1", text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"\1", text)
    text = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"\1", text)
    text = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    return text.strip()


def styles():
    base = getSampleStyleSheet()
    return {
        "h1": ParagraphStyle("h1", parent=base["Heading1"], fontName="Helvetica-Bold", fontSize=20, leading=24, spaceBefore=6, spaceAfter=10, textColor=colors.HexColor("#2a1c5e")),
        "h2": ParagraphStyle("h2", parent=base["Heading2"], fontName="Helvetica-Bold", fontSize=15, leading=19, spaceBefore=12, spaceAfter=6, textColor=colors.HexColor("#3b2a7a")),
        "h3": ParagraphStyle("h3", parent=base["Heading3"], fontName="Helvetica-Bold", fontSize=12, leading=16, spaceBefore=10, spaceAfter=4, textColor=colors.HexColor("#4a3a8a")),
        "body": ParagraphStyle("body", parent=base["BodyText"], fontName="Helvetica", fontSize=9.4, leading=13.6, spaceAfter=5, textColor=colors.HexColor("#1b1a22")),
        "bullet": ParagraphStyle("bullet", parent=base["BodyText"], fontName="Helvetica", fontSize=9.2, leading=13, leftIndent=9, spaceAfter=2),
        "code": ParagraphStyle("code", parent=base["Code"], fontName="Courier", fontSize=7.8, leading=9.6, backColor=colors.HexColor("#f3f1fb"), borderPadding=4, leftIndent=4, rightIndent=4),
        "note": ParagraphStyle("note", parent=base["BodyText"], fontName="Helvetica-Oblique", fontSize=8.6, leading=12, textColor=colors.HexColor("#5a5470"), spaceAfter=6),
    }


def chapter_art(path: str, width: float, height: float, target: int) -> RLImage:
    """Downscale a cover render for embedding, keeping the PDF lean."""
    img = Image.open(path).convert("RGB")
    ratio = width / img.width
    img = img.resize((int(width), int(height)), Image.LANCZOS)
    buf = io.BytesIO()
    q = 72
    while q > 40:
        buf.seek(0)
        buf.truncate()
        img.save(buf, format="JPEG", quality=q, optimize=True)
        if buf.tell() <= target:
            break
        q -= 6
    buf.seek(0)
    return RLImage(buf, width=width, height=height)


def markdown_to_flowables(md: str, st: dict, chapter_art_path: str | None = None) -> list:
    flow = []
    if chapter_art_path:
        flow.append(chapter_art(chapter_art_path, 108 * mm, 58 * mm, HANDBOOK_ART))
        flow.append(Spacer(1, 6))
    lines = md.split("\n")
    i = 0
    in_code = False
    code_buf: list[str] = []
    bullets: list[str] = []

    def flush_bullets():
        nonlocal bullets
        if bullets:
            flow.append(ListFlowable([ListItem(Paragraph(b, st["bullet"]), leftIndent=10) for b in bullets], bulletType="bullet", start="•", leftIndent=12))
            flow.append(Spacer(1, 4))
            bullets = []

    while i < len(lines):
        line = lines[i].rstrip()
        if line.strip().startswith("```"):
            if in_code:
                flow.append(Preformatted("\n".join(code_buf), st["code"]))
                flow.append(Spacer(1, 5))
                code_buf = []
            in_code = not in_code
            i += 1
            continue
        if in_code:
            code_buf.append(line)
            i += 1
            continue
        if not line.strip():
            flush_bullets()
            i += 1
            continue
        if line.startswith("|") and i + 1 < len(lines) and set(lines[i + 1].replace("|", "").strip()) <= {"-", ":", " "}:
            flush_bullets()
            rows = []
            header = [c.strip() for c in line.strip("|").split("|")]
            i += 2
            while i < len(lines) and lines[i].startswith("|"):
                rows.append([plain(c.strip()) for c in lines[i].strip("|").split("|")])
                i += 1
            data = [[Paragraph("<b>" + plain(h) + "</b>", st["body"]) for h in header]] + [[Paragraph(c, st["body"]) for c in r] for r in rows]
            table = Table(data, repeatRows=1, hAlign="LEFT")
            table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#eeeafb")),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#d6d0ee")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 4),
                ("RIGHTPADDING", (0, 0), (-1, -1), 4),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ]))
            flow.append(table)
            flow.append(Spacer(1, 6))
            continue
        if line.startswith("#"):
            flush_bullets()
            level = len(line) - len(line.lstrip("#"))
            text = plain(line.lstrip("#").strip())
            style = st["h1"] if level == 1 else st["h2"] if level == 2 else st["h3"]
            flow.append(Paragraph(text, style))
            i += 1
            continue
        if re.match(r"^\s*[-*]\s+", line):
            bullets.append(plain(re.sub(r"^\s*[-*]\s+", "", line)))
            i += 1
            continue
        if re.match(r"^\s*\d+\.\s+", line):
            bullets.append(plain(re.sub(r"^\s*\d+\.\s+", "", line)))
            i += 1
            continue
        if line.startswith(">"):
            flush_bullets()
            flow.append(Paragraph(plain(line.lstrip("> ").strip()), st["note"]))
            i += 1
            continue
        flush_bullets()
        flow.append(Paragraph(plain(line), st["body"]))
        i += 1
    flush_bullets()
    if code_buf:
        flow.append(Preformatted("\n".join(code_buf), st["code"]))
    return flow


def read(path: str) -> str:
    with open(os.path.join(ROOT, path), encoding="utf-8") as fh:
        return fh.read()


def build_pdf(path: str, title: str, subtitle: str, sections: list[tuple[str, str]], cover_art: str, art: str) -> int:
    st = styles()
    doc = BaseDocTemplate(path, pagesize=A5, leftMargin=16 * mm, rightMargin=16 * mm, topMargin=18 * mm, bottomMargin=16 * mm,
                          title=title, author="ShortsForge contributors", subject=subtitle)
    frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="body")

    def footer(canvas, _doc):
        canvas.saveState()
        canvas.setFont("Helvetica", 7)
        canvas.setFillColor(colors.HexColor("#8b86a0"))
        canvas.drawString(doc.leftMargin, 9 * mm, "ShortsForge — Forge Better Shorts")
        canvas.drawRightString(doc.pagesize[0] - doc.rightMargin, 9 * mm, str(canvas.getPageNumber()))
        canvas.restoreState()

    doc.addPageTemplates([PageTemplate(id="main", frames=[frame], onPage=footer)])

    story = []
    cover = Image.open(cover_art).convert("RGB")
    cover.thumbnail((1600, 1600), Image.LANCZOS)
    buf = io.BytesIO()
    cover.save(buf, format="JPEG", quality=82, optimize=True)
    buf.seek(0)
    story.append(RLImage(buf, width=doc.width, height=doc.width * cover.height / cover.width))
    story.append(Spacer(1, 14))
    story.append(Paragraph(title, ParagraphStyle("cover", fontName="Helvetica-Bold", fontSize=24, leading=28, textColor=colors.HexColor("#241a55"))))
    story.append(Spacer(1, 4))
    story.append(Paragraph(subtitle, ParagraphStyle("sub", fontName="Helvetica", fontSize=10.5, leading=14, textColor=colors.HexColor("#55506b"))))
    story.append(Spacer(1, 10))
    story.append(Paragraph("Interactive version: https://funstudiopro6-arch.github.io/ShortsForge/", st["note"]))
    story.append(PageBreak())

    for heading, md_path in sections:
        story.append(Paragraph(heading, st["h1"]))
        story.extend(markdown_to_flowables(read(md_path), st, art if heading.endswith("(continued)") is False else None))
        story.append(PageBreak())
    doc.build(story)
    return os.path.getsize(path)


def build_pdfs() -> dict[str, int]:
    sizes = {}
    cover = f"{ROOT}/assets/og-image.png"
    sizes[f"{ROOT}/docs/ShortsForge-Handbook.pdf"] = build_pdf(
        f"{ROOT}/docs/ShortsForge-Handbook.pdf",
        "The ShortsForge Handbook",
        "Usage, architecture, deployment, honesty rules, FAQ and roadmap — one printable guide.",
        [
            ("1. Using ShortsForge", "docs/USAGE.md"),
            ("2. Honesty rules", "docs/HONESTY.md"),
            ("3. Architecture", "docs/ARCHITECTURE.md"),
            ("4. Deployment", "docs/DEPLOYMENT.md"),
            ("5. FAQ", "docs/FAQ.md"),
            ("6. Roadmap", "docs/ROADMAP.md"),
        ],
        cover,
        f"{ROOT}/assets/kit/banner-16x9.jpg",
    )
    sizes[f"{ROOT}/skills/ShortsForge-Skill-Pack.pdf"] = build_pdf(
        f"{ROOT}/skills/ShortsForge-Skill-Pack.pdf",
        "The ShortsForge Skill Pack",
        "Twenty specialist creator workflows, the production pipeline and the output contract.",
        [("Creator suite — 20 skills", "skills/creator-suite.md")],
        cover,
        f"{ROOT}/skills/prompt-cards/card-01-script.jpg",
    )
    return sizes


def main() -> None:
    check_only = "--check" in sys.argv
    if not check_only:
        sizes = {}
        sizes.update(build_images())
        sizes.update(build_pdfs())
    else:
        sizes = {}
        for folder in ["assets/kit", "skills/prompt-cards"]:
            for name in sorted(os.listdir(os.path.join(ROOT, folder))):
                p = os.path.join(ROOT, folder, name)
                if os.path.isfile(p):
                    sizes[p] = os.path.getsize(p)
        for p in ["docs/ShortsForge-Handbook.pdf", "skills/ShortsForge-Skill-Pack.pdf"]:
            full = os.path.join(ROOT, p)
            if os.path.exists(full):
                sizes[full] = os.path.getsize(full)
    total = sum(sizes.values())
    for path, size in sorted(sizes.items(), key=lambda kv: -kv[1]):
        print(f"{size / 1024:9.1f} KB  {os.path.relpath(path, ROOT)}")
    print(f"\n{total / 1048576:.2f} MiB of generated material")


if __name__ == "__main__":
    main()
