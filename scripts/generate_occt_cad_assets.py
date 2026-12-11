#!/usr/bin/env python3
"""
OpenCASCADE (build123d) B-rep Industrial CAD Generator for Aero-Engine Bearing
Selection & Interchangeability Platform.

Generates true B-rep CAD multi-part assemblies (with exact chamfers, circular-arc
raceways, Boolean-cut cages/keyways/splines, and involute spur/helical gear teeth)
and exports normalized 1-unit = 1-mm multi-node GLTF 2.0 binary (.glb) assets
into public/models/parts/.
"""

from __future__ import annotations

import math
import os
import tempfile
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
import trimesh
from build123d import (
    Align,
    Axis,
    Box,
    BuildLine,
    BuildPart,
    BuildSketch,
    Circle,
    Cone,
    Cylinder,
    Face,
    Line,
    Location,
    Locations,
    Mode,
    Plane,
    PolarLocations,
    Polygon,
    Polyline,
    RadiusArc,
    Rectangle,
    SlotOverall,
    Sphere,
    ThreePointArc,
    Wire,
    chamfer,
    export_stl,
    extrude,
    fillet,
    loft,
    make_face,
    revolve,
)

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "models" / "parts"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def shape_to_trimesh(
    shape,
    tolerance: float = 0.06,
    angular_tolerance: float = 0.12,
    rgba: Tuple[int, int, int, int] = (205, 212, 222, 255),
    metallic: float = 0.88,
    roughness: float = 0.22,
) -> trimesh.Trimesh:
    """Tessellate an OpenCASCADE B-rep Solid/Compound to a clean Trimesh with PBR material."""
    with tempfile.NamedTemporaryFile(suffix=".stl", delete=False) as tf:
        tmp_path = tf.name
    try:
        export_stl(
            shape,
            tmp_path,
            tolerance=tolerance,
            angular_tolerance=angular_tolerance,
        )
        mesh = trimesh.load(tmp_path, force="mesh")
        if not isinstance(mesh, trimesh.Trimesh):
            mesh = trimesh.util.concatenate(list(mesh.geometry.values()))
        mesh.fix_normals()
        mat = trimesh.visual.material.PBRMaterial(
            baseColorFactor=[c / 255.0 for c in rgba],
            metallicFactor=metallic,
            roughnessFactor=roughness,
        )
        mesh.visual = trimesh.visual.TextureVisuals(material=mat)
        return mesh
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


def export_assembly_glb(filename: str, parts: Dict[str, trimesh.Trimesh]) -> None:
    scene = trimesh.Scene()
    for name, mesh in parts.items():
        scene.add_geometry(mesh, node_name=name, geom_name=name)
    dest = OUT_DIR / filename
    glb_bytes = scene.export(file_type="glb")
    dest.write_bytes(glb_bytes)
    total_tris = sum(len(m.faces) for m in parts.values())
    print(
        f"  [OK] {filename:34s} | {len(glb_bytes)/1024:6.1f} KB | "
        f"parts={list(parts.keys())} | tris={total_tris:,}"
    )


