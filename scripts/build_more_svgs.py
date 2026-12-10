import os

PUBLIC = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public")

def save(filename, content):
    path = os.path.join(PUBLIC, filename)
    with open(path, "w", encoding="utf-8") as f:
        f.write(content.strip())
    print(f"Generated: {filename} ({len(content)} bytes)")

HEADER = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 560" width="100%" height="100%">
  <defs>
    <style>
      .t-title { font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; font-size: 20px; font-weight: bold; fill: #0f172a; }
      .t-sub { font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; font-size: 13px; fill: #475569; }
      .t-bold { font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; font-size: 12px; font-weight: bold; fill: #0f172a; }
      .t-text { font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; font-size: 12px; fill: #334155; }
      .t-dim { font-family: 'SF Mono', 'Menlo', 'Consolas', monospace; font-size: 12px; fill: #0284c7; font-weight: 600; }
      .t-formula { font-family: 'SF Mono', 'Menlo', 'Consolas', monospace; font-size: 12px; fill: #1e293b; }
      .t-red { font-family: 'SF Mono', 'Menlo', 'Consolas', monospace; font-size: 12px; fill: #dc2626; font-weight: 600; }
      .t-green { font-family: 'SF Mono', 'Menlo', 'Consolas', monospace; font-size: 12px; fill: #16a34a; font-weight: 600; }
      .t-tag { font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; font-size: 10px; font-weight: bold; }
      .axis-line { stroke: #94a3b8; stroke-width: 1.5; stroke-dasharray: 10 3 2 3; }
      .zero-line { stroke: #dc2626; stroke-width: 2.2; }
      .dim-line { stroke: #0284c7; stroke-width: 1.2; marker-end: url(#arr); marker-start: url(#arr-rev); }
      .dim-line-single { stroke: #0284c7; stroke-width: 1.2; marker-end: url(#arr); }
      .callout { stroke: #64748b; stroke-width: 1.2; fill: none; }
    </style>
    <marker id="arr" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#0284c7" />
    </marker>
    <marker id="arr-rev" viewBox="0 0 10 10" refX="2" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 8 1.5 L 0 5 L 8 8.5 z" fill="#0284c7" />
    </marker>
    <marker id="arr-red" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#dc2626" />
    </marker>
    <marker id="arr-green" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#16a34a" />
    </marker>
    <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" stroke-width="1" />
    </pattern>
    <pattern id="hatch" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="8" stroke="#cbd5e1" stroke-width="1.2" />
    </pattern>
    <pattern id="hatch-blue" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="8" stroke="#93c5fd" stroke-width="1.2" />
    </pattern>
  </defs>
  <rect width="900" height="560" fill="#ffffff" rx="14" stroke="#cbd5e1" stroke-width="1.5"/>
  <rect width="900" height="560" fill="url(#grid)" rx="14"/>
'''

def banner(title, subtitle, standard="GB/T GPS 体系规范"):
    return f'''
  <g transform="translate(35, 45)">
    <rect x="-10" y="-22" width="6" height="26" fill="#2563eb" rx="3" />
    <text x="8" y="0" class="t-title">{title}</text>
    <text x="8" y="24" class="t-sub">{subtitle}</text>
    <rect x="710" y="-18" width="130" height="26" fill="#eff6ff" rx="13" stroke="#bfdbfe" stroke-width="1"/>
    <text x="775" y="-1" text-anchor="middle" class="t-tag" fill="#1d4ed8">{standard}</text>
  </g>
'''

# ==============================================================================
# 1. indicator-overview.svg
# ==============================================================================
def make_indicator_overview():
    svg = HEADER + banner("产品几何技术规范（GPS）四大检测指标体系", "互换性与精密测量四大支柱：尺寸精度、几何公差、表面结构与失效形貌", "GB/T 1800 / 1182 / 1031")
    svg += '''
  <g transform="translate(50, 105)">
    <rect x="0" y="0" width="800" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 4个象限卡片 -->
    <!-- 卡片1: 尺寸精度 -->
    <g transform="translate(20, 20)">
      <rect x="0" y="0" width="360" height="140" fill="#eff6ff" rx="6" stroke="#93c5fd" stroke-width="1.5"/>
      <rect x="15" y="15" width="28" height="28" fill="#2563eb" rx="4"/>
      <text x="29" y="34" fill="#ffffff" font-size="16" text-anchor="middle">1</text>
      <text x="55" y="34" class="t-bold" font-size="15" fill="#1e40af">尺寸精度测量 (Dimensional Accuracy)</text>
      <text x="15" y="65" class="t-text">• 测量对象：内孔直径、外径、滚道直径、宽度与配合间隙</text>
      <text x="15" y="85" class="t-text">• 典型仪器：内径千分尺、内径量表、精密卡尺、测长仪</text>
      <text x="15" y="105" class="t-text">• 标准遵循：<tspan class="code">GB/T 1800.1 / GB/T 275 (公差与配合)</tspan></text>
      <text x="15" y="125" class="t-tag" fill="#2563eb">失效关联：磨损导致孔径胀大、配合间隙增大与振动失稳</text>
    </g>

    <!-- 卡片2: 几何公差 -->
    <g transform="translate(420, 20)">
      <rect x="0" y="0" width="360" height="140" fill="#f0fdf4" rx="6" stroke="#86efac" stroke-width="1.5"/>
      <rect x="15" y="15" width="28" height="28" fill="#16a34a" rx="4"/>
      <text x="29" y="34" fill="#ffffff" font-size="16" text-anchor="middle">2</text>
      <text x="55" y="34" class="t-bold" font-size="15" fill="#166534">几何公差测量 (Geometric Tolerances)</text>
      <text x="15" y="65" class="t-text">• 测量对象：内孔圆度、圆柱度、滚道径向跳动、同轴度</text>
      <text x="15" y="85" class="t-text">• 典型仪器：转台式圆度仪、百分表+偏摆台、三坐标测量机</text>
      <text x="15" y="105" class="t-text">• 标准遵循：<tspan class="code">GB/T 1182-2018 / GB/T 7235 (极坐标MZC)</tspan></text>
      <text x="15" y="125" class="t-tag" fill="#16a34a">失效关联：不均匀磨损失圆破坏油膜动力，诱发旋转偏心</text>
    </g>

    <!-- 卡片3: 表面质量 -->
    <g transform="translate(20, 180)">
      <rect x="0" y="0" width="360" height="145" fill="#fffbeb" rx="6" stroke="#fde68a" stroke-width="1.5"/>
      <rect x="15" y="15" width="28" height="28" fill="#d97706" rx="4"/>
      <text x="29" y="34" fill="#ffffff" font-size="16" text-anchor="middle">3</text>
      <text x="55" y="34" class="t-bold" font-size="15" fill="#92400e">表面质量测量 (Surface Texture / Ra)</text>
      <text x="15" y="65" class="t-text">• 测量对象：滚道与内孔表面粗糙度参数 Ra, Rz, Rmax</text>
      <text x="15" y="85" class="t-text">• 典型仪器：触针式表面粗糙度仪、光学白光干涉仪</text>
      <text x="15" y="105" class="t-text">• 标准遵循：<tspan class="code">GB/T 1031-2009 / GB/T 10610 (轮廓法)</tspan></text>
      <text x="15" y="125" class="t-tag" fill="#d97706">失效关联：表面犁沟划伤使Ra剧增，破坏弹性流体动压润滑</text>
    </g>

    <!-- 卡片4: 失效形貌 -->
    <g transform="translate(420, 180)">
      <rect x="0" y="0" width="360" height="145" fill="#fef2f2" rx="6" stroke="#fca5a5" stroke-width="1.5"/>
      <rect x="15" y="15" width="28" height="28" fill="#dc2626" rx="4"/>
      <text x="29" y="34" fill="#ffffff" font-size="16" text-anchor="middle">4</text>
      <text x="55" y="34" class="t-bold" font-size="15" fill="#991b1b">失效形貌测量 (Damage Morphology)</text>
      <text x="15" y="65" class="t-text">• 测量对象：疲劳剥落凹坑直径与深度、微裂纹走向、微观磨屑</text>
      <text x="15" y="85" class="t-text">• 典型仪器：超景深三维显微系统、扫描电镜(SEM)、激光共聚焦</text>
      <text x="15" y="105" class="t-text">• 标准遵循：<tspan class="code">ISO 15243 (滚动轴承损伤分类与定义)</tspan></text>
      <text x="15" y="125" class="t-tag" fill="#dc2626">失效关联：高周赫兹剪切应力诱发剥落，直接威胁适航安全</text>
    </g>
  </g>
  <g transform="translate(50, 485)">
    <rect x="0" y="0" width="800" height="52" fill="#eff6ff" rx="6" stroke="#93c5fd" stroke-width="1"/>
    <text x="20" y="22" class="t-bold" fill="#1e40af">🎯 测量指标选用教学总纲：</text>
    <text x="20" y="40" class="t-text">尺寸控配合（游隙/过盈）、几何公差控转精（偏心/振动）、粗糙度控润滑油膜、形貌控寿命极限，四者构成精密工程质检闭环。</text>
  </g>
''' + '</svg>'
    save("indicator-overview.svg", svg)

# ==============================================================================
# 2. indicator-size.svg
# ==============================================================================
def make_indicator_size():
    svg = HEADER + banner("指标1：尺寸精度测量原理与规范", "GB/T 1800 内孔尺寸极限偏差检测，两点接触定心法与极限尺寸判断", "GB/T 1800.1 & GB/T 1216")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <g transform="translate(30, 25)">
      <rect x="0" y="0" width="340" height="295" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="170" y="25" class="t-bold" text-anchor="middle">孔径尺寸截面两点测量机理</text>

      <!-- 被测轴承内孔剖面 -->
      <circle cx="170" cy="140" r="85" fill="#ffffff" stroke="#1d4ed8" stroke-width="3"/>
      <!-- 两点测头接触点 -->
      <line x1="85" y1="140" x2="255" y2="140" stroke="#0f172a" stroke-width="2.5"/>
      <circle cx="85" cy="140" r="5" fill="#dc2626"/>
      <circle cx="255" cy="140" r="5" fill="#dc2626"/>
      <text x="170" y="130" class="t-red" text-anchor="middle">实际两点接触截面实际尺寸 dm</text>

      <!-- 阿贝原则示意 -->
      <line x1="170" y1="55" x2="170" y2="225" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 2"/>
      <text x="170" y="245" class="t-sub" text-anchor="middle">通过孔中心轴线保证阿贝测长原则</text>

      <rect x="20" y="255" width="300" height="30" fill="#eff6ff" rx="4" stroke="#bfdbfe"/>
      <text x="170" y="275" class="t-dim" text-anchor="middle">内径千分尺测头找最小转折点</text>
    </g>

    <g transform="translate(390, 25)">
      <rect x="0" y="0" width="360" height="295" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="30" class="t-bold" fill="#0f172a">轴承内径公差带与合格性判定：</text>

      <g transform="translate(20, 50)">
        <text x="0" y="15" class="t-bold">1. 图纸技术要求（P5级基孔制）：</text>
        <rect x="0" y="25" width="320" height="40" fill="#ffffff" rx="4" stroke="#2563eb"/>
        <text x="15" y="50" class="code" font-size="14">Φ100 mm (0 ~ -0.010 mm)</text>

        <text x="0" y="95" class="t-bold">2. 故障件实测数据（微米级磨损）：</text>
        <rect x="0" y="105" width="320" height="40" fill="#fef2f2" rx="4" stroke="#dc2626"/>
        <text x="15" y="130" class="code" font-size="14" fill="#dc2626">实测值：Φ100.024 mm (+0.024)</text>

        <text x="0" y="175" class="t-bold">3. 误差分析与配合影响：</text>
        <text x="10" y="195" class="t-text">• 上极限偏差超差量：<tspan class="code" fill="#dc2626">+24 μm</tspan></text>
        <text x="10" y="215" class="t-text">• 配合由<tspan font-weight="bold">过盈变成间隙</tspan>，内圈将在高速主轴上打滑！</text>
        <text x="10" y="235" class="t-red font-bold">结论：尺寸超差是引起整机振动超标的根本主因。</text>
      </g>
    </g>
  </g>
''' + '</svg>'
    save("indicator-size.svg", svg)

# ==============================================================================
# 3. indicator-geometry.svg
# ==============================================================================
def make_indicator_geometry():
    svg = HEADER + banner("指标2：几何公差测量原理（形位误差评定）", "GB/T 1182 几何公差标注体系：圆度、圆柱度、同轴度与径向圆跳动评定规范", "GB/T 1182 & GB/T 7235")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 4个形位公差框格与评定图解 -->
    <g transform="translate(30, 20)">
      <!-- 1. 圆度 -->
      <rect x="0" y="0" width="340" height="140" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <g transform="translate(15, 15)">
        <rect x="0" y="0" width="130" height="26" fill="#ffffff" stroke="#0f172a" stroke-width="1.2"/>
        <line x1="28" y1="0" x2="28" y2="26" stroke="#0f172a"/>
        <text x="14" y="18" class="t-bold" text-anchor="middle">○</text>
        <text x="55" y="18" class="t-dim">0.005</text>
        <text x="140" y="18" class="t-bold" fill="#1e40af">圆度 (Roundness)</text>
      </g>
      <text x="15" y="65" class="t-text">定义：实际轮廓被两同心圆包容时的最小半径差</text>
      <text x="15" y="85" class="t-text">仪器：转台式圆度仪（极坐标滤波扫描记录）</text>
      <text x="15" y="105" class="t-formula">设计限值 ≤ 5.0 μm | 实测值 = <tspan fill="#dc2626" font-weight="bold">18.5 μm (严重超差)</tspan></text>
      <text x="15" y="125" class="t-tag" fill="#dc2626">超差诱因：滚道局部疲劳剥落破坏正圆轮廓</text>

      <!-- 2. 圆柱度 -->
      <rect x="0" y="160" width="340" height="140" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <g transform="translate(15, 175)">
        <rect x="0" y="0" width="130" height="26" fill="#ffffff" stroke="#0f172a" stroke-width="1.2"/>
        <line x1="28" y1="0" x2="28" y2="26" stroke="#0f172a"/>
        <text x="14" y="18" class="t-bold" text-anchor="middle">⌭</text>
        <text x="55" y="18" class="t-dim">0.008</text>
        <text x="140" y="18" class="t-bold" fill="#1e40af">圆柱度 (Cylindricity)</text>
      </g>
      <text x="15" y="225" class="t-text">定义：包容实际圆柱面且半径差为最小的两同轴圆柱面</text>
      <text x="15" y="245" class="t-text">仪器：三坐标测量机 (CMM) 或圆柱度仪螺旋扫描</text>
      <text x="15" y="265" class="t-formula">控制内圈配合面的母线直线度与锥度误差</text>
      <text x="15" y="285" class="t-tag" fill="#16a34a">综合控制：圆度 + 直线度 + 平行度联合公差</text>
    </g>

    <g transform="translate(390, 20)">
      <!-- 3. 同轴度 -->
      <rect x="0" y="0" width="360" height="140" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <g transform="translate(15, 15)">
        <rect x="0" y="0" width="160" height="26" fill="#ffffff" stroke="#0f172a" stroke-width="1.2"/>
        <line x1="28" y1="0" x2="28" y2="26" stroke="#0f172a"/>
        <line x1="105" y1="0" x2="105" y2="26" stroke="#0f172a"/>
        <text x="14" y="18" class="t-bold" text-anchor="middle">◎</text>
        <text x="65" y="18" class="t-dim">Φ0.006</text>
        <text x="132" y="18" class="t-bold">A-B</text>
        <text x="175" y="18" class="t-bold" fill="#166534">同轴度 (Coaxiality)</text>
      </g>
      <text x="15" y="65" class="t-text">定义：被测轴线必须限制在以基准轴线为轴心的圆柱内</text>
      <text x="15" y="85" class="t-text">基准：主轴双支承公共基准轴线 A-B</text>
      <text x="15" y="105" class="t-formula">确保滚道中心与主轴回转轴线高精度重合</text>
      <text x="15" y="125" class="t-tag" fill="#166534">影响：同轴度不良导致成对轴承产生偏载附加弯矩</text>

      <!-- 4. 径向圆跳动 -->
      <rect x="0" y="160" width="360" height="140" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <g transform="translate(15, 175)">
        <rect x="0" y="0" width="160" height="26" fill="#ffffff" stroke="#0f172a" stroke-width="1.2"/>
        <line x1="28" y1="0" x2="28" y2="26" stroke="#0f172a"/>
        <line x1="105" y1="0" x2="105" y2="26" stroke="#0f172a"/>
        <text x="14" y="18" class="t-bold" text-anchor="middle">↗</text>
        <text x="65" y="18" class="t-dim">0.005</text>
        <text x="132" y="18" class="t-bold">A</text>
        <text x="175" y="18" class="t-bold" fill="#991b1b">径向圆跳动 (Runout)</text>
      </g>
      <text x="15" y="225" class="t-text">定义：工件绕基准旋转无轴向移动时百分表最大变动量</text>
      <text x="15" y="245" class="t-text">仪器：标准百分表（0.01mm/0.001mm）配合精密顶尖偏摆仪</text>
      <text x="15" y="265" class="t-formula">现场实测值 = <tspan fill="#dc2626" font-weight="bold">0.018 mm (超差)</tspan></text>
      <text x="15" y="285" class="t-tag" fill="#dc2626">生产现场快速检验旋转精度的关键综合指标</text>
    </g>
  </g>
''' + '</svg>'
    save("indicator-geometry.svg", svg)

# ==============================================================================
# 4. indicator-roughness.svg
# ==============================================================================
def make_indicator_roughness():
    svg = HEADER + banner("指标3：表面质量（粗糙度）测量原理", "GB/T 1031 表面粗糙度参数定义：Ra/Rz 计算公式、截止波长滤波与取样长度", "GB/T 1031-2009 & GB/T 10610")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <g transform="translate(30, 20)">
      <rect x="0" y="0" width="350" height="300" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="175" y="25" class="t-bold" text-anchor="middle">轮廓算术平均偏差 Ra 数学模型</text>

      <!-- 微观几何波形图 -->
      <g transform="translate(15, 45)">
        <rect x="0" y="0" width="320" height="150" fill="#ffffff" stroke="#e2e8f0"/>
        <!-- 中线 -->
        <line x1="0" y1="75" x2="320" y2="75" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="4 2"/>
        <text x="270" y="70" class="t-red" font-size="10">轮廓基准中线</text>

        <!-- 连续波形 -->
        <path d="M 0 75 Q 20 40 40 75 Q 60 110 80 75 Q 100 35 120 75 Q 140 120 160 75 Q 180 30 200 75 Q 220 115 240 75 Q 260 45 280 75 Q 300 105 320 75" fill="none" stroke="#2563eb" stroke-width="2"/>
        <!-- 积分填充阴影 -->
        <path d="M 0 75 Q 20 40 40 75 Z" fill="#dbeafe"/>
        <path d="M 40 75 Q 60 110 80 75 Z" fill="#fef3c7"/>
        <path d="M 80 75 Q 100 35 120 75 Z" fill="#dbeafe"/>

        <line x1="20" y1="75" x2="20" y2="55" stroke="#dc2626" stroke-width="1"/>
        <text x="22" y="65" class="t-red" font-size="9">|Z1|</text>
        <line x1="60" y1="75" x2="60" y2="92" stroke="#dc2626" stroke-width="1"/>
        <text x="62" y="85" class="t-red" font-size="9">|Z2|</text>

        <!-- 取样长度 lr 标注 -->
        <line x1="10" y1="135" x2="170" y2="135" class="dim-line"/>
        <text x="90" y="130" class="t-dim" text-anchor="middle">取样长度 lr = 0.8 mm</text>
      </g>

      <rect x="15" y="210" width="320" height="75" fill="#ffffff" rx="4" stroke="#bfdbfe"/>
      <text x="25" y="235" class="t-bold" fill="#1e40af">Ra 积分定义式：</text>
      <text x="25" y="260" class="t-formula">Ra = (1 / lr) · ∫₀ˡʳ |Z(x)| dx ≈ (1/n)·∑ |Zi|</text>
    </g>

    <g transform="translate(400, 20)">
      <rect x="0" y="0" width="350" height="300" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="25" class="t-bold" fill="#0f172a">航空轴承表面质量评定标准：</text>

      <g transform="translate(20, 45)">
        <rect x="0" y="0" width="310" height="70" fill="#ffffff" rx="4" stroke="#e2e8f0"/>
        <text x="10" y="22" class="t-bold" fill="#166534">出厂新品技术标准：</text>
        <text x="10" y="42" class="t-formula">滚道工作表面：<tspan fill="#166534" font-weight="bold">Ra ≤ 0.10 μm (超精研)</tspan></text>
        <text x="10" y="60" class="t-text">配合孔工作面：<tspan class="code">Ra ≤ 0.40 μm</tspan> | 非配合面：Ra 1.6 μm</text>

        <rect x="0" y="85" width="310" height="70" fill="#fef2f2" rx="4" stroke="#dc2626"/>
        <text x="10" y="107" class="t-bold" fill="#991b1b">故障轴承实测数据：</text>
        <text x="10" y="127" class="t-formula">滚道实测：<tspan fill="#dc2626" font-weight="bold">Ra = 0.72 μm (超标 620%)</tspan></text>
        <text x="10" y="145" class="t-text">表面微观粗糙度恶化，微凸体直接接触摩擦发热！</text>

        <rect x="0" y="170" width="310" height="70" fill="#eff6ff" rx="4" stroke="#93c5fd"/>
        <text x="10" y="192" class="t-bold" fill="#1e40af">润滑膜膜厚比（Lambda λ）：</text>
        <text x="10" y="212" class="t-formula">λ = hmin / √(Rq1² + Rq2²) &lt; 1.0 (边界润滑)</text>
        <text x="10" y="230" class="t-red">油膜彻底破裂，导致粘着磨损与微裂纹快速扩展！</text>
      </g>
    </g>
  </g>
''' + '</svg>'
    save("indicator-roughness.svg", svg)

# ==============================================================================
# 5. indicator-morphology.svg
# ==============================================================================
def make_indicator_morphology():
    svg = HEADER + banner("指标4：失效微观形貌测量与损伤评定", "ISO 15243 轴承失效分类：疲劳剥落凹坑尺寸（直径/深度）三维测量与SEM形貌", "ISO 15243 & GB/T 307")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <g transform="translate(30, 20)">
      <rect x="0" y="0" width="350" height="300" fill="#1e293b" rx="6"/>
      <text x="175" y="25" class="t-bold" fill="#94a3b8" text-anchor="middle">剥落坑三维立体光学形貌扫描 (3D Surface)</text>

      <!-- 3D 轮廓等高线与凹坑剖视 -->
      <g transform="translate(25, 45)">
        <rect x="0" y="0" width="300" height="150" fill="#0f172a" rx="4"/>
        
        <!-- 等高线同心椭圆 -->
        <ellipse cx="150" cy="75" rx="100" ry="50" fill="none" stroke="#3b82f6" stroke-width="1"/>
        <ellipse cx="150" cy="75" rx="75" ry="38" fill="none" stroke="#06b6d4" stroke-width="1.2"/>
        <ellipse cx="150" cy="75" rx="50" ry="25" fill="none" stroke="#10b981" stroke-width="1.5"/>
        <ellipse cx="150" cy="75" rx="25" ry="12" fill="#ef4444" stroke="#dc2626" stroke-width="2"/>

        <text x="150" y="80" fill="#ffffff" font-size="10" text-anchor="middle">深28μm</text>

        <line x1="50" y1="20" x2="250" y2="20" class="dim-line"/>
        <text x="150" y="15" class="t-dim" fill="#38bdf8" text-anchor="middle">坑径 D = 1.2 mm</text>
      </g>

      <g transform="translate(25, 210)">
        <text x="0" y="20" class="t-bold" fill="#f87171">白光干涉仪/激光共聚焦实测参数：</text>
        <text x="10" y="40" class="t-tag" fill="#cbd5e1">• 最大剥落坑深：<tspan fill="#f87171" font-weight="bold">28.4 μm</tspan> (进入次表层高剪应力区)</text>
        <text x="10" y="60" class="t-tag" fill="#cbd5e1">• 坑边缘贝壳状断口：典型高周疲劳海滩纹特征</text>
        <text x="10" y="80" class="t-tag" fill="#f87171">适航判定：剥落凹坑超出任何航空发动机允许服役限度！</text>
      </g>
    </g>

    <g transform="translate(400, 20)">
      <rect x="0" y="0" width="350" height="300" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="25" class="t-bold" fill="#0f172a">失效演化物理阶段分析：</text>

      <g transform="translate(20, 45)">
        <!-- 阶段1 -->
        <rect x="0" y="0" width="310" height="55" fill="#ffffff" rx="4" stroke="#cbd5e1"/>
        <text x="10" y="20" class="t-bold" fill="#1e40af">阶段 1：次表层微裂纹萌生（0~2000h）</text>
        <text x="10" y="40" class="t-text">赫兹交变剪切应力下，微观夹杂物边缘萌生次表层剪切裂纹</text>

        <!-- 阶段2 -->
        <rect x="0" y="65" width="310" height="55" fill="#ffffff" rx="4" stroke="#cbd5e1"/>
        <text x="10" y="85" class="t-bold" fill="#b45309">阶段 2：向表面扩展脱落（2000~3000h）</text>
        <text x="10" y="105" class="t-text">裂纹沿45°角扩展至表面，金属晶粒脱落形成微剥落麻坑</text>

        <!-- 阶段3 -->
        <rect x="0" y="130" width="310" height="55" fill="#ffffff" rx="4" stroke="#dc2626"/>
        <text x="10" y="150" class="t-bold" fill="#dc2626">阶段 3：复合加速失效（3000h~当前）</text>
        <text x="10" y="170" class="t-text">脱落硬质磨屑随高压滑油冲刷，形成严重磨粒磨损划痕</text>

        <rect x="0" y="195" width="310" height="40" fill="#fef2f2" rx="4" stroke="#fca5a5"/>
        <text x="10" y="220" class="t-red">维修指令：禁止就地修复，全轴承组件强制报废更换！</text>
      </g>
    </g>
  </g>
''' + '</svg>'
    save("indicator-morphology.svg", svg)

# ==============================================================================
# 6. engine-overview.svg
# ==============================================================================
def make_engine_overview():
    svg = HEADER + banner("航空发动机主轴承支承构型全景对比", "四大航空动力形式主轴工况对比：转速、载荷性质与轴承支承方案选型", "航空发动机结构与设计")
    svg += '''
  <g transform="translate(50, 105)">
    <rect x="0" y="0" width="800" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <g transform="translate(20, 20)">
      <!-- 涡扇 -->
      <rect x="0" y="0" width="180" height="300" fill="#eff6ff" rx="6" stroke="#bfdbfe"/>
      <text x="90" y="30" class="t-bold" fill="#1e40af" text-anchor="middle">✈️ 涡轮风扇发动机</text>
      <text x="90" y="50" class="t-sub" text-anchor="middle">(如 CFM56-7B / GE90)</text>
      <line x1="15" y1="60" x2="165" y2="60" stroke="#bfdbfe"/>
      <text x="15" y="85" class="t-text">• 典型转速：10,000~15,000</text>
      <text x="15" y="105" class="t-text">• 轴向推力：20 ~ 50 kN</text>
      <text x="15" y="125" class="t-text">• 径向载荷：10 ~ 20 kN</text>
      <text x="15" y="145" class="t-text">• 轴承选型：<tspan class="code">角接触球轴承</tspan></text>
      <text x="15" y="165" class="t-text">• 配合代号：<tspan class="code">Φ100 k6 (过盈)</tspan></text>
      <text x="15" y="185" class="t-text">• 轴联结：渐开线花键</text>
      <text x="15" y="205" class="t-text">• 齿轮传动：高速斜齿轮</text>
      <text x="15" y="240" class="t-tag" fill="#1e40af">民航客机核心动力装置</text>
      <text x="15" y="260" class="t-sub">高刚度、高可靠性第一</text>

      <!-- 涡喷 -->
      <rect x="195" y="0" width="180" height="300" fill="#f0fdf4" rx="6" stroke="#bbf7d0"/>
      <text x="285" y="30" class="t-bold" fill="#166534" text-anchor="middle">🚀 涡轮喷气发动机</text>
      <text x="285" y="50" class="t-sub" text-anchor="middle">(超音速战斗机)</text>
      <line x1="210" y1="60" x2="360" y2="60" stroke="#bbf7d0"/>
      <text x="210" y="85" class="t-text">• 典型转速：15,000~22,000</text>
      <text x="210" y="105" class="t-text">• 结构要求：超紧凑小直径</text>
      <text x="210" y="125" class="t-text">• 轴向载荷：特大气动推力</text>
      <text x="210" y="145" class="t-text">• 轴承选型：<tspan class="code">高速角接触球</tspan></text>
      <text x="210" y="165" class="t-text">• 配合代号：<tspan class="code">k5 / m5 过盈</tspan></text>
      <text x="210" y="185" class="t-text">• 轴联结：高精齿侧花键</text>
      <text x="210" y="205" class="t-text">• 极高工作温度(200℃+)</text>
      <text x="210" y="240" class="t-tag" fill="#166534">军用超音速高机动</text>
      <text x="210" y="260" class="t-sub">抗振动冲击性能卓越</text>

      <!-- 涡轴 -->
      <rect x="390" y="0" width="180" height="300" fill="#fffbeb" rx="6" stroke="#fde68a"/>
      <text x="480" y="30" class="t-bold" fill="#92400e" text-anchor="middle">🚁 涡轮轴发动机</text>
      <text x="480" y="50" class="t-sub" text-anchor="middle">(直升机旋翼动力)</text>
      <line x1="405" y1="60" x2="555" y2="60" stroke="#fde68a"/>
      <text x="405" y="85" class="t-text">• 输出特征：大扭矩动力轴</text>
      <text x="405" y="105" class="t-text">• 转速：自由涡轮 12,000</text>
      <text x="405" y="125" class="t-text">• 扭矩传递：超重载齿轮箱</text>
      <text x="405" y="145" class="t-text">• 轴承选型：成对角接触球</text>
      <text x="405" y="165" class="t-text">• 配合代号：<tspan class="code">k6 过盈配合</tspan></text>
      <text x="405" y="185" class="t-text">• 联结：大承载渐开线花键</text>
      <text x="405" y="205" class="t-text">• 齿轮传动：多级斜齿减速</text>
      <text x="405" y="240" class="t-tag" fill="#92400e">直升机悬停大扭矩</text>
      <text x="405" y="260" class="t-sub">传动效率与均载要求极高</text>

      <!-- 活塞 -->
      <rect x="585" y="0" width="180" height="300" fill="#fdf2f8" rx="6" stroke="#fbcfe8"/>
      <text x="675" y="30" class="t-bold" fill="#9d174d" text-anchor="middle">🔧 航空活塞发动机</text>
      <text x="675" y="50" class="t-sub" text-anchor="middle">(小型通用通航飞机)</text>
      <line x1="600" y1="60" x2="750" y2="60" stroke="#fbcfe8"/>
      <text x="600" y="85" class="t-text">• 转速范围：2,000 ~ 5,000</text>
      <text x="600" y="105" class="t-text">• 载荷特征：周期燃气爆压</text>
      <text x="600" y="125" class="t-text">• 轴承选型：圆柱滚子/深沟球</text>
      <text x="600" y="145" class="t-text">• 配合代号：<tspan class="code">js6 / h6 配合</tspan></text>
      <text x="600" y="165" class="t-text">• 联结：平键或花键</text>
      <text x="600" y="185" class="t-text">• 齿轮传动：直齿圆柱齿轮</text>
      <text x="600" y="205" class="t-text">• 经济性高，维护便捷</text>
      <text x="600" y="240" class="t-tag" fill="#9d174d">通航教练机/无人机</text>
      <text x="600" y="260" class="t-sub">抗交变冲击载荷为主</text>
    </g>
  </g>
''' + '</svg>'
    save("engine-overview.svg", svg)

# ==============================================================================
# 7. bearing-overview.svg
# ==============================================================================
def make_bearing_overview():
    svg = HEADER + banner("滚动轴承三大类型特性与接触角 α 比较", "深沟球轴承(α=0°)、角接触球轴承(α=25°/40°)、圆锥滚子轴承承载机理对比", "GB/T 276 / 297 / 307")
    svg += '''
  <g transform="translate(50, 105)">
    <rect x="0" y="0" width="800" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <g transform="translate(25, 20)">
      <!-- 1. 角接触球轴承 (首选) -->
      <rect x="0" y="0" width="235" height="300" fill="#eff6ff" rx="6" stroke="#2563eb" stroke-width="2"/>
      <rect x="10" y="10" width="60" height="20" fill="#2563eb" rx="3"/>
      <text x="40" y="24" fill="#ffffff" font-size="10" text-anchor="middle" font-weight="bold">航发首选</text>
      <text x="117" y="55" class="t-bold" fill="#1e40af" font-size="15" text-anchor="middle">角接触球轴承 (7000)</text>
      
      <circle cx="117" cy="115" r="30" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>
      <line x1="90" y1="145" x2="145" y2="85" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="4 2"/>
      <text x="140" y="125" class="t-red">α=25°</text>

      <text x="15" y="170" class="t-bold">受力特征：</text>
      <text x="15" y="190" class="t-text">• 径向力 + 轴向推力联合承载</text>
      <text x="15" y="210" class="t-text">• 极限转速：<tspan class="code">15,000~20,000 rpm</tspan></text>
      <text x="15" y="230" class="t-text">• 刚度高，通过预载消除游隙</text>
      <text x="15" y="250" class="t-tag" fill="#1e40af">CFM56 主轴承(12,000rpm, 25kN)唯一解</text>
      <text x="15" y="270" class="t-green">成对背对背安装，平衡双向推力</text>

      <!-- 2. 深沟球轴承 -->
      <rect x="255" y="0" width="235" height="300" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="372" y="55" class="t-bold" font-size="15" text-anchor="middle">深沟球轴承 (6000)</text>
      
      <circle cx="372" cy="115" r="30" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>
      <line x1="372" y1="80" x2="372" y2="150" stroke="#dc2626" stroke-width="2.5"/>
      <text x="382" y="120" class="t-red">α=0°</text>

      <text x="270" y="170" class="t-bold">受力特征：</text>
      <text x="270" y="190" class="t-text">• 纯径向力为主，轴向承载极弱</text>
      <text x="270" y="210" class="t-text">• 极限转速：高，摩擦损耗极小</text>
      <text x="270" y="230" class="t-text">• 制造工艺成熟，采购成本低</text>
      <text x="270" y="250" class="t-red">无法承受航发 25kN 巨大燃气推力！</text>
      <text x="270" y="270" class="t-sub">常用于普通电机、活塞辅助轴</text>

      <!-- 3. 圆锥滚子轴承 -->
      <rect x="510" y="0" width="235" height="300" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="627" y="55" class="t-bold" font-size="15" text-anchor="middle">圆锥滚子轴承 (30000)</text>

      <!-- 梯形滚子 -->
      <polygon points="605,95 645,85 650,140 610,145" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>
      <text x="627" y="120" class="t-dim" text-anchor="middle">线接触</text>

      <text x="525" y="170" class="t-bold">受力特征：</text>
      <text x="525" y="190" class="t-text">• 线接触刚度极大，超大联合承载</text>
      <text x="525" y="210" class="t-text">• 极限转速受限：&lt; 5,000 rpm</text>
      <text x="525" y="230" class="t-text">• 滚子大端面滑动摩擦发热严重</text>
      <text x="525" y="250" class="t-red">万转超高速下必产生热抱死烧蚀！</text>
      <text x="525" y="270" class="t-sub">常用于重型车辆、减速机低速轴</text>
    </g>
  </g>
''' + '</svg>'
    save("bearing-overview.svg", svg)

# ==============================================================================
# 8. connection-overview.svg
# ==============================================================================
def make_connection_overview():
    svg = HEADER + banner("轴毂典型连接方式对比（平键 vs 渐开线花键）", "受力分布、承载能力、定心精度与对动平衡影响的工程对比", "GB/T 1095 & GB/T 3478.1")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 平键连接 -->
    <g transform="translate(30, 25)">
      <rect x="0" y="0" width="340" height="295" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="170" y="30" class="t-bold" font-size="15" text-anchor="middle">普通平键连接 (GB/T 1095)</text>

      <circle cx="170" cy="115" r="55" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>
      <rect x="158" y="55" width="24" height="24" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/>
      <text x="170" y="70" class="t-tag" fill="#ca8a04" text-anchor="middle">单键</text>

      <text x="20" y="190" class="t-bold">主要特征：</text>
      <text x="20" y="210" class="t-text">• 工作面：单键侧面挤压受力，应力集中大</text>
      <text x="20" y="230" class="t-text">• 定心精度：单侧受载导致轴孔微偏心，动平衡差</text>
      <text x="20" y="250" class="t-text">• 配合代号：轴槽 <tspan class="code">P9</tspan>，毂槽 <tspan class="code">JS9</tspan></text>
      <text x="20" y="275" class="t-sub">适用：中低速、轻中载、对动平衡无严苛要求的轴系</text>
    </g>

    <!-- 渐开线花键连接 -->
    <g transform="translate(410, 25)">
      <rect x="0" y="0" width="340" height="295" fill="#eff6ff" rx="6" stroke="#2563eb" stroke-width="1.5"/>
      <text x="170" y="30" class="t-bold" font-size="15" fill="#1e40af" text-anchor="middle">渐开线花键连接 (GB/T 3478.1)</text>

      <circle cx="170" cy="115" r="55" fill="#ffffff" stroke="#2563eb" stroke-width="2"/>
      <!-- 多齿示意 -->
      <g stroke="#2563eb" stroke-width="2">
        <line x1="170" y1="52" x2="170" y2="62"/>
        <line x1="170" y1="168" x2="170" y2="178"/>
        <line x1="107" y1="115" x2="117" y2="115"/>
        <line x1="223" y1="115" x2="233" y2="115"/>
        <line x1="125" y1="70" x2="132" y2="77"/>
        <line x1="208" y1="153" x2="215" y2="160"/>
        <line x1="125" y1="160" x2="132" y2="153"/>
        <line x1="208" y1="77" x2="215" y2="70"/>
      </g>
      <text x="170" y="120" class="t-bold" fill="#1e40af" text-anchor="middle">多齿均载</text>

      <text x="20" y="190" class="t-bold" fill="#1e40af">航发核心优势：</text>
      <text x="20" y="210" class="t-text">• 承载能力：多齿均匀啮合，承载达平键 2.5~3 倍</text>
      <text x="20" y="230" class="t-text">• 自动定心：齿侧定心各向受力对称，回转平衡极佳</text>
      <text x="20" y="250" class="t-text">• 配合代号：<tspan class="code">INT/EXT 24Z × 2.5m × 6H/6h</tspan></text>
      <text x="20" y="275" class="t-tag" fill="#1e40af">航发高压涡轮主轴传递巨大交变扭矩的唯一工业标准</text>
    </g>
  </g>
''' + '</svg>'
    save("connection-overview.svg", svg)

# ==============================================================================
# 9. gear-overview.svg
# ==============================================================================
def make_gear_overview():
    svg = HEADER + banner("圆柱齿轮传动形式对比（直齿 vs 斜齿）", "啮合过程、重合度 εγ、噪音振动及轴向力 Fa 对轴承支承系统的影响", "GB/T 10095.1-2008")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <g transform="translate(30, 25)">
      <rect x="0" y="0" width="340" height="295" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="170" y="30" class="t-bold" font-size="15" text-anchor="middle">直齿圆柱齿轮传动</text>

      <rect x="90" y="60" width="160" height="80" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>
      <line x1="90" y1="100" x2="250" y2="100" stroke="#0284c7" stroke-width="1.5" stroke-dasharray="4 2"/>
      <text x="170" y="105" class="t-dim" text-anchor="middle">全齿宽同时进入啮合</text>
      <text x="170" y="155" class="t-red" text-anchor="middle">轴向力 Fa = 0</text>

      <text x="20" y="180" class="t-bold">传动特征：</text>
      <text x="20" y="200" class="t-text">• 啮合冲击：沿全齿宽线瞬间接触，啮合刚度突变大</text>
      <text x="20" y="220" class="t-text">• 重合度：端面重合度 1.2 &lt; εα &lt; 1.8，无螺旋重合度</text>
      <text x="20" y="240" class="t-text">• 优劣势：制造简单效率高，但高速下噪音冲击剧烈</text>
      <text x="20" y="265" class="t-sub">适用：低速传动、活塞式发动机等中低转速工况</text>
    </g>

    <g transform="translate(410, 25)">
      <rect x="0" y="0" width="340" height="295" fill="#eff6ff" rx="6" stroke="#2563eb" stroke-width="1.5"/>
      <text x="170" y="30" class="t-bold" font-size="15" fill="#1e40af" text-anchor="middle">斜齿圆柱齿轮传动</text>

      <rect x="90" y="60" width="160" height="80" fill="#ffffff" stroke="#2563eb" stroke-width="2"/>
      <line x1="90" y1="120" x2="250" y2="80" stroke="#dc2626" stroke-width="2"/>
      <text x="170" y="105" class="t-red" text-anchor="middle">倾斜螺旋啮合线 (β)</text>
      <text x="170" y="155" class="t-bold" fill="#dc2626" text-anchor="middle">产生轴向力 Fa = Ft · tan(β)</text>

      <text x="20" y="180" class="t-bold" fill="#1e40af">航发传动特征：</text>
      <text x="20" y="200" class="t-text">• 平稳低噪：接触线由点变长再渐退，无冲击突变</text>
      <text x="20" y="220" class="t-text">• 超大重合度：总重合度 <tspan class="code">εγ = εα + εβ &gt; 2.2</tspan>，多齿均载</text>
      <text x="20" y="240" class="t-text">• 轴承约束：轴向力必须由<tspan font-weight="bold">角接触球轴承</tspan>有效平衡</text>
      <text x="20" y="265" class="t-tag" fill="#1e40af">航发附件机匣与主轴动力提取的标准首选传动配置</text>
    </g>
  </g>
''' + '</svg>'
    save("gear-overview.svg", svg)

# ==============================================================================
# 10. fault-overview.svg
# ==============================================================================
def make_fault_overview():
    svg = HEADER + banner("航空轴承主要失效模式全景分析", "疲劳剥落、磨损、点蚀与装配偏心机理及其振动与微观检测表征", "ISO 15243 & GB/T 307.1")
    svg += '''
  <g transform="translate(50, 105)">
    <rect x="0" y="0" width="800" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <g transform="translate(20, 20)">
      <!-- 疲劳剥落 -->
      <rect x="0" y="0" width="235" height="300" fill="#fef2f2" rx="6" stroke="#fca5a5"/>
      <text x="117" y="35" class="t-bold" fill="#991b1b" font-size="15" text-anchor="middle">1. 接触疲劳剥落 (Spalling)</text>
      <text x="15" y="65" class="t-text">• 机理：次表层高周交变剪应力</text>
      <text x="15" y="85" class="t-text">• 表征：滚道浅坑、贝壳纹断口</text>
      <text x="15" y="105" class="t-text">• 特征频率：<tspan class="code">BPFI (1860 Hz)</tspan></text>
      <text x="15" y="125" class="t-text">• 危害：引发高频周期冲击噪音</text>
      <text x="15" y="145" class="t-tag" fill="#dc2626">本次实训诊断核心故障之一</text>
      <line x1="15" y1="160" x2="220" y2="160" stroke="#fca5a5"/>
      <text x="15" y="185" class="t-bold">对应检测手段：</text>
      <text x="15" y="205" class="t-text">• 圆度仪（极坐标轮廓局部塌陷）</text>
      <text x="15" y="225" class="t-text">• 3D形貌测量仪（测坑深与坑径）</text>
      <text x="15" y="245" class="t-text">• 振动加速度包络解调谱</text>
      <text x="15" y="275" class="t-red font-bold">不可逆损伤，必须换件！</text>

      <!-- 磨粒/粘着磨损 -->
      <rect x="255" y="0" width="235" height="300" fill="#eff6ff" rx="6" stroke="#bfdbfe"/>
      <text x="372" y="35" class="t-bold" fill="#1e40af" font-size="15" text-anchor="middle">2. 磨损故障 (Wear)</text>
      <text x="270" y="65" class="t-text">• 机理：金属碎屑犁沟磨损与微动</text>
      <text x="270" y="85" class="t-text">• 表征：滚道变宽、表面划痕发暗</text>
      <text x="270" y="105" class="t-text">• 尺寸变化：内孔孔径超差 +24μm</text>
      <text x="270" y="125" class="t-text">• 粗糙度变化：Ra 0.1 → 0.72 μm</text>
      <text x="270" y="145" class="t-tag" fill="#2563eb">本次实训诊断核心故障之二</text>
      <line x1="270" y1="160" x2="475" y2="160" stroke="#bfdbfe"/>
      <text x="270" y="185" class="t-bold">对应检测手段：</text>
      <text x="270" y="205" class="t-text">• 内径千分尺（两点接触测尺寸）</text>
      <text x="270" y="225" class="t-text">• 触针式表面粗糙度仪（评定Ra）</text>
      <text x="270" y="245" class="t-text">• 润滑油铁谱磨屑浓度分析</text>
      <text x="270" y="275" class="t-dim font-bold">间隙超差破坏同轴定位！</text>

      <!-- 复合故障 -->
      <rect x="510" y="0" width="250" height="300" fill="#f0fdf4" rx="6" stroke="#86efac" stroke-width="2"/>
      <rect x="520" y="10" width="70" height="20" fill="#16a34a" rx="3"/>
      <text x="555" y="24" fill="#ffffff" font-size="10" text-anchor="middle" font-weight="bold">真实诊断</text>
      <text x="635" y="35" class="t-bold" fill="#166534" font-size="15" text-anchor="middle">3. 复合故障协同机理</text>
      <text x="525" y="65" class="t-text">• 现象：振动超标15% + 周期金属撞击</text>
      <text x="525" y="85" class="t-text">• 链条：高周剪应力 → 疲劳剥落</text>
      <text x="525" y="105" class="t-text">• 衍生：剥落硬质碎屑进入滑油膜</text>
      <text x="525" y="125" class="t-text">• 恶化：剧烈犁沟磨损，粗糙度剧增</text>
      <text x="525" y="145" class="t-tag" fill="#16a34a">两者同时存在构成本实训复合故障</text>
      <line x1="525" y1="160" x2="745" y2="160" stroke="#86efac"/>
      <text x="525" y="185" class="t-bold" fill="#166534">科学实训诊断逻辑：</text>
      <text x="525" y="205" class="t-text">1. 识故障：疲劳剥落 + 磨损</text>
      <text x="525" y="225" class="t-text">2. 选指标：尺寸、几何公差、粗糙度</text>
      <text x="525" y="245" class="t-text">3. 选量具：内径尺、圆度仪、粗糙度仪</text>
      <text x="525" y="275" class="t-bold" fill="#16a34a">符合航空适航标准审定规范！</text>
    </g>
  </g>
''' + '</svg>'
    save("fault-overview.svg", svg)

# ==============================================================================
# 11. tools-overview.svg
# ==============================================================================
def make_tools_overview():
    svg = HEADER + banner("几何量精密测量器具与仪器选用指南", "分度值、不确定度、量程与被测要素几何特征的匹配原则", "GB/T 3177 & JJG 规程")
    svg += '''
  <g transform="translate(50, 105)">
    <rect x="0" y="0" width="800" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <g transform="translate(20, 20)">
      <!-- 工具1: 内径千分尺 -->
      <rect x="0" y="0" width="180" height="300" fill="#eff6ff" rx="6" stroke="#93c5fd"/>
      <text x="90" y="30" class="t-bold" fill="#1e40af" text-anchor="middle">🔧 内径千分尺</text>
      <text x="90" y="50" class="t-sub" text-anchor="middle">GB/T 1216</text>
      <line x1="15" y1="60" x2="165" y2="60" stroke="#93c5fd"/>
      <text x="15" y="85" class="t-text">• 分度值：<tspan class="code">0.01 mm</tspan></text>
      <text x="15" y="105" class="t-text">• 量程：50~150 mm</text>
      <text x="15" y="125" class="t-text">• 测量对象：内孔实际尺寸</text>
      <text x="15" y="145" class="t-text">• 操作：两向摆动找转折点</text>
      <text x="15" y="165" class="t-text">• 规范：阿贝测长原则</text>
      <text x="15" y="195" class="t-tag" fill="#1e40af">尺寸精度测量专属工具</text>
      <text x="15" y="235" class="t-sub">注意：必须使用外径千分尺</text>
      <text x="15" y="255" class="t-sub">或专用对规先精确校对零位</text>

      <!-- 工具2: 百分表 -->
      <rect x="195" y="0" width="180" height="300" fill="#f0fdf4" rx="6" stroke="#86efac"/>
      <text x="285" y="30" class="t-bold" fill="#166534" text-anchor="middle">⏱️ 标准百分表</text>
      <text x="285" y="50" class="t-sub" text-anchor="middle">GB/T 1219</text>
      <line x1="210" y1="60" x2="360" y2="60" stroke="#86efac"/>
      <text x="210" y="85" class="t-text">• 分度值：<tspan class="code">0.01 mm</tspan></text>
      <text x="210" y="105" class="t-text">• 量程：0 ~ 10 mm</text>
      <text x="210" y="125" class="t-text">• 测量对象：圆跳动、平行度</text>
      <text x="210" y="145" class="t-text">• 原理：齿轮齿条两级升速</text>
      <text x="210" y="165" class="t-text">• 特点：相对比较测量</text>
      <text x="210" y="195" class="t-tag" fill="#166534">旋转跳动快速检验量具</text>
      <text x="210" y="235" class="t-sub">注意：测头必须预压0.5mm</text>
      <text x="210" y="255" class="t-sub">避免反向齿侧间隙死区误差</text>

      <!-- 工具3: 圆度仪 -->
      <rect x="390" y="0" width="180" height="300" fill="#fdf4ff" rx="6" stroke="#f0abfc"/>
      <text x="480" y="30" class="t-bold" fill="#86198f" text-anchor="middle">⭕ 高精圆度仪</text>
      <text x="480" y="50" class="t-sub" text-anchor="middle">GB/T 7235</text>
      <line x1="405" y1="60" x2="555" y2="60" stroke="#f0abfc"/>
      <text x="405" y="85" class="t-text">• 分度值：<tspan class="code">0.001 mm (1μm)</tspan></text>
      <text x="405" y="105" class="t-text">• 原理：气浮主轴连续回转</text>
      <text x="405" y="125" class="t-text">• 评定模型：<tspan class="code">极坐标 MZC</tspan></text>
      <text x="405" y="145" class="t-text">• 输出：封闭截面波形图</text>
      <text x="405" y="165" class="t-text">• 滤除偏心找最小同心圆</text>
      <text x="405" y="195" class="t-tag" fill="#86198f">形状公差仲裁级精密仪器</text>
      <text x="405" y="235" class="t-sub">测量航空滚道失圆与局部</text>
      <text x="405" y="255" class="t-sub">剥落塌陷的不二利器</text>

      <!-- 工具4: 粗糙度仪 -->
      <rect x="585" y="0" width="180" height="300" fill="#fffbeb" rx="6" stroke="#fde68a"/>
      <text x="675" y="30" class="t-bold" fill="#92400e" text-anchor="middle">📊 触针式粗糙度仪</text>
      <text x="675" y="50" class="t-sub" text-anchor="middle">GB/T 10610</text>
      <line x1="600" y1="60" x2="750" y2="60" stroke="#fde68a"/>
      <text x="600" y="85" class="t-text">• 触针针尖：<tspan class="code">r = 2 μm, 60°</tspan></text>
      <text x="600" y="105" class="t-text">• 评定参数：Ra, Rz, Rmax</text>
      <text x="600" y="125" class="t-text">• 扫描速度：0.5 mm/s 水平</text>
      <text x="600" y="145" class="t-text">• 评定长度：ln = 5 · lr</text>
      <text x="600" y="165" class="t-text">• 滤波：高斯低通滤波</text>
      <text x="600" y="195" class="t-tag" fill="#92400e">表面微观几何质量检测</text>
      <text x="600" y="235" class="t-sub">测定轴承滚道超精研磨</text>
      <text x="600" y="255" class="t-sub">是否发生磨粒拉伤劣化</text>
    </g>
  </g>
''' + '</svg>'
    save("tools-overview.svg", svg)

# ==============================================================================
# 12. diagnosis-overview.svg
# ==============================================================================
def make_diagnosis_overview():
    svg = HEADER + banner("航空轴承状态监测与计量检定技术总览", "振动频谱解调分析、油液铁谱技术、几何量综合检定与适航大修决策流程", "CCAR-121 / FAA 适航标准")
    svg += '''
  <g transform="translate(50, 105)">
    <rect x="0" y="0" width="800" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <g transform="translate(30, 20)">
      <rect x="0" y="0" width="230" height="300" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="115" y="30" class="t-bold" fill="#1e40af" text-anchor="middle">步骤 1：原位状态监测</text>
      <text x="15" y="60" class="t-text">• 振动加速度传感器原位采集</text>
      <text x="15" y="80" class="t-text">• 振动 RMS 超标 15% 报警</text>
      <text x="15" y="100" class="t-text">• FFT 包络解调提取特征峰：</text>
      <text x="25" y="120" class="code">BPFI = 1860 Hz (内圈)</text>
      <text x="15" y="145" class="t-text">• 滑油微米铁谱分析：</text>
      <text x="25" y="165" class="t-tag" fill="#dc2626">金属疲劳剥落碎片超标</text>
      <text x="15" y="200" class="t-tag" fill="#1e40af">决策：发动机立即下发分解检查</text>
    </g>

    <g transform="translate(280, 20)">
      <rect x="0" y="0" width="230" height="300" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="115" y="30" class="t-bold" fill="#166534" text-anchor="middle">步骤 2：计量理化检测</text>
      <text x="15" y="60" class="t-text">• 恒温计量室环境 (20±1℃)</text>
      <text x="15" y="80" class="t-text">• 内径千分尺：孔径超差 +24μm</text>
      <text x="15" y="100" class="t-text">• 极坐标圆度仪：圆度 18.5μm</text>
      <text x="15" y="120" class="t-text">• 触针粗糙度：Ra 0.72μm</text>
      <text x="15" y="140" class="t-text">• 白光干涉仪：坑深 28μm</text>
      <text x="15" y="170" class="t-bold" fill="#dc2626">检测结论：复合型失效</text>
      <text x="15" y="195" class="t-text">(接触疲劳剥落 + 磨粒磨损)</text>
    </g>

    <g transform="translate(530, 20)">
      <rect x="0" y="0" width="230" height="300" fill="#eff6ff" rx="6" stroke="#93c5fd"/>
      <text x="115" y="30" class="t-bold" fill="#1e40af" text-anchor="middle">步骤 3：适航大修方案</text>
      <text x="15" y="60" class="t-text">• 报废更换 P4 级角接触轴承</text>
      <text x="15" y="80" class="t-text">• 主轴轴颈微米级无损探伤</text>
      <text x="15" y="100" class="t-text">• 配合代号验证：<tspan class="code">Φ100 k6</tspan></text>
      <text x="15" y="120" class="t-text">• 润滑油彻底清洗换新：</text>
      <text x="25" y="140" class="code" fill="#dc2626">MIL-PRF-23699 航空油</text>
      <text x="15" y="170" class="t-text">• 轴承安装采用电磁感应加热</text>
      <text x="15" y="200" class="t-green font-bold">试车台台架试验验收合格出厂！</text>
    </g>
  </g>
''' + '</svg>'
    save("diagnosis-overview.svg", svg)

# ==============================================================================
# 13. task-design.svg
# ==============================================================================
def make_task_design():
    svg = HEADER + banner("实训任务 1：航空发动机主轴承数字化选型设计", "CFM56-7B 涡扇主轴系配合公差、轴承结构、典型连接与齿轮参数全要素设计", "国家级虚拟仿真实验教学")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <g transform="translate(30, 25)">
      <rect x="0" y="0" width="340" height="295" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="170" y="30" class="t-bold" font-size="15" text-anchor="middle">设计输入边界工况（真实飞机参数）</text>

      <g transform="translate(20, 50)">
        <text x="0" y="20" class="t-text">• 装置标的：波音737 CFM56-7B 高压主轴</text>
        <text x="0" y="45" class="t-text">• 额定工作转速：<tspan class="code">n = 12,000 rpm</tspan></text>
        <text x="0" y="70" class="t-text">• 燃气轮机轴向推力：<tspan class="code" fill="#dc2626">Fa = 25 kN</tspan></text>
        <text x="0" y="95" class="t-text">• 转子重力+不平衡力：<tspan class="code">Fr = 15 kN</tspan></text>
        <text x="0" y="120" class="t-text">• 轴承腔工作温度：180 °C</text>
        <text x="0" y="145" class="t-text">• 润滑方式：压力循环喷油 (MIL-PRF-23699)</text>
        <text x="0" y="170" class="t-text">• 旋转精度要求：径向圆跳动 ≤ 0.005 mm</text>
        <text x="0" y="200" class="t-tag" fill="#1e40af">高可靠性、长寿命、适航合规第一</text>
      </g>
    </g>

    <g transform="translate(400, 25)">
      <rect x="0" y="0" width="350" height="295" fill="#eff6ff" rx="6" stroke="#93c5fd"/>
      <text x="175" y="30" class="t-bold" font-size="15" fill="#1e40af" text-anchor="middle">《互换性与测量技术》考核知识矩阵</text>

      <g transform="translate(20, 50)">
        <text x="0" y="20" class="t-bold" fill="#1e40af">步骤 1：动力机型评估</text>
        <text x="10" y="40" class="t-text">大涵道比涡扇发动机转速与载荷特征匹配</text>

        <text x="0" y="70" class="t-bold" fill="#1e40af">步骤 2：轴承类型决策</text>
        <text x="10" y="90" class="t-text">角接触球轴承（接触角 α=25°）推力承载</text>

        <text x="0" y="120" class="t-bold" fill="#1e40af">步骤 3：配合公差与基孔制</text>
        <text x="10" y="140" class="t-text">GB/T 275 特殊基孔制 Φ100 k6 微米级过盈</text>

        <text x="0" y="170" class="t-bold" fill="#1e40af">步骤 4：典型轴连接选用</text>
        <text x="10" y="190" class="t-text">渐开线花键齿侧定心（传递超大交变扭矩）</text>

        <text x="0" y="220" class="t-bold" fill="#1e40af">步骤 5：齿轮传动形式</text>
        <text x="10" y="240" class="t-text">斜齿轮平稳低噪（重合度 εγ &gt; 2.0）</text>
      </g>
    </g>
  </g>
''' + '</svg>'
    save("task-design.svg", svg)

# ==============================================================================
# 14. task-fault.svg
# ==============================================================================
def make_task_fault():
    svg = HEADER + banner("实训任务 2：航空轴承精密测量与故障诊断", "异常振动超标与撞击噪音分析、精密量具操作与适航检定综合报告生成", "国家级虚拟仿真实验教学")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <g transform="translate(30, 25)">
      <rect x="0" y="0" width="340" height="295" fill="#fef2f2" rx="6" stroke="#fca5a5"/>
      <text x="170" y="30" class="t-bold" font-size="15" fill="#991b1b" text-anchor="middle">故障实训案例背景（故障发生现场）</text>

      <g transform="translate(20, 50)">
        <text x="0" y="20" class="t-text">• 故障机型：CFM56-7B 3# 高压主轴承</text>
        <text x="0" y="45" class="t-text">• 累计运转时间：3200 小时</text>
        <text x="0" y="70" class="t-text">• 机载监测告警：<tspan class="code" fill="#dc2626">机匣振动值超标 15%</tspan></text>
        <text x="0" y="95" class="t-text">• 异常现象：伴随高频周期性金属撞击声</text>
        <text x="0" y="120" class="t-text">• 拆解目视：内圈表面明显磨损发暗划痕，</text>
        <text x="0" y="140" class="t-text">  滚道存在微米级麻点剥落坑</text>
        <text x="0" y="170" class="t-tag" fill="#dc2626">实训目的：定量检测失效程度并给出维修决断</text>
      </g>
    </g>

    <g transform="translate(400, 25)">
      <rect x="0" y="0" width="350" height="295" fill="#eff6ff" rx="6" stroke="#93c5fd"/>
      <text x="175" y="30" class="t-bold" font-size="15" fill="#1e40af" text-anchor="middle">《互换性与测量技术》实操步骤</text>

      <g transform="translate(20, 50)">
        <text x="0" y="20" class="t-bold" fill="#1e40af">步骤 1：故障类型准确识别</text>
        <text x="10" y="40" class="t-text">诊断为“疲劳剥落+磨损”复合型损伤</text>

        <text x="0" y="70" class="t-bold" fill="#1e40af">步骤 2：测量指标科学选择</text>
        <text x="10" y="90" class="t-text">尺寸精度、几何公差、表面粗糙度、形貌</text>

        <text x="0" y="120" class="t-bold" fill="#1e40af">步骤 3：测量仪器准确选用</text>
        <text x="10" y="140" class="t-text">内径千分尺、圆度仪、触针式粗糙度仪</text>

        <text x="0" y="170" class="t-bold" fill="#1e40af">步骤 4：虚拟模拟测量交互</text>
        <text x="10" y="190" class="t-text">3D/2D 虚拟探头测定内径、圆度与 Ra</text>

        <text x="0" y="220" class="t-bold" fill="#1e40af">步骤 5：生成国家适航标准诊断报告</text>
        <text x="10" y="240" class="t-text">出具正规工程计量工单与换件维修方案</text>
      </g>
    </g>
  </g>
''' + '</svg>'
    save("task-fault.svg", svg)

if __name__ == "__main__":
    make_indicator_overview()
    make_indicator_size()
    make_indicator_geometry()
    make_indicator_roughness()
    make_indicator_morphology()
    make_engine_overview()
    make_bearing_overview()
    make_connection_overview()
    make_gear_overview()
    make_fault_overview()
    make_tools_overview()
    make_diagnosis_overview()
    make_task_design()
    make_task_fault()
    print("All 14 additional standard SVGs successfully generated!")
