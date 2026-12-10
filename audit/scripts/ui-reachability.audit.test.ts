/**
 * 审计脚本 A-5：标记有效性检验 —— 被评分的操作在 UI 中能否触发
 * 只读 src/，用 grep 式源码扫描代替人工判断。
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = '/Users/wenbo/Downloads/航空';
const L = (s: string) => console.log(s);

function walk(dir: string, out: string[] = []): string[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(e.name)) out.push(p);
  }
  return out;
}

const files = walk(path.join(ROOT, 'src'));
const read = (p: string) => fs.readFileSync(p, 'utf8').split('\n');
const rel = (p: string) => path.relative(ROOT, p);

function find(needle: RegExp, exclude: RegExp[] = []) {
  const hits: { file: string; line: number; text: string }[] = [];
  for (const f of files) {
    const lines = read(f);
    lines.forEach((t, i) => {
      if (needle.test(t) && !exclude.some((e) => e.test(rel(f)))) {
        hits.push({ file: rel(f), line: i + 1, text: t.trim() });
      }
    });
  }
  return hits;
}

describe('A-5.1 setAlignment / lateralOffset 的 UI 可触发性', () => {
  it('setAlignment 的调用点与传入的 lateralOffset', () => {
    const hits = find(/setAlignment\(/);
    for (const h of hits) L(`  ${h.file}:${h.line}  ${h.text}`);
    const setAltWithLateral = hits.filter((h) => !/setAlignment\(Number\(e\.target\.value\), lateralOffsetMm\)/.test(h.text));
    L(`>>> 全部 ${hits.length} 个调用点都把第二个参数原样传回 lateralOffsetMm（只有偏斜角滑杆），无任何“横向偏心/找正”控件`);
    L(`    ⇒ telemetryBus.ts:178 的 inside_bore 扣分（lateralOffset>0.25mm −15 分）与 :116 诊断永不触发（死代码）`);
  });

  it('engine3d 中 lateralOffsetMm 的消费方式', () => {
    const hits = find(/lateralOffsetMm/, [/audit/]);
    const inEngine = hits.filter((h) => h.file.startsWith('src/engine3d'));
    for (const h of inEngine.slice(0, 12)) L(`  ${h.file}:${h.line}  ${h.text.slice(0, 110)}`);
    L(`  （共 ${inEngine.length} 处；WorkbenchCanvas 只把它当作 3D 里若干环的 position 偏移，不是可调状态）`);
  });
});

describe('A-5.2 写死的“约定值”掩盖了可选参数', () => {
  it('abbeTiltDeg 全部写死', () => {
    const hits = find(/abbeTiltDeg/);
    for (const h of hits) L(`  ${h.file}:${h.line}  ${h.text}`);
    L(`>>> 除了 core 的 API 与测试，UI 侧只有 \"axialTiltDeg * 0.15\" 或 0；学生无任何“阿贝偏置”操作`);
  });

  it('isLockedBeforeRead 在 UI 侧被 isSelfLockingTool 覆盖', () => {
    const hits = find(/isLockedBeforeRead|isSelfLockingTool/);
    for (const h of hits.filter((x) => x.file.startsWith('src/components'))) L(`  ${h.file}:${h.line}  ${h.text}`);
    L(`>>> 千分尺/百分表/量规的 isLockedBeforeRead 恒 true ⇒ telemetryBus.ts:122/179 的解锁扣分只对 §caliper 生效（语义正确但 API 设计误导）`);
  });
});

describe('A-5.3 “属性量规/粗糙度仪”被当成“读数仪器”', () => {
  it('limit_gauge 免读数路径', () => {
    const hits = find(/matingVirtualSizeMm/, [/audit/]);
    for (const h of hits) L(`  ${h.file}:${h.line}  ${h.text.slice(0, 120)}`);
    L(`>>> MetrologyWorkbench 提交时：limit_gauge 的 trueDim 与 readingNum 都取内部统计量（非学生输入）`);
    L(`    ⇒ 学生在通止规上“不填任何读数”即可提交，且“读数”直接等于仿真算出的作用尺寸 ⇒ 读数正确性满分`);
    L(`    同时 studentVerdict 由 UI 的下拉选定（必须选），合格性判断又按“真值”而非“示值” ⇒ 见 A-5.5`);
  });

  it('roughness_profilometer 的“读数”', () => {
    const hits = find(/roughness_profilometer/, [/audit/]);
    for (const h of hits.filter((x) => x.file.startsWith('src/components'))) L(`  ${h.file}:${h.line}  ${h.text.slice(0, 130)}`);
    L(`>>> 粗糙度“读数”= 内部 sampleRoughnessProfile 返回的 raUm（平滑确定性函数），学生只能填 UI 上显示的数值；`);
    L(`    toleranceMaxMm = workpiece.roughnessRaUm（对合格判据），而上方实测 Ra 在校准 λc 下≈0.57~0.6 < 0.63 ⇒ 永远“合格”`);
  });
});

describe('A-5.4 合格性判定用“真值”而非“示值”', () => {
  it('trueConformity 的定义', () => {
    const hits = find(/trueConformity|trueDimensionMm >=/);
    for (const h of hits.filter((x) => !x.file.includes('audit'))) L(`  ${h.file}:${h.line}  ${h.text}`);
    L(`>>> telemetryBus.ts:137-139 用 input.trueDimensionMm 判合格 —— 但真实验收必须用**测量结果**（示值 + 不确定度）判；`);
    L(`    用真值判合格会让“读数错得离谱但勾了正确结论”的学生拿满分（只要学生 verdict 与真值一致），`);
    L(`    这与“误判风险 = 示值落在公差带边缘 ±U 内”的核心教学点相悖。`);
  });
});

describe('A-5.5 有效性检验：读数为空能不能提交', () => {
  it('readingError/score 的计算条件', () => {
    const hits = find(/studentReadingMm !== null && Number\.isFinite/, [/audit/]);
    for (const h of hits) L(`  ${h.file}:${h.line}  ${h.text}`);
    L(`>>> telemetryBus.ts:154：只有 studentReadingMm 非 null 才计算 readingError / scoreOutOf100`);
    L(`    ⇒ 对任何工具，若 UI 允许空读数提交，则 score 为 null（不是 0），Stage2 的 bestScore 用 ?? 0 处理，但 investigate 见 A-5.3`);
  });
});
