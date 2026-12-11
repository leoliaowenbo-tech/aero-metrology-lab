/**
 * Curated Open-Source CAD & Mechanical Part Catalog (Normalized to millimetres).
 *
 * Combines verified assets baked from:
 * - earthtojake/step.parts (MIT, STEP -> GLB)
 * - iShawnWang/Mechanical-Part-Assemble-Virtual-experiment-platform (MIT, OBJ -> GLB)
 * - Machine-Tool-Simulator/Simulator-Web-Client (STL -> GLB)
 */

export interface CadPartEntry {
  readonly id: string;
  readonly nameZh: string;
  readonly category: 'engine' | 'bearing' | 'gear' | 'shaft' | 'pin' | 'fixture';
  readonly glbUrl: string;
  readonly sourceRepo: string;
  readonly license: string;
  /** Physical bounding dimensions in mm [X, Y, Z]. */
  readonly dimensionsMm: readonly [number, number, number];
  /** Suggested Phase 1/2 inspection targets & GB/T standard. */
  readonly inspectionHintZh: string;
  readonly standardSpec?: string;
}

export const CAD_PART_CATALOG: readonly CadPartEntry[] = [
  {
    id: 'bearing_6202_open_simple',
    nameZh: '6202 开式深沟球轴承 (Ø15×Ø35×11 mm)',
    category: 'bearing',
    glbUrl: '/models/parts/bearing_6202_open_simple.glb',
    sourceRepo: 'earthtojake/step.parts',
    license: 'MIT',
    dimensionsMm: [35, 35, 11],
    standardSpec: 'GB/T 276 / ISO 15 · 内径 15mm (P0: 0~-8 μm)',
    inspectionHintZh: '用于内径/外径测量、保持架与滚道表面形貌观测。',
  },
  {
    id: 'bearing_608zz',
    nameZh: '608ZZ 防尘盖深沟球轴承 (Ø8×Ø22×7 mm)',
    category: 'bearing',
    glbUrl: '/models/parts/bearing_608zz.glb',
    sourceRepo: 'earthtojake/step.parts',
    license: 'MIT',
    dimensionsMm: [22, 22, 7],
    standardSpec: 'GB/T 276 · 内径 8mm',
    inspectionHintZh: '用于验证小孔径量具选型与轴肩配合装配关系。',
  },
  {
    id: 'bearing_flanged_f6001_simple',
    nameZh: 'F6001 带法兰球轴承 (Ø12×Ø28×8 mm)',
    category: 'bearing',
    glbUrl: '/models/parts/bearing_flanged_f6001_simple.glb',
    sourceRepo: 'earthtojake/step.parts',
    license: 'MIT',
    dimensionsMm: [31.36, 31.34, 9],
    standardSpec: '法兰止推外圈 · 内径 12mm',
    inspectionHintZh: '可测法兰外径、止推端面跳动与内孔尺寸。',
  },
  {
    id: 'spur_gear_m2_0_24t_bore10',
    nameZh: 'M2.0 24齿直齿圆柱齿轮 (齿顶圆 Ø52mm, 孔 Ø10mm)',
    category: 'gear',
    glbUrl: '/models/parts/spur_gear_m2_0_24t_bore10.glb',
    sourceRepo: 'earthtojake/step.parts',
    license: 'MIT',
    dimensionsMm: [52, 52, 16],
    standardSpec: 'm = 2.0 mm, z = 24, da = 52 mm',
    inspectionHintZh: 'Phase 3 齿轮齿厚游标卡尺与公法线千分尺测量对象。',
  },
  {
    id: 'iso_2338_dowel_pin_d008_l030',
    nameZh: 'ISO 2338 圆柱定位销 (Ø8×60 mm)',
    category: 'pin',
    glbUrl: '/models/parts/iso_2338_dowel_pin_d008_l030.glb',
    sourceRepo: 'earthtojake/step.parts',
    license: 'MIT',
    dimensionsMm: [8, 8, 60],
    standardSpec: 'ISO 2338 / GB/T 119.1 · m6',
    inspectionHintZh: '适合用于外径千分尺标准件对比与圆柱度多截面检测。',
  },
  {
    id: 'z_axis_coupling_5x8mm',
    nameZh: '弹性梅花轴联轴器 (Ø25×33.8 mm)',
    category: 'shaft',
    glbUrl: '/models/parts/z_axis_coupling_5x8mm.glb',
    sourceRepo: 'earthtojake/step.parts',
    license: 'MIT',
    dimensionsMm: [25, 25, 33.8],
    standardSpec: '5mm–8mm 异径联轴器',
    inspectionHintZh: '可用于同轴度/台阶轴外径与孔径配合实训。',
  },
  {
    id: 'mvrp_stepped_shaft',
    nameZh: '一级减速器阶梯输出轴 (Ø36×141 mm)',
    category: 'shaft',
    glbUrl: '/models/parts/mvrp_stepped_shaft.glb',
    sourceRepo: 'iShawnWang/Mechanical-Part-Assemble-Virtual-experiment-platform',
    license: 'MIT',
    dimensionsMm: [35.99, 35.99, 141],
    standardSpec: '多段阶梯轴 · 键槽特征',
    inspectionHintZh: '适合游标卡尺测轴段长度/台阶深度，千分尺测轴颈圆度。',
  },
  {
    id: 'mvrp_reducer_gear',
    nameZh: '减速器大圆柱齿轮 (Ø114×26 mm)',
    category: 'gear',
    glbUrl: '/models/parts/mvrp_reducer_gear.glb',
    sourceRepo: 'iShawnWang/Mechanical-Part-Assemble-Virtual-experiment-platform',
    license: 'MIT',
    dimensionsMm: [113.98, 113.97, 26],
    standardSpec: '动力传动大齿轮',
    inspectionHintZh: '适合展示齿轮轮辐结构与齿顶圆/端面跳动检测。',
  },
  {
    id: 'mvrp_bearing_housing_cap',
    nameZh: '轴承座端盖 (Ø67×18 mm)',
    category: 'fixture',
    glbUrl: '/models/parts/mvrp_bearing_housing_cap.glb',
    sourceRepo: 'iShawnWang/Mechanical-Part-Assemble-Virtual-experiment-platform',
    license: 'MIT',
    dimensionsMm: [67, 67, 18],
    standardSpec: '轴承端盖配合面',
    inspectionHintZh: '可观察配合止口与螺栓孔分布位置度。',
  },
  {
    id: 'bench_3jaw_chuck',
    nameZh: '台式三爪定心夹盘工装 (Ø112×54 mm)',
    category: 'fixture',
    glbUrl: '/models/parts/bench_3jaw_chuck.glb',
    sourceRepo: 'Machine-Tool-Simulator/Simulator-Web-Client',
    license: 'Open Source',
    dimensionsMm: [53.85, 111.76, 111.75],
    standardSpec: '辅助定心旋转工装',
    inspectionHintZh: '用于夹持轴/轴承并模拟装夹偏心导致的径向跳动误差。',
  },
  {
    id: 'github_jet_engine_assembly',
    nameZh: 'SolidWorks 40件套航空喷气发动机总成 (536k面)',
    category: 'engine',
    glbUrl: '/models/parts/github_jet_engine_assembly.glb',
    sourceRepo: 'paulson326/3D-Model-view-Jet_Engine_Assembly_Model',
    license: 'GitHub Open Source',
    dimensionsMm: [1310, 650, 720],
    standardSpec: 'HB 5800 · 5级压气机+5级涡轮+主支承轴承实装总成',
    inspectionHintZh: '用于任务一第1步涡扇/涡喷发动机转子拓扑与主推力轴承位认知。',
  },
  {
    id: 'occt_radial_piston_engine',
    nameZh: '5缸星形活塞式航空发动机 CAD 总成',
    category: 'engine',
    glbUrl: '/models/parts/occt_radial_piston_engine.glb',
    sourceRepo: 'OpenCASCADE 8.0 / build123d B-rep CAD',
    license: 'MIT',
    dimensionsMm: [180, 180, 120],
    standardSpec: '五缸星形气冷缸体 + 曲轴减速机匣',
    inspectionHintZh: '用于任务一第1步活塞发动机工况对比。',
  },
  {
    id: 'occt_bearing_6206',
    nameZh: '6206 深沟球轴承 B-rep CAD (Ø30×Ø62×16 mm)',
    category: 'bearing',
    glbUrl: '/models/parts/occt_bearing_6206.glb',
    sourceRepo: 'OpenCASCADE 8.0 / build123d B-rep CAD',
    license: 'MIT',
    dimensionsMm: [62, 62, 16],
    standardSpec: 'GB/T 276 / ISO 15 · 9钢球 + 冲压铆接保持架',
    inspectionHintZh: '真实圆弧滚道与实体布尔保持架兜孔。',
  },
  {
    id: 'occt_bearing_7006c',
    nameZh: '7206AC 角接触球轴承 B-rep CAD (α=25°, Ø30×Ø62×16 mm)',
    category: 'bearing',
    glbUrl: '/models/parts/occt_bearing_7006c.glb',
    sourceRepo: 'OpenCASCADE 8.0 / build123d B-rep CAD',
    license: 'MIT',
    dimensionsMm: [62, 62, 16],
    standardSpec: 'GB/T 292 / ISO 15 · 非对称高低挡边 + 实体黄铜保持架',
    inspectionHintZh: '清晰展现25°角接触单侧高推力挡边与黄铜实体窗式保持架。',
  },
  {
    id: 'occt_bearing_30206',
    nameZh: '30206 圆锥滚子轴承 B-rep CAD (Ø30×Ø62×17.25 mm)',
    category: 'bearing',
    glbUrl: '/models/parts/occt_bearing_30206.glb',
    sourceRepo: 'OpenCASCADE 8.0 / build123d B-rep CAD',
    license: 'MIT',
    dimensionsMm: [62, 62, 17.25],
    standardSpec: 'GB/T 297 / ISO 355 · 17圆锥滚子 + 可分离外圈',
    inspectionHintZh: '真实圆锥滚子线接触、内圈大/小挡边与锥形窗式保持架。',
  },
  {
    id: 'occt_stepped_shaft_km6',
    nameZh: 'Ø30 阶梯主轴颈 + KM6 锁紧圆螺母 + MB6 止动垫圈',
    category: 'shaft',
    glbUrl: '/models/parts/occt_stepped_shaft_km6.glb',
    sourceRepo: 'OpenCASCADE 8.0 / build123d B-rep CAD',
    license: 'MIT',
    dimensionsMm: [45, 45, 76],
    standardSpec: 'GB/T 275 / GB/T 812 · Ø30 k6 + 越程槽 + 4槽圆螺母',
    inspectionHintZh: '用于任务一第3步轴-轴承配合与锁紧装配。',
  },
  {
    id: 'occt_key_connection',
    nameZh: 'GB/T 1096 A型普通平键(8×7×45) + 轴 + 轮毂',
    category: 'shaft',
    glbUrl: '/models/parts/occt_key_connection.glb',
    sourceRepo: 'OpenCASCADE 8.0 / build123d B-rep CAD',
    license: 'MIT',
    dimensionsMm: [58, 58, 104],
    standardSpec: 'GB/T 1096 · 圆头平键 + 铣削圆头键槽 + 拉削轮毂',
    inspectionHintZh: '用于任务一第4步平键连接结构。',
  },
  {
    id: 'occt_spline_connection',
    nameZh: 'GB/T 3478 16齿渐开线花键轴 + 配套内花键轮毂',
    category: 'shaft',
    glbUrl: '/models/parts/occt_spline_connection.glb',
    sourceRepo: 'OpenCASCADE 8.0 / build123d B-rep CAD',
    license: 'MIT',
    dimensionsMm: [60, 60, 100],
    standardSpec: 'GB/T 3478 / DIN 5480 · 16齿渐开线花键副',
    inspectionHintZh: '用于任务一第4步航空重载渐开线花键连接。',
  },
  {
    id: 'occt_helical_gear_wheel',
    nameZh: '斜齿圆柱齿轮副 (mn=2.5, z1=18/z2=26, β=15°)',
    category: 'gear',
    glbUrl: '/models/parts/occt_helical_gear_wheel.glb',
    sourceRepo: 'OpenCASCADE 8.0 / build123d B-rep CAD',
    license: 'MIT',
    dimensionsMm: [72, 72, 24],
    standardSpec: 'ISO 53 / GB/T 10095 · 真实螺旋扭转扫掠渐开线斜齿轮',
    inspectionHintZh: '用于任务一第5步附件传动斜齿轮副与第6步总装。',
  },
];

export function getCadPartById(id: string): CadPartEntry | undefined {
  return CAD_PART_CATALOG.find((part) => part.id === id);
}
