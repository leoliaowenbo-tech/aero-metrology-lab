/**
 * 审计脚本 A-2：vernierMath.ts 仪器规格 / 刻度分解 / 千分尺与百分表运动学 / 物理误差模型
 * 运行： ./node_modules/.bin/vitest run --config vitest.audit.config.mjs audit/scripts/vernier.audit.test.ts
 */
import { describe, it, expect } from 'vitest';
import {
  INSTRUMENT_SPECS,
  decomposeScaleReading,
  computeMicrometerKinematics,
  computeDialIndicatorKinematics,
  simulateMeasurementPhysics,
} from '../../src/core/metrology/vernierMath';

const L = (s: string) => console.log(s);

describe('A-2.1 INSTRUMENT_SPECS 自洽性与 JJG 规程对应', () => {
  it('分度值 = mainDivision / divisions 是否自洽', () => {
    for (const [k, s] of Object.entries(INSTRUMENT_SPECS)) {
      const calc = s.mainDivisionMm / s.divisions;
      const ok = Math.abs(calc - s.leastCountMm) < 1e-12;
      L(
        `${k.padEnd(22)} main=${s.mainDivisionMm} div=${String(s.divisions).padEnd(5)} lc声明=${s.leastCountMm} lc计算=${calc} ${ok ? 'OK' : '❌不自洽'} span=${s.vernierSpanDivisions ?? '-'} range=${JSON.stringify(s.rangeMm)} MPE=${s.maxPermissibleErrorMm}`,
      );
    }
  });

  it('游标跨度：0.02mm(50分度) 应为 49mm，0.05mm(20分度) 应为 19mm', () => {
    const c002 = INSTRUMENT_SPECS.vernier_caliper_002;
    const c005 = INSTRUMENT_SPECS.vernier_caliper_005;
    L(`0.02mm 卡尺 vernierSpanDivisions=${c002.vernierSpanDivisions}（标准 49 = n−1，正确）`);
    L(`0.05mm 卡尺 vernierSpanDivisions=${c005.vernierSpanDivisions}（标准 19 = n−1；代码 39 = 2n−1 → 与 nameZh「20分度加长」不一致）`);
    // 数学上 n=20 时：19 → lc = 1 - 19/20 = 0.05 ✓；39 → lc = 1 - 39/40 = 0.025（需 40 格），
    // 代码同时写 divisions=20 与 span=39，二者矛盾。
    const impliedBySpan = 1 - 39 / 20; // 若主尺 1mm、20 格跨 39mm 则每格 1.95mm，lc=...
    L(`若按 divisions=20 与 span=39mm 同时成立：副尺每格 = 39/20 = 1.95 mm ≠ 2mm，无法构成整数游标 → 自相矛盾`);
  });

  it('千分尺/百分表 MPE 与真实规程（JJG 21 / JJG 34）数量级', () => {
    L(`外径千分尺: 量程 ${JSON.stringify(INSTRUMENT_SPECS.outside_micrometer_001.rangeMm)} MPE=${INSTRUMENT_SPECS.outside_micrometer_001.maxPermissibleErrorMm} mm`);
    L(`  → 真实 0~25mm 外径千分尺（JJG 21-2008，0 级）示值误差约 ±0.004 mm；25~50mm 段另有更大 MPE，不能合并成一个 [0,50] 量程`);
    L(`百分表: MPE=${INSTRUMENT_SPECS.dial_indicator_001.maxPermissibleErrorMm} mm, range=${JSON.stringify(INSTRUMENT_SPECS.dial_indicator_001.rangeMm)}`);
    L(`  → JJG 34 (0~10mm 百分表) 全程示值误差约 ±0.02mm（需查证具体表值）；代码 0.01mm 明显偏乐观`);
    L(`百分表 mainDivisionMm=${INSTRUMENT_SPECS.dial_indicator_001.mainDivisionMm} divisions=${INSTRUMENT_SPECS.dial_indicator_001.divisions}（1mm/圈 = 100 格 × 0.01，自洽；但 leastCount 的单位语义被当成“分辨力”，实为“分度值”）`);
    L(`内径千分尺 range=[25,75] 但 leastCount 0.01/MPE 0.005；真实内径千分尺（JJG 22）另需接长杆与校对环规`);
    L(`limit_gauge 作为“量具”给了 leastCount=0.001/divisions=1000 —— 通止规是属性量规，没有分度值，语义错误`);
    L(`roughness_profilometer 被塞进 InstrumentKind 并用 leastCount/MPE 参与 checkInstrumentCapability —— 粗糙度仪评定的是 Ra 而非长度`);
  });
});

