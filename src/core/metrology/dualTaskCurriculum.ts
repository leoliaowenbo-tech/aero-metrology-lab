/**
 * Complete Dual-Task Curriculum Definition & Academic Knowledge Base:
 * - Task 1 (任务一): Aerospace Spindle Bearing Interchangeability & Selection Design (Strict 6 Steps)
 * - Task 2 (任务二): Aerospace Bearing Precision Fault Diagnosis & 3D Metrology (Strict 5 Steps)
 *
 * Pure TypeScript module (zero React / Three.js dependencies) — 100% unit-testable.
 */

import type {
  BearingStructureKind,
  EngineSpindleKind,
  Stage1DesignSelection,
  TorqueKeyKind,
  TransmissionGearKind,
} from './curriculumMission';
import type { BearingAccuracyClass } from './gbTolerance';
import type { InstrumentKind } from './vernierMath';

export type ActiveModuleKind = 'hall' | 'task1_design' | 'task2_diagnosis' | 'final_report' | 'free_sandbox';

export type Task2FaultKind = 'pitting' | 'wear' | 'misalignment';
export type Task2MetricKind = 'dimension' | 'roundness' | 'roughness' | 'morphology';

export interface StepOptionItem {
  readonly value: string;
  readonly labelZh: string;
  readonly tagZh?: string;
}

export interface StepRationaleItem {
  readonly id: string;
  readonly textZh: string;
  /** Which option values this rationale accurately justifies. */
  readonly matchesOptions: readonly string[];
}

export interface KnowledgePointCard {
  readonly titleZh: string;
  readonly bulletsZh: readonly string[];
  readonly fitReasonZh: string;
}

export interface CurriculumStepSpec {
  readonly stepIndex: number;
  readonly shortNavTitleZh: string;
  readonly sceneHeaderTitleZh: string;
  readonly standardCodeZh: string;
  readonly promptQuestionZh: string;
  readonly options: readonly StepOptionItem[];
  readonly rationales: readonly StepRationaleItem[];
  readonly knowledgeCards: readonly KnowledgePointCard[];
  readonly defaultDrawingSvg: string;
  readonly optionDrawingSvgMap?: Readonly<Record<string, string>>;
}

