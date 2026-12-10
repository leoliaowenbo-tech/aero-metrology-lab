/**
 * 审计脚本 A-1：GB/T 1800.1-2009 IT 表 / 基本偏差表 / 孔基本偏差换算规则 / 轴承 Δdmp
 * 运行： ./node_modules/.bin/vitest run audit/scripts/gb1800.audit.test.ts
 * 只读 src/，不修改任何源码。
 */
import { describe, it, expect } from 'vitest';
import {
  calculateToleranceBand,
  getStandardToleranceUm,
  getBearingBoreTolerance,
  checkInstrumentCapability,
} from '../../src/core/metrology/gbTolerance';

const log: string[] = [];
const L = (s: string) => log.push(s);

// ---- 标准值（见报告附录：来源与可信度标注） ----
// IT5..IT11, 13 段：>0-3,>3-6,>6-10,>10-18,>18-30,>30-50,>50-80,>80-120,>120-180,>180-250,>250-315,>315-400,>400-500
const IT_STD: Record<number, number[]> = {
  5: [4, 5, 6, 8, 9, 11, 13, 15, 18, 20, 23, 25, 27],
  6: [6, 8, 9, 11, 13, 16, 19, 22, 25, 29, 32, 36, 40],
  7: [10, 12, 15, 18, 21, 25, 30, 35, 40, 46, 52, 57, 63],
  8: [14, 18, 22, 27, 33, 39, 46, 54, 63, 72, 81, 89, 97],
  9: [25, 30, 36, 43, 52, 62, 74, 87, 100, 115, 130, 140, 155],
  10: [40, 48, 58, 70, 84, 100, 120, 140, 160, 185, 210, 230, 250],
  11: [60, 75, 90, 110, 130, 160, 190, 220, 250, 290, 320, 360, 400],
};
const IT_REP = [2, 5, 8, 15, 25, 40, 65, 100, 150, 220, 280, 360, 450];

describe('A-1.1 IT_TABLE_UM 逐格核对', () => {
  it('dump & diff', () => {
    let mismatches = 0;
    for (const g of Object.keys(IT_STD).map(Number)) {
      for (let i = 0; i < IT_REP.length; i++) {
        const got = getStandardToleranceUm(g, IT_REP[i]);
        const exp = IT_STD[g][i];
        if (got !== exp) {
          mismatches++;
          L(`IT${g} @${IT_REP[i]}mm: code=${got} std=${exp}`);
        }
      }
    }
    L(`IT 表 7 级×13 段 = 91 格，不符格数 = ${mismatches}`);
    expect(mismatches).toBe(0);
  });

  it('等级>11 或 <5 直接 throw（课程需 IT12~IT18 粗加工/IT3~IT4 精密）', () => {
    expect(() => getStandardToleranceUm(12, 30)).toThrow();
    expect(() => getStandardToleranceUm(4, 30)).toThrow();
    L('IT12/IT4 不可用 → 粗加工 h11/h12、精密 g5/IT6 以上外的等级无法教学');
  });

  it('尺寸分段边界 (30/50/80) 归属', () => {
    L(`IT7@30=${getStandardToleranceUm(7, 30)} (应 21)  @30.001=${getStandardToleranceUm(7, 30.001)} (应 25, 因 >30 落 (30,50])`);
    // 注意：GB/T 1800.1 的分段是 "大于 30 至 50"，30 本身归 (18,30]
    expect(getStandardToleranceUm(7, 30)).toBe(21);
    expect(getStandardToleranceUm(7, 30.001)).toBe(25);
  });
});