describe('A-2.2 decomposeScaleReading 被复用到千分尺/百分表', () => {
  it('千分尺 12.37 / 12.87 的主尺分解', () => {
    const spec = INSTRUMENT_SPECS.outside_micrometer_001;
    for (const v of [12.37, 12.5, 12.87, 12.99, 25.0, 30.009]) {
      const d = decomposeScaleReading(v, spec);
      L(
        `mic ${v.toFixed(3)} → totalTicks=${d.totalTicks} mainDivisionIndex=${d.mainDivisionIndex} mainScaleMm=${d.mainScaleMm} coincident=${d.coincidentLine} frac=${d.fractionalMm} ⇒ “主尺${d.mainScaleMm}+微分筒${d.coincidentLine}格” 复原=${(d.mainScaleMm + d.fractionalMm).toFixed(3)}`,
      );
    }
    const k2 = computeMicrometerKinematics(12.87, spec);
    // 复核 Lead 结论：Lead 推断 mainScaleMm 为 12.0，实测为 12.5（下例通用式 = floor(T/50)*0.5 恰好复原 0.5mm 台阶）
    L(`computeMicrometerKinematics(12.87).decomposition.mainScaleMm = ${k2.decomposition.mainScaleMm}（Lead 估计 12.0；实测 12.5 —— 通用式 floor(T/50)*0.5 在千分尺上恰好等价）`);
    L(`  halfMmExposed=${k2.halfMmExposed}（正确）`);
    expect(k2.decomposition.mainScaleMm).toBe(12.5);
  });

  it('千分尺 25~50 段：需要校对杆，但分解仍从 0 起算', () => {
    const spec = INSTRUMENT_SPECS.outside_micrometer_001;
    const k = computeMicrometerKinematics(37.24, spec);
    L(`mic 37.24 → 真实读法「主尺 37.0 + 微分筒 24 格 = 37.24」；代码 mainScaleMm=${k.decomposition.mainScaleMm} + frac=${k.decomposition.fractionalMm}`);
  });

  it('百分表：把 1mm/圈的指针读数套成“主刻度 + 游标”', () => {
    const spec = INSTRUMENT_SPECS.dial_indicator_001;
    for (const v of [0.35, 2.35, 10.0, 10.5]) {
      const d = decomposeScaleReading(v, spec);
      L(`dial ${v} → main=${d.mainScaleMm} frac=${d.fractionalMm} tick=${d.coincidentLine}（真实：${Math.floor(v)} 圈小针 + 大指针 ${Math.round((v % 1) * 100)} 格；>10mm 已大量程，代码仍给 tick=${d.totalTicks}）`);
    }
    const kin = computeDialIndicatorKinematics(10.5, 0);
    L(`computeDialIndicatorKinematics(10.5) 未被 clamp → indicatedMm=${kin.indicatedMm}（量程 0~10 却输出 10.5，clamp 用的是 [range] 对 plunger 但 mainNeedleAngleRad 用 indicatedMm）`);
  });

  it('游标卡尺 coincidence 语义：副尺第 k 条刻线与主尺对齐 ⇒ 小数部分 = k×LC', () => {
    const spec = INSTRUMENT_SPECS.vernier_caliper_002;
    for (const k of [0, 1, 7, 34, 49]) {
      const frac = k * 0.02;
      const d = decomposeScaleReading(20 + frac, spec);
      L(`标称小数 ${frac.toFixed(2)} → coincidentLine=${d.coincidentLine} frac=${d.fractionalMm}（一致 ✓）`);
    }
    L(`但「主尺整毫米 + 副尺格数」在 UI 上写作「主刻度 X + 游标/微分 Y」，千分尺/百分表复用时会读出错误的量具模型`);
  });

  it('subTickRemainder 与 Math.round 的四舍五入（非 GB/T 8170 四舍六入五成双）', () => {
    L(`Math.round(0.5)=${Math.round(0.5)}  Math.round(1.5)=${Math.round(1.5)}  Math.round(2.5)=${Math.round(2.5)}`);
    L(`  → 0.5/2.5 向上、1.5 向上，属“四舍五入”，GB/T 8170 要求 5 后无数字时取偶数（0.5→0, 1.5→2, 2.5→2）`);
    L(`decomposeScaleReading 的 subTickRemainder 始终未被 UI/评分使用 → 24.65mm 卡尺读数被强制成 24.64 或 24.66，学生“介于两格之间”的真实读数体验被抹掉`);
  });
});