# ---------------------------------------------------------------------------
# 1. GB/T 276 / ISO 15 Deep Groove Ball Bearing 6206 (d=30, D=62, B=16 mm)
#    Axis = Z (centered at Z=0, z in [-8, +8])
# ---------------------------------------------------------------------------
def build_bearing_6206() -> None:
    d_in = 30.0
    d_out = 62.0
    B = 16.0
    r_in = d_in / 2.0        # 15.0
    r_out = d_out / 2.0      # 31.0
    r_pitch = (r_in + r_out) / 2.0  # 23.0
    Dw = 9.525               # standard 3/8" ball
    r_ball = Dw / 2.0        # 4.7625
    r_groove = r_ball * 1.04 # 4.953
    n_balls = 9
    ch = 1.0

    # Inner ring (revolve in XZ plane around Z)
    with BuildPart() as inner_bp:
        with BuildSketch(Plane.XZ):
            with BuildLine():
                # Rectangle with chamfers on bore corners
                Polyline(
                    (r_in + ch, -B / 2),
                    (20.6, -B / 2),
                    (20.6, B / 2),
                    (r_in + ch, B / 2),
                    (r_in, B / 2 - ch),
                    (r_in, -B / 2 + ch),
                    close=True,
                )
            make_face()
        revolve(axis=Axis.Z)
        # Cut toroidal ball raceway on OD of inner ring
        with BuildSketch(Plane.XZ):
            with Locations((r_pitch, 0)):
                Circle(r_groove)
        revolve(axis=Axis.Z, mode=Mode.SUBTRACT)

    # Outer ring
    with BuildPart() as outer_bp:
        with BuildSketch(Plane.XZ):
            with BuildLine():
                Polyline(
                    (25.4, -B / 2),
                    (r_out - ch, -B / 2),
                    (r_out, -B / 2 + ch),
                    (r_out, B / 2 - ch),
                    (r_out - ch, B / 2),
                    (25.4, B / 2),
                    close=True,
                )
            make_face()
        revolve(axis=Axis.Z)
        with BuildSketch(Plane.XZ):
            with Locations((r_pitch, 0)):
                Circle(r_groove)
        revolve(axis=Axis.Z, mode=Mode.SUBTRACT)

    # Balls
    with BuildPart() as balls_bp:
        with PolarLocations(r_pitch, n_balls):
            Sphere(r_ball)

    # Stamped steel ribbon cage with spherical pockets & rivets
    with BuildPart() as cage_bp:
        Cylinder(radius=r_pitch + 1.35, height=11.6)
        Cylinder(radius=r_pitch - 1.35, height=12.4, mode=Mode.SUBTRACT)
        with PolarLocations(r_pitch, n_balls):
            Sphere(r_ball + 0.38, mode=Mode.SUBTRACT)
        # Rivet heads between balls
        with PolarLocations(r_pitch, n_balls, start_angle=180.0 / n_balls):
            Cylinder(radius=0.85, height=12.4)

    export_assembly_glb(
        "occt_bearing_6206.glb",
        {
            "inner_ring": shape_to_trimesh(inner_bp.part, rgba=(214, 220, 228, 255), metallic=0.92, roughness=0.18),
            "outer_ring": shape_to_trimesh(outer_bp.part, rgba=(196, 204, 214, 255), metallic=0.90, roughness=0.22),
            "rolling_elements": shape_to_trimesh(balls_bp.part, rgba=(236, 240, 246, 255), metallic=0.96, roughness=0.08),
            "cage": shape_to_trimesh(cage_bp.part, rgba=(168, 176, 188, 255), metallic=0.82, roughness=0.34),
        },
    )


# ---------------------------------------------------------------------------
# 2. GB/T 292 Angular Contact Ball Bearing 7206AC (d=30, D=62, B=16, alpha=25°)
# ---------------------------------------------------------------------------
def build_bearing_7006c() -> None:
    r_in, r_out, B = 15.0, 31.0, 16.0
    r_pitch = 23.0
    r_ball = 4.6
    r_groove = 4.82
    n_balls = 12
    ch = 1.0

    # Inner ring: HIGH shoulder on -Z (thrust side), LOW counterbore on +Z
    with BuildPart() as inner_bp:
        with BuildSketch(Plane.XZ):
            with BuildLine():
                Polyline(
                    (r_in + ch, -B / 2),
                    (21.4, -B / 2),
                    (21.4, 2.2),
                    (19.0, 2.8),
                    (19.0, B / 2),
                    (r_in + ch, B / 2),
                    (r_in, B / 2 - ch),
                    (r_in, -B / 2 + ch),
                    close=True,
                )
            make_face()
        revolve(axis=Axis.Z)
        with BuildSketch(Plane.XZ):
            with Locations((r_pitch, 0)):
                Circle(r_groove)
        revolve(axis=Axis.Z, mode=Mode.SUBTRACT)

    # Outer ring: LOW counterbore on -Z, HIGH thrust shoulder on +Z
    with BuildPart() as outer_bp:
        with BuildSketch(Plane.XZ):
            with BuildLine():
                Polyline(
                    (27.0, -B / 2),
                    (r_out - ch, -B / 2),
                    (r_out, -B / 2 + ch),
                    (r_out, B / 2 - ch),
                    (r_out - ch, B / 2),
                    (24.6, B / 2),
                    (24.6, -2.2),
                    (27.0, -2.8),
                    close=True,
                )
            make_face()
        revolve(axis=Axis.Z)
        with BuildSketch(Plane.XZ):
            with Locations((r_pitch, 0)):
                Circle(r_groove)
        revolve(axis=Axis.Z, mode=Mode.SUBTRACT)

    # 12 Precision ceramic/steel balls
    with BuildPart() as balls_bp:
        with PolarLocations(r_pitch, n_balls):
            Sphere(r_ball)

    # Machined solid brass window-type cage (CuZn39Pb3)
    with BuildPart() as cage_bp:
        Cylinder(radius=r_pitch + 1.55, height=13.2)
        Cylinder(radius=r_pitch - 1.55, height=14.0, mode=Mode.SUBTRACT)
        with PolarLocations(r_pitch, n_balls):
            Sphere(r_ball + 0.35, mode=Mode.SUBTRACT)

    export_assembly_glb(
        "occt_bearing_7006c.glb",
        {
            "inner_ring": shape_to_trimesh(inner_bp.part, rgba=(214, 220, 228, 255), metallic=0.92, roughness=0.18),
            "outer_ring": shape_to_trimesh(outer_bp.part, rgba=(196, 204, 214, 255), metallic=0.90, roughness=0.22),
            "rolling_elements": shape_to_trimesh(balls_bp.part, rgba=(236, 240, 246, 255), metallic=0.96, roughness=0.08),
            "cage": shape_to_trimesh(cage_bp.part, rgba=(212, 168, 72, 255), metallic=0.86, roughness=0.24),
        },
    )