export const TASK1_DESIGN_STEPS: readonly CurriculumStepSpec[] = [
  {
    stepIndex: 0,
    shortNavTitleZh: '选择发动机类型',
    sceneHeaderTitleZh: '航空发动机主轴转子拓扑与支承热-力载荷谱',
    standardCodeZh: 'HB 5800 / CAAC 适航载荷规范',
    promptQuestionZh: '1. 请选择目标航空发动机主轴服役工况',
    options: [
      { value: 'turbofan', labelZh: '民航高涵道比涡扇发动机主轴 (12,000–15,000 rpm)', tagZh: '高速+双向大推力' },
      { value: 'turbojet', labelZh: '军用超音速涡喷发动机主轴 (15,000–20,000 rpm)', tagZh: '超高速+机动过载' },
      { value: 'turboshaft', labelZh: '重型直升机涡轴动力输出主轴 (9,000–14,000 rpm)', tagZh: '高速+超大扭矩' },
      { value: 'piston', labelZh: '通航轻型活塞航空发动机主轴 (2,400–5,500 rpm)', tagZh: '中低速+周期径向力' },
    ],
    rationales: [
      {
        id: 'r_eng_high_axial',
        textZh: '高转速伴随气动压差大轴向推力（Fa ≥ 15 kN），要求主支承兼具高极限转速、高轴向刚度与抗内圈蠕动能力',
        matchesOptions: ['turbofan', 'turbojet', 'turboshaft'],
      },
      {
        id: 'r_eng_piston_econ',
        textZh: '中低转速且以气缸爆发径向交变载荷为主、轴向推力小，兼顾结构紧凑性与经济互换性公差',
        matchesOptions: ['piston'],
      },
    ],
    knowledgeCards: [
      {
        titleZh: '涡扇 / 涡喷高速转子主轴',
        bulletsZh: [
          '工作转速 10,000–20,000 rpm，dn 值极高',
          '压气机与涡轮气动压差产生数十千牛轴向推力 Fa',
          '主轴承内圈随轴高速旋转，承受旋转径向重载',
        ],
        fitReasonZh: '决定了后续必须围绕“高速防发热 + 承受双向轴向力 + 防内圈打滑”选配轴承与公差',
      },
      {
        titleZh: '涡轴大扭矩输出主轴',
        bulletsZh: [
          '动力涡轮经主减速器驱动直升机旋翼，输出扭矩极大',
          '对轴毂传扭连接的定心精度与多齿均载提出严苛要求',
        ],
        fitReasonZh: '直接关联第 4 步轴毂花键/平键连接的抗疲劳选型',
      },
      {
        titleZh: '活塞式通航曲轴 / 辅轴',
        bulletsZh: [
          '转速 2,400–5,500 rpm，周期性径向冲击载荷为主',
          '热负荷与轴向推力相对温和，注重拆装维护经济性',
        ],
        fitReasonZh: '中低速轻中载工况可选用低成本深沟球轴承、平键与直齿轮组合',
      },
    ],
    defaultDrawingSvg: '/engine-overview.svg',
    optionDrawingSvgMap: {
      turbofan: '/engine-turbofan.svg',
      turbojet: '/engine-turbojet.svg',
      turboshaft: '/engine-turboshaft.svg',
      piston: '/engine-piston.svg',
    },
  },
  {
    stepIndex: 1,
    shortNavTitleZh: '选择轴承类型',
    sceneHeaderTitleZh: '航空滚动轴承三大主要构型、内部解剖与接触角 α 传力对比',
    standardCodeZh: 'GB/T 272-2017 / GB/T 307.1',
    promptQuestionZh: '1. 请选择推荐的主轴支承滚动轴承构型',
    options: [
      { value: 'deep_groove', labelZh: '深沟球轴承 (6200 系列 · 接触角 α=0°)', tagZh: '径向载荷为主' },
      { value: 'angular_contact', labelZh: '角接触球轴承 (7000AC 系列 · 接触角 α=25°)', tagZh: '高速径向+轴向联合' },
      { value: 'tapered_roller', labelZh: '圆锥滚子轴承 (30200 系列 · 线接触锥滚子)', tagZh: '中低速重载抗冲击' },
    ],
    rationales: [
      {
        id: 'r_brg_ac',
        textZh: '点接触摩擦发热小、极限转速高，25° 接触角可同时承受高速径向载荷与大轴向气动推力（背对背 DB 成对安装刚度高）',
        matchesOptions: ['angular_contact'],
      },
      {
        id: 'r_brg_dg',
        textZh: '结构简单、摩擦阻力小且成本低，适用于纯径向载荷为主、轴向力很小的中低速主轴',
        matchesOptions: ['deep_groove'],
      },
      {
        id: 'r_brg_tr',
        textZh: '滚子线接触刚度与极限承载力最大，但挡边滑动发热大、极限转速低，仅适合中低速重载减速器轴',
        matchesOptions: ['tapered_roller'],
      },
    ],
    knowledgeCards: [
      {
        titleZh: '角接触球轴承 (7000AC)',
        bulletsZh: [
          '接触角 α = 15° / 25° / 40°，接触椭圆沿法线传力',
          '同时承受高径向力 Fr 与轴向推力 Fa',
          '点接触生热低，高速性能优异',
        ],
        fitReasonZh: '适合高速重载主轴（涡扇、涡喷、涡轴发动机首选）',
      },
      {
        titleZh: '深沟球轴承 (6200)',
        bulletsZh: [
          '主要承受径向载荷，仅能附带承受小量双向轴向力',
          '大轴向推力下易发生滚道挡边接触椭圆截断与早期剥落',
        ],
        fitReasonZh: '适合中低速轻载（通航活塞发动机辅轴）',
      },
      {
        titleZh: '圆锥滚子轴承 (30200)',
        bulletsZh: [
          '内外圈可分离，线接触径向+轴向承载能力极强',
          '高速离心力下滚子大端与内圈大挡边剧烈滑动生热，严禁用于超高速主轴',
        ],
        fitReasonZh: '适合中低速重载冲击工况，高速航发主轴错选将引发热抱死',
      },
    ],
    defaultDrawingSvg: '/bearing-overview.svg',
    optionDrawingSvgMap: {
      deep_groove: '/deep-groove-bearing.svg',
      angular_contact: '/angular-contact-bearing.svg',
      tapered_roller: '/bearing-tapered.svg',
    },
  },
  {
    stepIndex: 2,
    shortNavTitleZh: '选择轴-轴承配合',
    sceneHeaderTitleZh: '主轴轴颈与轴承内圈公差配合压装应力及径向游隙损耗仿真',
    standardCodeZh: 'GB/T 275-2015 / GB/T 1800.1-2020',
    promptQuestionZh: '1. 请选择轴颈（Ø30 mm）与旋转轴承内圈的配合公差带',
    options: [
      { value: 'k6', labelZh: '过盈配合 Ø30 k6 (+2 ~ +15 μm · 配 P5 级轴承)', tagZh: '旋转内圈防蠕动推荐' },
      { value: 'js6', labelZh: '过渡配合 Ø30 js6 (-6.5 ~ +6.5 μm · 精密定心)', tagZh: '轻中载易拆装' },
      { value: 'g6', labelZh: '间隙配合 Ø30 g6 (-20 ~ -7 μm · 游动间隙)', tagZh: '静止内圈/易打滑蠕动' },
    ],
    rationales: [
      {
        id: 'r_fit_k6',
        textZh: '轴承内圈随主轴高速旋转承受旋转负荷，采用 k6 微过盈配合可锁紧内圈防止周向打滑蠕动（Creep），同时游隙损耗 ΔGr 可控',
        matchesOptions: ['k6'],
      },
      {
        id: 'r_fit_js6',
        textZh: '公差带对称重叠，兼顾良好同轴定心精度与可拆装性，适用于轻载或冲击不大的精密支承',
        matchesOptions: ['js6'],
      },
      {
        id: 'r_fit_g6',
        textZh: '轴公差带位于零线以下形成装配间隙，仅适用于外圈旋转、内圈静止的游动支承；用于旋转内圈将诱发微动磨损',
        matchesOptions: ['g6'],
      },
    ],
    knowledgeCards: [
      {
        titleZh: '过盈配合 (k6 / m6) 与内圈防蠕动',
        bulletsZh: [
          '轴承内孔公差带 Δdmp 位于零线下方（上偏差为 0，下偏差为负！）',
          '旋转负荷套圈必须采用过盈配合，防止内圈在轴颈上蠕动擦伤',
          '有效过盈会使内圈胀大，消耗约 70%–80% 的原始径向游隙 ΔGr',
        ],
        fitReasonZh: '高速重载旋转主轴标准选配（Ø30 k6 配 P5 级轴承有效过盈 +2~+21 μm）',
      },
      {
        titleZh: '过渡配合 (js6) 与间隙配合 (h7 / g6)',
        bulletsZh: [
          'js6 对称跨零线，适合轻载精密定心与频繁拆装场合',
          'g6 / h7 产生松动间隙，在旋转径向力作用下内圈与轴发生微动磨损（Fretting）',
        ],
        fitReasonZh: '轴承座外壳孔（局部静负荷）才选用 H7 微间隙以补偿热膨胀轴向游动',
      },
    ],
    defaultDrawingSvg: '/fit-tolerance-zone.svg',
    optionDrawingSvgMap: {
      k6: '/fit-interference-k6.svg',
      js6: '/fit-transition-js6.svg',
      g6: '/fit-clearance-h7.svg',
    },
  },
  {
    stepIndex: 3,
    shortNavTitleZh: '选择键连接',
    sceneHeaderTitleZh: '主轴-齿轮轮毂传扭连接结构解剖：普通平键 vs 渐开线花键',
    standardCodeZh: 'GB/T 1096-2003 / GB/T 3478.1-2008',
    promptQuestionZh: '1. 请选择主轴与传动齿轮轮毂之间的周向传扭连接形式',
    options: [
      { value: 'flat_key', labelZh: '普通平键连接 (A型圆头平键 · GB/T 1096)', tagZh: '单键侧面挤压传扭' },
      { value: 'involute_spline', labelZh: '渐开线花键连接 (30°压力角 · GB/T 3478)', tagZh: '多齿均载+自动定心' },
    ],
    rationales: [
      {
        id: 'r_key_spline',
        textZh: '多齿同时啮合传扭（承载力为平键 2–3 倍），利用渐开线齿侧楔紧效应实现高速自动定心，显著降低轴颈应力集中与动不平衡',
        matchesOptions: ['involute_spline'],
      },
      {
        id: 'r_key_flat',
        textZh: '结构简单、铣削加工成本低，适用于中低速、中小扭矩且对高速动平衡与同轴度要求一般的场合',
        matchesOptions: ['flat_key'],
      },
    ],
    knowledgeCards: [
      {
        titleZh: '渐开线花键连接 (GB/T 3478)',
        bulletsZh: [
          '齿数多、齿根厚，承载能力达同轴径平键的 2–3 倍',
          '受载时齿侧径向分力使轮毂自动定心，高速动平衡优异',
          '齿槽浅，对空心航空主轴疲劳强度削弱极小',
        ],
        fitReasonZh: '涡扇、涡喷、涡轴高速大功率主轴标准轴毂连接方式',
      },
      {
        titleZh: '普通平键连接 (GB/T 1096)',
        bulletsZh: [
          '依靠单一键两侧面受挤压传扭，键顶留有间隙',
          '单侧受力易引起轮毂微偏心，深键槽造成主轴扭转应力集中',
        ],
        fitReasonZh: '适合通航活塞发动机辅机传动等低成本中低速连接',
      },
    ],
    defaultDrawingSvg: '/connection-overview.svg',
    optionDrawingSvgMap: {
      flat_key: '/key-flat.svg',
      involute_spline: '/key-spline.svg',
    },
  },
  {
    stepIndex: 4,
    shortNavTitleZh: '选择齿轮类型',
    sceneHeaderTitleZh: '主轴动力啮合齿轮副运动学与附加轴向推力 Fa 耦合仿真',
    standardCodeZh: 'GB/T 10095.1-2022 圆柱齿轮精度制',
    promptQuestionZh: '1. 请选择主轴减速/附件传动圆柱齿轮类型',
    options: [
      { value: 'spur_gear', labelZh: '直齿圆柱齿轮 (螺旋角 β=0° · 无附加轴向力)', tagZh: '中低速简便传动' },
      { value: 'helical_gear', labelZh: '斜齿圆柱齿轮 (螺旋角 β=15° · 渐进平稳啮合)', tagZh: '高速高重合度·伴轴向力Fa' },
    ],
    rationales: [
      {
        id: 'r_gear_helical',
        textZh: '齿廓呈螺旋线渐进进入与退出啮合，端面+轴向总重合度 ε > 2，高速冲击噪音极低；产生的附加轴向力 Fa = Ft·tanβ 由角接触轴承可靠平衡',
        matchesOptions: ['helical_gear'],
      },
      {
        id: 'r_gear_spur',
        textZh: '沿齿宽同时进入啮合，无附加轴向推力（Fa = 0），对支承轴承轴向承载要求低，适合中低速传动',
        matchesOptions: ['spur_gear'],
      },
    ],
    knowledgeCards: [
      {
        titleZh: '斜齿圆柱齿轮与轴承轴向力耦合',
        bulletsZh: [
          '渐进啮合传动平稳、承载高，适合航空高速附件机匣与减速器',
          '必产生附加轴向力 Fa = Ft·tanβ，因此支承端严禁单独使用无轴向承载裕度的轴承',
        ],
        fitReasonZh: '与第 2 步角接触球轴承形成“齿轮产力—轴承卸力”系统级机械耦合',
      },
      {
        titleZh: '直齿圆柱齿轮',
        bulletsZh: [
          '不产生附加轴向分力，制造与检验简便',
          '高速下突然啮入啮出激励出较大齿轮啮合振动与噪声',
        ],
        fitReasonZh: '适合低速轻载活塞辅轴（搭配深沟球轴承即可稳定工作）',
      },
    ],
    defaultDrawingSvg: '/gear-overview.svg',
    optionDrawingSvgMap: {
      spur_gear: '/gear-straight.svg',
      helical_gear: '/gear-helical.svg',
    },
  },
  {
    stepIndex: 5,
    shortNavTitleZh: '生成设计结果',
    sceneHeaderTitleZh: '航空主轴支承总成三维动态拼装验证与 GB/T 4458.1 国标装配总图',
    standardCodeZh: 'GB/T 4458.1 / GB/T 275 综合互换性验收',
    promptQuestionZh: '前 5 步设计参数已动态拼装为完整三维主轴总成，请核查三维模型与国标装配图后锁定方案',
    options: [],
    rationales: [],
    knowledgeCards: [
      {
        titleZh: '系统级互换性耦合校核',
        bulletsZh: [
          '工况转速 + 齿轮螺旋角 Fa → 决定轴承接触角构型与精度等级',
          '旋转内圈重载 → 决定轴颈 Ø30 k6 微过盈防打滑，座孔 Ø62 H7 游动补偿热胀',
          '高速大扭矩动平衡 → 决定渐开线花键自动定心连接',
        ],
        fitReasonZh: '三维总成爆炸图与参数化国标工程图实现“几何—公差—力学”一一印证',
      },
    ],
    defaultDrawingSvg: '/bearing-fit.svg',
  },
];

