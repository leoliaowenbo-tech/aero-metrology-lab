# 审计 B：真实学生操作流 / 各模块交互逻辑与状态机

> 审计对象：`/Users/wenbo/Downloads/航空`（Next.js 16 + React 19 + R3F 的《互换性与测量技术》3D 自由试错虚仿平台）
> 审计视角：**一个本科生真的坐进实验台、从进入页面到拿到四阶段总分，会发生什么**
> 方法：只读 `src/`；`grep/read` 精读 + 在 dev server（`http://127.0.0.1:4321`）实测点击验证。所有结论均带 `文件:行` 证据；标「实测」的条目在浏览器中实际点击复现过。
> 截图：`audit/shots/b-01…b-06`（含手机视口 390×844）
> 审计时间：2026-11-25

---

## 0. 结论摘要（给教师的一句话）

**"能不能做一次实训测试"——能做，但做不了"一次*考核*"。**

平台是一个做得相当认真的**自由探究型教学沙盘**（3D 场景、因果诊断文案、GB/T 数据表都是真做了的），但它**不具备考核所需的四大要素**：没有会话语义（刷新即清零）、没有题组随机化、没有次数/时间约束、没有防绕过的盲测。更要紧的是：

1. **"可追溯"在当前实现下基本不成立** —— 全部状态在 React 内存里，`zustand` 无 `persist`（全仓 `grep localStorage|sessionStorage|persist` 返回 0 命中），一次误刷新 = 本次实训归零；而报告导出件署的学生姓名/学号是**硬编码默认值且可随意改写**（`Stage4DeliverableView.tsx:69-71`）。
2. **考核总分可以"零测量"拿到 71 分、点几个开关即可 100 分（实测路径）** —— 阶段 01 不改参数即 100（占 25 分）+ 阶段 03 直接提交即 100（占 35 分，见 §4.3）；阶段 02 更狠：**读数留空也能提交、且算「已完成」**，塞规工单留空实测 80 分（B-05b）。即"不测量、不填数、不看波形"即可拿到「合格 (C)」。
3. **"盲测模式"堵不住泄题** —— 它只关掉了 1 个数字示值卡片，仍有 **5 类**通道继续把真值/答案直接摆在屏幕上（§4.4）。

---

## ① 学生一次完整实训的路径地图（当前真实流）

### 1.1 主线（guided 模式，默认）

```
[进入 /lab]                                       MetrologyWorkbench.tsx:191-197（showWelcomeModal 默认 true）
   │
   ├─ 欢迎弹窗（4 卡概述 + 2 CTA）                  OnboardingTourOverlay.tsx:120-234
   │     ├─「跳过导览」→ onSkipAll                 OnboardingTourOverlay.tsx:209-217
   │     └─「开启交互箭头指引(4步)」→ tour         OnboardingTourOverlay.tsx:218-229
   │            ⚠ 4 步里无一步讲"怎么算分"        TOUR_STEPS:26-63
   │
   ▼
[阶段 01 · 选型设计]  activeStage='stage1_design'   MetrologyWorkbench.tsx:189
   │   面板：Stage1UnifiedPanel（右侧 490px）        Stage1DesignStudio.tsx:82-508
   │   4 步单选 + 理由 textarea + 实时图纸 + 5 条 findings
   │   ⚠ 进入瞬间即「方案契合度 100/100」(默认参数就是标准答案)  Stage1DesignStudio.tsx:117-127；默认值 MetrologyWorkbench.tsx:200-211
   │   ⚠ 调整任何参数，findings 立即逐条变红/变绿 = 即时答案键  Stage1DesignStudio.tsx:459-484
   │
   ├─「锁定互换性设计任务书 → 进入阶段02」           Stage1DesignStudio.tsx:489-504 → handleLockStage1AndAdvance:593-610
   │        setStage1LockedEval(stage1LiveEval) + 自动装夹 shaft_30_k6_journal + 外径千分尺
   │
   ▼
[阶段 02 · 进厂验收]  'stage2_incoming_qa'          3 张工单卡（2-1/2-2/2-3）  GuidedMissionHeader.tsx:216-259
   │   每次工单：点「点击装夹」→ handleMountStage2Subtask          MetrologyWorkbench.tsx:554-566
   │   然后回到右侧「测量与判研」Tab，逐个操作：
   │     ① 清洁 ② 校零（可先装校对杆）③ 拖量爪/微分筒 ④ 选合格/报废 ⑤ 填读数 ⑥「提交评定」
   │   物理面板：MetrologyWorkbench.tsx:1052-1284；提交：handleSubmitAttempt:456-532
   │   ⚠ 3 张工单的"完成"判据只是 attempts 里出现过该 workpieceId；填错、乱填、不填都算完成
   │      见 evaluateStage2Progress:358-405（completed: shaftAttempts.length > 0）
   │
   ├─「进入阶段 03 故障诊断」                        GuidedMissionHeader.tsx:204-213（无门槛，未完成也能点）
   ▼
[阶段 03 · 故障溯源]  'stage3_fault_diag'
   │   一键装夹失效轴承+百分表 → 高速 3× 扫查 → 等覆盖率 ≥85% → 选缺陷类型 → 提交
   │   handleEnterStage3FaultSetup:568-578；提交：MetrologyWorkbench.tsx:1711-1735
   │   ⚠ 缺陷类型 4 选项提交后立即逐条吐出正确/错误（答案泄露）
   │   ⚠ 覆盖率门槛靠"旋转 20 秒"，与"是否看懂波形"无关
   │
   ├─「生成阶段 04 报告书」                          GuidedMissionHeader.tsx:316-326
   ▼
[阶段 04 · 成果报告]  Stage4DeliverableView            MetrologyWorkbench.tsx:858-873
   │   输入姓名/学号/班级（可任意改）→ 导出 .md / .json / window.print()
   │   Stage4DeliverableView.tsx:69-71, 166-206
   ▼
[总分] computeOverallCurriculumSummary  0.25×S1 + 0.40×S2 + 0.35×S3    curriculumMission.ts:423-460
```

### 1.2 沙盒模式（`?sandbox=1`）

`GuidedMissionHeader.tsx:157-169` 切换 → `flowMode='sandbox'`。此时 **8 种仪器全部解锁**（下拉框 `MetrologyWorkbench.tsx:1039-1046`），但：

- 沙盒下**移除**了 Stage1/2/3 三个任务横幅（`MetrologyWorkbench.tsx:943-967` 均带 `flowMode === 'guided'` 条件），学生失去工单指引；
- 阶段导航按钮仍可点击并强制切回 guided（`GuidedMissionHeader.tsx:106-108`），模式状态与阶段状态互相拉扯。

> 实测：`?sandbox=1&notour=1` 首屏右侧面板直接是「测量与判研」全量面板（截图 `b-01-sandbox-workbench.png`），左侧 3D 正常渲染千分尺夹持 Ø30 轴颈。

### 1.3 当前流程缺失的关键环节（对照"能实不虚、以虚补实"与过程性评价要求）