# ---------------------------------------------------------------------------
# 3. GB/T 297 / ISO 355 Tapered Roller Bearing 30206 (d=30, D=62, T=17.25 mm)
# ---------------------------------------------------------------------------
def build_bearing_30206() -> None:
    r_in, r_out = 15.0, 31.0
    T = 17.25
    C = 14.0
    ch = 1.0
    n_rollers = 17
    # Cone angle alpha ~ 13.5 deg (inner raceway slope ~ 11 deg, outer ~ 16 deg)
    # Centerline of roller runs from (r=23.6, z=-5.5) to (r=21.0, z=+5.5)
    z1, z2 = -5.6, 5.6
    r_p1, r_p2 = 23.6, 21.0
    rr1, rr2 = 3.35, 2.75  # roller radius at large end (-Z) and small end (+Z)
    tilt_deg = math.degrees(math.atan2(r_p1 - r_p2, z2 - z1))  # ~13.1 deg

    # Inner ring (Cone) with large back-face guide rib (-Z) and small front rib (+Z)
    with BuildPart() as cone_bp:
        with BuildSketch(Plane.XZ):
            with BuildLine():
                Polyline(
                    (r_in + ch, -T / 2),
                    (23.2, -T / 2),           # large guide rib back face
                    (23.2, z1 - 0.25),        # large rib shoulder
                    (r_p1 - rr1 - 0.12, z1),  # cone raceway large end
                    (r_p2 - rr2 - 0.12, z2),  # cone raceway small end
                    (19.6, z2 + 0.3),         # small retaining rib
                    (19.6, T / 2 - 0.8),
                    (r_in + ch, T / 2 - 0.8),
                    (r_in, T / 2 - 0.8 - ch),
                    (r_in, -T / 2 + ch),
                    close=True,
                )
            make_face()
        revolve(axis=Axis.Z)

    # Outer ring (Separable Cup)
    with BuildPart() as cup_bp:
        with BuildSketch(Plane.XZ):
            with BuildLine():
                Polyline(
                    (r_p1 + rr1 + 0.15, -C / 2 - 0.5),
                    (r_out - ch, -C / 2 - 0.5),
                    (r_out, -C / 2 - 0.5 + ch),
                    (r_out, C / 2 + 0.5 - ch),
                    (r_out - ch, C / 2 + 0.5),
                    (r_p2 + rr2 + 0.15, C / 2 + 0.5),
                    close=True,
                )
            make_face()
        revolve(axis=Axis.Z)

    # 17 Tapered conical rollers tilted along the cone pitch line
    roller_len = math.hypot(r_p1 - r_p2, z2 - z1)
    r_mid = 0.5 * (r_p1 + r_p2)
    with BuildPart() as rollers_bp:
        for i in range(n_rollers):
            ang = 360.0 * i / n_rollers
            ang_rad = math.radians(ang)
            loc = (
                Location((r_mid * math.cos(ang_rad), r_mid * math.sin(ang_rad), 0.0))
                * Location((0, 0, 0), (0, 0, ang))
                * Location((0, 0, 0), (0, -tilt_deg, 0))
            )
            with Locations(loc):
                Cone(bottom_radius=rr1, top_radius=rr2, height=roller_len)

    # Stamped tapered steel cage (conical frustum shell with 17 roller pockets cut out)
    with BuildPart() as cage_bp:
        with BuildSketch(Plane.XZ):
            with BuildLine():
                Polyline(
                    (r_p1 - 0.7, z1 - 1.3),
                    (r_p1 + 0.7, z1 - 1.3),
                    (r_p2 + 0.7, z2 + 1.3),
                    (r_p2 - 0.7, z2 + 1.3),
                    close=True,
                )
            make_face()
        revolve(axis=Axis.Z)
        for i in range(n_rollers):
            ang = 360.0 * i / n_rollers
            ang_rad = math.radians(ang)
            loc = (
                Location((r_mid * math.cos(ang_rad), r_mid * math.sin(ang_rad), 0.0))
                * Location((0, 0, 0), (0, 0, ang))
                * Location((0, 0, 0), (0, -tilt_deg, 0))
            )
            with Locations(loc):
                Cone(
                    bottom_radius=rr1 + 0.35,
                    top_radius=rr2 + 0.35,
                    height=roller_len + 0.4,
                    mode=Mode.SUBTRACT,
                )

    export_assembly_glb(
        "occt_bearing_30206.glb",
        {
            "inner_ring": shape_to_trimesh(cone_bp.part, rgba=(214, 220, 228, 255), metallic=0.92, roughness=0.18),
            "outer_ring": shape_to_trimesh(cup_bp.part, rgba=(196, 204, 214, 255), metallic=0.90, roughness=0.22),
            "rolling_elements": shape_to_trimesh(rollers_bp.part, rgba=(236, 240, 246, 255), metallic=0.96, roughness=0.08),
            "cage": shape_to_trimesh(cage_bp.part, rgba=(160, 168, 180, 255), metallic=0.82, roughness=0.34),
        },
    )


