# 审计 D：航空工程事实与《互换性与测量技术》课程标准覆盖度

> 审计对象：`/Users/wenbo/Downloads/航空`（Next.js + Three.js 的"《互换性与测量技术》3D 虚仿实验平台"，主打"航发精密计量"）
> 审计方式：**只读 `src/`**，不修改任何源码；仅在 `audit/` 下新建本文件与探针脚本 `audit/scripts/d-aero-probe.test.ts`（用项目自带 vitest 调用导出函数复现数值，10 项全部通过）。
> 审计人：auditor-d-aero ｜ 日期：2026-11-25
> 证据格式：所有结论均带 `文件:行`。数值型结论均可用
> `npx vitest run --config vitest.audit.config.mjs audit/scripts/d-aero-probe.test.ts` 复现（stdout 中有对应行）。

---

## 0. 一句话结论（TL;DR）

**"需要整改后才可以，当前状态不可以作为课程实训考核"。**
平台在"测量操作过程"层面（量具选择、校零、清洁、找最大拐点、λc 取样长度、通/止规泰勒原则、误差溯源）**做得相当扎实且有教学价值**；但支撑它"航发 / 互换性"招牌的三根柱子——**① 航空工况参数链 ② Stage 1 的公差设计 ③ 轴承配合/故障诊断**——分别存在"量级失真、伪实现、伪判据"三个层面的硬伤：

- Stage 1 名为"互换性选型与**公差设计**"（`src/components/Stage1DesignStudio.tsx:104`），实际只有 6 个下拉/按钮选项 + 一张扣分表；**极限尺寸计算、公差带绘制、配合计算、公差原则校核全部由代码后台算好并"喂"给学生**；
- 轴承外圈配合是**伪实现**：名义尺寸硬编码 62、外圈用**轴**公差带 h6、固定/游动端不区分（`src/core/metrology/curriculumMission.ts:283-301`）；
- 航空工况参数与配套插图**自相矛盾**（Ø30 轴、Ø15 轴承 6202、"15000–20000 rpm 涡喷"、"衬铜锡"、Ø30 轴却画 Ø35/7210 等），足以说明这些"航空参数"是叙事装饰而非工程数据。

---

## 1. 航空工程事实核验表

> ⚠️ **本次联网受限声明**：`web_search` 工具返回 `HTTP 402 Insufficient Balance`；`cn.bing.com` RSS/HTML 仅返回导航与无关结果；`en.wikipedia.org / zh.wikipedia.org` 均连接超时（`curl` 返回 `000`）。因此**下面凡标"⚠️需查证"的参数都未能取得可引用的一手来源**，仅给出"与公开常识的量级关系"判断，并明确建议以教材/厂商公开资料复核。**本报告不编造任何型号的具体数值**；仅引用了任务书中已列出、审计人可交叉印证量级关系的公开常见值（CFM56-7 的 N1≈3900 rpm / N2≈14400 rpm、J85 的 N2≈16500 rpm、T700 的 Np 约 1.7 万 rpm 级而旋翼约 258 rpm、Lycoming IO-360 曲轴 2700 rpm 连续 / 3000 rpm 起飞），这些请用户按本校教材复核。

### 1.1 四组工况参数

证据：`src/core/metrology/curriculumMission.ts:45-90`；界面回显 `src/components/Stage1DesignStudio.tsx:168-173`；报告书回显 `src/components/Stage4DeliverableView.tsx:107`。

| # | 工况 | 代码值（文件:行） | 工程真值/量级判断 | 结论 | 证据/理由 |
|---|---|---|---|---|---|
| A1 | 涡扇高压主轴转速 | `12,000 – 15,000 rpm`（`curriculumMission.ts:49`） | 典型大涵道比涡扇高压转子（N2）确实在 1.4 万 rpm 量级（CFM56-7：N2≈14400 rpm） | ✅ **量级合理** | `curriculumMission.ts:48-49`。但注意：这是**转子物理转速**，工程上还须配 100% N2 相对转速与"超转/慢车"工况；代码只给一个区间，未区分地面/巡航 |
| A2 ⚠️ | 涡喷转子转速 | `15,000 – 20,000 rpm`（`curriculumMission.ts:60`） | J85（T-38）N2≈16,500 rpm 落在区间内；但**并不存在"涡喷一定比涡扇转速更高"的工程规律**（大涵道比涡扇 N2 同样 1.4 万级，小涵道比涡喷风扇/低压转子可能更低） | ⚠️ **需查证，且"比涡扇更高"无依据** | `curriculumMission.ts:57-66` 用"军用超音速涡喷"作卖点；`missionBriefZh` 称"超高转速"，与 A1 的 12–15k 并未拉开本质差距；建议改为"某型小涵道比涡喷的**高压转子** 16,500 rpm（相对 100% 转速）"并注明来源 |
| A3 | 涡轴"**动力输出主轴**"转速 | `9,000 – 14,000 rpm`（`curriculumMission.ts:71`） | **这是一处概念混淆**。涡轴发动机有两根性质完全不同的轴：① 动力涡轮轴（Nf/Np，一万多 rpm 级，**位于主减速器之前**）② 发动机**输出轴**（经主减速器后，旋翼侧仅几百 rpm，如 ≈258 rpm 量级）。代码把①的转速贴在了名字写着"动力输出主轴"的②上 | ❌ **概念混淆（高置信）** | `curriculumMission.ts:69-71` 名称"重型武装直升机涡轴动力输出主轴" + `:76-77` 描述"主减速器端输出扭矩极大"——"主减速器端"就是低速大扭矩端，与 9,000–14,000 rpm 自相矛盾。**正确写法**：应拆成"动力涡轮轴 Nf ≈1.7 万 rpm（低扭矩、高转速）"与"输出轴 ≈200–300 rpm（大扭矩、花键传扭）"两个分支，并明确指出花键配合出现在**哪一根轴**上 |
| A4 ⚠️ | 活塞发动机曲轴 | `2,400 – 5,500 rpm`（`curriculumMission.ts:82`） | 通航水平对置（IO-360 级）连续≈2700 / 起飞≈3000 rpm；5500 rpm 只有高转速汽车/特技机型才能达到 | ⚠️ **上界偏高、需查证** | `curriculumMission.ts:81-82`；`missionBriefZh`（`:87-88`）说"中低转速"却给 5500 rpm 上界，内部不一 |
| A5 ⚠️ | 工作温度 | 165 / 185 / 140 / 95 ℃（`curriculumMission.ts:52,63,74,85`） | 若指**轴承腔滑油温度**，公开资料常见区间约 120–220 ℃（民用涡扇偏低、军用/高速偏高）。165/185 ℃ 落在合理区间内；**95 ℃ 对活塞机偏高但用于"辅轴/曲轴"尚可** | ⚠️ **需查证，但未标注物理含义** | 代码字段名只叫 `operatingTempC`（`curriculumMission.ts:40`），全项目**没有一处说明这是"滑油进口温度 / 轴承外圈温度 / 环境温度"**。这个温度恰恰是后面"游隙损失 ΔGr"计算的物理驱动量，`bearingDiagnosis.ts:262-264` 却**根本没用它**——见 §2.3 |
| A6 | 径向/轴向载荷 | Fr 18.5 / Fa 24.0 kN 等（`curriculumMission.ts:50-51,61-62,72-73,83-84`） | **未说明是"单个轴承、一组轴承还是整机推力"**。若按"整机推力"，CFM56-7 级起飞推力约 100 kN 量级，24 kN 说得过去；若按"Ø30 轴上的单个轴承"，则严重不合理（见 §2.2 的载荷核算） | ❌ **物理含义缺失 + 与轴径严重不匹配** | 字段只有 `radialLoadKn / axialThrustKn`，无任何范围/归属说明（`curriculumMission.ts:38-39`）；而 Stage 1 的轴承全部按 `nominalShaftMm: 30` 级计算（`curriculumMission.ts:236-241`），见 §2.2 |