export const TASK2_DIAGNOSIS_STEPS: readonly CurriculumStepSpec[] = [
  {
    stepIndex: 0,
    shortNavTitleZh: '选择故障类型',
    sceneHeaderTitleZh: '服役 3200 小时航发返修主轴承三维宏观失效形貌勘验',
    standardCodeZh: 'ISO 15243:2017 滚动轴承损伤和失效分类',
    promptQuestionZh: '1. 观察左侧三维返修轴承滚道与内孔形貌，判定主导失效类型',
    options: [
      { value: 'pitting', labelZh: '滚道接触疲劳点蚀 / 亚表层剥落坑 (Spalling)', tagZh: '周期性冲击异响主因' },
      { value: 'wear', labelZh: '内孔/滚道滑动微动磨损与尺寸超差 (Wear)', tagZh: '配合过松或异物侵入' },
      { value: 'misalignment', labelZh: '轴承座装配偏斜与三爪过紧棱圆变形', tagZh: '周向偏磨与几何失真' },
    ],
    rationales: [
      {
        id: 'r_f_pit',
        textZh: '高周交变赫兹接触剪应力诱发次表面疲劳裂纹扩展，金属成片脱落形成边缘陡峭的局部凹坑，运转时激发剧烈冲击振动',
        matchesOptions: ['pitting'],
      },
      {
        id: 'r_f_wear',
        textZh: '轴颈配合间隙过大导致旋转内圈打滑蠕动或硬质颗粒刮擦，表面失去镜面光泽并伴随直径尺寸均匀超差',
        matchesOptions: ['wear'],
      },
      {
        id: 'r_f_mis',
        textZh: '机匣同轴度超差或卡盘三爪夹紧力过大，引起套圈滚道呈现二阶椭圆或三阶棱圆周期性变形',
        matchesOptions: ['misalignment'],
      },
    ],
    knowledgeCards: [
      {
        titleZh: '接触疲劳点蚀剥落 (ISO 15243)',
        bulletsZh: [
          '滚道表面出现局部陡峭凹坑，深度达数十微米',
          '滚动体每滚过凹坑一次即触发一次高频加速度冲击脉冲',
        ],
        fitReasonZh: '与返厂 CFM56 主轴承“周期性异响与振动超标”现象高度吻合',
      },
      {
        titleZh: '磨粒磨损与微动蠕动磨损',
        bulletsZh: [
          '配合面发暗、出现周向犁沟或红褐色微动氧化粉末',
          '导致径向工作游隙异常增大，旋转定心精度丧失',
        ],
        fitReasonZh: '常见于阶段一误选 g6/h7 松动配合的旋转内圈',
      },
      {
        titleZh: '装配偏斜与弹性装夹变形',
        bulletsZh: [
          '不对中导致滚道斜向偏磨轨迹；薄壁套圈三爪过紧引发三棱圆变形',
        ],
        fitReasonZh: '需依靠极坐标傅里叶谐波（C1 偏心、C2 椭圆、C3 三棱圆）加以剥离',
      },
    ],
    defaultDrawingSvg: '/fault-overview.svg',
    optionDrawingSvgMap: {
      pitting: '/diagnosis-pitting.svg',
      wear: '/diagnosis-wear.svg',
      misalignment: '/measure-roundness.svg',
    },
  },
  {
    stepIndex: 1,
    shortNavTitleZh: '选择测量指标',
    sceneHeaderTitleZh: '轴承关键几何量与表面微观轮廓检测指标靶向定位',
    standardCodeZh: 'GB/T 307.3 / GB/T 10610-2009 / GB/T 24632',
    promptQuestionZh: '1. 针对上述失效假设，优先设定核心三维几何/表面检测指标',
    options: [
      { value: 'dimension', labelZh: '尺寸精度测量（内孔/轴颈两点直径偏差 Δdmp）', tagZh: '磨损与配合尺寸定量' },
      { value: 'roundness', labelZh: '几何公差测量（360° 极坐标圆度 RONt 与径向跳动 TIR）', tagZh: '剥落脉冲与棱圆谐波分离' },
      { value: 'roughness', labelZh: '表面质量测量（滚道轮廓算术平均偏差 Ra / Rz）', tagZh: '表面点蚀与润滑膜劣化评定' },
      { value: 'morphology', labelZh: '失效形貌测量（局部剥落凹坑跨距与深度极值）', tagZh: '损伤严重度分级' },
    ],
    rationales: [
      {
        id: 'r_m_round',
        textZh: '360° 整周径向轮廓采样可同时捕获局部剥落坑的尖锐负向跌落脉冲，以及 C1/C2/C3 几何谐波失真',
        matchesOptions: ['roundness', 'morphology'],
      },
      {
        id: 'r_m_rough',
        textZh: '测量滚道表面粗糙度 Ra/Rz（对比标准 Ra ≤ 0.8 μm），定量评估表面疲劳麻点与弹流润滑油膜破坏程度',
        matchesOptions: ['roughness'],
      },
      {
        id: 'r_m_dim',
        textZh: '多截面正交两点直径与通止极限检验，判定配合内孔或轴颈是否因均匀磨损超出 GB/T 1800.1 极限尺寸',
        matchesOptions: ['dimension'],
      },
    ],
    knowledgeCards: [
      {
        titleZh: '尺寸测量 (Δdmp / 极限尺寸)',
        bulletsZh: [
          '检测轴颈外径、轴承座孔与内圈孔径',
          '采用千分尺或光滑极限塞规（泰勒原则：通端过、止端不过）',
        ],
        fitReasonZh: '磨损故障与进厂零件合格性收货的首要判据',
      },
      {
        titleZh: '圆度与跳动测量 (RONt / TIR)',
        bulletsZh: [
          '最小二乘圆去除一阶装夹偏心 C1 后提取真实形状误差 RONt',
          '局部剥落坑在极坐标图上表现为孤立尖锐负向脉冲',
        ],
        fitReasonZh: '区分“局部剥落坑”与“三爪夹扁三棱圆”的核心几何判据',
      },
      {
        titleZh: '表面粗糙度测量 (Ra / Rz)',
        bulletsZh: [
          '按 GB/T 10610 依据预期 Ra 选定截止波长取样长度 λc（0.8 或 2.5 mm）',
        ],
        fitReasonZh: '微观点蚀与磨粒划伤最敏感的表面完整性指标',
      },
    ],
    defaultDrawingSvg: '/indicator-overview.svg',
    optionDrawingSvgMap: {
      dimension: '/indicator-size.svg',
      roundness: '/indicator-geometry.svg',
      roughness: '/indicator-roughness.svg',
      morphology: '/indicator-morphology.svg',
    },
  },
  {
    stepIndex: 2,
    shortNavTitleZh: '选择测量工具',
    sceneHeaderTitleZh: '精密计量器具三维结构检视与 GB/T 3177 测量不确定度选型',
    standardCodeZh: 'GB/T 3177-2009 光滑工件尺寸的检验',
    promptQuestionZh: '1. 根据被测指标与 IT5/IT6 精密公差要求，选择主检计量器具',
    options: [
      { value: 'dial_indicator_001', labelZh: '机械式百分表 + 三爪精密回转分度台 (分度值 0.01 mm)', tagZh: '圆度RONt与跳动扫查' },
      { value: 'outside_micrometer_001', labelZh: '0.01 mm 外径千分尺 + 25 mm 标准校对量杆 (MPE ±4 μm)', tagZh: 'IT6精密轴颈尺寸测量' },
      { value: 'roughness_profilometer', labelZh: '金刚石触针式表面粗糙度轮廓仪 (分辨力 0.01 μm)', tagZh: 'Ra/Rz微观轮廓滤波评定' },
      { value: 'limit_gauge', labelZh: 'GB/T 1957 光滑极限塞规 / 卡规 (通端 T + 止端 Z)', tagZh: '车间大批量泰勒原则验收' },
      { value: 'vernier_caliper_002', labelZh: '0.02 mm 游标卡尺 (MPE ±20 μm · 自由试错对比项)', tagZh: '分辨力不足以检IT6' },
    ],
    rationales: [
      {
        id: 'r_t_match',
        textZh: '遵循 GB/T 3177 三分之一原则：所选量具最大允许误差（MPE）不超过被测公差带 T 的 1/3，且测量原理契合被测几何特征',
        matchesOptions: [
          'dial_indicator_001',
          'outside_micrometer_001',
          'roughness_profilometer',
          'limit_gauge',
        ],
      },
      {
        id: 'r_t_caliper',
        textZh: '0.02 mm 游标卡尺量程大（0–150 mm）操作快捷，但用于 IT6（13 μm）公差测量时不确定度超标，仅作粗测对照',
        matchesOptions: ['vernier_caliper_002'],
      },
    ],
    knowledgeCards: [
      {
        titleZh: 'GB/T 3177 计量器具选用原则',
        bulletsZh: [
          '量具测量不确定度 u1 应控制在工件公差 T 的 1/10 ~ 1/3 以内',
          'Ø30 k6 公差仅 13 μm：0.01 mm 千分尺（MPE 4 μm）合格，0.02 mm 游标卡尺（MPE 20 μm > T）严禁用于终检',
        ],
        fitReasonZh: '自由试错模式下若坚持使用游标卡尺测 IT6，系统将真实暴露误判风险',
      },
      {
        titleZh: '比较测量与轮廓滤波',
        bulletsZh: [
          '百分表配合精密回转基准可连续提取 360° 径向轮廓信号',
          '触针粗糙度仪通过高斯高通滤波器剥离形状波纹度，提取真实粗糙度 Ra',
        ],
        fitReasonZh: '与第 4 步花岗岩三维实验台实操一一对应',
      },
    ],
    defaultDrawingSvg: '/tools-overview.svg',
    optionDrawingSvgMap: {
      outside_micrometer_001: '/micrometer.svg',
      dial_indicator_001: '/dial-indicator.svg',
      roughness_profilometer: '/roughness-meter.svg',
      limit_gauge: '/measure-size.svg',
      vernier_caliper_002: '/measure-size.svg',
    },
  },
  {
    stepIndex: 3,
    shortNavTitleZh: '模拟测量过程',
    sceneHeaderTitleZh: '00 级花岗岩三维精密计量实验台 · 多工单实操与极坐标圆度采样',
    standardCodeZh: 'JJG 21 / JJG 34 / GB/T 10610 计量检定与测量规程',
    promptQuestionZh: '请在三维实验台上完成擦拭清洁、零位校准、360° 旋转扫查或尺寸/粗糙度读数并提交判研',
    options: [],
    rationales: [],
    knowledgeCards: [
      {
        titleZh: '精密测量标准操作规程 (SOP)',
        bulletsZh: [
          '1. 擦拭被测基准面与量具测砧，消除油污微粒垫高误差',
          '2. 使用 25 mm 标准校对杆或平板完成零位校准，消除系统零偏',
          '3. 保持测量轴线垂直（防余弦误差）、内孔径向摆动找极值（防弦长误差）',
        ],
        fitReasonZh: '任何跳步操作均不会报错卡死，但物理引擎会真实注入对应微米级系统误差',
      },
    ],
    defaultDrawingSvg: '/measure-roundness.svg',
  },
  {
    stepIndex: 4,
    shortNavTitleZh: '故障诊断结论',
    sceneHeaderTitleZh: '轴承故障模拟试验台 · 振动特征频率 (BPFO/BPFI/BSF/FTF) 运行互证',
    standardCodeZh: 'ISO 10816 / GB/T 29531 滚动轴承振动测量与诊断方法',
    promptQuestionZh: '调节试验台主轴转速验证冲击特征频率，确认失效根因与修复轴颈公差方案并生成总报告',
    options: [],
    rationales: [],
    knowledgeCards: [
      {
        titleZh: '几何形貌 + 振动特征频率双互证',
        bulletsZh: [
          '四个理论特征频率：保持架 FTF、外圈 BPFO、内圈 BPFI、滚动体 2×BSF',
          '6205 试验轴承（Z=9 球，900 rpm → 转频 fr=15.0 Hz）：FTF=6.0 Hz，BPFO=53.8 Hz，BPFI=81.2 Hz，2×BSF=70.7 Hz',
          '几何测量发现的局部剥落凹坑与加速度传感器周期性红色冲击脉冲严密闭环',
        ],
        fitReasonZh: '实现《互换性与测量技术》静态几何公差检测与航空装备动态服役监测的跨学科贯通',
      },
    ],
    defaultDrawingSvg: '/diagnosis-overview.svg',
  },
];