# ---------------------------------------------------------------------------
# 4. Stepped Main Rotor Shaft (Ø30 k6) + KM6 4-Slot Locknut + MB6 Lockwasher
#    Axis = Z; bearing sits centered at Z=0 (z in [-8, +8])
# ---------------------------------------------------------------------------
def build_stepped_shaft_km6() -> None:
    # Stepped shaft:
    # z in [-42, -8.5]: Ø38 shaft shoulder (with chamfer & undercut relief groove at z=-8.5..-10)
    # z in [-8.5, +10]: Ø30 bearing journal (exact r=14.98 mm for clean visual fit in Ø30 bore)
    # z in [+10, +24]: M30x1.5 threaded end (r=14.6)
    # z in [+24, +34]: Ø24 front nose
    with BuildPart() as shaft_bp:
        with BuildSketch(Plane.XZ):
            with BuildLine():
                Polyline(
                    (0.0, -42.0),
                    (18.0, -42.0),
                    (19.0, -41.0),
                    (19.0, -8.5),
                    (14.3, -8.5),     # undercut relief groove
                    (14.3, -7.8),
                    (14.98, -7.5),    # Ø30 precision bearing journal
                    (14.98, 9.8),
                    (14.4, 10.4),     # thread relief
                    (14.4, 23.0),
                    (12.0, 24.5),
                    (12.0, 32.0),
                    (10.8, 33.2),
                    (0.0, 33.2),
                    close=True,
                )
            make_face()
        revolve(axis=Axis.Z)
        # Cut axial MB6 lockwasher keyslot along threaded section (+X side)
        with Locations((14.4, 0.0, 16.5)):
            Box(3.2, 4.0, 14.0, mode=Mode.SUBTRACT)

    # KM6 4-slot locknut (Ø45 x 7 mm, seated at z in [11.5, 18.5])
    with BuildPart() as nut_bp:
        with BuildSketch(Plane.XZ):
            with BuildLine():
                Polyline(
                    (14.6, 11.5),
                    (21.5, 11.5),
                    (22.5, 12.5),
                    (22.5, 17.5),
                    (21.5, 18.5),
                    (14.6, 18.5),
                    close=True,
                )
            make_face()
        revolve(axis=Axis.Z)
        # 4 spanner slots at 90 deg
        for ang in (0, 90, 180, 270):
            rad = math.radians(ang)
            with Locations(Location((21.5 * math.cos(rad), 21.5 * math.sin(rad), 15.0), (0, 0, ang))):
                Box(4.0, 5.0, 8.0, mode=Mode.SUBTRACT)

    # MB6 lockwasher (seated at z in [9.5, 11.2])
    with BuildPart() as washer_bp:
        with Locations((0, 0, 10.35)):
            Cylinder(radius=21.2, height=1.5)
            Cylinder(radius=15.05, height=2.2, mode=Mode.SUBTRACT)
            # Inner locking tongue engaging shaft slot
            with Locations((14.4, 0, 0)):
                Box(2.4, 3.4, 1.5)
            # 4 outer tabs
            for ang in (45, 135, 225, 315):
                rad = math.radians(ang)
                with Locations(Location((22.0 * math.cos(rad), 22.0 * math.sin(rad), 0), (0, 0, ang))):
                    Box(2.6, 4.2, 1.5)

    export_assembly_glb(
        "occt_stepped_shaft_km6.glb",
        {
            "stepped_shaft": shape_to_trimesh(shaft_bp.part, rgba=(186, 194, 206, 255), metallic=0.90, roughness=0.20),
            "km6_locknut": shape_to_trimesh(nut_bp.part, rgba=(108, 118, 132, 255), metallic=0.86, roughness=0.30),
            "mb6_washer": shape_to_trimesh(washer_bp.part, rgba=(158, 168, 182, 255), metallic=0.84, roughness=0.28),
        },
    )