| 应有环节 | 平台现状 | 证据 |
|---|---|---|
| 预习/准入（答对才开实验） | ❌ 无 | 全仓无 quiz/pretest 组件 |
| 实验指导书（步骤清单、原理） | 🟡 有「参考图纸手册」弹窗，6 张图片，无文字步骤 | `MetrologyWorkbench.tsx:99-170, 782-823` |
| 计时 | ❌ 无任何计时器 | `grep setInterval` 在组件层 0 命中 |
| 步骤纠错（做错即时拦/提示） | 🟡 事后诊断（提交后一次性列出） | `telemetryBus.ts:89-149` |
| 标准操作示范/回放 | ❌ 无 | `grep 示范\|回放\|demo` 仅命中 `btn-replay-tour`（导览重播）`MetrologyWorkbench.tsx:775` |
| 原始数据记录表（手填） | 🟡 只有自动生成的 attempts 列表 | `Stage4DeliverableView.tsx:137-148` |
| 不确定度评定 | ❌ 报告书无 A/B 类不确定度章节 | `Stage4DeliverableView.tsx:84-166` 全文无"不确定度" |
| 公差带图 | 🟡 只有文字数值，无公差带示意图 | 同上 |
| 课后思考题/结论建议 | ❌ 无 | 无对应组件 |
| 成绩单/学号绑定/教师端 | ❌ 学号硬编码可改，无后台 | `Stage4DeliverableView.tsx:69-71` |

---

## ② 模块清单表

### 2.1 八种仪器的 UI 暴露度与操作链完整度（逐个盘点）

`INSTRUMENT_SPECS` 定义 8 种（`vernierMath.ts:46-128`）。UI 下拉框 **8 种全部列出**（`MetrologyWorkbench.tsx:1039-1046`，实测沙盒下 8 项均可选）。

**完整性基准链** = 清洁 → 校对/调零 → 装夹 → 找正 → 测量 → 读数 → 判定（7 环节）

| # | 仪器 kind | UI 选项 | 专属操作控件 | 3D 专属模型 | 完整链 | 结论 |
|---|---|---|---|---|---|---|
| 1 | `outside_micrometer_001` | ✅ :1039 | 有「装入 25mm 校对杆」专属按钮 `:1104-1116`；微分筒可拖 `WorkbenchCanvas.tsx:705-721` | `PrecisionMicrometer3D` :142 | 🟡 **5/7**。欠「擦拭测砧面」的**测砧专属**动作（只有全局「擦拭被测基准面」`:1084-1092`）；欠棘轮（用力大小）环节 | 相对最完整 |
| 2 | `inside_micrometer_001` | ✅ :1040 | 无专属控件（复用通用 4 按钮） | `PrecisionInsideMicrometer3D` :846 | 🟡 **4/7**。**无内孔找正控件**（见 §2.3） | 与千分尺共用面板 |
| 3 | `vernier_caliper_002` | ✅ :1041 | 有「拧紧锁紧螺钉」`:1093-1101`；锁紧后 3D 螺钉变绿 `proceduralTools.tsx:605,678-680` | `PrecisionVernierCaliper3D` :523 | 🟡 **5/7**。量爪可拖 `WorkbenchCanvas.tsx:620-624,697` | 较好 |
| 4 | `vernier_caliper_005` | ✅ :1042 | 同上（0.05 mm 版） | 同上，`divisions={20}` :695 | 🟡 5/7 | 与 002 同一模型 |
| 5 | `dial_indicator_001` | ✅ :1044 | 无专属控件；**行程滑杆被隐藏** `:1167`（`activeTool !== 'dial_indicator_001'`） | `PrecisionDialIndicator3D` :352 | 🟠 **3/7**。无表架装夹、无测头预压、无表盘调零 | 关键环节全缺 |
| 6 | `bore_gauge_001` | ✅ :1043 | 无专属控件 | `PrecisionBoreGauge3D` :745 | 🟠 **3/7**。无环规对零（内径表必须先对零）、无摆动找正 | 关键环节全缺 |
| 7 | `limit_gauge` | ✅ :1045 | 有 T/Z 端 + 轻推/蛮力 **二选一按钮** `:1118-1165`；可拖入 `WorkbenchCanvas.tsx:679-682` | `SmoothLimitGauge3D` :958 | 🟡 **4/7**。见 §2.4（免读数提交） | 交互假 |
| 8 | `roughness_profilometer` | ✅ :1046 | 有 λc 三选一 `RoughnessProfileChart.tsx:52-68` | `RoughnessProfilometer3D` :1089 | 🟠 **3/7**。无触针降下、无扫描速度/方向、触针位移是自动正弦 `WorkbenchCanvas.tsx:638` | 半自动仿真 |

**辟谣/更正一条（重要）**：Lead 线索称 `bore_gauge_001` 与 `inside_micrometer_001` 在 3D 里走"同一分支"。**此说法不成立** —— 两者在 `WorkbenchCanvas.tsx:773` 与 `:781` 是**不同分支、不同 3D 组件**（`PrecisionBoreGauge3D` 带自定心导桥与红宝石测头 `proceduralTools.tsx:790-800`；`PrecisionInsideMicrometer3D` 带微分筒与套筒刻度 `:878-890`）。真正的同质化发生在**右侧操作面板**：二者与千分尺共享同一套 4 个通用按钮，没有任何专属操作，`handleSubmitAttempt` 的 `mode` 也是按 `workpiece.surfaceType` 而非仪器推断（`MetrologyWorkbench.tsx:471-476`）。

**"有数据无交互 / 有交互无数据"僵尸模块**

| 模块 | 类型 | 证据 |
|---|---|---|
| `lateralOffsetMm`（内孔偏心/未沿径向摆动） | **有算法无交互** | 全仓只有 `MetrologyWorkbench.tsx:1262` 把该值**原样回传**，从未有控件修改它；`grep setAlignment` 仅命中此处。默认 0（`telemetryBus.ts:282`）→ `evaluateMeasurementTrial` 里 `chordOffsetErrorMm` 分支（`telemetryBus.ts:116-120`）**永远不触发** |
| `injectRandomZeroError`「注入零点偏差」 | 有交互，**但学生点它不加分也不扣分** | `:1079-1083`，只改 `zeroErrorMm` 并重置校零标记；对分数**唯一影响是让学生更容易掉 「-15」失分校零分**，即惩罚学生"手贱"（负向激励） |
| `manualJawOpeningMm`「手动推拉」 | 交互存在但**不影响任何评价输入** | `:1199-1230` 只影响 3D 显示 `WorkbenchCanvas.tsx:618`；`evaluateMeasurementTrial` 不接收该值 |
| `axialFrac01`「截面」滑杆 | 交互存在，不影响评分（`isLockedBeforeRead` 等均与之无关） | `:1240-1249` |
| `defectVisualGain`「放大」滑杆 | **纯视觉，且破坏比例诚实** | 见 §2.5 |
| `spinSpeedMultiplier`「1×/3× 扫查」 | 只是等待时间倍率 | `:716-725` |
| CAD 探针（10 件零件库） | 有交互，**不进入任何评分** | `MetrologyWorkbench.tsx:1763-1851`；`probeState` 不进 attempts |
| GB/T 公差页 | 只读计算器，不进入评分 | `:1854-1943` |

### 2.2 四阶段主线状态机

**解锁条件**：`GuidedMissionHeader.tsx:103-116` —— 四个阶段按钮**全部无条件可点**，`onSelectStage` 直接 `setActiveStage`（`MetrologyWorkbench.tsx:580-591`）。即 **可以完全跳步**：一进页面就能点「04 综合实训成果报告书」，此时 `stage1LockedEval=null`，`curriculumSummary` 回退用 `stage1LiveEval`（`MetrologyWorkbench.tsx:544-552` 的 `stage1LockedEval ?? stage1LiveEval`）→ 报告书立刻显示 **25 分（默认参数）**。实测首屏 header 即显示「04 总评 25分 · 待完善 (D)」（截图 `b-02-guided-welcome.png`）。