export interface BearingFaultFrequencyResult {
  readonly rpm: number;
  readonly shaftFreqHz: number;
  readonly ftfHz: number;
  readonly bpfoHz: number;
  readonly bpfiHz: number;
  readonly twoBsfHz: number;
  readonly activeFaultChannel: 'BPFI' | 'BPFO' | 'FTF' | '2xBSF';
  readonly activeFaultFreqHz: number;
}

/**
 * Compute exact rolling-element bearing kinematic fault characteristic frequencies
 * for the 6205 teaching test-rig bearing (Z = 9 balls, ball diameter db = 7.938 mm,
 * pitch diameter Dm = 39.04 mm, contact angle alpha = 0 deg):
 * At 900 rpm (fr = 15.0 Hz):
 * - FTF   = 0.3983 * 15 = 6.0 Hz
 * - BPFO  = 3.5848 * 15 = 53.8 Hz
 * - BPFI  = 5.4152 * 15 = 81.2 Hz
 * - 2*BSF = 4.7131 * 15 = 70.7 Hz
 */
export function computeBearingFaultFrequencies(
  rpm: number,
  faultKind: Task2FaultKind = 'pitting',
  defectRace: 'outer' | 'inner' = 'outer',
): BearingFaultFrequencyResult {
  const safeRpm = Math.max(60, Math.min(3600, rpm));
  const fr = safeRpm / 60;
  const Z = 9;
  const db = 7.938;
  const Dm = 39.04;
  const ratio = db / Dm; // ~0.20333

  const ftf = 0.5 * fr * (1 - ratio);
  const bpfo = 0.5 * Z * fr * (1 - ratio);
  const bpfi = 0.5 * Z * fr * (1 + ratio);
  const twoBsf = (Dm / db) * fr * (1 - ratio * ratio);

  const activeFaultChannel: BearingFaultFrequencyResult['activeFaultChannel'] =
    faultKind === 'misalignment'
      ? 'FTF'
      : defectRace === 'outer'
        ? 'BPFO'
        : 'BPFI';

  const activeFaultFreqHz =
    activeFaultChannel === 'BPFO'
      ? bpfo
      : activeFaultChannel === 'BPFI'
        ? bpfi
        : ftf;

  return {
    rpm: Math.round(safeRpm),
    shaftFreqHz: Number(fr.toFixed(1)),
    ftfHz: Number(ftf.toFixed(1)),
    bpfoHz: Number(bpfo.toFixed(1)),
    bpfiHz: Number(bpfi.toFixed(1)),
    twoBsfHz: Number(twoBsf.toFixed(1)),
    activeFaultChannel,
    activeFaultFreqHz: Number(activeFaultFreqHz.toFixed(1)),
  };
}