### 1.2 参数与配套插图的自相矛盾（这是"伪航空"最硬的证据）

| # | 矛盾点 | 代码/素材证据 | 说明 |
|---|---|---|---|
| B1 | Stage 1 全程 Ø30 轴，但装配图标注 **Ø35mm 轴颈 / 7210AC（Ø50 内径）** | Stage1 名义尺寸 `sel.nominalShaftMm` 固定 30：`Stage1DesignStudio.tsx:340`、`:407` 只**显示** `Ø{selection.nominalShaftMm}`，**无任何输入控件**（整个 Stage1 面板 `Stage1DesignStudio.tsx:95-508` 中 `nominalShaftMm` 恒为初始值）；素材 `public/result-turbojet-angular-transition-spline-helical.jpg` 标注"轴承型号7210AC / 配合公差H7/js6"（7210 内径=50 mm），`public/result-turboshaft-tapered-clearance-spline-helical.jpg` 标注"轴颈直径φ35mm" | 学生看到"我的设计图纸"，图上标的却是另一台机器的尺寸 |
| B1' | **预填的 `rationaleNote` 把"Ø30 主轴 + 24 kN 推力 + P5 角接触"写成既定事实** | 初始 selection 就把 `nominalShaftMm: 30` 与 `axialThrustKn 24` 同时出现，且文案自称"选用 P5 级角接触球轴承配 Ø30 k6 ... 座孔 Ø62 H7"（`src/components/MetrologyWorkbench.tsx:200-213`） | 这是**开发者自己都没算过载荷的"标准答案"**：Ø30 轴上 24 kN 单向推力远超单列角接触球轴承静承载（§2.2）。该默认文案会**直接进入最终报告书**（`Stage4DeliverableView.tsx:112`），等于把虚构结论印在交付物上 |
| B2 | 轴承选项写"6200 系列"，实际 3D 预览是 **6202 开式轴承（Ø15×Ø35×11）** | 选项文案 `Stage1DesignStudio.tsx:44`（`深沟球轴承 (6200 系列)`）；3D 预览映射 `curriculumMission.ts:322-327`（`bearing_6202_open_simple`）；尺寸 `src/core/assets/partCatalog.ts:27`；且**非角接触时一律回落到 6202/F6001**（Ø15/Ø12 内径），与 Ø30 轴完全配不上 | "所选方案不影响任何真实几何"的直接证据，详见 §3.1 |
| B3 | "航空高速主轴"却用**开式、无保持架强化、无瓷球/无特殊保持架**的通用 6202 轴承 | `partCatalog.ts:26-35`；插图 `public/angular-contact-bearing.jpg` 为球轴承但无任何保持架材料/精度标识 | 航发主轴轴承的核心知识点（材料 M50/M50NiL、保持架、喷油润滑、陶瓷球、内外圈特殊设计）**全部缺失**；用通用产品图冒充航发轴承 |
| B4 | 素材图上出现 **"衬铜锡"** 与 **"间隙h7配合 / 齿轮螺旋角15°/20°"** 等 AI 生成式伪标注 | `public/result-turboshaft-tapered-clearance-spline-helical.jpg`（仔细看图内文字："间隙h7配合"、黄铜色衬套） | "衬铜锡"是伪术语（应写"锡青铜"或"ZQSn"牌号）；用户在报告书里会把这些当作"工程图纸标注"引用 |
| B5 | 同一套"结果图"里，**齿轮/花键/轴承数量和布置与任何真实航空发动机都不对应** | `public/result-*.jpg` 共 15 张（`curriculumMission.ts:118-134`），全部是"4 个齿轮 + 多根平行轴 + 若干轴承"的**减速器/试验台**风格布置；真正的涡扇/涡喷主轴是**同心套轴**（LP/HP 双转子），**没有外置平行轴齿轮** | 涡扇/涡喷条件下选"斜齿圆柱齿轮"在物理上不可能装在主轴上（见 §2.1），但图里画的就是齿轮箱 |

### 1.3 插图的真实性判定（抽查 5 张，用 read_image 逐张看图）

判定标准：① 是否有标准工程标注（尺寸线、基准符号、公差框格、表面结构符号）② 是否有投影/剖视/线型规范 ③ 是否有 AI 常见的文字错误、几何错误。

| 图 | 内容 | 判定 | 关键观察 |
|---|---|---|---|
| `public/result-turbofan-deepgroove-interference-plain-straight.jpg` | "深沟球轴承 / 主轴 / 平键连接尺寸"三栏总装 | ❌ **AI 生成示意图，非工程图** | 文字标注"过盈k6配合"重复 3 次且引线指向**轴承外圈/齿轮**；标题写"平键连接**尺寸**"但**全图没有任何尺寸数字**；轴承内外圈被画成"螺纹状"假同心套；右下角齿轮"孔"与"完整齿轮"标注逻辑错误；**无一处公差框格、基准符号、表面结构符号** |
| `public/result-turbojet-angular-transition-spline-helical.jpg` | 角接触球轴承 + 花键 + 斜齿轮 | ❌ AI 生成 | "过渡js6配合段"与"过过js6配合"（**重复错字**）并存；"轴承型号7210AC"与 Ø30/Ø35 轴径矛盾；标注"齿轮螺旋角20°"却**没有任何螺旋角标注线**；"H7/js6"作为**一个**配合写法本身就不规范（应写 Ø50 H7/js6） |
| `public/result-turboshaft-tapered-clearance-spline-helical.jpg` | "圆锥滚子轴承 / 间隙h7配合 / 轴颈φ35mm" | ❌ AI 生成 | 标题"圆锥滚子轴承"引线指向的零件**明显是球轴承**；"间隙h7配合"把**轴**公差带 h7 用在轴承外圈上（正是 §2.1 伪实现的视觉版本）；"衬铜锡"伪术语 |
| `public/result-piston-deepgroove-interference-plain-straight.jpg` | 活塞机曲轴/齿轮分解图 | ❌ AI 生成 | 标注"装配公差±0.02mm"——**± 是尺寸公差写法，此处应对"配合"给出 H7/k6 之类的配合代号**，属于概念级错误；"键宽8mm / 齿轮模数2.5"与主界面无任何联动 |
| `public/engine-turbofan.jpg` | 文件名叫"涡扇发动机" | ❌ **完全不是涡扇发动机** | 图内是**圆锥滚子轴承分解示意**（滚动体/内圈/外圈/保持架），而且**保持架与外圈引线标反了**。`Stage1DesignStudio.tsx:181-185` 把这个图当作 `ENGINE_CONDITIONS.turbofan.imageUrl`（`curriculumMission.ts:53`）显示在"选择航空发动机服役主轴工况"卡片里 |
| `public/angular-contact-bearing.jpg` | 选项卡片配图（`Stage1DesignStudio.tsx:39`） | ⚠️ AI 生成，且**几何错误** | 只有一圈球在"内圈沟道里"，接触角 25° 标在**内圈倒角处**而不是球与沟道的法线夹角；两处红色尺寸线**无任何数字** |
| `public/engine-turboshaft.jpg` | 涡轴主轴系统 | ⚠️ AI 生成渲染 | 有"大扭矩输出方向"箭头，但同样**没有任何轴径、转速、轴承型号标注**；"精密轴承系统"引线指向一个圆柱滚子+球混合的**不存在的构型** |

**影响**：Stage 1 的学生看到的是"方案契合度 100/100 + 一张看起来很像图纸的图"，实际那张图与他的选择**零关系**（只由 `engineKind/bearingKind/fitToken/keyToken/gearToken` 拼文件名查表，`curriculumMission.ts:139-174`）。这是"伪交互 + 伪工程图"的典型，详见 §3.1。