describe('A-1.2 基本偏差 & 孔换算规则（真实标准值对照）', () => {
  it('50mm 处各代号', () => {
    const cases: [string, number, number, number][] = [
      // symbol, nominal, 期望 es/ES, 期望 ei/EI
      ['H7', 50, 25, 0],
      ['k6', 50, 18, 2],
      ['K7', 50, 7, -18], // GB/T 1800.1: K7 → ES=+7, EI=-18 (Δ=IT7-IT6=9)
      ['N7', 50, -8, -33], // ES=-ei+Δ = -17+(25-16)= -8
      ['P7', 50, -17, -42], // P 的 Δ=0 for IT7 → ES=-ei=-17
      ['JS7', 50, 13, -12], // IT7=25 → ±12.5 → 奇数 IT 的 JS 需取 ±12 或 ±13，标准表给 ±12.5 需查证
      ['g6', 50, -9, -25],
      ['f7', 50, -25, -50],
    ];
    for (const [sym, n, es, ei] of cases) {
      const r = calculateToleranceBand(sym, n);
      const ok = r.upperUm === es && r.lowerUm === ei;
      L(`${sym}@${n}: code=(ES=${r.upperUm}, EI=${r.lowerUm}) std期望=(ES=${es}, EI=${ei}) ${ok ? 'OK' : '❌不符'} Δ=${r.upperUm - es},${r.lowerUm - ei}`);
    }
    // 断言失败用 expect 记录
    const r = calculateToleranceBand('K7', 50);
    L(`>>> K7@50 code ES=${r.upperUm} EI=${r.lowerUm}；标准 ES=+7 EI=-18`);
    expect([r.upperUm, r.lowerUm]).toEqual([7, -18]);
  });

  it('K/M/N 的 Δ 只在 IT≤8 生效（代码写成 grade<=8 && grade>5）', () => {
    for (const sym of ['K6', 'K7', 'K8', 'M8', 'N8']) {
      const r = calculateToleranceBand(sym, 50);
      L(`${sym}@50 code ES=${r.upperUm} EI=${r.lowerUm}`);
    }
    L('>>> 关键：K7 的 Δ 依 GB/T 1800.1 应作用于 IT7（Δ=IT7−IT6=9），代码注释称 ≤IT8 已实现，需核对 K8/M8/N8');
  });

  it('P~ZC 的 Δ 只在 IT≤7（且 IT>5）', () => {
    for (const sym of ['P6', 'P7', 'P8']) {
      const r = calculateToleranceBand(sym, 50);
      L(`${sym}@50 code ES=${r.upperUm} EI=${r.lowerUm}`);
    }
    L('标准：P6@50 → ES=-17-? 需查表；P7@50 → ES=-17 EI=-42；P8@50 → ES=-17 EI=-56');
    const p7 = calculateToleranceBand('P7', 50);
    expect([p7.upperUm, p7.lowerUm]).toEqual([-17, -42]);
  });

  it('js 奇数公差带的 ± 处理', () => {
    for (const sym of ['js6', 'js7', 'js8', 'JS7']) {
      const r = calculateToleranceBand(sym, 50);
      L(`${sym}@50 ES=${r.upperUm} EI=${r.lowerUm} (IT=${r.toleranceUm})`);
    }
    L('>>> 标准规定 js 奇数 IT 时 ±IT/2 为半整数，实际表格按 ±(IT-1)/2 与 ±(IT+1)/2 也常见，需查表确认；代码 Math.floor(IT/2) 使带不对称且公差仍=IT，可接受但需注明');
  });

  it('孔 J 系列（代码按轴 j 直接镜像 → 错误）', () => {
    const r = calculateToleranceBand('J7', 50);
    L(`J7@50 code ES=${r.upperUm} EI=${r.lowerUm}；标准 J7@50 → ES=+14 EI=-11 (需查证)`);
  });

  it('不存在 / 超范围基本偏差代号', () => {
    // GB/T 1800.1 中标准化的轴基本偏差为 a..zc（含 cd/ef/fg/za/zb/zc 等），孔为 A..ZC
    const codes = ['cd7', 'ef7', 't7', 'u7', 'v7', 'x7', 'y7', 'z7', 'za7', 'zb7', 'zc7'];
    for (const c of codes) {
      let res: string;
      try {
        const r = calculateToleranceBand(c, 50);
        res = `ES=${r.upperUm} EI=${r.lowerUm}`;
      } catch (e) {
        res = `THROW: ${(e as Error).message}`;
      }
      L(`${c}@50 → ${res}`);
    }
    L('>>> 课程要求 A..ZC 完整体系，代码仅 a..s 且无 t~zc / cd / ef / fg');
  });

  it('符号解析大小写（"h" 与 "H" 的 kind 判定）', () => {
    const lower = calculateToleranceBand('h7', 50);
    const upper = calculateToleranceBand('H7', 50);
    L(`h7@50 kind=${lower.kind} ES=${lower.upperUm} EI=${lower.lowerUm}`);
    L(`H7@50 kind=${upper.kind} ES=${upper.upperUm} EI=${upper.lowerUm}`);
    expect(lower.kind).toBe('shaft');
    expect(upper.kind).toBe('hole');
    // 但 kind 判定用的是 code[0] 的 ASCII 范围，混写如 "h7"/"H7" ok；"Js7" 呢？
    const mixed = calculateToleranceBand('Js7', 50);
    L(`Js7@50 kind=${mixed.kind} ES=${mixed.upperUm} EI=${mixed.lowerUm} （'J' 大写 → hole，正确）`);
  });

  it('Dump 全表（供人工比对附件）', () => {
    for (const sym of ['H7', 'h6', 'k6', 'K7', 'N7', 'P7', 'js7', 'g6', 'f7', 'm6', 'n6', 'r6', 's6', 'e8', 'd9']) {
      const parts: string[] = [];
      for (const n of [10, 20, 30, 40, 50, 80, 100, 150, 200, 300]) {
        try {
          const r = calculateToleranceBand(sym, n);
          parts.push(`${n}:${r.upperUm}/${r.lowerUm}`);
        } catch {
          parts.push(`${n}:ERR`);
        }
      }
      L(`${sym.padEnd(5)} ${parts.join('  ')}`);
    }
  });
});