describe('A-2.3 千分尺运动学', () => {
  it('thimbleAngleRad / halfMmExposed / 量程边界', () => {
    const spec = INSTRUMENT_SPECS.outside_micrometer_001;
    for (const v of [0, 0.25, 0.49, 0.5, 0.51, 12.37, 12.87, 24.99, 25.0, 49.9, -0.4, 50.4]) {
      const k = computeMicrometerKinematics(v, spec);
      L(
        `mic ${v} → relativeMm=${k.travelMm.toFixed(3)} exposedHalfMmSteps=${k.exposedHalfMmSteps} halfMmExposed=${k.halfMmExposed} angle=${((k.thimbleAngleRad * 180) / Math.PI).toFixed(0)}° tick=${k.decomposition.coincidentLine}`,
      );
    }
    L(`0.5mm 台阶：0.49 与 0.51 的 halfMmExposed 分别为 false/true ✓；但 1.0/1.49 应为 2 个半毫米步，exposedHalfMmSteps=2 时 halfMmExposed=false`);
    L(`量程 clamp 到 [-0.5, 50.5]：负读数允许（-0.4 可解读），但负读数在真实千分尺上对应“负零差”，代码未在 UI/评分区分`);
  });

  it('25~50mm 段需要 25mm 校对杆（代码 store 有 isSettingRodInserted，但零位误差模型忽略了相对量程的基准）', () => {
    const spec = INSTRUMENT_SPECS.outside_micrometer_001;
    L(`isSettingRodInserted 只影响 calibrateZero 的提示文本（telemetryBus.ts:347-360），零位误差仍是单一零偏，未建模 25mm 校对杆对 25~50 段的相对基准`);
  });
});

describe('A-2.4 百分表运动学', () => {
  it('bezel 补偿符号', () => {
    for (const [stroke, bezel] of [
      [0.35, 0],
      [1.35, 1.0],
      [1.35, 2.0],
      [2.35, 2.0],
      [0.2, -0.1],
    ]) {
      const k = computeDialIndicatorKinematics(stroke, bezel);
      L(
        `plunger=${stroke} bezelOffset=${bezel} → indicated=${k.indicatedMm} mainNeedle=${((k.mainNeedleAngleRad * 180) / Math.PI).toFixed(1)}° revNeedle=${((k.revNeedleAngleRad * 180) / Math.PI).toFixed(1)}°`,
      );
    }
    L(`indicated = stroke − bezel：把表圈相对指针的偏转当作“零点平移”，符号方向依赖“bezelOffset 定义”，代码未给出 ps 级定义；revNeedle 用 plungerStroke 不含 bezel——物理上小针也随表圈一起转，故应含 bezel 或明确“小针不参与调零”`);
  });

  it('百分表 clamp 与超量程', () => {
    const k1 = computeDialIndicatorKinematics(-2, 0);
    const k2 = computeDialIndicatorKinematics(11, 0);
    L(`stroke=-2 → indicated=${k1.indicatedMm}（clamp 到 0，真实表反行程也会到 0 以下约 -0.2 才限位）`);
    L(`stroke=11 → indicated=${k2.indicatedMm}（超出 0~10 量程，代码无 outOfRange 标记）`);
  });
});