**锁定语义崩塌（🔴 严重）**：`stage1LockedEval` 名义是"锁定"，但：

- 锁定后回到阶段 01，`Stage1UnifiedPanel` 的 `isLocked` 仅用于**改按钮文案**（`Stage1DesignStudio.tsx:495-503`），所有单选/下拉/textarea **依然可编辑**；
- 更严重：由于 `curriculumSummary` 用 `stage1LockedEval ?? stage1LiveEval`（`MetrologyWorkbench.tsx:547`），**一旦锁定过，锁定的旧分就永远压过学生后续的任何修改** —— 学生看到「方案契合度 100」，而总分里用的是锁定时那个可能错误的分。**没有任何 UI 提示这个分叉**；
- 反过来，Stage4 收件用的是 `stage1Eval={stage1LockedEval ?? stage1LiveEval}`（`:860`），所以报告书里也一样。
- **无解锁/重做入口**：没有 `resetStage1` 之类的函数（`grep setStage1LockedEval` 仅命中 `:594` 一处赋值）。唯一补救是再点一次「更新设计任务书」按钮（`:500-502`），但按钮文案已变成"更新"而非"重新锁定"，**学生无从得知这是重做入口**。

**跳步导致的数据不一致**：阶段 02 的三个 `completed` 判据只要求 attempts 里出现对应 `workpieceId`（`curriculumMission.ts:361-404`）。学生若在**沙盒**里随便测过 Ø30 轴颈（沙盒模式 attempt 一样入库，`handleSubmitAttempt` 并不检查 `flowMode`），回 guided 后阶段 02 会显示「已完成 1/3」。

### 2.3 状态重置不一致（6 处，全部实测/精读确认）

| # | 触发动作 | 被重置 | **未被重置** | 证据 | 后果 |
|---|---|---|---|---|---|
| 1 | `resetWorkbench()`「重置」按钮 | `attempts: []` | `stage1LockedEval`、`diagnosisResult`、`studentFaultChoice`、`recShaftSymbol`、`recBearingClass`、`zeroErrorMm`、`isExamMode`、`roughnessCutoffMm`、`defectVisualGain` | `telemetryBus.ts:538-565` 对比 `MetrologyWorkbench.tsx:750-765`（只额外清了 polarSamples/diagnosisResult/verdict/lastAttempt） | **🔴 分数残留**：重置后阶段 02 归 0，但 **S1 25% 与 S3 35% 的分数原样保留**，header 仍显示「03 已溯源 · xx分」「04 总评 xx分」→ 学生以为重置干净了 |
| 2 | `resetWorkbench()` | — | `zeroErrorMm`（仍 0.02 或注入值） | `telemetryBus.ts:538-565` 无 `zeroErrorMm` 行 | 重置后"新实验"仍带零点误差 |
| 3 | `setActiveTool` | `isZeroCalibrated`、`isLockScrewTightened` | `zeroErrorMm`、`isSettingRodInserted` | `telemetryBus.ts:307-325` | 换了量具但校对杆还插着 → 换回千分尺时 `calibrateZero` 的 `needsRod` 判定错乱（`:347-348`） |
| 4 | `setActiveWorkpiece` | `isSurfaceCleaned` | `isZeroCalibrated`（保持不变！） | `telemetryBus.ts:327-343` | 装夹新试件后仍是"已校零"，**校零状态跨试件串味** |
| 5 | 3D 拖量爪/微分筒 | 直接写 `manualJawOpeningMm` | `isLockScrewTightened` | `WorkbenchCanvas.tsx:620-624` | 锁紧后仍可拖，无"松开才能调"的物理约束 |
| 6 | 切换试件 | `polarSamples`、`diagnosisResult`、`manualJawOpening`、verdict、lastAttempt | `activeStage`、`stage1LockedEval` | `MetrologyWorkbench.tsx:1010-1017` | 在阶段 03 里切试件，仍停在阶段 03 但工件已不是失效轴承 |

### 2.4 limit_gauge 与粗糙度仪的操作真实性

**limit_gauge**：
- 「自重轻推 / 违规蛮力硬塞」是**两个互斥按钮**（`MetrologyWorkbench.tsx:1145-1162`），学生在点之前就被告知哪个是"违规"的（按钮文案直接写"违规"）→ 零学习价值，且**永远不会选错**。真实操作里力度是连续的、无标签的。
- 算法侧确有物理意义：`forceAllowanceMm = forceMode==='forced' ? 0.007 : 0`（`limitGaugeAndRoughness.ts:120`），会把 7 μm 当弹性假通过。
- **🔴 免读数提交**：`handleSubmitAttempt` 里 `if (readingNum === null) readingNum = liveLimitGaugeCheck.matingVirtualSizeMm`（`MetrologyWorkbench.tsx:464-469`），而 `matingVirtualSizeMm` 就是**仿真算出的真值**。学生输入框留空直接点「提交评定」，读数分拿满。实测：输入框 placeholder 即提示"通止规免填读数"（`:1429-1431`）。
- 且 `isLockedBeforeRead` 对 limit_gauge 硬编码 `true`（`:478-484, 510`），`isZeroCalibrated` 硬编码 `true`（`:499-502`）→ 该项测量永久免除 25 分失分。

**roughness_profilometer**：
- λc 三选一（`RoughnessProfileChart.tsx:52-68`），判定正确性由 `getRecommendedRoughnessCutoff` 按 `roughnessRaUm` 决定（`limitGaugeAndRoughness.ts:235-239`）。本平台 3 个试件 Ra=0.63/3.2/1.6 → 推荐 λc 全部 = 0.8 mm（`:236-237`：≤2.0 一律 0.8）→ **三个试件正确答案都是 0.8，选两次就记住了**。
- 评长 `ln = 5×λc` 自动给出（`:245`），学生无「评定长度设定」环节。
- **触针轨迹是自动正弦**：`stylusTraverseZ = Math.sin(effectiveAngleRad * 2) * 2.2`（`WorkbenchCanvas.tsx:638`）—— 触针跟着工件转，**没有"按下测头→匀速横移→抬起"的操作**。
- 读数口径：`trueDimensionMm = liveRoughnessTrace.raUm`（`MetrologyWorkbench.tsx:462-463`），且 `toleranceMinMm=0 / toleranceMaxMm=roughnessRaUm`（`:514-525`）→ 判定"合格"等价于 `Ra_实测 ≤ Ra_标称`，而 `raUm` 恒小于标称（见 `limitGaugeAndRoughness.ts:281-306` 的幅值标定）→ **roughness 工单勾「合格」永远是对的**。

### 2.5 3D 视角、比例诚实性、移动端、可访问性

**相机预设**：4 个（bench/workpiece/scale_closeup/top），全部有按钮（`MetrologyWorkbench.tsx:684-702`），有 `data-testid`。✅
**操作提示**：左下角常驻「左键旋转 · 右键平移 · 滚轮缩放」（`:918-923`）。✅ 但**没有键盘操作提示**（无 tabIndex/onKeyDown，见下）。

