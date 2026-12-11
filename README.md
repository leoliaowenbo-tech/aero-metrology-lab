# 航空发动机主轴轴承互换性与精密测量故障诊断虚拟仿真平台

> 面向机械工程类本科《互换性与测量技术》《几何量公差与检测》《机械设计基础》课程的全自主 3D 虚拟仿真实验平台。

📘 **机械专业学生实操指南（图文并茂，细化至每一步操作）**：👉 **[点击阅读《学生实训操作与指导手册》(STUDENT_GUIDE.md)](STUDENT_GUIDE.md)**

---

## 核心功能亮点

1. **真实工业级 3D CAD 资产**
   - 集成开源 SolidWorks 40 件套涡扇航空发动机总成（`github_jet_engine_assembly.glb`）以及基于 **OpenCASCADE (OCCT) B-rep 实体建模** 生成的国标滚动轴承（`6206` / `7206AC α=25°` / `30206`）、阶梯主轴与 `KM6` 锁紧螺母、平键 / 16 齿渐开线花键、带 6 减重孔的直/斜圆柱齿轮副、6205 轴承故障模拟试验台。
2. **10 套 1:1 参数化国标工程图**
   - 严格遵循 `GB/T 4458.1`、`GB/T 1800.1-2020`、`GB/T 275-2015`、`GB/T 307.1/307.3`、`GB/T 10095.1-2022`、`GB/T 3177`、`ISO 15243`、`HB 5800`，支持 `60%–250%` 全屏无损矢量缩放，且与学生当前选型参数 1:1 实时联动。
3. **三大沉浸式 3D 动手实操物理引擎（非简单选择题）**
   - **3D 直接鼠标拖拽同轴自动吸附装配 + 电磁感应加热器 + 12,000 rpm 试车台**：遵循 SKF `95–115 °C` 最佳热装区间与 `120 °C` 退火红线、单端顺序装入物理约束与 `KM6` 锁紧预紧力矩校验。
   - **00 级花岗岩三维计量台 + 3D 表面激光缺陷精确定位**：支持 25.000 mm 校对棒校零、装夹偏斜余弦误差、360° 极坐标圆度 LSC 扫查，以及旋转 3D 轴承点击表面发射激光定位剥落缺陷。
   - **6205 轴承故障模拟试验台 + 250-bin 实时包络解调 FFT 示波器**：亲手布设 3D IEPE 压电加速度传感器（对比 `pedestal_top` / `pedestal_side` / `bed_remote` 信噪比）、接入动态 BNC CH1 信号线、变频扫频并使用可点击黄色游标读出阶次比 `BPFO = 3.59×fr`。
4. **自动生成综合实训成果报告书**
   - 汇总 100 分加权评分、全部动手实验验证记录与 1:1 装配总图，支持一键导出 **PDF（打印） / Markdown / JSON**。

---

## 本地运行与构建

```bash
# 1. 安装依赖（推荐使用 pnpm）
pnpm install

# 2. 启动本地开发服务器
pnpm dev
# 浏览器访问 http://localhost:3000

# 3. 运行单元测试与代码检查
pnpm test
pnpm lint

# 4. 打包静态生产站点（输出至 out/ 目录）
pnpm build
```

---

## 文档导航

- 📘 **[机械专业学生实训操作与指导手册（含 22 张全流程高清截图）](STUDENT_GUIDE.md)**
- 📂 **截图资源目录**：[`docs/student-guide-assets/`](docs/student-guide-assets/)
- 🧪 **核心物理与计量内核**：[`src/core/metrology/`](src/core/metrology/)
- 🧊 **OpenCASCADE B-rep CAD 生成脚本**：[`scripts/generate_occt_cad_assets.py`](scripts/generate_occt_cad_assets.py) · [`scripts/generate_test_rig_cad.py`](scripts/generate_test_rig_cad.py)