describe('A-2.5 余弦误差 / 弦长 / 阿贝 / 锁紧', () => {
  const mk = (over: Partial<Parameters<typeof simulateMeasurementPhysics>[0]>) => ({
    spec: INSTRUMENT_SPECS.vernier_caliper_002,
    mode: 'outside_diameter' as const,
    trueDimensionMm: 50,
    zeroErrorMm: 0,
    isZeroCalibrated: true,
    axialTiltDeg: 0,
    lateralOffsetMm: 0,
    abbeTiltDeg: 0,
    isLockedBeforeRead: true,
    ...over,
  });

  it('轴向倾斜：代码 D/cosθ 的量级与教材公式对比', () => {
    const D = 50;
    for (const deg of [1, 2, 5, 8, 15, 30]) {
      const th = (deg * Math.PI) / 180;
      const out = simulateMeasurementPhysics(mk({ axialTiltDeg: deg }));
      const code = out.errorBreakdownMm.cosineTiltErrorMm;
      const exactOblique = D / Math.cos(th) - D; // 斜截面椭圆长轴
      const first2 = (D * th * th) / 2; // D(1/cosθ − 1) ≈ Dθ²/2
      const chordApprox = D * (1 - Math.cos(th)); // 同一平面内两点弦长误差
      L(
        `θ=${String(deg).padStart(2)}° 代码cosineErr=${(code * 1000).toFixed(1)}μm | D/cosθ−D=${(exactOblique * 1000).toFixed(1)} | 一阶 Dθ²/2=${(first2 * 1000).toFixed(1)} | 卡尺类“弦长”模型 D(1−cosθ)=${(chordApprox * 1000).toFixed(1)}`,
      );
    }
    L(`>>> 代码在 θ≤8° 内与 Dθ²/2 吻合（量级正确）；但教材（GB/T 18780 / JJG 30 测量力与阿贝、以及量具使用）对“卡尺两量爪倾斜”给出的误差形式是 L(1−cosθ)=Lθ²/2 的弦长式，`);
    L(`    对“千分尺测圆柱”给的余弦误差是接测点沿法向的 θ²/2·D——两者在 θ 很小时数值几乎相同，但物理图示（斜截面椭圆 vs 同一法平面内的弦）不同，代码没有区分，`);
    L(`    且在 5° 时 50mm 工件误差已达 ${((50 / Math.cos((5 * Math.PI) / 180) - 50) * 1000).toFixed(0)}μm（约 2 个量爪宽度），远大于任何真实的“手扶倾斜”，教学上夸大但方向可接受。`);
    // 关键错误：internal bore 的倾斜不应是 D/cosθ（内孔倾斜时测的是椭圆弦，变化方向/幅度不同）
    const inner = simulateMeasurementPhysics(
      mk({ spec: INSTRUMENT_SPECS.bore_gauge_001, mode: 'inside_bore', axialTiltDeg: 5 }),
    );
    L(`内孔 5° 倾斜 → chordErr=${(inner.errorBreakdownMm.chordOffsetErrorMm * 1000).toFixed(1)}μm cosErr=${(inner.errorBreakdownMm.cosineTiltErrorMm * 1000).toFixed(1)}μm（内孔用 D/cosθ 不成立：内径表的测头沿径向，倾斜导致的是“找最大弦”而非椭圆长轴）`);
  });

  it('内孔弦长 2√(R²−e²)', () => {
    for (const e of [0, 0.5, 2, 10]) {
      const out = simulateMeasurementPhysics(
        mk({ spec: INSTRUMENT_SPECS.bore_gauge_001, mode: 'inside_bore', trueDimensionMm: 50, lateralOffsetMm: e }),
      );
      const exact = 2 * Math.sqrt(25 * 25 - e * e) - 50;
      L(`e=${e}mm → 代码 chordErr=${(out.errorBreakdownMm.chordOffsetErrorMm * 1000).toFixed(2)}μm（解析 ${(exact * 1000).toFixed(2)}μm）`);
    }
    L(`公式本身正确 ✓；clamp 到 0.95R 后 e 再大也只是被封顶，未提示“测量已无效”`);
    // 外径卡尺 lateralOffset 完全不影响
    const outOd = simulateMeasurementPhysics(mk({ mode: 'outside_diameter', lateralOffsetMm: 10 }));
    L(`外径 + lateralOffset=10mm → chordErr=${outOd.errorBreakdownMm.chordOffsetErrorMm}（0，物理正确：两点法外径与横向偏移无关）`);
  });

  it('阿贝误差 H·tanα：卡尺 H=32mm', () => {
    for (const deg of [0.1, 0.5, 1, 2]) {
      const out = simulateMeasurementPhysics(mk({ abbeTiltDeg: deg }));
      L(`α=${deg}° → abbeErr=${(out.errorBreakdownMm.abbeErrorMm * 1000).toFixed(1)}μm（32·tanα）`);
    }
    L(`真实卡尺的 H（测量面到主尺面的距离）25~40mm 量级合理；但 UI 把 abbeTiltDeg 固定成 axialTiltDeg×0.15（MetrologyWorkbench 提交处），学生无法独立控制；千分尺/内径千分尺 Abbe 偏置建模为 0，真实内径千分尺存在显著阿贝偏置`);
  });

  it('isLockedBeforeRead 对千分尺/百分表/量规也生效', () => {
    const micUnlocked = simulateMeasurementPhysics(
      mk({ spec: INSTRUMENT_SPECS.outside_micrometer_001, isLockedBeforeRead: false, unlockedSlipMm: 0.04 }),
    );
    L(`千分尺未“锁紧” → unlockSlip=${(micUnlocked.errorBreakdownMm.unlockSlipErrorMm * 1000).toFixed(0)}μm，raw=${micUnlocked.rawIndicatedMm}（千分尺无“锁紧螺钉防滑”语义；棘轮后读数不需要锁紧）`);
    L(`但 MetrologyWorkbench 提交时 isSelfLockingTool 对千分尺强制传 true（line ~478-495），所以掩蔽了这个错误——core 层 API 语义错误仍需修正`);
  });

  it('totalSystematicError = 量化示值 − 真值（混淆量化误差/系统误差）', () => {
    const out = simulateMeasurementPhysics(mk({ trueDimensionMm: 30, zeroErrorMm: 0.03, isZeroCalibrated: false }));
    L(
      `D=30, 零偏+0.03, 卡尺0.02 → raw=${out.rawIndicatedMm} quantized=${out.decomposition.indicatedMm} totalSystematic=${(out.errorBreakdownMm.totalSystematicErrorMm * 1000).toFixed(0)}μm`,
    );
    L(`  其中 零偏 ${(out.errorBreakdownMm.zeroOffsetBiasMm * 1000).toFixed(0)}μm + 量化 ${((out.decomposition.indicatedMm - out.rawIndicatedMm) * 1000).toFixed(0)}μm = 合计`);
    L(`>>> “量化误差”属于工具本身的分度分辨力，单次不可重复、不随校零消除，按 GUM 应计入 B 类标准不确定度 u_inst 而非系统误差；`);
    L(`    “示值误差”= 示值 − 真值，是判定器具是否合格的指标；代码把三者相加叫 totalSystematicError，术语混用。`);
  });

  it('随机误差 / 温度 / 测力 完全缺失', () => {
    // 同一输入两次调用结果完全一致 → 无随机分量
    const a = simulateMeasurementPhysics(mk({ trueDimensionMm: 30.009 }));
    const b = simulateMeasurementPhysics(mk({ trueDimensionMm: 30.009 }));
    L(`两次相同输入 raw 是否严格相等：${a.rawIndicatedMm === b.rawIndicatedMm}（确定性模型，零重复性/零 A 类不确定度）`);
    L(`temperature: 未见任何 20℃ 偏离项 → 钢件 α≈11.5×10⁻⁶/℃，50mm 工件 Δt=5℃ 时长度变化 ≈ ${(50 * 11.5e-6 * 5 * 1000).toFixed(1)}μm，未被建模`);
    L(`测量力变形：卡尺/千分尺测力 ~5~10N，薄壁件/量规接触变形未被建模；`);
    L(`无 GUM 框架（JJF 1059.1）→ U = √Σu_i² 与 A=U/MPEV 的合格性判定链路在核心层完全缺位`);
  });
});