**🔴 比例诚实性（与 Lead 交叉验证并补充）**：
- `visualGain` 只在 3D 几何里用：`proceduralWorkpiece.ts:80` `nomR + (s.datumRadiusMm - nomR) * visualGain`，默认 35（`telemetryBus.ts:293`）。
- **确认：3D 场景内没有任何"视觉放大 ×35"的 HUD 标注**。`grep 放大|×35|视觉` 在 `WorkbenchCanvas.tsx` 全文 0 命中（唯一命中是 `visualGain: defectVisualGain` 这个变量本身 `:385`）；Canvas 内只有两处文字：左上状态胶囊（父组件 `MetrologyWorkbench.tsx:900-916`）与左下操作提示（`:918-923`）。「35×」字样只出现在**右侧面板的滑杆标签**（`:1269-1270`），与 3D 视口分离。
- 补充一条 Lead 未提到的放大后果：`colorHeatmap: true`（`WorkbenchCanvas.tsx:386`）—— 工件表面按偏差**变色**。这等于用颜色把"哪里有缺陷、缺陷多大"直接画出来，**在盲测模式下依然有效**（见 §4.4 通道 E）。

**🔴 移动端不可用**：实测 390×844 视口（`b-05-mobile-sandbox.png`）：
```
3D viewport 宽度 = 0 px ；右侧面板固定 490px ；文档宽 390px（横向溢出，但 viewport 被压成 0）
```
右侧面板 `w-[490px] shrink-0`（`MetrologyWorkbench.tsx:940`）在 390px 屏上吃满宽度，`main` 被压到 0 → **手机/平板上 3D 实验台完全不可见**，而读数只能靠「刻度微距」看 3D 刻度 → **移动端无法完成任何测量**。全仓无 `onTouch*`/`touchAction` 触摸专用处理（`grep` 0 命中），R3F 的 pointer 事件在触屏上可用但没有双指手势说明（提示文案只写"左键/右键/滚轮"，`MetrologyWorkbench.tsx:919`，触屏设备上这句话是误导）。

**🟠 可访问性**：`grep onKeyDown|aria-label|role=|tabIndex` 在 `MetrologyWorkbench.tsx / Stage1DesignStudio.tsx / GuidedMissionHeader.tsx / Stage4DeliverableView.tsx / engine3d/*.tsx` 中 —— **仅 `OnboardingTourOverlay.tsx` 有 1 处 `aria-label`**（`:138`）。即：主工作台所有按钮无 aria-label（多数有文字，尚可）、3D Canvas **无 role/无 fallback 文本**（`<Canvas>` 外无 `aria-hidden` 也无 `role="img"` 与描述，`WorkbenchCanvas.tsx:956-988`）、无 `prefers-reduced-motion`（`grep` 0 命中，但平台有全局旋转动画 `useFrame` `:605-615` + 多处 `transition`）。

---

## ③ 问题列表

严重度：🔴 阻断考核 / 🟠 严重 / 🟡 建议