# ---------------------------------------------------------------------------
# 5. GB/T 1096 A-Type Parallel Key (8x7x45) + Stepped Shaft + Broached Hub
#    Axis = Z
# ---------------------------------------------------------------------------
def build_key_connection() -> None:
    r_shaft = 15.0
    key_b = 8.0
    key_h = 7.0
    key_L = 44.0
    t1 = 4.0  # depth in shaft -> key bottom at y = 15 - 4 = 11.0, key top at y = 18.0

    # Shaft with A-type rounded-end keyslot cut on +Y side
    with BuildPart() as shaft_bp:
        with BuildSketch(Plane.XZ):
            with BuildLine():
                Polyline(
                    (0, -52),
                    (17.5, -52),
                    (18.5, -51),
                    (18.5, -28),
                    (15.0, -28),
                    (15.0, 50),
                    (13.8, 51.2),
                    (0, 51.2),
                    close=True,
                )
            make_face()
        revolve(axis=Axis.Z)
        # Cut A-type slot along Z (center Z=6, on +Y face)
        with BuildSketch(Plane.XZ.offset(-r_shaft - 1.0)):
            with Locations((0, 6.0)):
                SlotOverall(width=key_L, height=key_b, rotation=90)
        extrude(amount=t1 + 1.2, mode=Mode.SUBTRACT)

    # A-type rounded-end parallel key (seated in +Y slot: y in [11.0, 18.0])
    with BuildPart() as key_bp:
        with BuildSketch(Plane.XZ.offset(-(r_shaft - t1))):
            with Locations((0, 6.0)):
                SlotOverall(width=key_L - 0.3, height=key_b - 0.15, rotation=90)
        extrude(amount=-key_h)

    # Solid mating hub (Ø58 x 44 mm) with Ø30.2 bore + broached 8.2 x 3.3 mm keyway on +Y
    with BuildPart() as hub_bp:
        with BuildSketch(Plane.XZ):
            with BuildLine():
                Polyline(
                    (15.12, -16),
                    (27.8, -16),
                    (29.0, -14.8),
                    (29.0, 26.8),
                    (27.8, 28.0),
                    (15.12, 28.0),
                    close=True,
                )
            make_face()
        revolve(axis=Axis.Z)
        # Broached keyway through hub on +Y side (y from 14.5 to 18.3)
        with Locations((0, 16.4, 6.0)):
            Box(key_b + 0.25, 4.0, 48.0, mode=Mode.SUBTRACT)

    export_assembly_glb(
        "occt_key_connection.glb",
        {
            "shaft": shape_to_trimesh(shaft_bp.part, rgba=(192, 200, 212, 255), metallic=0.90, roughness=0.20),
            "parallel_key": shape_to_trimesh(key_bp.part, rgba=(218, 162, 58, 255), metallic=0.86, roughness=0.22),
            "hub": shape_to_trimesh(hub_bp.part, rgba=(132, 146, 166, 255), metallic=0.82, roughness=0.30),
        },
    )


