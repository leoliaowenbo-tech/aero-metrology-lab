#!/usr/bin/env python3
"""
OpenCASCADE 8.0 (build123d) B-rep CAD Generator for Task 2:
Bearing Fault Simulation Test Rig (VFD Motor + Jaw Coupling + T-Slot Bed +
Split-Cap Bearing Pedestal + IEPE Accelerometer + BNC DAQ & VFD Cabinet).

Exports 1-unit = 1-mm multi-node GLB assets into public/models/parts/.
"""

from __future__ import annotations

import os
import tempfile
from pathlib import Path
from typing import Dict, Tuple

import trimesh
from build123d import (
    Axis,
    Box,
    BuildLine,
    BuildPart,
    BuildSketch,
    Circle,
    Cone,
    Cylinder,
    Location,
    Locations,
    Mode,
    Plane,
    PolarLocations,
    Polyline,
    extrude,
    make_face,
    revolve,
)

OUT_DIR = Path(__file__).resolve().parent.parent / "public" / "models" / "parts"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def shape_to_trimesh(
    shape,
    tolerance: float = 0.14,
    angular_tolerance: float = 0.2,
    rgba: Tuple[int, int, int, int] = (180, 190, 204, 255),
    metallic: float = 0.82,
    roughness: float = 0.30,
) -> trimesh.Trimesh:
    with tempfile.NamedTemporaryFile(suffix=".stl", delete=False) as tf:
        tmp_path = tf.name
    try:
        from build123d import export_stl
        export_stl(shape, tmp_path, tolerance=tolerance, angular_tolerance=angular_tolerance)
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


def export_glb(filename: str, parts: Dict[str, trimesh.Trimesh]) -> None:
    scene = trimesh.Scene()
    for name, mesh in parts.items():
        scene.add_geometry(mesh, node_name=name, geom_name=name)
    dest = OUT_DIR / filename
    glb = scene.export(file_type="glb")
    dest.write_bytes(glb)
    tris = sum(len(m.faces) for m in parts.values())
    print(f"  [OK] {filename:32s} | {len(glb)/1024:6.1f} KB | tris={tris:,}")


# 1. T-Slot Cast-Iron Vibration Test Bed (380 x 150 x 18 mm, centered at Y=-9, X=0, Z=0)
def build_test_rig_bed() -> None:
    with BuildPart() as bed_bp:
        Box(380, 16, 150)
        # 4 longitudinal T-slots along X
        for z_pos in (-52, -18, 18, 52):
            with Locations((0, 6.0, z_pos)):
                Box(382, 5.0, 7.0, mode=Mode.SUBTRACT)
            with Locations((0, 2.5, z_pos)):
                Box(382, 4.5, 13.0, mode=Mode.SUBTRACT)

    # 4 rubber vibration isolator feet
    with BuildPart() as feet_bp:
        for sx in (-165, 165):
            for sz in (-56, 56):
                with Locations((sx, -13.0, sz)):
                    Cylinder(radius=11.0, height=10.0)

    export_glb(
        "occt_test_rig_bed.glb",
        {
            "tslot_bed": shape_to_trimesh(bed_bp.part, rgba=(96, 106, 120, 255), metallic=0.72, roughness=0.42),
            "isolator_feet": shape_to_trimesh(feet_bp.part, rgba=(36, 42, 50, 255), metallic=0.15, roughness=0.75),
        },
    )


# 2. IEC Finned 3-Phase VFD Induction Motor + Terminal Box + Jaw Coupling
def build_test_rig_motor() -> None:
    # Motor body aligned along X axis (centered at X=0, shaft exits +X)
    with BuildPart() as motor_bp:
        with Locations(Location((0, 0, 0), (0, 90, 0))):
            # Main stator barrel
            Cylinder(radius=30.0, height=74.0)
            # Rear fan cowl
            with Locations((0, 0, -44.0)):
                Cylinder(radius=29.0, height=18.0)
            # Front endbell
            with Locations((0, 0, 42.0)):
                Cone(bottom_radius=30.0, top_radius=19.0, height=12.0)
            # 12 radial cooling fins
            for i in range(12):
                ang = i * 30.0
                with Locations(Location((0, 0, 0), (0, 0, ang)) * Location((31.5, 0, 0))):
                    Box(5.5, 2.2, 66.0)
        # Top terminal box
        with Locations((0, 34.0, 0)):
            Box(28.0, 14.0, 26.0)
        # Mounting feet base
        with Locations((0, -30.0, 0)):
            Box(58.0, 8.0, 56.0)

    # Elastomer spider jaw coupling at X = +54..+74
    with BuildPart() as coupling_bp:
        with Locations(Location((62, 0, 0), (0, 90, 0))):
            Cylinder(radius=15.0, height=24.0)

    with BuildPart() as spider_bp:
        with Locations(Location((62, 0, 0), (0, 90, 0))):
            Cylinder(radius=15.6, height=7.0)

    export_glb(
        "occt_test_rig_motor.glb",
        {
            "motor_body": shape_to_trimesh(motor_bp.part, rgba=(46, 58, 76, 255), metallic=0.68, roughness=0.38),
            "coupling_hubs": shape_to_trimesh(coupling_bp.part, rgba=(206, 212, 222, 255), metallic=0.90, roughness=0.22),
            "coupling_spider": shape_to_trimesh(spider_bp.part, rgba=(228, 128, 32, 255), metallic=0.12, roughness=0.65),
        },
    )