| 编号 | 严重度 | 文件:行 | 现象 | 对学生的影响 | 建议 |
|---|---|---|---|---|---|
| **B-01** | 🔴 | `telemetryBus.ts:274`（`create` 无 persist）；全仓 `grep localStorage\|sessionStorage\|persist` = 0 命中 | 刷新 / 崩溃 / 切标签被回收 = **全部进度归零**，无任何恢复 | 一次 40 分钟实训可能因误触 F5 白干；教师无法布置为课后作业 | 加 `zustand/middleware persist`（localStorage，含 `attempts`、`stage1LockedEval`、`diagnosisResult`、`polarSamples`、时间戳），并在顶部显示"上次保存于 hh:mm" |
| **B-02** | 🔴 | `stage1LockedEval ?? stage1LiveEval` `MetrologyWorkbench.tsx:547`；`Stage1DesignStudio.tsx:495-503`（isLocked 只改文案） | "锁定"不是锁：面板仍可改，但**总分继续用旧的锁定分**，且无解锁/重做入口 | 学生改对了分数不涨、改错了分数不掉，完全失去反馈回路；教师无法判断学生最终方案 | ① 锁定后设 `pointer-events-none` + 遮罩「已锁定，点击申请重做」；② 提供显式 `重新锁定` ；③ 锁定时写入 attempts 级 snapshot |
| **B-03** | 🔴 | `GuidedMissionHeader.tsx:103-116`；`curriculumMission.ts:447-450` | 四阶段可任意跳步，`isAllStagesCompleted` 只是布尔展示，**不拦截交付** | 一进页面即可导出「25 分」报告书；学生容易误入阶段 04 后不知道如何回主线 | 阶段按钮加 `disabled={!prevDone}` + 说明文字；或保留自由跳转但交付页显示"未完成项清单" |
| **B-04** | 🔴 | `telemetryBus.ts:538-565` vs `MetrologyWorkbench.tsx:750-765` | `resetWorkbench` 不清 `zeroErrorMm`/`isExamMode`/`roughnessCutoffMm`/`defectVisualGain`；组件层不清 `stage1LockedEval` | 「重置」后 header 仍显示 S1/S3 旧分（**分数残留**） | 抽出单一 `resetAll()`，store + 组件 state 一并归初值；或把 `stage1LockedEval`/`diagnosisResult` 上移进 store |
| **B-05** | 🔴 | `MetrologyWorkbench.tsx:464-469`；`:1429-1431` | limit_gauge 留空提交时**自动用仿真真值充当学生读数**。**实测**：不填任何数字、不清洁，直接提交 → **得分 80/100** | 该工单零读数即可拿 80 分；"通止规免填读数"文案还主动鼓励这么做 | 删除该 fallback；改为「必须勾选 T 通过/T 不通 + Z 止住/Z 进入」的**属性检验记录**，按属性判对错计分 |
| **B-05b** | 🔴 | `telemetryBus.ts:154`（`if (studentReadingMm !== null && Number.isFinite)` 才计分）+ `curriculumMission.ts:378`（`completed: shaftAttempts.length > 0`） | **所有非塞规仪器留空读数提交 → `scoreOutOf100 = null`，反馈卡显示「得分 -- / 100」，但 attempt 照常入库 → 该工单被记为「已完成」**。实测：空读数提交后 header 立刻变「已完成 1/3 项工单」 | 学生可以完全不测量、不填数，把 3 个工单全部"刷"成已完成，报告书照常生成 | ① 封堵：`studentReadingMm === null` 时拒绝提交并提示；② `completed` 判据改为"有一条有效且达标的 attempt"，而非"存在过 attempt" |
| **B-06** | 🔴 | `MetrologyWorkbench.tsx:499-502, 510`（`isZeroCalibrated: true`、`isLockedBeforeRead: true` 硬编码） | limit_gauge 与 roughness 永久免除 25 分口径失分 | 学生做这两个工单永远拿不到"未校零/未锁紧"的诊断 → 学不到"塞规也要查磨损、粗糙度仪也要对零" | 按仪器能力改为真实前置检查（塞规查磨损量、粗糙度仪查触针与基准面） |
| **B-07** | 🔴 | `MetrologyWorkbench.tsx:1360`（`!isExamMode && showLiveHint`）等，详见 §4.4 | 盲测模式只关了 1 个数字卡，仍有 5 类泄题通道 | 考核公平性不成立，学生只要不点考核模式就能看见全部答案 | 见 §4.5 整改清单 |
| **B-08** | 🔴 | `MetrologyWorkbench.tsx:1714-1724` + `bearingDiagnosis.ts:347-390` | 阶段 03 只需「装夹→干转 20 s→直接提交」即可 100 分（默认缺陷选项 `fatigue_spalling` 已是正确答案 `bearingDiagnosis.ts:362-366`；默认 `k6+P5` 判 `optimal` 不扣；默认 `chuckEccentricityUm=0` 不触发装夹扣分）；且提交后立即吐出正确答案 | 完全不看波形的学生得 100；不扫查直接提交仍有 80 | ① 默认缺陷选项改为中性（不含正确答案）；② 提交后只给分数，答案延后；③ 加"必须在指定 3 个角度做手动分度读数"的强制采样门槛，替代"干转计时" |
| **B-09** | 🟠 | `Stage4DeliverableView.tsx:69-71` | 姓名/学号/班级是**硬编码默认值**，可直接改，无校验、无绑定 | 报告书可署任意名字 → **无实名可追溯**，象征性大于实用性 | 由 URL token / 后端会话注入，输入框只读；或至少要求手填且非默认值才允许导出 |
| **B-10** | 🟠 | `MetrologyWorkbench.tsx:395-454`（`handleExportMarkdownReport`） | 快速导出无学生身份、无时间戳（只有"导出时间"）、无每条 attempt 的 `timestamp`、无 event 流水 | 教师收到报告无法判断"谁在何时做了哪几步" | 复用 Stage4 的 `buildFullMarkdown`，并附 `attempts[].timestamp` 与 events 流水（events 已在 store 里，`:295-304`） |
| **B-11** | 🟠 | `telemetryBus.ts:519`（`attempts.slice(0,19)`）+ `curriculumMission.ts:358-404` | attempts 仅留 20 条；`evaluateStage2Progress` 的 `completed` 依赖 `list.length>0`，`bestOf` 依赖 `Math.max` | **超 20 条后早期工单记录被挤掉 → 已完成工单变"待检"**，S2 分数可掉段。学生越练越掉分 | 拆两个数组：`attempts`（全量、仅追加用于报告）+ `latestByTask`（每工单保留最优）；或按 `workpieceId` 分组各自保留 N 条 |
| **B-12** | 🟠 | `telemetryBus.ts:365-395`（`calibrateZero`） | 点一次「一键零位校准」无条件 `isZeroCalibrated=true`，**不消耗任何读数、不检查校对杆位置**；不装杆只给一条 warning 文案（`:347-359`），**不扣分** | "校零"退化为单选框；学生不知道真实千分尺要用校对杆比对零线 | 校零改为**子流程**：装杆→读数→与 25.000 比对→显示差值→确认置零；不装杆则 `isZeroCalibrated` 保持 false 并扣分 |
| **B-13** | 🟠 | `WorkbenchCanvas.tsx:620-624`（拖量爪） | 拖量爪无"松紧/棘轮"概念，无「棘轮响 3 下」约束；`isLockScrewTightened` 与拖拽互不影响 | 学不到千分尺最核心的"测力恒定"要点 | 加棘轮限力矩：拖拽超过阈值即锁死不随动，并提示"棘轮打滑" |
| **B-14** | 🟠 | `WorkbenchCanvas.tsx:638` | 粗糙度触针横移是 `sin(2θ)*2.2` 自动波 | 学生以为"仪器自己会扫"，学不到测量方向/扫描长度 | 改为拖拽触针（`onDragTraverseDelta`），记录起止位置 |
| **B-15** | 🟠 | `OnboardingTourOverlay.tsx:120-234`；实测 ESC / 点遮罩均**不关闭** | 欢迎弹窗无法用 ESC 关闭、点背景不关闭；导览 4 步**无一步讲评分规则**；无"不再显示" | 每次进入都弹（`showWelcomeModal` 默认 true `MetrologyWorkbench.tsx:191-197`），老生狂点跳过，评分规则全程无人讲过 | ① 加 ESC/背景关闭与 `role="dialog" aria-modal`；② 加第 5 步「评分构成 25/40/35」；③ localStorage 记住已看过 |
| **B-16** | 🟠 | 实测 390px 视口：3D 视口宽 **0px** | 移动端 3D 视口被 `w-[490px] shrink-0` 右栏挤成 0 | 平板/手机完全无法完成读数量 | `md:` 断点改为上下堆叠 + 3D 最小高度 40vh |
| **B-17** | 🟡 | `MetrologyWorkbench.tsx:943-967` | 沙盒模式移除全部工单横幅 | 学生在沙盒里"自由试错"时丢失任务上下文，不知该做什么 | 沙盒也保留只读的目标清单 |
| **B-18** | 🟡 | `Stage1DesignStudio.tsx:118-127`；`MetrologyWorkbench.tsx:200-211` | 默认参数就是标准答案（100/100） | 学生什么都不改就满分 → 阶段 01 设计能力不可鉴别 | 默认值改为**中性/偏错**（如 P0 + flat_key），或进入时空置必选 |
| **B-19** | 🟡 | `Stage4DeliverableView.tsx:84-166` | 报告书无不确定度评定、无公差带图、无思考题、无结论建议段 | 不满足"实验报告"要素完整性 | 加 A 类（重复测量标准差）/B 类（量具 MPE）不确定度小节与公差带示意图 |
| **B-20** | 🟡 | `GuidedMissionHeader.tsx:270-273`；`MetrologyWorkbench.tsx:1488-1492` | 诊断文案是**事后一次性清单**，提交前无任何提示；同一错误可无限重复且每次提示相同 | 学生容易"提交→看答案→再提交"，失去自主判断训练 | 首次错误只给提示不给答案，第 2 次才展开因果；或引入"错误计数→提示升级" |
| **B-21** | 🟡 | `evaluateMeasurementTrial` `telemetryBus.ts:161-185` | 见 §4.1 敏感度表：±1 格 (0.01 mm) 读数误差**不扣分**；`diagnosticsZh.length===0` 才给"规范操作"文案，与分数不联动（可能 90 分却说"规范操作"…实际 `:183` 有 length 守卫，但反例存在：86 分 + 空诊断 = 不会触发文案，却也不说明为何扣分） | 学生看到 86 分但没有任何"哪里错"的解释 | 每条扣分项都产出对应 `diagnosticsZh`（目前 capacity 分支 `:97-102` 只 push 文案不扣分、`verdictWrong` 文案与扣分一致 ✅，需补：`axialTilt` 文案已有但 **`isLockScrewTightened` 之外无扣分说明缺漏**，逐条对齐） |
| **B-22** | 🟡 | `curriculumMission.ts:365-368` | `bestOf` 取历史最高分，无次数限制 | 可无限重试刷分（见 §4.3） | 记录 `attemptCount`，超过 N 次后按平均分或末次分计 |
| **B-23** | 🟡 | `WorkbenchCanvas.tsx:956-988` | Canvas 无 `role`/`aria-hidden`/fallback 文本；无 `prefers-reduced-motion` | 读屏用户完全无法获知页面主体内容；晕动症用户无法关闭旋转 | 加 `aria-label` 描述 + 提供「静止模式」开关 |

---

## ④ 考核公正性专项结论

### 4.1 评分权重敏感度表（镜像 `evaluateMeasurementTrial` `telemetryBus.ts:154-188`，实测校验）

扣分项（满分 100 起扣）：

| 错误类型 | 扣分公式 | 代码行 | 单错实得分 | ⚠ 关键缺陷 |
|---|---|---|---|---|
| 量程不匹配 | −30 | `:170` | 70 | |
| 量具能力不足（LC>公差 50%） | −20 | `:171-174` | 80 | |
| 未校零（零偏≠0） | −15（固定） | `:175` | 85 | 零偏 0.001 与 0.02 同罚 |
| 未清洁测量面 | −5 | `:176` | 95 | 可忽略 |
| 偏斜 >1.5° | `−min(15, round(°×2))` | `:177` | 8°→85 | 1.5~2° 几乎免费 |
| 内孔偏心 >0.25 mm | −15 | `:178` | 85 | **UI 无法触发**（§2.1） |
| 未锁紧 | −10 | `:179` | 90 | |
| 合格性判错 | −15 | `:180` | 85 | |
| **读数误差 > 1.1×LC** | `−min(30, round(err/LC×4))` | `:181-182` | **误差 1 格 (0.011) 扣 0 分** | `round(0.011/0.01×4)=round(4.4)=4 ≈` 但实测 30.500 案仅扣 30 封顶 |
| 读数误差很大 | 封顶 −30 | `:182` | **70** | **读 30.500 mm（错 0.49mm）仍得 70** |

