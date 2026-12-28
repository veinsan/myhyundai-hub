"""Hyundai IONIQ 5: 4,635 x 1,890 x 1,605 mm, wheelbase 3,000 mm.
Profile lines measured from the public 360-degree exterior views; geometry is original."""

import numpy as np

import carkit as k
import common as C
from carkit import Curve

FA, RA, R = -1.490, 1.510, 0.365


def spec():
    belt = Curve([(-2.5, 0.90), (-1.3, 1.10), (-0.8, 1.145), (0.3, 1.175), (1.4, 1.190), (2.5, 1.18)])
    return dict(
        id="ioniq5",
        L=4.635, W=1.89, H=1.605, inset=(0.0205, 0.0185, 0.012),
        axles=(FA, RA), wheel_r=R, track=1.640, arch_r=0.402, arch_lift=0.015, floor_y=0.33,
        belt=belt,
        wplan=Curve([(-2.5, 0.80), (-2.30, 0.855), (-2.05, 0.905), (-1.7, 0.930), (-1.3, 0.930), (0, 0.925),
                     (1.0, 0.935), (1.6, 0.940), (1.95, 0.925), (2.2, 0.895), (2.4, 0.85)]),
        section=[
            (0.08, 0.12), (0.18, 0.065), (0.30, 0.022), (0.46, 0.006), (0.70, 0.000),
            (lambda s: belt(s) - 0.24, 0.002),
            (lambda s: belt(s) - 0.085, 0.022),
            (lambda s: belt(s) - 0.01, 0.052),
            (lambda s: belt(s) + 0.10, 0.092),
            (1.48, Curve([(-2, 0.235), (0.8, 0.240), (1.6, 0.275), (2.2, 0.30)])),
            (1.80, 0.42),
        ],
        side_extra=side_extra,
        top_extra=lambda S, T: 0.030 * C.ss(np.abs(T), 0.40, 0.70) * (1 - C.ss(S, -1.75, -1.2)),
        top=Curve([(-2.7, 0.76), (-2.26, 0.866), (-1.97, 0.952), (-1.62, 1.030), (-1.30, 1.085), (-1.14, 1.122),
                   (-0.695, 1.362), (-0.25, 1.560), (-0.05, 1.594), (0.30, 1.605), (0.70, 1.594), (1.16, 1.556),
                   (1.52, 1.512), (1.9, 1.455), (2.6, 1.34)], 0.035),
        glass_wrap=Curve([(-2.6, 0.05), (-1.9, 0.10), (-1.3, 0.30), (-0.4, 0.30), (0.2, 0.0), (2.6, 0.0)], 0.10),
        crown=Curve([(-2.6, 0.04), (-1.5, 0.07), (-0.4, 0.10), (2.6, 0.12)]),
        front=Curve([(0.0, -2.10), (0.18, -2.215), (0.27, -2.270), (0.42, -2.315), (0.60, -2.317), (0.74, -2.306),
                     (0.82, -2.292), (0.868, -2.268), (0.93, -2.18), (1.2, -1.9)], 0.012),
        front_plan=lambda t: 0.10 * t**2 + 0.16 * t**6,
        rear=Curve([(0.0, 2.06), (0.24, 2.13), (0.34, 2.24), (0.46, 2.305), (0.66, 2.315), (0.755, 2.305), (0.805, 2.272),
                    (1.0, 2.262), (1.085, 2.258), (1.125, 2.205), (1.19, 2.075), (1.483, 1.60), (1.62, 1.40), (1.9, 1.0)], 0.012),
        rear_plan=lambda t: 0.09 * t**2 + 0.15 * t**6,
        radii=dict(side_top=Curve([(-2.5, 0.07), (-1.4, 0.08), (-0.9, 0.07), (0, 0.09), (2.5, 0.08)]), front=0.07, rear=0.07),
        floor=Curve([(-2.5, 0.21), (-1.9, 0.170), (1.8, 0.170), (2.5, 0.27)]),
        cavity=np.array([(-1.40, 1.03), (-1.00, 0.86), (-1.00, 0.31), (2.6, 0.31), (2.6, 2.2), (-1.40, 2.2)]),
        tailgate=dict(
            hinge=(1.52, 1.475), **{"from": 1.52},
            side=np.array([(1.50, 1.90), (1.50, 1.40), (2.00, 1.09), (2.00, 0.70), (3.0, 0.70), (3.0, 1.90)]),
            outline=np.array([(-0.05, 1.9), (0.60, 1.9), (0.615, 1.46), (0.735, 1.145), (0.735, 0.955), (0.655, 0.80), (0.635, 0.755), (-0.05, 0.755)]),
        ),
    )