# 3. Split-Cap Test Bearing Pedestal (SNL style) + Top IEPE Accelerometer Sensor
def build_test_rig_pedestal() -> None:
    # Bearing axis is X; bearing center at (0, 0, 0), OD=62 (r=31), base at Y=-34
    with BuildPart() as ped_bp:
        # Base flange
        with Locations((0, -30.0, 0)):
            Box(30.0, 8.0, 96.0)
        # Pedestal arch around bearing (r=37.5, width along X = 22)
        with Locations((0, -14.0, 0)):
            Box(24.0, 32.0, 74.0)
        with Locations(Location((0, 0, 0), (0, 90, 0))):
            Cylinder(radius=37.5, height=24.0)
        # Bore Ø62.2 through along X
        with Locations(Location((0, 0, 0), (0, 90, 0))):
            Cylinder(radius=31.1, height=34.0, mode=Mode.SUBTRACT)
        # Split flange ears
        with Locations((0, 0, 42)):
            Box(22, 10, 14)
        with Locations((0, 0, -42)):
            Box(22, 10, 14)
        # Top sensor mounting boss
        with Locations((0, 39.0, 0)):
            Cylinder(radius=7.5, height=6.0)

    # IEPE Piezoelectric Accelerometer Sensor seated on top boss (Y = +42..+56)
    with BuildPart() as sensor_bp:
        with Locations((0, 48.0, 0)):
            Cylinder(radius=5.2, height=13.0)
        with Locations((0, 56.5, 0)):
            Cylinder(radius=2.8, height=5.0)

    export_glb(
        "occt_test_rig_pedestal.glb",
        {
            "pedestal_housing": shape_to_trimesh(ped_bp.part, rgba=(134, 146, 162, 255), metallic=0.78, roughness=0.34),
            "iepe_sensor": shape_to_trimesh(sensor_bp.part, rgba=(224, 174, 48, 255), metallic=0.88, roughness=0.20),
        },
    )


# 4. Industrial BNC DAQ Box + VFD Speed Control Cabinet
def build_test_rig_daq() -> None:
    with BuildPart() as daq_bp:
        Box(46, 18, 34)
        # 4 BNC front jacks
        for x_off in (-14, -5, 5, 14):
            with Locations((x_off, 0, 19)):
                with Locations(Location((0, 0, 0), (90, 0, 0))):
                    Cylinder(radius=2.6, height=6.0)

    with BuildPart() as cabinet_bp:
        with Locations((66, 22, -4)):
            Box(54, 72, 46)

    with BuildPart() as screen_bp:
        with Locations((66, 36, 19.5)):
            Box(34, 20, 2.0)

    export_glb(
        "occt_test_rig_daq.glb",
        {
            "daq_chassis": shape_to_trimesh(daq_bp.part, rgba=(52, 64, 82, 255), metallic=0.65, roughness=0.38),
            "vfd_cabinet": shape_to_trimesh(cabinet_bp.part, rgba=(38, 50, 68, 255), metallic=0.58, roughness=0.40),
            "vfd_display": shape_to_trimesh(screen_bp.part, rgba=(56, 189, 248, 255), metallic=0.15, roughness=0.20),
        },
    )


def main() -> None:
    print("Generating OpenCASCADE B-rep CAD assets for Task 2 Test Rig...")
    build_test_rig_bed()
    build_test_rig_motor()
    build_test_rig_pedestal()
    build_test_rig_daq()
    print("Done!")


if __name__ == "__main__":
    main()