**实测校准**（dev server 实际点击，截图 `b-04-exam-mode.png`）：
- 起手未校零(+0.02) + 未清洁 + 填「30.500」+ 勾「✓ 判定合格」→ **得分 50/100**，诊断 3 条。其中扣分 = 未校零 15 + 未清洁 5 + 读数 30 = 50 ✅ 与公式一致。
- **同时暴露一条 Lead 未列出的独立漏洞**：读数正确性是用 `readingErrorMm = 学生读数 − physics.decomposition.indicatedMm` 判定的（`telemetryBus.ts:155-157`），**不是与真值比**。因此只要学生抄袭屏幕上「量具当前示值」（`:1364-1366`），哪怕该示值已被零点误差污染，也不扣读数分。→ 满分路径 = 「抄袭示值 + 勾对 + 点校零/清洁」，**不需要任何机械操作**。

**完全不影响分数的操作（黑名单）**：切换仪器、切换工件、旋转/暂停/3× 扫查、改「截面」滑杆、改「放大」滑杆、拖动量爪/微分筒（`manualJawOpeningMm`）、改三爪装夹(C1/C3)、点「注入零点偏差」（只有在不校零时才会被 -15 波及，本身不扣）、改 λc（仅 roughness 工单的 `isCutoffCorrect` 影响文案，**不进 `scoreOutOf100`**，因为 `sampleRoughnessProfile` 只用于 `trueDim`）、CAD 探针测距、GB/T 公差计算器。

→ **结论：本平台 90% 的交互动作对分数没有影响，分数主要由"提交那一刻的 4 个开关状态 + 填写的数字"决定。** 这使"过程性评价"名不副实。

### 4.2 工具能力检查是死代码（🟠 新发现）

`evaluateMeasurementTrial` 用 `checkInstrumentCapability(spec.maxPermissibleErrorMm, ...)`（`:98, 172`）检查能力，但 `maxPermissibleErrorMm` 对**所有 8 种仪器都 ≤0.05 mm**（`vernierMath.ts:46-128`），于是比值 `= LC/公差` 恒 ≤0.5 → `compatible` **恒为 true** → 那 20 分**永远不会扣**。真正的"选错量具"知识点（用 0.05 卡尺测 IT6 孔）平台抓不到。

### 4.3 刷分与"不测量也能拿分"

**stage2 刷分**：`bestOf` 取历史最高（`curriculumMission.ts:365-368`），提交次数无上限（`recordAttempt` 无节流 `telemetryBus.ts:511-536`），题目定死（5 个固定试件 `workpieceProfile.ts:273-390`）、零点误差是固定值 0.02（`telemetryBus.ts:277`）→ **学生只要反复提交，分数单调不减**。

**stage3"不诊断也能 80+"**（🔴）：`evaluateBearingDiagnosisAttempt` 起手 100 分，只有 3 个扣分项：覆盖率<75%(−20)、装夹干扰(−15)、缺陷判错(−35)、配合选差(−25/−10)（`bearingDiagnosis.ts:347-390`）。而：
- 覆盖率只需"旋转 20 秒"（`WorkbenchCanvas.tsx:605-615` + `handlePolarSample` 填满 72 桶）；
- 装夹干扰可用一个按钮消除：「卡盘归零调正」→ `setChuckClamping(0,0)`（`MetrologyWorkbench.tsx:1538`）；
- 缺陷类型只有 4 个选项，`fatigue_spalling` 是**默认值**（`MetrologyWorkbench.tsx:233-234`）且正好是失效轴承的正确答案（`bearingDiagnosis.ts:362-366`）；
- 配合默认 `k6 + P5`（`:235-236`）→ `simulateBearingFitAssembly` 判 `optimal` 不扣分。
→ **一个完全不看波形、直接点「装夹→扫查→提交」的学生拿 100 分。**

**总分天花板（不测量，实测）**：阶段 01 默认 100（不改就是满分）→ 25 分；阶段 02 三工单**读数留空提交**，塞规走真值 fallback 实测 80 分、其余仪器 `scoreOutOf100=null`（按 0 计入 `bestOf`），但 `completed` 三项全真（B-05b）→ S2 ≈ 27 分；阶段 03 如上 100 分 → 35 分。**合计 = round(100×0.25 + 27×0.4 + 100×0.35) = 71 分，评级「合格 (C)」**——而学生一次测量都没做。这是最需要向教师如实说明的一条。若学生在阶段 02 再顺手点一下「擦拭被测基准面」（+5 分）与「一键零位校准」（+15 分），S2 升到 100，**总分 100 分「优秀 (A)」**——全流程约 12 次点击、零技术含量。

### 4.4 盲测 `isExamMode` 泄题通道全清单（逐条给行号）

`isExamMode` 全仓仅 8 处引用（`grep` 确认），实际生效的只有 **3 处隐藏**：

| # | 通道 | 盲测下状态 | 行号证据 | 泄题内容 |
|---|---|---|---|---|
| A | 「实时物理采样」数字卡 | **已隐藏** ✅ | `MetrologyWorkbench.tsx:1360` | 示值/真值/刻度分解/行程/总系统偏差 |
| B | limit_gauge 结论卡 | **已隐藏**（换成提示语）✅ | `:1325-1340` | 通/止规通过与否的 `summaryZh` |
| C | 粗糙度 λc 反馈文案 | **已隐藏** ✅ | `RoughnessProfileChart.tsx:126` | `isCutoffCorrect` 对错 |
| **D** | **粗糙度 Ra/Rz/Rmax 数值** | **🔴 仍显示** | `RoughnessProfileChart.tsx:109-124`（**不在** `!isExamMode` 分支内） | 实测（`b-06-exam-roughness.png`）：盲测下仍显示 `Ra: 0.56 μm / Rz: 2.23 / Rmax: 2.32` —— **这就是答案**，学生抄进去即满分 |
| **E** | **工件轮廓基准指标卡**（RONt/TIR/最小两点径/最大两点径） | **🔴 仍显示** | `MetrologyWorkbench.tsx:1498-1508` | 实测盲测下仍显示「RONt 圆度 6.6 μm / TIR 13.0 μm / 最小两点径 / 最大两点径」→ 直接读出被测直径与圆度 |
| **F** | **左上 3D 状态胶囊** | **🔴 仍显示** | `MetrologyWorkbench.tsx:904-907` | 「{试件名} · RONt 6.6 μm」悬浮于 3D 视图之上，盲测下仍然可见（截图 `b-04` 左上） |
| **G** | **旧提交记录 `attempt-feedback-card`** | **🔴 仍显示** | `:1470-1494`（无 exam 判断） | 上次的「量具当前实际示值为 30.020」+ 得分，盲测中可反复查看 |
| **H** | **诊断 Tab 极坐标面板** | **🔴 完全不受控** | `PolarRoundnessChart.tsx` 全文无 `isExamMode` prop；渲染于 `MetrologyWorkbench.tsx:1513-1517` | TIR / RONt / C1 / C3 四数值 + `signatureSummaryZh`（直接写"典型疲劳剥落坑"）→ **阶段 03 的答案** |
| **I** | **3D 缺陷热力图** | **🔴 不受控** | `WorkbenchCanvas.tsx:386`（`colorHeatmap: true`）+ `:385`（`visualGain`） | 缺陷位置按偏差变色，肉眼可见"哪里坏、坏多大" |
| **J** | 左上「辅助数字透视」开关按钮 | 🟡 仅 `disabled` | `:1293` | 用 DevTools 改 disabled 即可重开（前端防护天然可绕） |
| **K** | 刻度微距 3D 模型 | 🟡 正确保留（这是设计意图） | `:1394-1396` | 应保留 |