# ---------------------------------------------------------------------------
# 6. GB/T 3478 / DIN 5480 16-Tooth Involute Spline Shaft + Mating Spline Hub
# ---------------------------------------------------------------------------
def make_spline_profile_pts(z: int, r_root: float, r_tip: float, tip_ratio: float = 0.42) -> List[Tuple[float, float]]:
    pts: List[Tuple[float, float]] = []
    pitch_ang = 2.0 * math.pi / z
    for i in range(z):
        a0 = i * pitch_ang
        a1 = a0 + pitch_ang * 0.16
        a2 = a0 + pitch_ang * (0.5 - tip_ratio * 0.5)
        a3 = a0 + pitch_ang * (0.5 + tip_ratio * 0.5)
        a4 = a0 + pitch_ang * 0.84
        pts.append((r_root * math.cos(a1), r_root * math.sin(a1)))
        pts.append((r_tip * math.cos(a2), r_tip * math.sin(a2)))
        pts.append((r_tip * math.cos(a3), r_tip * math.sin(a3)))
        pts.append((r_root * math.cos(a4), r_root * math.sin(a4)))
    return pts


def build_spline_connection() -> None:
    z_teeth = 16
    r_root, r_tip = 13.0, 15.2

    # Spline shaft: rear smooth shoulder + 16-tooth involute spline section
    with BuildPart() as shaft_bp:
        with Locations((0, 0, -34)):
            Cylinder(radius=18.0, height=34.0)
        with BuildSketch(Plane.XY.offset(-17.0)):
            Polygon(*make_spline_profile_pts(z_teeth, r_root, r_tip, 0.40))
        extrude(amount=64.0)

    # Mating broached internal spline hub (Ø60 x 42 mm)
    with BuildPart() as hub_bp:
        with BuildSketch(Plane.XZ):
            with BuildLine():
                Polyline(
                    (11.0, -14),
                    (28.6, -14),
                    (30.0, -12.6),
                    (30.0, 26.6),
                    (28.6, 28.0),
                    (11.0, 28.0),
                    close=True,
                )
            make_face()
        revolve(axis=Axis.Z)
        # Cut exact mating internal spline profile (0.25 mm radial clearance)
        with BuildSketch(Plane.XY.offset(-16.0)):
            Polygon(*make_spline_profile_pts(z_teeth, r_root + 0.25, r_tip + 0.25, 0.44))
        extrude(amount=48.0, mode=Mode.SUBTRACT)

    export_assembly_glb(
        "occt_spline_connection.glb",
        {
            "spline_shaft": shape_to_trimesh(shaft_bp.part, rgba=(198, 206, 218, 255), metallic=0.92, roughness=0.18),
            "spline_hub": shape_to_trimesh(hub_bp.part, rgba=(124, 144, 174, 255), metallic=0.84, roughness=0.28),
        },
    )


# ---------------------------------------------------------------------------
# 7 & 8. ISO 53 Involute Spur Gear Pair & Helical Gear Pair (m=2.5, z1=18, z2=26)
# ---------------------------------------------------------------------------
def involute_gear_pts(
    module: float,
    teeth: int,
    pressure_angle_deg: float = 20.0,
    phase_offset_rad: float = 0.0,
) -> List[Tuple[float, float]]:
    """Exact involute tooth flank coordinates for a standard ISO 53 cylindrical gear."""
    alpha = math.radians(pressure_angle_deg)
    r_p = 0.5 * module * teeth
    r_b = r_p * math.cos(alpha)
    r_a = r_p + module
    r_f = r_p - 1.25 * module

    inv_alpha = math.tan(alpha) - alpha
    half_tooth_pitch = math.pi / (2.0 * teeth)
    half_tooth_base = half_tooth_pitch + inv_alpha

    pts: List[Tuple[float, float]] = []
    pitch = 2.0 * math.pi / teeth

    # Generate involute flank from max(r_b, r_f) to r_a
    r_start = max(r_b, r_f)
    t_max = math.sqrt(max(0.0, (r_a / r_b) ** 2 - 1.0))
    t_min = math.sqrt(max(0.0, (r_start / r_b) ** 2 - 1.0))
    n_flank = 5

    for i in range(teeth):
        center_ang = i * pitch + phase_offset_rad
        # Root left
        ang_root_l = center_ang - half_tooth_base - 0.03
        pts.append((r_f * math.cos(ang_root_l), r_f * math.sin(ang_root_l)))

        # Left involute flank (root -> tip)
        for k in range(n_flank):
            t = t_min + (t_max - t_min) * (k / (n_flank - 1))
            r = r_b * math.sqrt(1.0 + t * t)
            inv_t = t - math.atan(t)
            ang = center_ang - (half_tooth_base - inv_t)
            pts.append((r * math.cos(ang), r * math.sin(ang)))

        # Right involute flank (tip -> root)
        for k in range(n_flank - 1, -1, -1):
            t = t_min + (t_max - t_min) * (k / (n_flank - 1))
            r = r_b * math.sqrt(1.0 + t * t)
            inv_t = t - math.atan(t)
            ang = center_ang + (half_tooth_base - inv_t)
            pts.append((r * math.cos(ang), r * math.sin(ang)))

        # Root right
        ang_root_r = center_ang + half_tooth_base + 0.03
        pts.append((r_f * math.cos(ang_root_r), r_f * math.sin(ang_root_r)))

    return pts


