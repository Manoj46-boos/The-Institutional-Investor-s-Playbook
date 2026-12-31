"""style_tokens.py — ONE source of truth for the look of the film.

Blender (3D) and the 2D overlay (captions, cards) both import this module, so
the character, the room, the data props and the typography cannot drift apart.
Colours are sRGB hex (converted to linear for Blender on use).
"""

# ── Club Level palette (carried over from the repo's theme.ts, tightened) ──
PALETTE = {
    "bg_top": "#0C261E",       # wall, deep racing green
    "bg_bottom": "#1C4E39",    # floor air
    "floor": "#16402F",
    "ink": "#EDE7D2",          # chalk ivory (labels, captions)
    "ink_soft": "#BECBB6",
    "card": "#1B4132",
    "card_border": "#A87B3E",
    "brass": "#D29A4A",        # decorative brass
    "brass_text": "#E2B56B",   # small text brass (light)
    "brass_display": "#F2C879",
    "jade": "#55BE8C",         # growth / controlled
    "jade_vivid": "#63E8A8",
    "sienna": "#DB6E48",       # risk / exposure
    "sienna_vivid": "#FF9666",
    # the Analyst
    "suit": "#1F2A40",
    "suit_dark": "#141C2C",
    "skin": "#F2ECDD",
    "hair": "#101820",
    "tie": "#C9A227",
    "shirt": "#FAF7EF",
    "shoe": "#101820",
}

# ── Type scale (1920x1080 design grid; nothing a viewer must read < 26px) ──
TYPE = {
    "display": 88,   # statement headlines
    "headline": 64,  # host headlines
    "stat": 92,      # hero numerals
    "body": 34,      # card copy
    "label": 28,     # axis / legend labels (floor)
    "caption": 46,   # karaoke captions
    "source": 30,    # source line (wraps, never clips)
}

# ── Motion tokens: the film's one easing/spring dialect ──
MOTION = {
    "fps": 24,
    "anticipation_ms": 220,     # wind-up before a strike
    "strike_ms": 140,           # the strike itself
    "settle_ms": 380,           # overshoot settle
    "overlap_ms": 120,          # tie / hair lag behind the chest
    "blink_every_ms": 2800,
    "walk_cycle_ms": 900,       # one full stride (two steps)
    "max_gap_between_events_ms": 2500,  # retention law: no dead window longer
}

# ── Materials (Principled BSDF inputs; Blender-side helper applies them) ──
MATERIALS = {
    "skin":  {"color": PALETTE["skin"], "roughness": 0.55, "subsurface": 0.08},
    "suit":  {"color": PALETTE["suit"], "roughness": 0.62, "sheen": 0.35},
    "suit_dark": {"color": PALETTE["suit_dark"], "roughness": 0.66, "sheen": 0.25},
    "tie":   {"color": PALETTE["tie"], "roughness": 0.30, "metallic": 0.55},
    "hair":  {"color": PALETTE["hair"], "roughness": 0.28, "coat": 0.4},
    "brass": {"color": PALETTE["brass"], "roughness": 0.25, "metallic": 0.9},
    "glass": {"color": "#CFE3D6", "roughness": 0.12, "transmission": 0.92, "ior": 1.45},
    "jade":  {"color": PALETTE["jade_vivid"], "roughness": 0.35, "emission": 0.25},
    "floor": {"color": PALETTE["floor"], "roughness": 0.38},
    "wall":  {"color": PALETTE["bg_top"], "roughness": 0.9},
    "paper": {"color": PALETTE["shirt"], "roughness": 0.7},
}

# ── The lighting rig: three lights + two practicals, fixed relationships ──
LIGHTING = {
    "key":   {"loc": (-3.2, -4.2, 4.6), "energy": 900, "size": 2.4, "color": "#FFE2B0"},  # warm brass key, upper left
    "fill":  {"loc": (3.8, -3.0, 2.2),  "energy": 260, "size": 3.5, "color": "#BFE8D2"},  # cool green fill, right
    "rim":   {"loc": (1.6, 3.4, 3.8),   "energy": 700, "size": 1.2, "color": "#F2C879"},  # brass rim from behind
    "world_strength": 0.22,
    "world_color": PALETTE["bg_top"],
}

# ── Camera: 40mm, shallow DOF, three registered framings ──
CAMERA = {
    "lens_mm": 40,
    "fstop": 2.8,
    "wide":  {"loc": (0.1, -6.4, 1.7), "aim": (-0.45, 0.0, 1.05)},
    "medium": {"loc": (0.2, -4.2, 1.55), "aim": (0.2, 0.0, 1.25)},
    "close": {"loc": (0.7, -2.9, 1.6), "aim": (0.85, 0.0, 1.42)},
    "bars":  {"loc": (-0.9, -2.4, 1.45), "aim": (0.18, 0.3, 1.25)},
}


def hex_to_linear_rgb(hex_str):
    """'#RRGGBB' -> linear-space RGB tuple for Blender."""
    h = hex_str.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)