**实测确认（puppeteer 在盲测下读 DOM 文本）**：
```
EXAM mode still shows "被测真值": false     ← A 生效
EXAM mode still shows "量具当前示值": false  ← A 生效
EXAM mode still shows "RONt": true          ← E/F 泄露
EXAM mode still shows "最小两点径": true     ← E 泄露
EXAM mode still shows "最大两点径": true     ← E 泄露
```

**另有一个"防作弊"反向漏洞**：盲测模式是学生**自己按按钮**打开的（`MetrologyWorkbench.tsx:728-737`），且可以随时关掉（`toggleExamMode` 无守卫，`telemetryBus.ts:473-492`）。**没有任何"开考后不可退出"的机制** → "盲测"是学生自愿行为，不是考试约束。

### 4.5 防刷新/防刷分/单次提交/导出/教师端 —— 逐项结论

| 要求 | 结论 | 证据 |
|---|---|---|
| 题组随机化 | ❌ **无**。5 个固定试件、固定零点误差 0.02、固定 λc 推荐值、4 个固定缺陷选项 | `workpieceProfile.ts:273-390`；`telemetryBus.ts:277`；`limitGaugeAndRoughness.ts:235-237` |
| 计时 | ❌ **无** | 组件层无 `setInterval`/计时 state |
| 防刷新 | ❌ **无** | `create()` 无 `persist`；`grep localStorage` = 0 |
| 单次提交限制 | ❌ **无**。`recordAttempt` 无节流、无次数上限 | `telemetryBus.ts:511-536` |
| 成绩导出 | 🟡 **有**，3 种（.md / .json / window.print） | `Stage4DeliverableView.tsx:166-206, 233-266` |
| 证据链 | 🟠 **部分**。json 含 attempts/polarAnalysis/stage1~3Eval，但 `attempts` 每条**有 timestamp**（`telemetryBus.ts:516`）✅；不过全局 `events` 流水（40 条上限 `:322`）**未导出**，S1 的 4 次选择历史**未记录**（只有最终快照） | `Stage4DeliverableView.tsx:185-196` |
| 学号/班级登记 | 🟠 **形式化**。硬编码默认 + 可随意改 | `Stage4DeliverableView.tsx:69-71` |
| 教师端后台 | ❌ **无**。整个 `src/app` 只有 `page.tsx`(5 行) / `lab/page.tsx`(5 行) / `layout.tsx` | `src/app/**` 文件清单 |
| 学生身份持久化 | ❌ 姓名/学号存在组件 state，切到其他 Tab 也随组件卸载丢失（`activeStage` 切走即卸载 `Stage4DeliverableView`，`:858`） | `Stage4DeliverableView.tsx:69-71` |

**盲测整改建议（按优先级）**：① 把 D/E/F/G/H/I 全部纳入 `isExamMode` 守卫（D/E 注意保留"读数需自己算"的教学意图，可只显示波形不显示数值）；② 「考核模式」改由 URL token 或教师口令开启，开启后**锁定不可退出**并记录开始时间；③ 与 B-01 的 persist 合并，写入 `examStartedAt`。

### 4.6 读数输入框校验（专项）

| 项 | 现状 | 行号 |
|---|---|---|
| 类型 | `<Input type="number" step="0.001">` | `:1426-1428` |
| 空值 | 允许 → `readingNum = null`；**limit_gauge 会偷偷填真值**，其他仪器 `scoreOutOf100 = null`（不扣分也不给分，但 attempt 仍入库并计 `completed`） | `:458-469`；`telemetryBus.ts:154` |
| NaN | `Number('abc')` 在 number input 无法输入；`Number.isFinite` 不足时置 null —— 无显式提示 | `:459` |
| 负数 | **无校验**。输入 `-5` 会进入 `readingErrorMm` 计算并触发扣分，但不会提示"读数不可能为负" | 全文无 `<0` 检查 |
| 超量程 | **无前端校验**。输入 `9999` 只按误差扣到 0 分，没有"超量程请换量具"的拦截 | 同 |
| 单位 | 输入框**无单位标签**，只有 placeholder「例如 30.009」/「填报实测 Ra (μm)」 | `:1428-1434` |
| 小数位 | 无约束（可填 30.0001234） | `:1427` |
| 提交后可改 | ✅ 可无限次改并再次提交（每提交即新增一条 attempt） | `:1440-1447` |
| 提交确认 | ❌ 无二次确认、无"提交后不可撤销"提示 | `:1443` |

### 4.7 合格性判定（pass/reject）

- **非强制**：`studentVerdict` 可为 `null` 提交（`MetrologyWorkbench.tsx:513`），此时 `verdictWrong` 恒 false（`telemetryBus.ts:140`），**只损失最多 15 分**而非阻止提交。
- **🔴 roughness 工单勾「超差报废」永远会被判错**（实测）：`toleranceMaxMm = currentWorkpiece.roughnessRaUm`、`trueDimensionMm = 实测 raUm`，而实测 Ra 恒小于标称 → 真值永远合格。实测 Ø28 h9（Ra 标称 3.2 μm、实测 2.90）勾 Reject → 判「合格性判研有误」，且**提示语单位错乱**：「标准极限尺寸 [0.000, 3.200] **mm**，被测特征真值 2.900 **mm**」（实际是 μm，`telemetryBus.ts:145` 写死 `mm`）。学生会被这条错误单位误导。
- **与读数分开计分** ✅（`:180` 独立 −15）—— 这一点设计正确。
- 判定按钮是**可取消的 toggle**（`MetrologyWorkbench.tsx:1454, 1463` 点了再点变 null），学生可在提交前反复切换，无记录。
- 判定真值依据 `activeWorkpieceTolerance`（`:346-361`），而该值对 `Bearing-P0/P5` 走 `getBearingBoreTolerance`，对 k6/H7 走 `calculateToleranceBand` ✅ 逻辑正确。

---

## ⑤ 完成一次实训的点击量/耗时估算 & 最易卡点

### 5.1 主路径点击估算（guided，不做任何错误）

| 环节 | 最少点击 | 说明 |
|---|---|---|
| 跳过欢迎弹窗 | 1 | |
| 阶段 01 | 1（直接锁定，参数已满分） | 若认真改 8 项 ≈ 10 |
| 阶段 02 工单 2-1 | 装夹 1 + 清洁 1 + 装杆 1 + 校零 1 + 取杆 0（校零自动取下 `telemetryBus.ts:351`）+ 拖量爪 1 + 判合格 1 + 填数 + 提交 1 ≈ **7~8** | |
| 工单 2-2（limit_gauge） | 装夹 1 + 选 T/Z 2 + 轻推 1 + 判合格 1 + 提交 1 ≈ **6** | |
| 工单 2-3（粗糙度） | 装夹 1 + 选 λc 1 + 清洁 1 + 判合格 1 + 填 Ra + 提交 1 ≈ **6** | |
| 阶段 03 | 点进入 1 + 装夹 1 + 扫查 1 + **等 20 s** + 选缺陷 1 + 提交 1 ≈ **6** | 覆盖率≥85% 需要 `3×` 转速下约 15-25 s |
| 阶段 04 | 进入 1 + 填学号 0（有默认值）+ 导出 1 ≈ **2** | |
| **合计** | **≈ 30 次点击 + 约 55–75 秒等待** | |