def build_gear_solid(
    module: float,
    teeth: int,
    face_width: float,
    bore_radius: float,
    helix_deg: float = 0.0,
    with_web_holes: bool = False,
    phase_rad: float = 0.0,
):
    r_p = 0.5 * module * teeth
    r_f = r_p - 1.25 * module

    with BuildPart() as gp:
        if abs(helix_deg) < 0.01:
            with BuildSketch(Plane.XY.offset(-face_width / 2.0)):
                Polygon(*involute_gear_pts(module, teeth, phase_offset_rad=phase_rad))
            extrude(amount=face_width)
        else:
            # True helical twist loft across 7 cross-section slices
            n_slices = 7
            total_twist = (face_width * math.tan(math.radians(helix_deg))) / r_p
            sketches = []
            for s in range(n_slices):
                frac = s / (n_slices - 1)
                z_pos = -face_width / 2.0 + frac * face_width
                ang_shift = phase_rad + (frac - 0.5) * total_twist
                pts = involute_gear_pts(module, teeth, phase_offset_rad=ang_shift)
                with BuildSketch(Plane.XY.offset(z_pos)) as sk:
                    Polygon(*pts)
                sketches.append(sk.sketch)
            loft(sketches, ruled=False)

        # Hub boss
        hub_r = min(bore_radius + 4.8, r_f - 8.5)
        Cylinder(radius=hub_r, height=face_width + 5.0)

        # Recessed web & 6 lightening holes on larger wheel
        if with_web_holes and (r_f - hub_r) >= 8.0:
            web_outer = r_f - 2.2
            web_inner = hub_r + 1.2
            for z_sign in (-1, 1):
                with Locations((0, 0, z_sign * (face_width / 2.0 - 2.0))):
                    Cylinder(radius=web_outer, height=4.4, mode=Mode.SUBTRACT)
            Cylinder(radius=hub_r, height=face_width + 5.0)
            r_hole_pitch = 0.5 * (web_outer + web_inner)
            hole_r = min(3.2, 0.36 * (web_outer - web_inner))
            with PolarLocations(r_hole_pitch, 6):
                Cylinder(radius=hole_r, height=face_width + 8.0, mode=Mode.SUBTRACT)

        # Bore + keyway
        Cylinder(radius=bore_radius, height=face_width + 10.0, mode=Mode.SUBTRACT)
        key_w = 6.0 if bore_radius <= 11.0 else 8.0
        with Locations((0, bore_radius + 1.4, 0)):
            Box(key_w, 3.8, face_width + 10.0, mode=Mode.SUBTRACT)

    return gp.part