/**
 * Helper to derive `Stage1DesignSelection` cleanly from Task 1's 5 step selections.
 */
export function buildStage1SelectionFromSteps(params: {
  readonly engineKind: EngineSpindleKind;
  readonly bearingKind: BearingStructureKind;
  readonly bearingClass: BearingAccuracyClass;
  readonly shaftToleranceSymbol: string;
  readonly housingToleranceSymbol: string;
  readonly keyKind: TorqueKeyKind;
  readonly gearKind: TransmissionGearKind;
  readonly rationaleSummary: string;
}): Stage1DesignSelection {
  return {
    engineKind: params.engineKind,
    bearingKind: params.bearingKind,
    bearingClass: params.bearingClass,
    nominalShaftMm: 30,
    shaftToleranceSymbol: params.shaftToleranceSymbol,
    housingToleranceSymbol: params.housingToleranceSymbol,
    keyKind: params.keyKind,
    gearKind: params.gearKind,
    rationaleNote: params.rationaleSummary,
  };
}

export function mapTask2ToolChoiceToInstrument(choice: string): InstrumentKind {
  if (
    choice === 'outside_micrometer_001' ||
    choice === 'dial_indicator_001' ||
    choice === 'roughness_profilometer' ||
    choice === 'limit_gauge' ||
    choice === 'vernier_caliper_002'
  ) {
    return choice;
  }
  return 'dial_indicator_001';
}