**耗时**：熟练学生 **6–10 分钟**；第一次做的学生 **25–40 分钟**（主要在适应"右侧面板从上到下"的操作顺序和 3D 拖拽）。
**教师视角的问题**：6 分钟就能拿满分的"实训"，不足以构成"一次实训测试"的时长门槛。

### 5.2 学生最容易卡住的 5 个点（按实际摩擦排序）

1. **🔴 完全不知道"读数要自己填"** —— 屏幕上有「量具当前示值: 30.026 mm」（`:1364-1366`），99% 的学生会直接抄。这不是学生的问题，是设计把答案摆在明面上（§4.4-A）。
2. **🔴 不知道校零/清洁/锁紧会影响分数** —— 面板里 4 个按钮与 4 个工单的因果关系**从未被解释**（欢迎弹窗与导览均未提），学生把"一键零位校准"当成装饰按钮；且没有"不点会怎样"的即时反馈。
3. **🟠 阶段 02 的工单与右侧面板错位** —— 工单卡在**顶部横幅**（`GuidedMissionHeader.tsx:216-259`），操作面板在**右侧 aside 的「测量与判研」Tab**（`MetrologyWorkbench.tsx:1001-1509`），中间隔着整个 3D 视口。学生在横幅点「点击装夹」后，视线要横跨屏幕回右侧继续操作；且切 Tab 会改变 `labMode`（`:969-978`）→ **3D 里的量具会消失**，学生以为实验坏了。
4. **🟠 阶段 03 不知道要等多久** —— 「3-2 360° 扫查」显示「采集中 xx%」但没有预计时间（`GuidedMissionHeader.tsx:356-363`），≥85% 才 `scanReady`，而"覆盖率"这个指标的来历（72 个角向桶）无任何解释。且 `polarSamples` 是粘性的（`MetrologyWorkbench.tsx:307-331` 按 5° 桶覆盖），学生若先停转再手动分度会得到稀疏点集。
5. **🟡 阶段 01 一进来就是 100 分** —— 学生会认为"这个平台只要点下一步就好"，形成错误的操作预期（B-18）。锁定后再回来改分数不生效（B-02），学生会陷入"我怎么改分都不变"的困惑。

---

## ⑥ 对照评审标准的差距（简表）

| 标准要求（国家级虚仿一流课程 / 工程教育认证） | 平台自评 | 依据 |
|---|---|---|
| **能实不虚、以虚补实**（虚拟不可替代的真实操作应被保留） | 🟠 | 3D 拖量爪/微分筒 ✅ 真实；但校零、✔装杆、塞规施力、触针扫描均为单点按钮（B-12/13/14） |
| **实验目标明确、步骤可循** | 🟡 | 4 阶段 + 3 工单结构清晰 ✅；但无步骤清单/指导书，工单与操作面板割裂 |
| **过程性评价（不仅看结果）** | 🔴 | 分数由提交瞬间 4 个开关决定，绝大多数交互不影响分数（§4.1） |
| **可追溯、可复核** | 🔴 | 无持久化（B-01）、身份可伪造（B-09）、events 不导出（B-10） |
| **考核公平、防作弊** | 🔴 | 盲测 5 类泄题通道（§4.4）；刷分无上限；**71 分（"零测量"）/ 100 分（"零测量+点 5 个开关"）**（§4.3，实测路径） |
| **可重复实验、有重做机制** | 🟠 | 阶段 02/03 可重复 ✅；阶段 01 重做语义不明（B-02） |
| **学习者支持（导学、示范、FAQ）** | 🟡 | 有 4 步箭头导览 ✅ + 6 张参考图纸 ✅；无示范动画、无原理讲解、无预习测验 |
| **无障碍/多端** | 🟠 | 移动端 3D 不可见（B-16）；无键盘路径、无 reduced-motion（B-23） |

---

## 附录 A：本次审计的实测记录

| 测试 | 命令/操作 | 结果 | 截图 |
|---|---|---|---|
| 沙盒首屏 | `/?sandbox=1&notour=1` | 8 种仪器全部列出；3D 千分尺正常渲染 | `b-01-sandbox-workbench.png` |
| 引导首屏 | `/` | 欢迎弹窗默认弹出；header 已显示「04 总评 25分」 | `b-02-guided-welcome.png` |
| 关闭弹窗 | `?notour=1` | 确认 `showWelcomeModal` 被跳过，直接进阶段 01（契合度 100/100） | `b-03-guided-stage1.png` |
| 弹窗键盘 | 按 `Escape` | **不关闭**（仍是 `onboarding-welcome-modal`） | — |
| 弹窗遮罩 | 点击 (40,40) | **不关闭**；因遮罩 div 无 onClick，点击落到下层页面元素 | — |
| Tab 序 | 按 `Tab` 一次 | 焦点正确落在「关闭导览」按钮（唯一带 aria-label 的元素） | — |
| 盲测 + 乱填 | 填 `30.500`、勾「合格」、提交 | 得分 **50/100**，3 条诊断 | `b-04-exam-mode.png` |
| 盲测泄露 | 盲测下读 DOM | `RONt` / `最小两点径` / `最大两点径` **仍可见**；`被测真值`/`量具当前示值` 已隐藏 | `b-04-exam-mode.png` |
| 盲测粗糙度 | 选粗糙度仪 + 盲测 | λc 反馈已隐藏，但 `Ra: 0.56 μm / Rz / Rmax` **仍可见** | `b-06-exam-roughness.png` |
| 手机视口 | 390×844 `isMobile` | 3D 视口宽 **0px**，右栏 490px | `b-05-mobile-sandbox.png` |
| 持久化 | `grep localStorage\|sessionStorage\|persist src/` | **0 命中** | — |
| 空读数提交（千分尺） | 不填数、勾 Pass、提交 | 反馈卡「得分 **-- / 100**」；**header 立刻变「已完成 1/3 项工单」** | — |
| 空读数提交（塞规） | 不填数、不清洁、直接提交 | **得分 80/100**（真值自动填充 + 判对；仅未清洁 −5、判定 −15） | — |
| roughness 勾报废 | Ø28 h9 试件，实测 Ra 2.90、标称 3.2，勾 Reject | 判「合格性判研有误」，提示语**单位写成 mm**（应为 μm） | — |
| 阶段 03 零操作 | 默认选项 + 干转满覆盖 + 提交 | **100/100** | — |

## 附录 B：与 Lead 线索的两处更正

1. **"`bore_gauge_001` 与 `inside_micrometer_001` 走同一 3D 分支" —— 不成立。** `WorkbenchCanvas.tsx:773`（`PrecisionBoreGauge3D`，自定心导桥+宝石测头）与 `:781`（`PrecisionInsideMicrometer3D`，微分筒+套筒刻度）是**两个不同组件**。同质化发生在**右侧操作面板**（共用 4 个通用按钮，无专属操作，§2.1）。
2. **"不校零+不清洁+填真值 → 72 分" —— 本次实测为 80 分**（仅未校零 −15 + 未清洁 −5）。若同时读错 0.49 mm 则为 **50 分**（截图 `b-04`）。差异可能源于测试时是否包含读数分项，建议以 §4.1 的公式表为准（该表已与实测 50 分完全对上）。