def build_gear_pairs() -> None:
    m = 2.5
    z1, z2 = 18, 26
    b = 18.0

    # Spur gear pair (centered at x = -a/2 and x = +a/2 in Three.js)
    pinion_spur = build_gear_solid(m, z1, b, bore_radius=10.0, helix_deg=0.0, with_web_holes=False)
    wheel_spur = build_gear_solid(
        m, z2, b, bore_radius=15.0, helix_deg=0.0, with_web_holes=True, phase_rad=math.pi / z2
    )
    export_assembly_glb(
        "occt_spur_gear_pinion.glb",
        {"pinion": shape_to_trimesh(pinion_spur, tolerance=0.08, rgba=(198, 206, 218, 255), metallic=0.90, roughness=0.20)},
    )
    export_assembly_glb(
        "occt_spur_gear_wheel.glb",
        {"wheel": shape_to_trimesh(wheel_spur, tolerance=0.08, rgba=(162, 174, 192, 255), metallic=0.88, roughness=0.24)},
    )

    # Helical gear pair (m_n = 2.5, beta = +/- 15 deg -> m_t = 2.5 / cos(15°) = 2.5882)
    m_t = m / math.cos(math.radians(15.0))
    pinion_hel = build_gear_solid(m_t, z1, b, bore_radius=10.0, helix_deg=15.0, with_web_holes=False)
    wheel_hel = build_gear_solid(
        m_t, z2, b, bore_radius=15.0, helix_deg=-15.0, with_web_holes=True, phase_rad=math.pi / z2
    )
    export_assembly_glb(
        "occt_helical_gear_pinion.glb",
        {"pinion": shape_to_trimesh(pinion_hel, tolerance=0.09, rgba=(202, 210, 222, 255), metallic=0.90, roughness=0.20)},
    )
    export_assembly_glb(
        "occt_helical_gear_wheel.glb",
        {"wheel": shape_to_trimesh(wheel_hel, tolerance=0.09, rgba=(152, 168, 190, 255), metallic=0.88, roughness=0.24)},
    )


# ---------------------------------------------------------------------------
# 9. 5-Cylinder Radial Aero Piston Engine CAD Assembly
# ---------------------------------------------------------------------------
def build_radial_piston_engine() -> None:
    # Crankcase + nose reduction gearbox housing
    with BuildPart() as case_bp:
        Cylinder(radius=34.0, height=44.0)
        with Locations((0, 0, 28.0)):
            Cone(bottom_radius=28.0, top_radius=16.0, height=24.0)
        with Locations((0, 0, -26.0)):
            Cylinder(radius=30.0, height=12.0)
        # Mounting flange bolts
        with PolarLocations(31.0, 10):
            with Locations((0, 0, 21.0)):
                Cylinder(radius=1.8, height=5.0)

    # 5 Finned Radial Cylinders with twin rocker valve covers
    with BuildPart() as cyls_bp:
        for i in range(5):
            ang = i * 72.0
            rad = math.radians(ang)
            loc = Location((0, 0, 0), (0, 0, ang)) * Location((0, 0, 0), (0, 90, 0))
            with Locations(loc):
                # Cylinder barrel
                with Locations((0, 0, 52.0)):
                    Cylinder(radius=14.0, height=42.0)
                # 8 Cooling fins
                for f in range(8):
                    with Locations((0, 0, 36.0 + f * 4.4)):
                        Cylinder(radius=19.2, height=1.6)
                # Cylinder head & twin rocker boxes
                with Locations((0, 0, 74.0)):
                    Cylinder(radius=16.5, height=8.0)
                with Locations((0, -7.5, 81.0)):
                    Box(13.0, 9.0, 9.0)
                with Locations((0, 7.5, 81.0)):
                    Box(13.0, 9.0, 9.0)

    # Front propeller shaft + spinner cone + 2-blade airfoil propeller
    with BuildPart() as prop_bp:
        with Locations((0, 0, 46.0)):
            Cylinder(radius=7.5, height=22.0)
        with Locations((0, 0, 62.0)):
            Cone(bottom_radius=13.0, top_radius=2.5, height=22.0)
        for ang in (0, 180):
            with Locations(Location((0, 0, 54.0), (0, 0, ang)) * Location((0, 42.0, 0), (0, 22, 0))):
                Box(11.0, 74.0, 2.8)

    export_assembly_glb(
        "occt_radial_piston_engine.glb",
        {
            "crankcase": shape_to_trimesh(case_bp.part, tolerance=0.15, rgba=(162, 172, 184, 255), metallic=0.82, roughness=0.32),
            "cylinders": shape_to_trimesh(cyls_bp.part, tolerance=0.15, rgba=(88, 96, 108, 255), metallic=0.78, roughness=0.38),
            "propeller": shape_to_trimesh(prop_bp.part, rgba=(214, 220, 228, 255), metallic=0.90, roughness=0.20),
        },
    )


def main() -> None:
    print(f"Generating OpenCASCADE B-rep CAD assets into {OUT_DIR} ...")
    build_bearing_6206()
    build_bearing_7006c()
    build_bearing_30206()
    build_stepped_shaft_km6()
    build_key_connection()
    build_spline_connection()
    build_gear_pairs()
    build_radial_piston_engine()
    print("All OpenCASCADE B-rep CAD .glb assets generated successfully!")


if __name__ == "__main__":
    main()