def side_extra(S, H):
    """The Z-shaped door sculpture plus a flat shoulder line running to the tail lamps."""
    line = 0.916 - 0.458 * (S + 0.895) / 2.015  # diagonal from the front door to the rear sill
    x = H - line
    win = C.ss(S, -1.02, -0.72) * (1 - C.ss(S, 0.88, 1.12))
    above = 0.014 * np.exp(-np.maximum(x, 0) / 0.17)
    d = np.maximum(-x, 0)
    below = -0.040 * C.ss(d, 0.0, 0.075) * (1 - C.ss(d, 0.10, 0.46))
    out = win * (above * (1 - C.ss(d, 0.0, 0.12)) + below)
    out += 0.012 * C.ridge(H - (0.985 + 0.040 * S), 0.09, 0.16) * C.ss(S, -0.7, 0.2) * (1 - C.ss(S, 2.0, 2.3))
    for a in (FA, RA):
        q = np.hypot(S - a, H - R)
        out += 0.010 * np.exp(-(((q - 0.50) / 0.10) ** 2)) * (H > 0.25)
    return out


def details(c):
    P = c.piece
    F, B, S = (-3.0, -1.80), (1.75, 3.0), (0.45, 1.3)
    X = -0.05

    # --- side glass
    dlo = k.fillet([(-0.960, 1.128), (-0.36, 1.512), (-0.16, 1.545), (0.50, 1.552), (0.94, 1.530), (1.24, 1.445), (1.500, 1.222), (1.30, 1.200), (0.24, 1.180)],
                   [0.01, 0.10, 0.1, 0.1, 0.1, 0.10, 0.04, 0.1, 0.2])
    P("dlo", "gloss_black", "side", dlo, S, hi=-0.002, lo=-0.014)
    P("belt_trim", "silver", "side", k.stroke([(-0.935, 1.133), (0.24, 1.183), (1.30, 1.203), (1.485, 1.222)], 0.012), S, hi=0.003, lo=-0.010, gap=0.0)
    windows = {
        "front": k.fillet([(-0.790, 1.166), (-0.335, 1.468), (-0.14, 1.512), (0.170, 1.520), (0.195, 1.208)], [0.015, 0.08, 0.08, 0.02, 0.02]),
        "rear": k.fillet([(0.295, 1.212), (0.270, 1.522), (0.66, 1.516), (0.960, 1.462), (1.060, 1.228)], [0.02, 0.02, 0.08, 0.03, 0.02]),
        "quarter": k.fillet([(1.130, 1.230), (1.040, 1.446), (1.205, 1.395), (1.405, 1.238)], [0.02, 0.02, 0.05, 0.02]),
    }
    for n, o in windows.items():
        c.opening("side", o, S)
        P("glass_" + n, "glass", "side", o, S, hi=-0.004, lo=-0.008, carve=False)

    # --- windscreen, vision roof, rear glass
    ws = k.fillet([(X, 1.108), (0.845, 1.125), (0.655, 1.500), (0.54, 1.548), (X, 1.560)], [0, 0.03, 0.06, 0.1, 0])
    P("screen_frit", "gloss_black", "face", ws, (-1.7, -0.22), hi=-0.002, lo=-0.012)
    wg = k.fillet([(X, 1.155), (0.765, 1.165), (0.600, 1.485), (0.51, 1.522), (X, 1.533)], [0, 0.04, 0.06, 0.1, 0])
    c.opening("face", wg, (-1.7, -0.32))
    P("glass_windscreen", "glass", "face", wg, (-1.7, -0.22), hi=-0.003, lo=-0.008, carve=False)
    P("sunroof", "gloss_black", "top", k.fillet([(-0.14, X), (-0.14, 0.47), (1.28, 0.45), (1.28, X)], [0, 0.05, 0.05, 0]), (1.4, 2), hi=-0.001, lo=-0.012)
    rw = k.fillet([(X, 1.148), (0.700, 1.148), (0.600, 1.452), (X, 1.470)], [0, 0.03, 0.05, 0])
    P("rear_frit", "gloss_black", "face", rw, (1.56, 3), hi=-0.002, lo=-0.012)
    rg = k.fillet([(X, 1.182), (0.620, 1.182), (0.540, 1.420), (X, 1.435)], [0, 0.04, 0.05, 0])
    c.opening("face", rg, (1.60, 3))
    P("glass_rear", "glass", "face", rg, (1.56, 3), hi=-0.003, lo=-0.008, carve=False)

    # --- cladding
    y = R + 0.015
    P("cladding", "cladding", ["side", "side", "side", "face", "face"],
      [k.arch(FA, y, 0.468, 56), k.arch(RA, y, 0.468, 56), np.array([(-1.5, 0), (-1.5, 0.275), (1.5, 0.300), (1.5, 0)]),
       k.rect(X, 0, 1.1, 0.262), k.fillet([(X, 0), (X, 0.40), (0.56, 0.40), (0.68, 0.315), (1.1, 0.33), (1.1, 0)], [0, 0, 0.03, 0.04, 0, 0])],
      [S, S, S, (-3, -1.6), (1.7, 3)], hi=0.008, lo=-0.012, gap=0.001)
    P("sill_garnish", "silver", "side", k.fillet([(-0.80, 0.385), (-0.72, 0.448), (0.44, 0.470), (0.90, 0.400), (0.90, 0.372), (-0.80, 0.345)], 0.008), S, hi=0.004, lo=-0.012, gap=0.001)
    P("sill_fins", "cladding", "side", [k.stroke([(-0.66 + i * 0.075, 0.372), (-0.64 + i * 0.075, 0.438)], 0.016) for i in range(15)], S, hi=0.001, lo=-0.010, gap=0.0)

    # --- nose: full-width hidden light panel with pixel headlamps
    band = k.fillet([(X, 0.842), (0.80, 0.842), (0.872, 0.845), (0.885, 0.79), (0.870, 0.715), (0.40, 0.700), (0.33, 0.740), (X, 0.740)],
                    [0, 0, 0.03, 0.03, 0.03, 0.03, 0.03, 0])
    P("mask", "gloss_black", "face", band, F, hi=-0.003, lo=-0.028)
    P("light_strip", "light_front", "face", k.stroke([(X, 0.829), (0.835, 0.829)], 0.007), F, hi=0.0, lo=-0.010, gap=0.0)
    for tag, a, b in (("in", 0.425, 0.600), ("out", 0.640, 0.815)):
        P("lamp_box_" + tag, "lamp_dark", "face", k.fillet(k.rect(a + 0.018, 0.744, b - 0.018, 0.790), 0.004), F, hi=-0.012, lo=-0.026, gap=0.001)
        P("lamp_led_" + tag, "light_front", "face", [k.rect(x, 0.756, x + 0.050, 0.778) for x in (a + 0.030, a + 0.095)], F, hi=-0.008, lo=-0.020, gap=0.0)
        u = [(a + 0.007, 0.808), (a + 0.007, 0.731), (b - 0.007, 0.731), (b - 0.007, 0.808)]
        P("drl_" + tag, "light_front", "face", k.stroke(u, 0.014), F, hi=0.001, lo=-0.012, gap=0.001)
    P("nose_lip", "silver", "face", k.fillet([(X, 0.395), (0.50, 0.395), (0.785, 0.575), (0.872, 0.604), (0.870, 0.590), (0.815, 0.530), (0.60, 0.345), (X, 0.345)],
      [0, 0.05, 0.04, 0, 0, 0.04, 0.05, 0]), F, hi=0.006, lo=-0.012)
    P("intake", "trim", "face", k.fillet([(X, 0.338), (0.585, 0.338), (0.655, 0.395), (0.700, 0.300), (0.66, 0.270), (X, 0.270)], [0, 0.02, 0.02, 0.02, 0.02, 0]), F, hi=-0.026, lo=-0.040)
    P("intake_bars", "cladding", "face", [k.rect(X, b, 0.62, b + 0.012) for b in (0.286, 0.312)], F, hi=-0.014, lo=-0.036, gap=0.0)
    P("air_curtain", "trim", "face", k.fillet([(0.815, 0.500), (0.868, 0.525), (0.862, 0.360), (0.835, 0.350)], 0.012), F, hi=-0.018, lo=-0.030)
    P("sensor_bar", "gloss_black", "face", k.fillet([(X, 0.640), (0.30, 0.640), (0.29, 0.662), (X, 0.662)], 0.004), F, hi=0.0, lo=-0.008, gap=0.001)

    # --- tail: pixel lamp band
    P("lamp_rear", "gloss_black", ["face", "side"],
      [k.fillet([(X, 0.962), (0.90, 0.962), (0.90, 1.088), (X, 1.088)], 0.004), k.fillet([(2.6, 0.962), (2.00, 0.972), (1.93, 1.078), (2.6, 1.088)], [0, 0.02, 0.02, 0])],
      [(2.02, 3), (0.70, 1.2)], hi=-0.001, lo=-0.020)
    px, q = [], 0.0245
    for col in range(15):
        for row in range(4):
            if col < 5 and row in (1, 2):
                continue  # darker centre carries the lettering
            x, z = 0.305 + col * 0.0345, 0.9715 + row * 0.0285
            px.append(k.rect(x, z, x + q, z + q * 0.86))
    P("light_pixels", "light_rear", "face", px, (2.0, 3), hi=0.001, lo=-0.010, gap=0.0)
    P("tail_lip", "silver", "face", k.stroke([(X, 0.948), (0.86, 0.948)], 0.012), (2.0, 3), hi=0.004, lo=-0.010, gap=0.0)
    P("bumper_rear", "silver", "face", k.fillet([(0.50, 0.560), (1.1, 0.610), (1.1, 0.480), (0.60, 0.430)], 0.015), B, hi=0.004, lo=-0.012)
    P("bumper_fins", "cladding", "face", [k.stroke([(0.565 + i * 0.045, 0.450), (0.545 + i * 0.045, 0.562)], 0.012) for i in range(7)], B, hi=0.001, lo=-0.010, gap=0.0)
    P("reflector", "reflector", "face", k.fillet([(0.60, 0.350), (0.80, 0.360), (0.80, 0.380), (0.60, 0.372)], 0.004), B, hi=0.012, lo=-0.006, gap=0.001)
    P("diffuser", "trim", "face", k.fillet([(X, 0.355), (0.45, 0.355), (0.52, 0.285), (X, 0.285)], [0, 0.02, 0.02, 0]), B, hi=-0.006, lo=-0.024)

    # --- shut lines, clamshell bonnet
    c.groove("side", k.fillet([(-0.978, 1.045), (-0.990, 0.98), (-1.000, 0.80), (-1.000, 0.30)], [0, 0.08, 0.1, 0]), S)
    c.groove("side", [(0.232, 1.182), (0.232, 0.295)], S)
    c.groove("side", k.fillet([(1.000, 0.31), (1.020, 0.47), (1.060, 0.640), (1.255, 0.900), (1.365, 1.080), (1.385, 1.205)], [0, 0.1, 0.1, 0.1, 0.1, 0]), S)
    c.groove("side", k.fillet([(-2.13, 0.838), (-1.90, 0.872), (-1.50, 0.922), (-0.990, 0.968)], [0, 0.2, 0.2, 0]), (0.55, 1.3), only_shell=True)
    c.groove("side", k.fillet([(1.60, 0.90), (1.60, 1.03), (1.80, 1.03), (1.80, 0.90), (1.595, 0.90)], [0, 0.02, 0.02, 0.02, 0]), S, 0.003)

    # --- add-ons
    flush_handle(c, -0.02, 1.020)
    flush_handle(c, 1.08, 1.045)
    C.mirror(c, -0.770, 1.225, size=(0.070, 0.118, 0.064))
    C.spoiler(c, 1.525, 1.845, 0.640, slope=0.03, slots=True)
    C.antenna(c, 1.30)
    C.emblem(c, "top", (-2.155, 0), 0.125, 0.95, "body")
    C.emblem(c, "face", (0, 0.872), 0.150, 2.3, "gate")
    C.lettering(c, "IONIQ 5", 1.010, 0.030, 2.3)
    C.plate(c, "IONIQ 5", True, 0.530, "body", True)
    C.plate(c, "IONIQ 5", False, 0.615, "body", True)


def flush_handle(c, s, h):
    o = k.fillet([(s - 0.115, h - 0.012), (s - 0.105, h + 0.014), (s + 0.105, h + 0.016), (s + 0.115, h - 0.010)], 0.010)
    c.piece(f"handle_{s:.2f}", "paint", "side", o, (0.5, 1.2), hi=0.002, lo=-0.010, gap=0.003)


def assemble(c, root):
    fy = 0.33
    C.add_wheels(c, root, "fractal", 0.252, 0.235)
    C.cockpit(c, root, -0.76, 1.030, 0.70, screen=(0.66, 0.140))
    C.underfloor(c, root, True)
    # row 2 ends where the published cargo bay begins
    for sg in (-1, 1):
        C.seat_row(c, root, "row1", 0.105, sg * 0.36, 0.53, 0.51, 0.58, 1, fy, 0.33, 0.30)
    C.seat_row(c, root, "row2", 1.000, 0, 1.30, 0.48, 0.55, 3, fy, 0.33, 0.28, slim=0.6, tris=12000)