---

## 2. 选型与诊断逻辑的工程合理性

### 2.1 轴承**外圈**配合：`housingFitEval` 是伪实现（Lead 已确认，此处展开）

**代码**（`src/core/metrology/curriculumMission.ts:280-301`）：

```ts
housingBand = calculateToleranceBand(sel.housingToleranceSymbol, 62);   // :283
housingFitEval = evaluateFit(62, housingBand.symbol, 'h6');             // :287
if (housingFitEval.fitCategory === 'interference') { score -= 10; ... } // :288-294
```

**四处硬伤**：

1. **名义尺寸硬编码 62**（`:283`, `:287`）：与 `sel.nominalShaftMm` 完全脱钩。学生选 Ø30 轴，座孔仍按 Ø62 算。探针实测：`nominalShaftMm=30` 与 `=50` 输入下，`housingFitEval.nominalMm` **都是 62**。
2. **用"轴"公差带 h6 代表轴承外圈**（`:287` 第三参 `'h6'`）：轴承外圈是**内尺寸件**（外径），其偏差 ΔDmp **上偏差为 0、下偏差为负**（GB/T 307.1 / ISO 492）；而 h6 在 `evaluateFit` 里被当成"轴"放进 `shaft.upperUm - hole.lowerUm` 计算（`gbTolerance.ts:199-202`），方向是对的（负偏差 = 更紧），**但数值完全错**：Ø62 的 h6 = 0/−19 μm（探针实测），而 Ø62 轴承（50–80 尺寸段）ΔDmp：P0 = 0/**−15**，P6 = 0/−12，P5 = 0/−9（`gbTolerance.ts:245`，探针实测）。**h6 把外圈做得比国标更"瘦"19 μm**，导致过盈量系统性高估约 4 μm、间隙系统性偏大。
3. **固定端 / 游动端完全不区分**（`:288-300` 整段）：代码注释 `:280` 写了"Outer ring stationary load -> H7 or JS7 transition/float"，但**判定只看 `fitCategory === 'interference'`**，滑成"任何过盈就扣 10 分"。真实工程里：
   - **固定端**：外圈须**小过盈/紧过渡**（如 K7、M7、JS7 偏紧侧）防外圈爬行（creep），且**必须配挡肩/端盖轴向定位**；
   - **游动端**：外圈须**间隙/松过渡**（H7、G7、JS7 偏松侧）允许热膨胀轴向游动，否则轴承"预紧至卡死"。
   这恰恰是滚动轴承配合章节最有教学价值的题型，**平台完全没有**。
4. **判定阈值与工程实践脱节**：真实的轴承配合是按"**载荷类型（旋转/静止套圈 + 载荷方向）+ 载荷强度 C/P + 温升**"查表（SKF/NSK/FAG 推荐表、GB/T 275 附录），而不是固定 `fitCategory` 三分类。平台把"工程查表"简化成"过盈/过渡/间隙"三分，且**不做温升修正**（`operatingTempC` 字段根本没有传进任何配合计算）。

**探针实测（复现 §2.1 结论）**：

| 座孔选项 | 代码判定（外圈=h6@62） | 正确应为（外圈 ΔDmp P0 = 0/−15 @Ø62） | 结论 |
|---|---|---|---|
| H7 | 间隙配合 Xmax=49 Xmin=0 | 间隙 Xmax=45 Xmin=0 | 拓扑对，数值因 ΔDmp 错而偏大 4 μm |
| JS7 | 过渡 Xmax=34 Xmin=−15 | 过渡 Xmax=30 Xmin=−15 | 同上 |
| **K7** | **过渡** → **不扣分** | 过渡（与 P0 外圈 Ymax=21 Ymin=−24 量级）| K7 是**固定端**常用，但代码在"游动端语境"（注释 `:280`）下判它 pass，**注释与判定不一致** |
| **N7** | **过渡** → **不扣分** | 过渡（与 P0 外圈 Xmax=10 Ymax=39） | N7 实际是**最紧的一档**（座孔下偏差 −39 μm），代码因外圈用了 −19 而把它算成"过渡"，**没有触发扣分**；即：选了"明确说过紧"的选项仍不告警 |
| N7 的扣分逻辑 | 只有 `fitCategory === 'interference'` 才扣 | —— | 探针：四个选项 H7/JS7/K7/N7 **score 全部 100**，5 项发现里座孔一项恒为 pass/warn，**"外圈配合"这一知识点事实上不存在评分** |

> 正确实现（建议）：`evaluateFit(nominalBoreMm, housingHoleSymbol, outerRingDmpSymbol)`，其中 `outerRingDmpSymbol` 由轴承型号的外径查 GB/T 307.1 表取得（先生成 `ToleranceBandResult{kind:'hole', upperUm:0, lowerUm:−Δ}`），名义尺寸 = 轴承**外径**（由型号决定，不是硬编码）；并增加 `mountingRole: 'fixed' | 'floating'` 单选，固定端与游动端各给一套推荐与扣分规则。

### 2.2 Ø30 主轴 + 24 kN 轴向推力：整个 Stage 1 任务背景在物理上不成立

**代码**：Stage 1 名义轴径 `30`（`Stage1DesignStudio.tsx:340` 显示 `Ø{selection.nominalShaftMm}`；`curriculumMission.ts:237` 传入 `nominalBoreMm: sel.nominalShaftMm`），工况轴向力 `24.0 kN`（`curriculumMission.ts:51`）。

**量级核算**（保守，仅用公开常识的静载荷估算方法；**未引用任何未核实的具体厂商 Coa 值**）：

- Ø30 轴上可能装的轴承：6206（Ø30×Ø62×16）或 7206（Ø30×Ø62×16，α=25°）。**注意：这个错误与 §2.1 的"Ø62"恰好吻合，说明作者脑子里想的是 6206，但把内径参数写死成 30 却从不校验对应关系**。
- 6206 级单列深沟球：静径向额定载荷 Co 约在 **10 kN 量级**（⚠️需查证具体值，见 §附录 B；公开产品页常见 11 kN 上下），而 GB/T 4662 / ISO 76 对深沟球只给出**径向**静额定载荷 Co、**不给轴向静承载**（轴向能力须按接触椭圆边界另算，一般远低于径向）—— 因此 **24 kN 单向轴向推力在 Ø30 轴上是 2 倍以上的过载**。
- 7206B 单列角接触：**单个接触对只能承受单向轴向**，静轴向能力量化到"十几 kN 级"也就是"过载"边界；**24 kN 单向推力必须用背对背/面对面**成对**（DT 或 DF）结构**，单只轴承受不了，且预紧后会更差。代码只选"角接触球轴承"类型，**没有任何成对/单只、接触角大小、预紧方式的选择**（`Stage1DesignStudio.tsx:36-41`）。
- 结论：**Ø30 轴配 24 kN 轴向推力，在 12k–20k rpm 下已经超出通用球轴承的许用范围**；真实航发用 Ø100–200 mm 主轴配多个大接触角球/圆柱滚子轴承对。**因此 Stage 1 的"任务背景"是虚构的**——即便学生选对了"角接触球"，也只是命中一个被作者预设的伪答案。

**加分项（平台这里做对了一半）**：`curriculumMission.ts:212-215` 提示深沟球"接触椭圆截断"，方向是对的；但**没有给出任何数值核算**（C/P 比、静载荷率、接触椭圆长短半轴），学生无法验证"为什么截断"。

### 2.3 选型判定逻辑的其它争议

| # | 代码 | 问题 | 建议 |
|---|---|---|---|
| C1 | `hasSignificantAxialForce = cond.axialThrustKn > 10 \|\| sel.gearKind === 'helical_gear'`（`curriculumMission.ts:192-193`） | 把**整机气动推力**与**斜齿轮附加轴向力 Fa = Ft·tanβ**混为一谈；两者数量级、方向、随工况变化完全不同。且航发**高压主轴通常由花键/套齿联接，不带外置斜齿轮** | 应拆成 `axialFromThrust` 与 `axialFromGear` 两个量，且对 turbofan/turbojet 禁止出现"齿轮"选项（见 B5） |
| C2 | 高转速下选圆锥滚子"必然"扣 22 分（`curriculumMission.ts:202-208`） | 结论过于绝对：涡桨/涡轴**主减速器与发动机输出轴**普遍用圆锥滚子；且"剧烈滚子端面滑动发热与保持架离心抱死"应给出**dmn 值**（节圆直径×转速）与**极限转速系数**依据，而非断言 | 设一个"输出轴/减速器轴"分支允许圆锥滚子，并给出 dmn 校核 |
| C3 | 深沟球扣 16 / 圆锥扣 22 / 平键扣 15 / P0 扣 12（`curriculumMission.ts:203,210,266,305`）等 | **全部是硬编码魔数**，无任何 AHP/Delphi/教学大纲出处；且**同类错误扣分不统一**（同是"不合适"，深沟 16 / 圆锥 22，差 6 分）；`score -= hasSignificantAxialForce ? 16 : 8`（`:210`）使同一选项在"齿轮类型"变化时扣分跳变 | 应给出评分细则表（附权重依据：课程目标 × 课内学时），并把"单项扣分"改成"按课程目标维度的等级评分（Rubric）" |
| C4 | "P0 级易激发转子临界转速**共振**"（`curriculumMission.ts:270`） | **物理表述错误**：轴承精度等级（跳动）影响的是**同步/异步振动与转子动力学稳定性**，不是"临界转速本身"；共振频率由转子质量/刚度分布决定，与轴承**精度等级**无关（安装预紧/刚度会有影响，但精度等级不是主因） | 改为"P5/P4 级降低同步跳动激励，避免 n×N 阶次共振被激发" |
| C5 ⚠️ | "渐开线花键承载能力**为平键的 2–3 倍**"（`curriculumMission.ts:317`） | ⚠️**需查证**。此说法常见于教材但缺少统一出处与工况前提（齿数、齿形、材料、热处理、载荷分布）。 | 标注教材页码，或改为"同轴径下接触面积显著大于平键" |
| C6 | `P0/P6/P5` 三档精度（`gbTolerance.ts:230`、`Stage1DesignStudio.tsx:237`） | 缺 **P4 / P2**（航空主轴轴承核心档位）；缺 GB/T 307.1 除 Δdmp 外的其它精度项：**ΔBs / ΔCs（内/外圈宽度偏差）、Kia / Kea（成套径向跳动）、Sia / Sea（成套轴向跳动）、ΔDmp（外径）、VBs/VCs（宽度变动量）**。`getBearingBoreTolerance` 也只覆盖 ≤120 mm、只有 Δdmp（`gbTolerance.ts:240-251`） | 补齐精度表；对 ≤120 mm 之外的尺寸应改行抛错（目前 `:248-251` 会抛，但**必然被 Stage1 的 `catch` 兜成 H7@62**，见 §3.2） |

### 2.4 轴承配合诊断阈值（`bearingDiagnosis.ts:266-299`）

| # | 代码 | 工程真值 | 结论 |
|---|---|---|---|
| D1 | `minInterferenceUm < -2` → 判 creep（`:271`） | 真实判据是"旋转套圈的载荷方向 + C/P 比"，不是"最小过盈是否小于 −2 μm"。Ø30 P0 轴承的 Δdmp 带宽 10 μm、k6 带宽 13 μm，**−2 μm 的边界在 1 μm 舍入级**，过于精细地"冒充"工程判据 | ❌ 无出处，且量级不可靠 |
| D2 ⚠️ | `maxInterferenceUm > 35 \|\| avg > 24` → 判 spall（`:275`） | 通用 SKF/NSK 推荐过盈量多在 **0~+30 μm**（视轴径、载荷、游隙组），35/24 **有数量级上的合理性**，**但没有引用任何标准/手册出处**，且与"游隙组（C2/CN/C3/C4）"无关——C3/C4 大游隙轴承本可承受更大过盈，代码却一律判 spall | ⚠️ 量级可，出处缺失，缺游隙组维度 |
| D3 | `estimatedClearanceLossUm = max(0, maxInterferenceUm) * 0.8`（`:262-264`） | 内圈胀大导致游隙**减小**约为过盈的 **约 70~80%（薄壁内圈）**，厚壁更低——0.8 是常见经验值（**需标注出处**）；但代码**用"最大过盈"而不是"平均/典型过盈"**，会把游隙损耗系统性高估。探针：Ø30 k6 + P0 时 `max=25 μm → loss=20 μm`（**高估约 2 μm**） | ⚠️ 系数可，取 maxim 不当；并且**未扣除温升引起的游隙变化**（温升通常使内圈膨胀更大、游隙减小，与过盈方向同向叠加，代码完全缺失） |
| D4 | 只算"内圈-轴"配合（`bearingDiagnosis.ts:229-311` 全篇），外圈-座孔完全没算 | 内圈、外圈两个配合是成对的，缺一不可 | ❌ 缺失（与 §2.1 的伪实现同根） |
| D5 | `loadCase` 两个分支（`:270` / `:288`），`stationary_inner_light` 在 Stage 1/3 从未被调用（`curriculumMission.ts:240` 恒为 `'rotating_inner_heavy'`，`bearingDiagnosis.ts:392` 同） | —— | ⚠️ 死代码，说明作者本来想覆盖"静止内圈"场景但没接上 |

### 2.5 谐波诊断（`bearingDiagnosis.ts:58-218`）

| # | 结论 | 证据 |
|---|---|---|
| E1 | **1 阶=偏心、2 阶=椭圆、3 阶=三棱的傅里叶解释正确** ✅ | `bearingDiagnosis.ts:6-7, 184-199`；界面 `Stage1...` 对应文案见 `MetrologyWorkbench.tsx:425-426` |
| E2 | 去 1 阶后再算"圆度"的做法，**在方法上是"最小二乘圆心去除"的近似**，与 GB/T 7235 / ISO 12181 的 4 种圆度评定圆（最小区域 MZC、最小二乘 LSC、最小外接 MCC、最大内切 MIC）**不完全等价**；代码注释用 "RONt"（`:206`）但**没有任何评定方法的说明**，也没有 MZC 的优化 | `bearingDiagnosis.ts:144-176`（只减去 a1·cos + b1·sin，未做最小区域）；`MetrologyWorkbench.tsx:425` 把结果标成 "RONt" |
| E3 | **完全没有轴承故障特征频率计算**：BPFO / BPFI / BSF / FTF（需要 n 个滚动体、接触角 α、节圆直径 dm = (D+d)/2、滚动体直径 d）。一个"航发轴承故障诊断"模块**不含特征频率，学术上不完整** | `bearingDiagnosis.ts` 全文无 `BPFO/BPFI/FTF/BSF/contactAngle/pitchDiameter`；探针显示 `analyzePolarWaveform` 只输出 c1/c2/c3 与局部脉冲 |
| E4 | **完全缺失的其它诊断项清单**（建议最小补齐集）：① 特征频率（BPFO/BPFI/BSF/FTF）与阶次 ② 包络解调（共振解调）③ 峭度/峰值因子等时域指标 ④ 边频带（调制）分析 ⑤ 轴承故障阶次谱与 n×Z 的关系 ⑥ 转速未知时的阶次跟踪 ⑦ 保持架故障（FTF，低速段）⑧ 与转子不平衡/不对中的区分 | —— |
| E5 | "三爪夹紧压扁导致 3 阶棱圆"**物理上成立** ✅；"两点法千分尺易漏检"**物理上也成立**（探针实测：10 μm 三棱圆，2 点法直径跨差 = **0.000 μm**；10 μm 椭圆，2 点法跨差 = **40 μm**）——这个演示**非常有教学价值** | `workpieceProfile.ts:190-198`（2 点法）；`limitGaugeAndRoughness.ts:137-143`（只取 k < angleSteps/2 的成对采样）；探针 §7 |
| E6 | 但平台**没有实现三点法（V 型块）检测**；只有一句话说明（`MetrologyWorkbench.tsx:158` "V 型块或定心转台配合百分表检测棱圆度"）。**本科实验里"V 型块 + 指示表检测棱圆"是标准做法**，缺失就等于"讲了但没让学生做" | `workpieceProfile.ts` 全文无 V 型块/支持角（V-block support angle）几何；无 3 点法的传递系数（V 型块法的示值与真圆度的比值随支撑角变化，这才是本科实验的核心计算） |
| E7 | `c3Um >= 5 && c3Um > c2Um * 1.15` 判三棱（`:190`）等阈值全部**硬编码无出处**；且没有与 GB/T 1184 圆柱度/圆度公差等级挂钩（`gbTolerance.ts` 只有 IT5–IT11 尺寸公差，**没有形位公差表**，详见 §4 第 3 章） | `bearingDiagnosis.ts:187-199` |
| E8 | **"故障类型答案"是预设的，不是由波形推出来的**：`expectedFault` 完全按 `workpieceId` 查表（`bearingDiagnosis.ts:360-370`），`bearing_50_faulty_inner → fatigue_spalling`、`flange_bore_40_H7_stepped → fretting_wear`。学生**哪怕一个点都没扫**，只要猜中 workpieceId 对应的答案也能得分 | 探针 §8：空扫查（coverage=0）提交，`scoreOutOf100=45`（只扣了覆盖率 20、故障判错 35）——**这就是"盲猜也能拿 45 分"的证据** |

### 2.6 P0 0/−12 μm 超差判定的真实走向（Lead 要求核对）

结论：**这条判定在运行时根本没有走**。证据链：

1. `PRESET_WORKPIECES.bearing_50_faulty_inner` 的 `meanDiameterDeviationMm: 0.008` 与注释 `// Worn bore ~50.008 mm (exceeds P0 0..-12 μm)`（`workpieceProfile.ts:299`）、`toleranceSymbol: 'Bearing-P0'`（`:331`）都成立（探针确认 Ø50 P0 = 0/−12 μm，50.008 确实超出）。
2. 但 UI 侧`activeWorkpieceTolerance` **按 workpieceId 硬编码档位**（`MetrologyWorkbench.tsx:345-357`）：`bearing_50_faulty_inner` 一律取 P0、`bearing_50_healthy_inner` 一律取 P5，**根本不读 `spec.toleranceSymbol`**。这意味着：
   - 你在 `workpieceProfile.ts` 里改 `toleranceSymbol: 'Bearing-P5'` → **无效**（P5 会被同一个 id 分支覆盖）；
   - `spec.toleranceSymbol` 及其注释（`:299` 的"exceeds P0"）是**装饰性文案**。
3. 合格性判定用的是**"真值尺寸 vs 极限尺寸"**（`src/core/metrology/telemetryBus.ts:135-141` 的 `trueConformity` / `toleranceMinMm/MaxMm`），**不是** `meanDiameterDeviationMm` 与 Δdmp 的直接比较；也就是说，"+0.008 超差"这个**物理结论确实会通过 50.008 ∉ [49.988, 50.000] 得出**，但这条结论并非由注释所宣称的那段逻辑生成。
4. 更进一步：**该工件没有"读取 + 判定"这条路径的教具**——`SHAFT_TOL`/`limit_gauge` 的 `designSmoothLimitGauge` 对 `Bearing-P0` 的 grade 是 6（`gbTolerance.ts:257`），意味着用塞规检测"轴承内圈"，**与 GB/T 1957 的适用范围不符**（量规用于光滑孔/轴，不是滚动轴承套圈成品检验）；学生用内径千分尺测 Ø50 内孔时，`trueConformity` 读的是 `activeWorkpieceTolerance`（P0 硬编码）而不是真实件规格——由于 id 分支恰好给了 P0，**数值上碰巧对**，但这只是巧合。
5. **概念层面的对错**：把"轴承内圈的内孔"当作"轴承内径配合面"在**配合计算**上是对的（Δdmp 就是内孔直径偏差），✅；但**"P0 带宽 0/−12"与"磨损量 8 μm"做超差判定的口径错位**——`meanDiameterDeviationMm` 是**成品尺寸偏差**，而"磨损量"应是**服役后相对原始尺寸的尺寸变化**，两者混在一个字段里，语义不清（见 `workpieceProfile.ts:36-38` 字段注释："mean actual manufactured diameter deviation"）。

> **给 Lead 的结论**：`meanDiameterDeviationMm=+0.008` **确实超 P0 带宽（0/−12）**，所以"超差"这个教学结论没错；但**判定是经由 id 硬编码 P0 + 真值 vs 极限尺寸 两条间接路径得到的，`curriculumMission.ts`/`bearingDiagnosis.ts` 里没有任何"拿 8 μm 与 0/−12 直接比"的代码**——注释描述的那条判定不存在，属于注释与实现脱节，不是逻辑正确性错误。

---

## 3. 伪实现清单：哪些"看起来在算"其实没算

> 这一节直接回答用户问题"Stage 1 是设计选型题还是公差设计题"。先给出两类定义：
> - **伪交互** = UI 看起来可以选/可以改，实际上选项对结果没有任何真实影响（或只影响一张查表图片名）；
> - **伪计算** = UI 上显示了一个"工程计算值"，但它是硬编码、或缺失关键输入、或物理上不成立。

### 3.1 Stage 1 是"选项题"而非"公差设计题"——逐项对照

学生能做的**全部**交互（`src/components/Stage1DesignStudio.tsx`）：

| 步骤 | 交互 | 证据 | 真实教学性 |
|---|---|---|---|
| 1 | 点选 4 个发动机工况 | `:150-176` | 信息题（背景参数直接给，不让学生查） |
| 2 | 点选 3 种轴承 + P5/P6/P0 三档 | `:204-251` | 选择题 |
| 3 | 点选 齿轮（斜/直）× 键（花键/平键） | `:264-325` | 选择题 |
| 4 | **两个下拉**：轴颈公差带（k6/m6/js6/h6/g6/n6）、座孔公差带（Ø62 H7/JS7/K7/N7） | `:342-375` | **唯一与"公差"有关的交互**，但只是"选一个代号" |
| 4' | 自由文本 `rationaleNote` | `:383-392` | **只进报告书展示，不参与评分**（`curriculumMission.ts:179-338` 全文未使用 `rationaleNote`） |

学生**没有做**、但《互换性与测量技术》要求学生必须亲手做的操作（这是"公差设计"的定义）：

| 公差设计必须做 | 平台是否让学生做 | 证据 |
|---|---|---|
| 计算极限尺寸（上/下偏差、最大/最小极限尺寸） | ❌ 全部后台算好，只显示 | `Stage1DesignStudio.tsx:425-457` 显示 `es/ei`、`Δdmp`、过盈区间、ΔGr，**学生一次都没输入过数值** |
| 算配合的 Xmax/Xmin/Ymax/Ymin 并判断配合性质 | ❌ 后台 `evaluateFit` 算完，只回显中文类名 | `gbTolerance.ts:188-228`；`curriculumMission.ts:287-301` |
| 画公差带图（基准线、尺寸线、极限偏差、配合标注如 `Ø30 H7/k6`） | ❌ 只有一张静态 SVG（`public/fit-h7.jpg`、`fit-k6.jpg` 等，由 `MetrologyWorkbench.tsx:103-118` 的静态说明勾选） | 全项目无"学生绘制公差带"的交互 |
| 校核公差原则（独立/包容/MMR/LMR） | ❌ **完全缺失** | 全项目无 `MMR/LMR/包容要求/最大实体要求` 代码，仅 `limitGaugeAndRoughness.ts:190` 一句"超最大实体边界"文案 |
| 选择配合公差带并说明理由（**依据载荷 C/P、转速 dn、温度**） | ⚠️ 只有"选"，没有"算依据"；工况参数（kN / rpm / ℃）**没有进入任何配合计算**（`curriculumMission.ts:236-241` 也没传 `loadCase` 之外的载荷） | `bearingDiagnosis.ts:250-252` 输入只有 `nominalBoreMm / accuracyClass / shaftSymbol / loadCase`，**载荷、转速、温度全部不在输入里** |
| 校核轴承寿命 / 静载荷安全系数 / 极限转速（dmn） | ❌ 完全没有 | `curriculumMission.ts` 无 C、P、L10、n_lim 任何计算 |

**达成度评估**：Stage 1 作为"公差设计"训练，达成度约 **1.5 / 5**；作为"轴承/连接方案选型认知"训练约 **3 / 5**。**平台自己在 UI 上把它叫做"互换性选型与公差设计"（`Stage1DesignStudio.tsx:104`）和"设定配合公差带与工程选型依据(GB/T 275)"（`:334`）**——这个命名与其实际内容不符，是**学术上最需要整改的定位问题**。

### 3.2 伪计算 / 伪交互 / 硬编码清单

| # | 位置 | 伪在何处 | 证据 |
|---|---|---|---|
| F1 | `housingFitEval` | 名义尺寸硬编码 62、外圈用轴公差带 h6、无固定/游动端 | `curriculumMission.ts:283,287`；探针 §1：`nominalShaftMm=30` 与 `=50` 输出均为 62 |
| F2 | 座孔"扣分" | 四个座孔选项 **score 恒 100**，`fitCategory` 在 h6 虚假外圈下永不为 `interference`；`N7` 判"过渡"不告警 | `curriculumMission.ts:288-294`；探针 §2 |
| F3 | "结果图纸" | 由 `engineKind-bearingKind-fitToken-keyToken-gearToken` 拼文件名查表（`resolveAssemblyBlueprintUrl`），**选型不影响任何真实几何** | `curriculumMission.ts:139-174` |
| F4 | "CAD 预览" | `cadPreviewPartId` 只有 3 个值（减速器齿轮 / 6202 开式轴承 / F6001 法兰轴承），**与 Ø30 轴、与所选轴承型号无关** | `curriculumMission.ts:322-327`；`partCatalog.ts:26-58` |
| F5 | "GB/T 275 轴-轴承内圈配合**力学仿真**值" | 名字叫"力学仿真"，实际是**两行偏差相减**（`maxInterferenceUm = shaft.upperUm − bearing.lowerUm`），**没有任何力学量**（无 E、ν、无接触压力、无环向应力） | 标题 `Stage1DesignStudio.tsx:423`；公式 `bearingDiagnosis.ts:259-264` |
| F6 | `housingToleranceSymbol` 异常兜底 | `catch { housingBand = calculateToleranceBand('H7', 62) }`（`curriculumMission.ts:284-286`）——**任何**符号异常静默变成 H7，学生看到"通过"却不知为何 | `:282-287` |
| F7 | `rationaleNote` | 学生写"设计依据"→ 只出现在报告里，**不评分** | `curriculumMission.ts:179-338` 未引用；`Stage4DeliverableView.tsx:112,437` 只回显 |
| F8 | 故障诊断"答案" | `expectedFault` 按 `workpieceId` 查表（不是由波形判断） | `bearingDiagnosis.ts:360-370`；探针 §8：空扫 45 分 |
| F9 | `bearing_50_faulty_inner` 的 P0 判定 | `activeWorkpieceTolerance` 按 id 硬编码 P0/P5，**不读 `spec.toleranceSymbol`** | `MetrologyWorkbench.tsx:345-357` |
| F10 | 齿轮 "2–3 倍" 文案 | 无出处的比较性断言 | `curriculumMission.ts:317` |
| F11 | "P0 激发临界转速**共振**" | 物理因果错误 | `curriculumMission.ts:270` |
| F12 | 所有扣分魔数 | `score -= 16/8/12/22/10/15/12/25/20/35/25/10/15` 全部硬编码、无评分细则文档 | `curriculumMission.ts:203,210,250,257,266,289,305`；`bearingDiagnosis.ts:346,353,374,396,398`；`telemetryBus.ts:170-183` |
| F13 | 综合成绩"课程综合实训加权总成绩" | 25%/40%/35% 权重**从哪来？** 无教学大纲依据；且 Stage2 采用"三工单**最高分平均**"（`curriculumMission.ts:430-433`）——**同一工单反复试错不会扣分**，"最高分"机制让"试到对为止"成为最优策略（`telemetryBus.ts:511-535` `recordAttempt` 无惩罚机制） | `curriculumMission.ts:438-440`、`:430-433` |
| F14 | `getBearingBoreTolerance` | 仅 ≤120 mm、仅 P0/P6/P5、仅 Δdmp（Lead 已确认）；**更严重的是** `curriculumMission.ts` 里对 `nominalShaftMm>120` 会直接抛错（`:250-251`），Stage 1 没有任何"轴径"UI 可改，所以永远不会触发——**这个限制对学生不可见**，但一旦教师想扩到 Ø150 主轴（这才是航发主轴的真实轴径），**Stage 1 立即崩溃降级到 H7@62** | `gbTolerance.ts:240-251`；探针 §3 |

---

## 4. 课程学时覆盖对照表（对照 48 学时通用教学大纲）

> 依据：国内本科《互换性与测量技术》(机械类，通常 40–56 学时)通用大纲的 8 章结构；深度评分 **1=无，2=仅文字提及，3=有图示/演示，4=可交互且可评分，5=可交互+可评分+可纠错+含标准条文对照**。

| 章 | 应讲授 | 本项目是否覆盖 | 覆盖形式 | 深度 | 证据 | 缺失点 |
|---|---|---|---|---|---|---|
| **1 绪论与标准化** | 互换性的定义与分类；**优先数系（R5/R10/R20，GB/T 321）**；标准化的意义 | ⚠️ 部分 | 字（标题"互换性"出现在多个标题）、无独立章节 | **2** | `MetrologyWorkbench.tsx:636`、`Stage4DeliverableView.tsx:222` 只用作标题词；**全项目无"优先数系 / 基本系列 R 系列"代码与文案** | 优先数系完全缺失（这是"标准化"的数学基础，本科必讲） |
| **2 尺寸公差与配合** | GB/T 1800 标准公差 IT、基本偏差、极限尺寸、配合制（基孔/基轴）、配合的标记 | ✅ **做得最好的一章** | 交互（`fitNominalMm/HoleSymbol/ShaftSymbol` 现场算 `es/ei/ES/EI/Xmax/Xmin/Ymax/Ymin`）+ 图（`fit-tolerance-zone.svg`、`fit-h7.jpg` 等）+ 评分 | **4** | `gbTolerance.ts:14-22`（IT5–IT11 表）、`:35-51`（基本偏差表）、`:95-165`（`calculateToleranceBand`）、`:188-228`（`evaluateFit`）；UI：`MetrologyWorkbench.tsx:360-380` | ① 只有 IT5–IT11，**缺 IT1–IT4（精密件/量规）、IT12–IT18（粗加工）**；② 只有 a..s 基本偏差，**缺 t..zc**；③ 尺寸分段只到 500 mm；④ `j` 基本偏差的"按级别取值"没有真正实现（`gbTolerance.ts:44` 给的是单一数组，注释与实现有歧义） |
| **3 几何公差（形位公差）** | GB/T 1182/1184：形状公差（直线度/平面度/圆度/圆柱度）、方向（平行/垂直/倾斜）、位置（同轴/对称/位置度）、跳动（圆跳动/全跳动）；**公差原则：独立原则 / 包容要求 Ⓔ / 最大实体要求 Ⓜ / 最小实体要求 Ⓛ / 可逆要求**；公差框格标注 | ❌ **几乎完全缺失** | 仅 **1 处** 把 TIR 叫"跳动" | **1.5** | `MetrologyWorkbench.tsx:1504`、`Stage4DeliverableView.tsx:154`（TIR）；`partCatalog.ts:56,89,122` 只是静态提示文字；**全项目无 `GB/T 1182/1184` 引用，无公差框格、无 MMR/LMR、无基准体系代码** | ① 圆度只用"LSC 近似"（见 §2.5 E2），**没有 MZC/MCC/MIC**；② 无圆柱度、直线度、位置度、同轴度、跳动的**评定与判定**；③ 无公差框格标注练习；④ **公差原则完全缺失**（这是第 3 章的核心考点） |
| **4 表面结构** | GB/T 131 **表面结构代号**（Ra 的上/下限、加工方法、纹理方向）、GB/T 1031 参数（Ra/Rz/Rmax/Rp/Rv/Rsk/Rku）、GB/T 10610 取样长度与评定长度 | ⚠️ 半覆盖 | 交互（λc 选择与 Ra/Rz/Rmax 计算）+ 图（剖面曲线 `RoughnessProfileChart.tsx`）+ 评分（λc 选错扣分） | **3** | `limitGaugeAndRoughness.ts:232-236`（λc 推荐）、`:242-347`（5×λc 采样、Ra/Rz/Rmax）、`:333-335`（λc 错误提示）；UI `MetrologyWorkbench.tsx:390-393` | ① **表面结构代号（▽/Ra 标注框）完全不出现**，学生无法把 Ra 标注到图上；② **只有 3 个 λc 档（0.25/0.8/2.5），缺 0.08/8**；③ Rz 按"5 段峰谷差平均"近似，未说明 Ra 的 16% 规则/5 个取样长度取平均等标准细节；④ `feedPitchMm` 由 `roughnessRaUm` 反推（`:253`）——**用结果反推输入**，物理上是循环论证；⑤ 无 Rsk/Rku/Rp/Rv |
| **5 典型结合件公差** | 滚动轴承配合（GB/T 275/307.1）、键与花键（GB/T 1095/1096/1144/3478）、螺纹（GB/T 197）、齿轮（GB/T 10095） | ⚠️ 表面覆盖，深度不足 | 仅**选项**（轴承/花键/平键/齿轮类型）+ 原子级配合计算 | **2** | 轴承：`Stage1DesignStudio.tsx:36-41,237-251`；键/花键：`:295-325`；齿轮：`:264-293` | ① **键的尺寸与公差（键宽 b 的 h9/h11、键槽宽 JS9/N9、深度 t1/t2）完全没有**；② **花键 GB/T 3478 的齿侧配合、定心方式（大径/小径/齿侧定心）没有**；③ **螺纹（GB/T 197 中径/顶径公差、旋合长度）完全没有**；④ **齿轮（GB/T 10095 齿厚偏差、公法线、跳动、侧隙）完全没有**——`partCatalog.ts:111` 说"齿轮齿厚游标卡尺与公法线千分尺测量对象"，但**没有任何对应量具与计算**；⑤ 轴承只做 Δdmp（内圈），外圈 ΔDmp 是伪实现，精度项缺 ΔBs/ΔCs/Kia/Sia |
| **6 测量技术基础** | 测量方法分类（直接/间接、绝对/相对、接触/非接触）、量具量仪原理、**测量误差来源与分类**（系统/随机/粗大）、**测量不确定度评定（GUM / JJF 1059）**、数据处理（等精度/不等精度） | ⚠️ 误差有、**不确定度无** | 交互（倾斜/偏心/未校零/未清洁/未锁紧等多维误差逐项溯源与评分）+ 评分 | **3** | `telemetryBus.ts:110-147`（余弦倾斜/弦长/未锁紧/未清洁等误差溯源）、`vernierMath.ts:46-129`（8 种量具参数表） | ① **测量不确定度评定（A/B 类、合成标准不确定度 uc、扩展 U = k·uc）完全缺失**；② **无误差分类（系统/随机/粗大）的显性教学**（虽在文案里出现"系统误差"一词，见 `Stage4DeliverableView.tsx:482`）；③ 无数据处理（贝塞尔公式、格拉布斯准则、t 分布）；④ 量具 MPE 用的是"行业经验值"，无 JJG 标准号对照 |
| **7 典型几何量的检测** | 长度/角度/形位误差/表面粗糙度检测；三坐标测量（CMM）；**V 型块三点法测棱圆度** | ⚠️ 部分 | 交互（量具测量 3D 试件）+ 评分 | **3** | `workpieceProfile.ts:145-220`（表面采样）、`limitGaugeAndRoughness.ts:113-207`（通止规）、`vernierMath.ts:46-129` | ① **V 型块三点法没有**（见 §2.5 E6）；② **无角度测量（正弦规）、无螺纹测量（三针法）、无齿厚/公法线测量**（`references/02-metrology-and-interchangeability/` 下明明有 `exp-measurement-taper-using-sine-bar-iitkgp`、`exp-measurement-screw-threads-iitkgp`、`exp-measurement-gear-tooth-vernier-iitkgp`，**都没有被吸收**）；③ **无三坐标测量**；④ 试件只有 5 个 preset（`workpieceProfile.ts:273-390`） |
| **8 光滑极限量规** | GB/T 1957：通规 T / 止规 Z、**泰勒原则**、量规公差 T1、Z、位置要素、磨损极限 | ✅ **做得第二好** | 交互（选通端/止端、轻推/硬塞）+ 评分 + 3D 插入深度 | **4** | `limitGaugeAndRoughness.ts:36-86`（T/Z/T1 设计）、`:113-207`（泰勒原则模拟）、`:181-184`（蛮力塞入警告）；UI `MetrologyWorkbench.tsx:1040` | ① T1/Z 数值按"grade 分档"硬编码（`:39-55`），**与 GB/T 1957 表 2 的实际分档未必一致**（有 4 档合并）；② 未体现"量规**设计**"（学生只"用"量规，不"设计"量规）；③ 未做量规的磨损极限/校对量规 |

**综合覆盖率估计**：按 48 学时折算，平台能"讲清楚且能评"的约 **10–12 学时（21%–25%）**；"只是提到"的约 10 学时；**缺失 ≥ 26 学时**。**最刺眼的三处是：几何公差不教（≈8 学时）、公差原则不教（≈2 学时）、不确定度不教（≈3 学时）——这三块正好是国内《互换性》考试最难、最区分度的部分。**

---

## 5. 结论与整改优先级

### 5.1 三档结论

**结论：需要整改后可以（当前版本不可以作为课程实训考核依据）。**

- **不能直接用**的原因：Stage 1 的核心知识点（轴承外圈配合、固定/游动端、几何公差、公差原则）**要么是伪实现，要么对评分毫无影响**；航空参数与插图自相矛盾；分数分配（25/40/35）与"最高分平均"机制无教学法依据。用它**生成成绩**会把"选对选项"等同于"掌握公差设计"，是**学术上站不住的**。
- **可以整改的前提**：把 Stage 1 从"选项题"改造为"**计算题 + 校核题**"；把轴承外圈、固定/游动端、公差原则做真；航空参数换成能自洽的一组（或明确标注为"虚构教学工况"）；补齐不确定度与几何公差（至少到"能评"级别）。

### 5.2 必改清单（按优先级）

| 优先级 | 整改项 | 涉及文件 | 工作量估计 |
|---|---|---|---|
| **P0-1** | **修 `housingFitEval`**：名义尺寸改为轴承外径（由所选轴承型号推得）；外圈偏差改为 ΔDmp（GB/T 307.1，按尺寸段与精度档）；增加 `mountingRole: 'fixed'\|'floating'` 与对应推荐/扣分规则（固定端小过盈/紧过渡，游动端间隙/松过渡）；去掉 `catch` 静默降级 | `curriculumMission.ts:280-301`、`gbTolerance.ts:236-264`、`Stage1DesignStudio.tsx:67-72,358-376` | 2–3 人日 |
| **P0-2** | **Stage 1 改为"公差设计"**：学生需手工**输入/计算**极限尺寸、配合 Xmax/Xmin、判断配合性质，系统做**数值比对评分**而不是选项扣分；增加"画公差带/写配合代号 `Ø30 H7/k6`"的输入 | `Stage1DesignStudio.tsx`（重做 step4）、`curriculumMission.ts:179-338` | 5–8 人日 |
| **P0-3** | **航空工况自洽化**：明确每个载荷是"单个轴承 / 一组轴承 / 整机"；轴径改为由工况反算（如按 C/P=0.1 反推所需 C → 选轴承型号 → 外径）；涡轴拆成"动力涡轮轴 Nf"与"输出轴（经减速）"两分支；温度字段标明物理含义（滑油进口/外圈温度）并真正进入游隙计算 | `curriculumMission.ts:34-90` | 3–5 人日 |
| **P0-4** | **几何公差与公差原则**（否则第 3 章整章为空）：至少实现 圆度（MZC 最小区域）、圆柱度、同轴度、圆跳动 的**评定算法 + 判定**，以及 独立原则 / Ⓔ / Ⓜ 的判定差异；增加"公差框格标注"交互 | 新建 `gbGeometricTolerance.ts` + UI | 8–12 人日 |
| **P0-5** | **测量不确定度**：每个工单要求提交 A 类（重复测量标准差）+ B 类（量具 MPE / √3）+ 合成 uc + 扩展 U(k=2)，并判定"测量结果能否合格验收"（含"误判风险"） | `telemetryBus.ts` + UI | 5–8 人日 |
| **P1-1** | **轴承诊断补特征频率**（BPFO/BPFI/BSF/FTF + 包络解调 + 阶次谱）；把 `expectedFault` 由"按 id 查表"改为"由波形 + 学生答案的一致性"评分 | `bearingDiagnosis.ts:184-218,339-408` | 5–8 人日 |
| **P1-2** | **实现 V 型块三点法**（含支撑角与传递系数），让学生自己发现"2 点法漏检三棱"（平台已经能把 2 点法的 0 读数做出来，这是最好的教学钩子） | `workpieceProfile.ts`、`limitGaugeAndRoughness.ts` | 2–3 人日 |
| **P1-3** | **消除"最高分"刷分与"选项即满分"**：每个工单记录**首次提交**成绩，并设"试错成本"；Stage1 的 `rationaleNote` 纳入评分（关键词+人工复核） | `telemetryBus.ts:511-535`、`curriculumMission.ts:430-440` | 2–3 人日 |
| **P1-4** | **插图治理**：把 15 张 AI 图全部替换为**自绘 Svg/CAD 出图**，或在每张图上打"教学示意，非工程图纸"水印；至少修正 `engine-turbofan.jpg`（标签反了、内容不是涡扇）与"衬铜锡""过过js6"等错误 | `public/engine-*.jpg`、`public/result-*.jpg` | 3–5 人日 |
| **P1-5** | **补齐典型结合件公差**：键（b 的 h9/JS9/N9 + t1/t2）、花键（GB/T 3478 齿侧配合）、齿轮（GB/T 10095 齿厚上/下偏差 + 公法线）、螺纹（GB/T 197）至少各做一个可计算的工单 | 新建模块 | 8–12 人日 |
| **P2-1** | 补 IT1–IT4 / IT12–IT18、t..zc 基本偏差、>500 mm 分段；`getBearingBoreTolerance` 扩到 P4/P2 与 ΔBs/ΔCs/Kia/Sia | `gbTolerance.ts` | 2–3 人日 |
| **P2-2** | 补"优先数系（GB/T 321）"与"表面结构代号（GB/T 131）标注练习"两个小模块 | 新建 | 2–3 人日 |
| **P2-3** | 权重与等级阈值给出教学大纲依据（课程目标 × 学时），并把"分数"改为"能力项 Rubric" | `curriculumMission.ts:417-461`、`Stage4DeliverableView.tsx:309-371` | 2 人日 |

### 5.3 给教师的使用建议（如果必须现在就用）

**可以用的方式**：把本平台**当作"测量操作与误差溯源"的**补充教具**（第 6/7 章 + 第 8 章），配合教师现场讲解"为什么 2 点法测不出三棱""为什么 λc 选错 Ra 会失真""通规为什么必须全长通过"。**不要**把它当作 Stage 1"公差设计"的评分依据；**不要**引用报告书里的"有效过盈量区间/游隙损失 ΔGr"作为工程结论（它是基于 h6 伪外圈的偏差相减）。

---

## 附录 A：关键数值复现清单（探针脚本 stdout）

运行：`npx vitest run --config vitest.audit.config.mjs audit/scripts/d-aero-probe.test.ts`

| 探针 | 结论行（可直接引用） |
|---|---|
| §1 | `housing nominal 30 vs 50 : 62 62`；`housing "shaft" (=h6) : shaft h6 0 -19` |
| §2 | `H7: 间隙配合 Xmax=49 Xmin=0`；`N7: 过渡配合 … score=100`（4 个选项全 100） |
| §3 | `>120mm throws: Bearing bore size 150 mm outside supported range`；`Δdmp Ø62: P0 -15 / P6 -12 / P5 -9` |
| §4 | `band min/max 49.988 50 actual mean 50.008`；`mean actual within band? false` |
| §5 | `Ø30 k6 + P0: [2, 25] um loss 20 -> optimal`；`Ø30 n6 + P5: [15, 34] um loss 27.2 -> excessive_interference_spall` |
| §6 | `half-scan (50% coverage) -> 0.5 …` |
| §7 | `3lobe 10um: 2pt diam span 0 um; oval 10um: 2pt diam span 39.996 um`（≈40 μm） |
| §8 | `empty-scan submit score: 45`（一个点都没扫，直接提交仍得 45 分） |

## 附录 B：审计边界声明

1. 本次审计**只读** `src/` 与 `public/`，**未修改任何产品代码**；新增文件仅 `audit/D-航空工程与课程标准覆盖.md` 与 `audit/scripts/d-aero-probe.test.ts`。
2. **航空发动机具体型号参数（CFM56-7 / J85 / T700 / IO-360）未能联网核实**（`web_search` 402、Wikipedia 超时、Bing RSS 无有效结果）。报告中所有涉及型号的数值均来自任务书中已给出、且与公开常识量级一致的部分，**审计人未新增任何未核实的具体数值**。教师若要在教案中引用，请以本校《航空发动机原理》/《航空发动机结构》教材与厂商公开资料为准（标注 ⚠️需查证 处共 6 处：A2、A4、A5、C5、D2、§2.2 的 6206 Co 值）。
3. 本报告给出的"48 学时 / 8 章"覆盖表基于国内机械类通用大纲结构；不同学校（如"几何精度设计与检测"42 学时版）章节顺序会略有差异，深度评分标准已在表头说明，可按本校大纲重算权重。