describe('A-1.3 checkInstrumentCapability 学理', () => {
  it('把分度值/MPE 当分子，阈值 0.5/0.33', () => {
    const table = [
      [0.02, 30], // 0.02mm 卡尺 vs Ø30 IT7(30μm)
      [0.02, 52], // Ø28 h9
      [0.01, 13], // 千分尺 vs Ø30 k6
      [0.01, 25], // Ø40 H7
      [0.004, 13],
      [0.001, 13],
      [0.01, 25],
    ] as const;
    for (const [lc, t] of table) {
      const c = checkInstrumentCapability(lc, t);
      L(`instr=${lc}mm T=${t}μm ratio=${c.ratio} compatible=${c.compatible}`);
    }
  });

  it('GB/T 3177 判定规则应为 A=U_1/MPEV ≤ 1/3，其中 U_1 为测量不确定度而非分度值', () => {
    // 以 0-25mm 千分尺 (MPE 4μm) 检 Ø40H7 (T=25μm)：
    // U ≈ MPE 视为 0.004mm=4μm，A=4/25=0.16 → 合格
    // 但若用分度值 0.01mm → A=0.01/0.025=0.40 → 代码判“不可用/临界”，与规程结论相反
    const byMpe = checkInstrumentCapability(0.004, 25);
    const byLc = checkInstrumentCapability(0.01, 25);
    L(`Ø40H7(T=25μm): 按 MPE0.004 → ratio=${byMpe.ratio} compatible=${byMpe.compatible}；按分度值0.01 → ratio=${byLc.ratio} compatible=${byLc.compatible}`);
  });
});

describe('A-1.4 轴承 Δdmp (GB/T 307.1 / ISO 492)', () => {
  it('dump Δdmp 全表', () => {
    for (const cls of ['P0', 'P6', 'P5'] as const) {
      const row: string[] = [];
      for (const n of [2.5, 6, 10, 15, 20, 30, 40, 50, 60, 80, 100, 120]) {
        try {
          const r = getBearingBoreTolerance(n, cls);
          row.push(`${n}:${r.upperUm}/${r.lowerUm}`);
        } catch (e) {
          row.push(`${n}:THROW`);
        }
      }
      L(`Δdmp ${cls}: ${row.join('  ')}`);
    }
  });

  it('尺寸段边界：标准应从 2.5mm 起，且 (2.5,10] / (10,18] / (18,30] ...', () => {
    // 标准 ISO 492 尺寸段：>2.5-10, >10-18, >18-30, >30-50, >50-80, >80-120, >120-150, >150-180, >180-250
    const at2 = getBearingBoreTolerance(2, 'P0'); // 标准无 2mm 以内段？ISO 492 分界从 2.5 开始，2mm 属 (2.5] 之前另段
    L(`Δdmp@2mm P0 → ${at2.upperUm}/${at2.lowerUm}（代码把 <=10 全部归为 -8）`);
    const at11 = getBearingBoreTolerance(11, 'P0');
    L(`Δdmp@11mm P0 → ${at11.upperUm}/${at11.lowerUm}（标准 (10,18] → -8）`);
    expect(() => getBearingBoreTolerance(150, 'P0')).toThrow();
    L(`Δdmp@150mm → THROW（标准 >120-150 段应存在，需查证数值）`);
  });

  it('accuracyClass 传 undefined/非法值的行为', () => {
    const r = getBearingBoreTolerance(50, 'P0');
    L(`@50 P0 → ${r.upperUm}/${r.lowerUm}；标准 ISO 492 普通级 (30,50] Δdmp 上偏差 0、下偏差 −12（需查证）`);
    // 代码 grade 字段伪造：P0 记成 6、P5 记成 5，与轴承精度等级编号无关
    L(`P0 返回 grade=${r.grade}（伪造），P6 → ${getBearingBoreTolerance(50, 'P6').grade}，P5 → ${getBearingBoreTolerance(50, 'P5').grade}`);
  });
});

describe('A-1.5 其它', () => {
  it('nominal=500 边界 & >500 throw', () => {
    L(`IT7@500 = ${getStandardToleranceUm(7, 500)}`);
    expect(() => getStandardToleranceUm(7, 500.1)).toThrow();
  });

  it('maxMm/minMm 四舍五入到 1e-6 (未按 GB/T 8170 修约 + 未按 IT 等级定有效位)', () => {
    const r = calculateToleranceBand('H7', 40);
    L(`H7@40 maxMm=${r.maxMm} minMm=${r.minMm}（toFixed(6) → 6 位小数，实际应为 40.025 / 40.000）`);
  });

  it('写日志', () => {
    console.log('\n===== GB/T 1800 审计日志 =====\n' + log.join('\n'));
    expect(log.length).toBeGreaterThan(0);
  });
});
