import os
import math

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
    <pattern id="hatch-orange" width="8" height="8" patternTransform="rotate(-45 0 0)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="8" stroke="#fdba74" stroke-width="1.2" />
    </pattern>
  </defs>
  <rect width="900" height="560" fill="#ffffff" rx="14" stroke="#cbd5e1" stroke-width="1.5"/>
  <rect width="900" height="560" fill="url(#grid)" rx="14"/>
'''

def banner(title, subtitle, standard="GB/T 1800 & GB/T 275"):
    return f'''
  <!-- 标题与标准规范头部 -->
  <g transform="translate(35, 45)">
    <rect x="-10" y="-22" width="6" height="26" fill="#2563eb" rx="3" />
    <text x="8" y="0" class="t-title">{title}</text>
    <text x="8" y="24" class="t-sub">{subtitle}</text>
    <rect x="710" y="-18" width="130" height="26" fill="#eff6ff" rx="13" stroke="#bfdbfe" stroke-width="1"/>
    <text x="775" y="-1" text-anchor="middle" class="t-tag" fill="#1d4ed8">{standard}</text>
  </g>
'''

# ==============================================================================
# 1. fit-tolerance-zone.svg
# ==============================================================================
def make_fit_tolerance_zone():
    svg = HEADER + banner("滚动轴承配合与普通配合公差带对比（基孔制机理）", "对比普通配合基孔制（公差带位于零线上方）与滚动轴承内圈基孔制（公差带完全位于零线下方）", "GB/T 275-2015")
    svg += '''
  <!-- 坐标与零线 -->
  <g transform="translate(60, 110)">
    <!-- 标尺与零线 -->
    <line x1="40" y1="200" x2="780" y2="200" class="zero-line" />
    <text x="790" y="204" class="t-red">零线 (0)</text>
    <text x="15" y="195" class="t-sub" text-anchor="middle">基本尺寸</text>
    <text x="15" y="212" class="t-bold" text-anchor="middle">Φ100 mm</text>
    
    <!-- 刻度标尺 (Y轴: 1μm = 2.5px) -->
    <line x1="50" y1="60" x2="50" y2="340" stroke="#64748b" stroke-width="1.5" />
    <text x="35" y="80" class="t-dim" text-anchor="end">+40 μm</text>
    <line x1="45" y1="75" x2="55" y2="75" stroke="#64748b" stroke-width="1" />
    <text x="35" y="130" class="t-dim" text-anchor="end">+20 μm</text>
    <line x1="45" y1="125" x2="55" y2="125" stroke="#64748b" stroke-width="1" />
    <text x="35" y="180" class="t-dim" text-anchor="end">+10 μm</text>
    <line x1="45" y1="175" x2="55" y2="175" stroke="#64748b" stroke-width="1" />
    <text x="35" y="204" class="t-red" text-anchor="end">0</text>
    <text x="35" y="230" class="t-dim" text-anchor="end">-10 μm</text>
    <line x1="45" y1="225" x2="55" y2="225" stroke="#64748b" stroke-width="1" />
    <text x="35" y="280" class="t-dim" text-anchor="end">-30 μm</text>
    <line x1="45" y1="275" x2="55" y2="275" stroke="#64748b" stroke-width="1" />
    <text x="35" y="330" class="t-dim" text-anchor="end">-50 μm</text>
    <line x1="45" y1="325" x2="55" y2="325" stroke="#64748b" stroke-width="1" />

    <!-- 区域 1: 普通基孔制配合 -->
    <rect x="70" y="50" width="310" height="320" fill="#f8fafc" rx="8" stroke="#cbd5e1" stroke-dasharray="4 4"/>
    <text x="225" y="75" class="t-bold" text-anchor="middle" fill="#0f172a">1. 普通机械配合（以H7孔为基准）</text>

    <!-- 普通孔 H7 (0 ~ +35μm) -->
    <!-- y_zero = 200. +35μm = 200 - 35*2.5 = 200 - 87.5 = 112.5 -->
    <rect x="90" y="112.5" width="55" height="87.5" fill="#dbeafe" stroke="#2563eb" stroke-width="2" rx="3"/>
    <text x="117.5" y="160" class="t-bold" text-anchor="middle" fill="#1e40af">孔 H7</text>
    <text x="117.5" y="105" class="t-dim" text-anchor="middle">+35</text>
    <text x="117.5" y="195" class="t-dim" text-anchor="middle">0</text>
    <text x="117.5" y="218" class="t-sub" text-anchor="middle">普通孔基准</text>

    <!-- 配合轴 k6 (+3 ~ +21μm) -->
    <!-- +21μm = 200 - 52.5 = 147.5, +3μm = 200 - 7.5 = 192.5, height = 45 -->
    <rect x="165" y="147.5" width="50" height="45" fill="#fef3c7" stroke="#d97706" stroke-width="2" rx="3"/>
    <text x="190" y="175" class="t-bold" text-anchor="middle" fill="#92400e">轴 k6</text>
    <text x="190" y="142" class="t-dim" text-anchor="middle">+21</text>
    <text x="190" y="190" class="t-dim" text-anchor="middle">+3</text>
    <text x="190" y="225" class="t-red" text-anchor="middle">过渡配合</text>
    <text x="190" y="240" class="t-sub" text-anchor="middle">(有隙或有过盈)</text>

    <!-- 配合轴 h6 (0 ~ -22μm) -->
    <!-- 200 to 255 -->
    <rect x="235" y="200" width="50" height="55" fill="#dcfce7" stroke="#16a34a" stroke-width="2" rx="3"/>
    <text x="260" y="235" class="t-bold" text-anchor="middle" fill="#166534">轴 h6</text>
    <text x="260" y="195" class="t-dim" text-anchor="middle">0</text>
    <text x="260" y="270" class="t-dim" text-anchor="middle">-22</text>
    <text x="260" y="285" class="t-green" text-anchor="middle">间隙配合</text>

    <!-- 配合轴 r6 (+34 ~ +56μm) -->
    <rect x="305" y="60" width="50" height="55" fill="#fee2e2" stroke="#dc2626" stroke-width="2" rx="3"/>
    <text x="330" y="93" class="t-bold" text-anchor="middle" fill="#991b1b">轴 r6</text>
    <text x="330" y="55" class="t-dim" text-anchor="middle">+56</text>
    <text x="330" y="130" class="t-dim" text-anchor="middle">+34</text>
    <text x="330" y="225" class="t-red" text-anchor="middle">过盈配合</text>

    <!-- 区域 2: 滚动轴承内圈配合 (GB/T 275) -->
    <rect x="400" y="50" width="370" height="320" fill="#f0fdf4" rx="8" stroke="#86efac" stroke-width="1.5"/>
    <text x="585" y="75" class="t-bold" text-anchor="middle" fill="#15803d">2. 滚动轴承内圈特殊配合（公差带完全位于零线下方！）</text>

    <!-- 轴承内圈内径公差带 (0 ~ -10μm, P5级) -->
    <!-- y_zero = 200. 0 ~ -10μm => y = 200 to 225, height = 25 -->
    <rect x="420" y="200" width="65" height="25" fill="#bfdbfe" stroke="#1d4ed8" stroke-width="2.5" rx="3"/>
    <text x="452.5" y="217" class="t-bold" text-anchor="middle" fill="#1e3a8a">内圈 0</text>
    <text x="452.5" y="195" class="t-dim" text-anchor="middle">ES=0</text>
    <text x="452.5" y="240" class="t-dim" text-anchor="middle">-10</text>
    <text x="452.5" y="260" class="t-bold" text-anchor="middle" fill="#1e3a8a">轴承基孔制</text>
    <text x="452.5" y="275" class="t-sub" text-anchor="middle">(公差带全在下方)</text>

    <!-- 与轴 k6 (+3 ~ +21μm) 配合 -->
    <rect x="510" y="147.5" width="60" height="45" fill="#fee2e2" stroke="#dc2626" stroke-width="2" rx="3"/>
    <text x="540" y="175" class="t-bold" text-anchor="middle" fill="#991b1b">轴 k6</text>
    <text x="540" y="142" class="t-dim" text-anchor="middle">+21</text>
    <text x="540" y="190" class="t-dim" text-anchor="middle">+3</text>
    <path d="M 485 210 L 510 170" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="3 3"/>
    <text x="540" y="225" class="t-red" text-anchor="middle">过盈配合！</text>
    <text x="540" y="242" class="t-formula" text-anchor="middle">Ymin = +3 μm</text>
    <text x="540" y="257" class="t-formula" text-anchor="middle">Ymax = +31 μm</text>

    <!-- 与轴 js6 (±11μm) 配合 -->
    <rect x="595" y="172.5" width="60" height="55" fill="#fef3c7" stroke="#d97706" stroke-width="2" rx="3"/>
    <text x="625" y="205" class="t-bold" text-anchor="middle" fill="#92400e">轴 js6</text>
    <text x="625" y="167" class="t-dim" text-anchor="middle">+11</text>
    <text x="625" y="242" class="t-dim" text-anchor="middle">-11</text>
    <text x="625" y="260" class="t-bold" text-anchor="middle" fill="#b45309">过渡配合</text>
    <text x="625" y="275" class="t-formula" text-anchor="middle">-11~+21 μm</text>

    <!-- 与轴 h7 (0 ~ -35μm) 配合 -->
    <rect x="680" y="200" width="60" height="87.5" fill="#dcfce7" stroke="#16a34a" stroke-width="2" rx="3"/>
    <text x="710" y="245" class="t-bold" text-anchor="middle" fill="#166534">轴 h7</text>
    <text x="710" y="195" class="t-dim" text-anchor="middle">0</text>
    <text x="710" y="302" class="t-dim" text-anchor="middle">-35</text>
    <text x="710" y="320" class="t-green" text-anchor="middle">间隙配合</text>
    <text x="710" y="335" class="t-formula" text-anchor="middle">Xmax = 35 μm</text>
  </g>
  
  <!-- 底部教学重点解读框 -->
  <g transform="translate(60, 485)">
    <rect x="0" y="0" width="780" height="52" fill="#eff6ff" rx="6" stroke="#93c5fd" stroke-width="1"/>
    <text x="20" y="22" class="t-bold" fill="#1e40af">💡 互换性核心考点解析：</text>
    <text x="20" y="40" class="t-text">① 普通基孔制(H)孔公差带在零线上方；而GB/T 275规定轴承内圈为保证与轴公差带形成紧密配合，其公差带<tspan fill="#dc2626" font-weight="bold">全部位于零线下方(0 ~ -IT)</tspan>；</text>
    <text x="470" y="40" class="t-text">② 因此普通的过渡代号 <tspan class="code">k6</tspan> 与轴承内圈结合时，将构成<tspan fill="#dc2626" font-weight="bold">绝对过盈配合(3~31μm)</tspan>。</text>
  </g>
''' + '</svg>'
    save("fit-tolerance-zone.svg", svg)

# ==============================================================================
# 2. fit-interference-k6.svg
# ==============================================================================
def make_fit_interference_k6():
    svg = HEADER + banner("航发主轴与轴承内圈过盈配合标定（Φ100 k6）", "高压主轴工作转速 12,000 rpm，必须通过微米级过盈防止内圈打滑走圈引发微动磨损", "GB/T 1800 & GB/T 275")
    svg += '''
  <g transform="translate(60, 105)">
    <!-- 左侧：配合公差带图 -->
    <g transform="translate(0, 0)">
      <rect x="0" y="0" width="360" height="340" fill="#f8fafc" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>
      <text x="180" y="30" class="t-bold" text-anchor="middle">配合公差带计算（基孔制过盈）</text>
      
      <!-- 零线与标尺 -->
      <line x1="40" y1="160" x2="330" y2="160" class="zero-line"/>
      <text x="335" y="164" class="t-red">零线 0</text>
      
      <line x1="50" y1="60" x2="50" y2="280" stroke="#64748b" stroke-width="1.2"/>
      <text x="45" y="80" class="t-dim" text-anchor="end">+30</text>
      <text x="45" y="110" class="t-dim" text-anchor="end">+20</text>
      <text x="45" y="164" class="t-red" text-anchor="end">0</text>
      <text x="45" y="210" class="t-dim" text-anchor="end">-20</text>
      <text x="45" y="260" class="t-dim" text-anchor="end">-40</text>

      <!-- 轴承内圈孔公差带 (0 ~ -10μm) -->
      <!-- 1μm = 3px. 0 to -10 => 160 to 190 -->
      <rect x="85" y="160" width="80" height="30" fill="#dbeafe" stroke="#2563eb" stroke-width="2" rx="3"/>
      <text x="125" y="180" class="t-bold" text-anchor="middle" fill="#1e40af">内圈公差带</text>
      <text x="125" y="152" class="t-dim" text-anchor="middle">ES = 0</text>
      <text x="125" y="208" class="t-dim" text-anchor="middle">EI = -10 μm</text>

      <!-- 轴 k6 公差带 (+3 ~ +21μm) -->
      <!-- +21 => 160 - 63 = 97, +3 => 160 - 9 = 151. height = 54 -->
      <rect x="200" y="97" width="80" height="54" fill="#fee2e2" stroke="#dc2626" stroke-width="2" rx="3"/>
      <text x="240" y="128" class="t-bold" text-anchor="middle" fill="#991b1b">轴颈 k6</text>
      <text x="240" y="88" class="t-dim" text-anchor="middle">es = +21 μm</text>
      <text x="240" y="145" class="t-dim" text-anchor="middle">ei = +3 μm</text>

      <!-- 过盈量标注 -->
      <line x1="165" y1="190" x2="200" y2="190" stroke="#dc2626" stroke-dasharray="2 2"/>
      <line x1="280" y1="97" x2="300" y2="97" stroke="#dc2626" stroke-dasharray="2 2"/>
      <line x1="280" y1="151" x2="300" y2="151" stroke="#dc2626" stroke-dasharray="2 2"/>
      <line x1="295" y1="97" x2="295" y2="190" class="dim-line"/>
      <text x="305" y="145" class="t-red">Ymax=31μm</text>
      
      <!-- 计算公式 -->
      <rect x="20" y="245" width="320" height="75" fill="#ffffff" rx="6" stroke="#e2e8f0"/>
      <text x="30" y="265" class="t-bold" fill="#0f172a">配合特征极限计算：</text>
      <text x="30" y="285" class="t-formula">最大过盈 Ymax = es - EI = (+21) - (-10) = <tspan fill="#dc2626" font-weight="bold">+31 μm</tspan></text>
      <text x="30" y="305" class="t-formula">最小过盈 Ymin = ei - ES = (+3) - (0) = <tspan fill="#dc2626" font-weight="bold">+3 μm</tspan></text>
    </g>

    <!-- 右侧：装配纵剖面工程图 -->
    <g transform="translate(390, 0)">
      <rect x="0" y="0" width="390" height="340" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>
      <text x="195" y="30" class="t-bold" text-anchor="middle">主轴轴颈装配纵剖面示意</text>

      <!-- 主轴轴体 -->
      <!-- 中心线 -->
      <line x1="20" y1="210" x2="370" y2="210" class="axis-line"/>
      <text x="375" y="214" class="t-sub">轴线</text>

      <!-- 轴颈阶梯轴体 -->
      <path d="M 40 210 L 40 100 L 150 100 L 150 120 L 320 120 L 320 210 Z" fill="#f1f5f9" stroke="#334155" stroke-width="2"/>
      <path d="M 40 100 L 150 100 L 150 120 L 320 120" fill="none" stroke="#334155" stroke-width="2"/>
      <!-- 剖面线填充轴 -->
      <path d="M 40 210 L 40 100 L 150 100 L 150 120 L 320 120 L 320 210 Z" fill="url(#hatch)"/>

      <!-- 轴承内圈 (上剖面) -->
      <!-- 轴承内径100(半高60, y=120)，外径180(半高100, y=80)，宽34 (x=160到250) -->
      <rect x="160" y="70" width="90" height="50" fill="url(#hatch-blue)" stroke="#1d4ed8" stroke-width="2"/>
      <text x="205" y="95" class="t-bold" fill="#1d4ed8" text-anchor="middle">轴承内圈</text>

      <!-- 轴肩定位定位面 -->
      <path d="M 150 120 L 160 120" stroke="#dc2626" stroke-width="2.5"/>
      <circle cx="153" cy="117" r="4" fill="none" stroke="#dc2626" stroke-width="1.5"/>
      <text x="120" y="75" class="t-tag" fill="#dc2626">轴肩轴向定位</text>
      <path d="M 140 80 L 152 112" class="callout"/>

      <!-- 锁紧螺母/挡圈 (右侧) -->
      <rect x="255" y="85" width="30" height="35" fill="url(#hatch-orange)" stroke="#c2410c" stroke-width="1.5"/>
      <text x="270" y="65" class="t-tag" fill="#c2410c" text-anchor="middle">锁紧螺母</text>
      <path d="M 270 70 L 270 85" class="callout"/>

      <!-- 配合尺寸标注 -->
      <line x1="205" y1="120" x2="205" y2="40" stroke="#0284c7" stroke-dasharray="2 2"/>
      <line x1="160" y1="45" x2="250" y2="45" class="dim-line"/>
      <text x="205" y="40" class="t-dim" text-anchor="middle">配合区 B=34</text>

      <line x1="205" y1="120" x2="205" y2="210" class="dim-line"/>
      <rect x="160" y="155" width="100" height="24" fill="#ffffff" rx="4" stroke="#0284c7"/>
      <text x="210" y="172" class="t-dim" text-anchor="middle">Φ100 k6</text>

      <!-- 几何公差框格标注 (圆柱度与同轴度) -->
      <g transform="translate(50, 270)">
        <rect x="0" y="0" width="130" height="24" fill="#ffffff" stroke="#1e293b" stroke-width="1.2"/>
        <line x1="28" y1="0" x2="28" y2="24" stroke="#1e293b"/>
        <text x="14" y="17" class="t-bold" text-anchor="middle">⌭</text>
        <text x="50" y="16" class="t-dim">0.003</text>
        <text x="80" y="16" class="t-tag">圆柱度</text>
        <path d="M 65 0 L 65 -40 L 90 -40 L 100 -40" class="callout"/>
      </g>
      <g transform="translate(190, 270)">
        <rect x="0" y="0" width="150" height="24" fill="#ffffff" stroke="#1e293b" stroke-width="1.2"/>
        <line x1="28" y1="0" x2="28" y2="24" stroke="#1e293b"/>
        <line x1="90" y1="0" x2="90" y2="24" stroke="#1e293b"/>
        <text x="14" y="17" class="t-bold" text-anchor="middle">◎</text>
        <text x="58" y="16" class="t-dim">Φ0.005</text>
        <text x="120" y="16" class="t-bold">A</text>
        <path d="M 65 0 L 65 -30 L 120 -30" class="callout"/>
      </g>
    </g>
  </g>

  <!-- 底部说明 -->
  <g transform="translate(60, 485)">
    <rect x="0" y="0" width="780" height="52" fill="#fef2f2" rx="6" stroke="#fca5a5" stroke-width="1"/>
    <text x="20" y="22" class="t-bold" fill="#991b1b">⚠️ 航空工程装配准则：</text>
    <text x="20" y="40" class="t-text">为保证装配质量且不损伤轴承滚道，过盈配合安装必须采用<tspan font-weight="bold">电磁感应加热法（100°C~120°C）</tspan>热装，严禁手锤直接敲击内圈端面！</text>
  </g>
''' + '</svg>'
    save("fit-interference-k6.svg", svg)

# ==============================================================================
# 3. fit-transition-js6.svg
# ==============================================================================
def make_fit_transition_js6():
    svg = HEADER + banner("轴颈过渡配合公差带图（Φ100 js6）", "对称偏差公差带：形成小间隙或小过盈，适用于中速、拆卸较频繁但定心精度高的工况", "GB/T 1800.1-2020")
    svg += '''
  <g transform="translate(60, 110)">
    <rect x="0" y="0" width="780" height="350" fill="#f8fafc" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>
    
    <!-- 零线 -->
    <line x1="60" y1="175" x2="720" y2="175" class="zero-line"/>
    <text x="730" y="179" class="t-red">零线 0</text>
    <text x="60" y="155" class="t-sub">Φ100 mm 基本尺寸</text>

    <!-- 刻度线 -->
    <line x1="90" y1="70" x2="90" y2="300" stroke="#64748b" stroke-width="1.2"/>
    <text x="80" y="95" class="t-dim" text-anchor="end">+20 μm</text>
    <text x="80" y="135" class="t-dim" text-anchor="end">+10 μm</text>
    <text x="80" y="179" class="t-red" text-anchor="end">0</text>
    <text x="80" y="220" class="t-dim" text-anchor="end">-10 μm</text>
    <text x="80" y="260" class="t-dim" text-anchor="end">-20 μm</text>

    <!-- 轴承孔公差带 (0 ~ -10μm) -->
    <!-- 1μm = 4px. y=175 to 215 -->
    <rect x="180" y="175" width="120" height="40" fill="#dbeafe" stroke="#2563eb" stroke-width="2" rx="4"/>
    <text x="240" y="198" class="t-bold" fill="#1e40af" text-anchor="middle">轴承内圈基孔制</text>
    <text x="240" y="165" class="t-dim" text-anchor="middle">ES = 0</text>
    <text x="240" y="235" class="t-dim" text-anchor="middle">EI = -10 μm</text>

    <!-- 轴 js6 公差带 (±11μm) -->
    <!-- 175 - 44 = 131 to 175 + 44 = 219. height = 88 -->
    <rect x="360" y="131" width="120" height="88" fill="#fef3c7" stroke="#d97706" stroke-width="2" rx="4"/>
    <text x="420" y="178" class="t-bold" fill="#92400e" text-anchor="middle">轴 js6 (±11μm)</text>
    <text x="420" y="120" class="t-dim" text-anchor="middle">es = +11 μm</text>
    <text x="420" y="238" class="t-dim" text-anchor="middle">ei = -11 μm</text>

    <!-- 交叠区标注 -->
    <rect x="360" y="175" width="120" height="40" fill="none" stroke="#dc2626" stroke-width="2" stroke-dasharray="4 2"/>
    <text x="510" y="198" class="t-tag" fill="#dc2626">公差带重叠区（过渡性）</text>
    <path d="M 480 195 L 505 195" class="callout"/>

    <!-- 右侧计算数据卡片 -->
    <g transform="translate(520, 70)">
      <rect x="0" y="0" width="230" height="190" fill="#ffffff" rx="6" stroke="#e2e8f0" stroke-width="1.2"/>
      <text x="15" y="25" class="t-bold" fill="#0f172a">极限配合参数计算：</text>
      <line x1="15" y1="35" x2="215" y2="35" stroke="#e2e8f0"/>
      <text x="15" y="60" class="t-text">最大过盈量 Ymax：</text>
      <text x="25" y="80" class="t-formula">es - EI = 11 - (-10) = <tspan fill="#dc2626" font-weight="bold">+21 μm</tspan></text>
      
      <text x="15" y="110" class="t-text">最大间隙量 Xmax：</text>
      <text x="25" y="130" class="t-formula">ES - ei = 0 - (-11) = <tspan fill="#16a34a" font-weight="bold">+11 μm</tspan></text>

      <text x="15" y="160" class="t-text">配合公差 Tf：</text>
      <text x="25" y="180" class="t-formula">Th + Ts = 10 + 22 = <tspan fill="#2563eb" font-weight="bold">32 μm</tspan></text>
    </g>

    <!-- 底部特性总结 -->
    <g transform="translate(180, 290)">
      <rect x="0" y="0" width="450" height="40" fill="#eff6ff" rx="4" stroke="#bfdbfe"/>
      <text x="20" y="25" class="t-text">特点：既可能存在微小间隙，也可能存在微小过盈。定心准确，拆卸比k6更方便。</text>
    </g>
  </g>
''' + '</svg>'
    save("fit-transition-js6.svg", svg)

# ==============================================================================
# 4. fit-clearance-h7.svg
# ==============================================================================
def make_fit_clearance_h7():
    svg = HEADER + banner("基孔制间隙配合公差带图（Φ100 H7/h7）", "孔公差带完全位于零线上方，轴公差带完全位于零线下方，保证结合面始终存在游隙", "GB/T 1800.1-2020")
    svg += '''
  <g transform="translate(60, 110)">
    <rect x="0" y="0" width="780" height="350" fill="#f8fafc" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>
    
    <!-- 零线 -->
    <line x1="60" y1="180" x2="720" y2="180" class="zero-line"/>
    <text x="730" y="184" class="t-red">零线 0</text>
    <text x="60" y="160" class="t-sub">Φ100 mm 基本尺寸</text>

    <!-- 刻度线 (1μm = 2px) -->
    <line x1="90" y1="70" x2="90" y2="300" stroke="#64748b" stroke-width="1.2"/>
    <text x="80" y="115" class="t-dim" text-anchor="end">+35 μm</text>
    <text x="80" y="184" class="t-red" text-anchor="end">0</text>
    <text x="80" y="255" class="t-dim" text-anchor="end">-35 μm</text>

    <!-- 孔 H7 (0 ~ +35μm) -->
    <!-- y = 180 - 70 = 110, height = 70 -->
    <rect x="190" y="110" width="120" height="70" fill="#dbeafe" stroke="#2563eb" stroke-width="2" rx="4"/>
    <text x="250" y="148" class="t-bold" fill="#1e40af" text-anchor="middle">孔 H7</text>
    <text x="250" y="98" class="t-dim" text-anchor="middle">ES = +35 μm</text>
    <text x="250" y="174" class="t-dim" text-anchor="middle">EI = 0</text>

    <!-- 轴 h7 (0 ~ -35μm) -->
    <!-- y = 180, height = 70 -->
    <rect x="370" y="180" width="120" height="70" fill="#dcfce7" stroke="#16a34a" stroke-width="2" rx="4"/>
    <text x="430" y="220" class="t-bold" fill="#166534" text-anchor="middle">轴 h7</text>
    <text x="430" y="174" class="t-dim" text-anchor="middle">es = 0</text>
    <text x="430" y="268" class="t-dim" text-anchor="middle">ei = -35 μm</text>

    <!-- 间隙范围标注 -->
    <line x1="310" y1="110" x2="360" y2="110" stroke="#0284c7" stroke-dasharray="2 2"/>
    <line x1="490" y1="250" x2="540" y2="250" stroke="#0284c7" stroke-dasharray="2 2"/>
    <line x1="520" y1="110" x2="520" y2="250" class="dim-line"/>
    <text x="530" y="184" class="t-green">Xmax = 70 μm</text>

    <!-- 右侧计算数据卡片 -->
    <g transform="translate(550, 75)">
      <rect x="0" y="0" width="200" height="180" fill="#ffffff" rx="6" stroke="#e2e8f0" stroke-width="1.2"/>
      <text x="15" y="25" class="t-bold" fill="#0f172a">间隙参数计算：</text>
      <line x1="15" y1="35" x2="185" y2="35" stroke="#e2e8f0"/>
      <text x="15" y="60" class="t-text">最大间隙量 Xmax：</text>
      <text x="25" y="80" class="t-formula">ES - ei = 35 - (-35) = <tspan fill="#16a34a" font-weight="bold">70 μm</tspan></text>
      
      <text x="15" y="110" class="t-text">最小间隙量 Xmin：</text>
      <text x="25" y="130" class="t-formula">EI - es = 0 - 0 = <tspan fill="#16a34a" font-weight="bold">0 μm</tspan></text>

      <text x="15" y="160" class="t-text">配合公差 Tf：</text>
      <text x="25" y="180" class="t-formula">Th + Ts = 35 + 35 = <tspan fill="#2563eb" font-weight="bold">70 μm</tspan></text>
    </g>

    <!-- 底部特性 -->
    <g transform="translate(190, 290)">
      <rect x="0" y="0" width="440" height="40" fill="#eff6ff" rx="4" stroke="#bfdbfe"/>
      <text x="20" y="25" class="t-text">应用：适用于导向、滑动、轴向热膨胀游动端轴承外圈与座孔的配合。</text>
    </g>
  </g>
''' + '</svg>'
    save("fit-clearance-h7.svg", svg)

# ==============================================================================
# 5. bearing-fit.svg
# ==============================================================================
def make_bearing_fit():
    svg = HEADER + banner("航空主轴与轴承装配工程配合纵剖面总图", "主轴Φ100 k6过盈配合与外圈Φ180 J7过渡/微间隙配合装配结构", "GB/T 275-2015")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 中心对称轴线 -->
    <line x1="30" y1="280" x2="750" y2="280" class="axis-line"/>
    <text x="755" y="284" class="t-sub">主轴回转中心线</text>

    <!-- 轴承座 (上方固定外壳) -->
    <path d="M 120 30 L 120 70 L 220 70 L 220 50 L 560 50 L 560 70 L 660 70 L 660 30 Z" fill="url(#hatch)" stroke="#475569" stroke-width="1.5"/>
    <text x="390" y="45" class="t-bold" fill="#475569" text-anchor="middle">机匣轴承座孔 (Φ180 J7)</text>

    <!-- 轴承外圈 (两件背对背角接触轴承) -->
    <!-- 轴承1 外圈 -->
    <rect x="250" y="70" width="110" height="45" fill="url(#hatch-blue)" stroke="#1d4ed8" stroke-width="1.8"/>
    <!-- 轴承2 外圈 -->
    <rect x="420" y="70" width="110" height="45" fill="url(#hatch-blue)" stroke="#1d4ed8" stroke-width="1.8"/>

    <!-- 滚珠与接触角力线 -->
    <!-- 轴承1 滚珠 -->
    <circle cx="305" cy="140" r="24" fill="#e2e8f0" stroke="#0f172a" stroke-width="2"/>
    <line x1="280" y1="90" x2="330" y2="190" stroke="#dc2626" stroke-width="2" stroke-dasharray="4 2"/>
    <text x="335" y="115" class="t-red">α=25°</text>

    <!-- 轴承2 滚珠 -->
    <circle cx="475" cy="140" r="24" fill="#e2e8f0" stroke="#0f172a" stroke-width="2"/>
    <line x1="500" y1="90" x2="450" y2="190" stroke="#dc2626" stroke-width="2" stroke-dasharray="4 2"/>
    <text x="425" y="115" class="t-red">α=25°</text>

    <!-- 轴承内圈 -->
    <!-- 轴承1 内圈 -->
    <rect x="250" y="165" width="110" height="45" fill="url(#hatch-blue)" stroke="#1d4ed8" stroke-width="1.8"/>
    <!-- 轴承2 内圈 -->
    <rect x="420" y="165" width="110" height="45" fill="url(#hatch-blue)" stroke="#1d4ed8" stroke-width="1.8"/>
    
    <!-- 主轴轴颈 (高压涡轮轴) -->
    <!-- 轴肩在左側 x=230, 高到 y=150 -->
    <path d="M 80 280 L 80 140 L 230 140 L 230 210 L 580 210 L 580 190 L 680 190 L 680 280 Z" fill="#f8fafc" stroke="#1e293b" stroke-width="2"/>
    <path d="M 80 280 L 80 140 L 230 140 L 230 210 L 580 210 L 580 190 L 680 190 L 680 280 Z" fill="url(#hatch)"/>

    <!-- 轴肩过渡圆角标注 -->
    <path d="M 230 210 Q 235 210 235 205" stroke="#dc2626" stroke-width="2"/>
    <text x="150" y="180" class="t-tag" fill="#dc2626">轴肩圆角 r &lt; r1</text>
    <text x="150" y="195" class="t-sub">(确保内圈端面贴紧)</text>
    <path d="M 200 185 L 232 208" class="callout"/>

    <!-- 轴端精密紧定螺母 -->
    <rect x="580" y="175" width="40" height="35" fill="url(#hatch-orange)" stroke="#c2410c" stroke-width="1.5"/>
    <text x="600" y="165" class="t-tag" fill="#c2410c" text-anchor="middle">防松锁紧螺母</text>

    <!-- 尺寸配合引出标注 -->
    <!-- 配合区 Φ100 k6 -->
    <line x1="390" y1="210" x2="390" y2="250" class="dim-line-single"/>
    <rect x="330" y="240" width="120" height="24" fill="#ffffff" rx="4" stroke="#0284c7"/>
    <text x="390" y="256" class="t-dim" text-anchor="middle">Φ100 k6 (+0.021/+0.003)</text>

    <!-- 外圈座孔 Φ180 J7 -->
    <line x1="390" y1="70" x2="390" y2="95" class="dim-line-single"/>
    <rect x="330" y="90" width="120" height="24" fill="#ffffff" rx="4" stroke="#0284c7"/>
    <text x="390" y="106" class="t-dim" text-anchor="middle">Φ180 J7 (+0.018/-0.022)</text>
  </g>
  
  <g transform="translate(60, 485)">
    <rect x="0" y="0" width="780" height="52" fill="#eff6ff" rx="6" stroke="#93c5fd" stroke-width="1"/>
    <text x="20" y="22" class="t-bold" fill="#1e40af">📐 规范解读：</text>
    <text x="20" y="40" class="t-text">角接触球轴承成对“背对背(DB)”安装，既能承受双向交变轴向推力，又大幅提高了主轴支承系统的整体刚性与临界转速。</text>
  </g>
''' + '</svg>'
    save("bearing-fit.svg", svg)

# ==============================================================================
# 6. angular-contact-bearing.svg
# ==============================================================================
def make_angular_contact_bearing():
    svg = HEADER + banner("高精角接触球轴承结构与受力规范（7000系列）", "接触角 α=25°，适用于高速运转且同时承受大径向载荷与轴向推力工况", "GB/T 276 & GB/T 307")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 左侧：剖面结构图 -->
    <g transform="translate(50, 20)">
      <!-- 外圈 -->
      <path d="M 50 30 L 170 30 L 170 90 L 145 90 Q 110 110 75 90 L 50 90 Z" fill="url(#hatch-blue)" stroke="#1d4ed8" stroke-width="2"/>
      <!-- 内圈 -->
      <path d="M 50 250 L 170 250 L 170 190 L 145 190 Q 110 170 75 190 L 50 190 Z" fill="url(#hatch-blue)" stroke="#1d4ed8" stroke-width="2"/>

      <!-- 陶瓷/合金滚珠 -->
      <circle cx="110" cy="140" r="42" fill="#f8fafc" stroke="#0f172a" stroke-width="2.5"/>
      <circle cx="110" cy="140" r="3" fill="#dc2626"/>

      <!-- 接触角法线 (α = 25°) -->
      <!-- 中心(110, 140)，角25度 -->
      <line x1="45" y1="230" x2="175" y2="50" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="6 3"/>
      <!-- 径向垂直参考线 -->
      <line x1="110" y1="40" x2="110" y2="240" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 2"/>
      
      <!-- 接触角弧线 -->
      <path d="M 110 180 A 40 40 0 0 0 135 170" fill="none" stroke="#dc2626" stroke-width="2"/>
      <text x="145" y="195" class="t-red">α = 25°</text>

      <!-- 各部位指引标注 -->
      <text x="20" y="25" class="t-bold">外圈(高挡边承受轴向力)</text>
      <path d="M 80 28 L 80 45" class="callout"/>

      <text x="180" y="130" class="t-bold">保持架(外圈引导黄铜/聚合物)</text>
      <path d="M 175 135 L 148 138" class="callout"/>

      <text x="20" y="280" class="t-bold">内圈(基孔制配合面 Φ100 k6)</text>
      <path d="M 80 270 L 80 240" class="callout"/>
    </g>

    <!-- 右侧：受力与工程特性卡片 -->
    <g transform="translate(390, 20)">
      <rect x="0" y="0" width="350" height="300" fill="#f8fafc" rx="6" stroke="#e2e8f0" stroke-width="1.2"/>
      <text x="20" y="30" class="t-bold" fill="#0f172a">角接触球轴承力学分解：</text>

      <!-- 受力矢量图 -->
      <g transform="translate(160, 110)">
        <line x1="0" y1="0" x2="90" y2="-42" stroke="#dc2626" stroke-width="2.5" marker-end="url(#arr-red)"/>
        <text x="50" y="-35" class="t-red">合力 Fn</text>
        
        <line x1="0" y1="0" x2="90" y2="0" stroke="#0284c7" stroke-width="1.8" marker-end="url(#arr)"/>
        <text x="45" y="18" class="t-dim">径向力 Fr</text>

        <line x1="90" y1="0" x2="90" y2="-40" stroke="#16a34a" stroke-width="1.8" marker-end="url(#arr-green)"/>
        <text x="98" y="-18" class="t-green">轴向力 Fa</text>

        <path d="M 30 0 A 30 30 0 0 1 27 -14" fill="none" stroke="#dc2626" stroke-width="1.5"/>
        <text x="35" y="-6" class="t-tag" fill="#dc2626">α</text>
      </g>

      <rect x="20" y="180" width="310" height="100" fill="#ffffff" rx="6" stroke="#cbd5e1"/>
      <text x="30" y="202" class="t-bold" fill="#1e40af">航空发动机应用优势：</text>
      <text x="30" y="222" class="t-text">• 轴向力与径向力联合承载，接触角越大承载能力越强</text>
      <text x="30" y="242" class="t-text">• 极限转速可达 15,000~20,000 rpm（CFM56实训额定12,000）</text>
      <text x="30" y="262" class="t-text">• 预载荷消除内部游隙，实现超微米级旋转精度</text>
    </g>
  </g>
''' + '</svg>'
    save("angular-contact-bearing.svg", svg)

# ==============================================================================
# 7. deep-groove-bearing.svg
# ==============================================================================
def make_deep_groove_bearing():
    svg = HEADER + banner("深沟球轴承结构与受力机理（6000系列）", "接触角 α=0°，以纯径向承载为主，轴向承载能力极小，极限转速极高", "GB/T 276-2013")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <g transform="translate(50, 20)">
      <!-- 对称外圈 -->
      <path d="M 50 30 L 170 30 L 170 90 L 140 90 Q 110 115 80 90 L 50 90 Z" fill="url(#hatch-blue)" stroke="#1d4ed8" stroke-width="2"/>
      <!-- 对称内圈 -->
      <path d="M 50 250 L 170 250 L 170 190 L 140 190 Q 110 165 80 190 L 50 190 Z" fill="url(#hatch-blue)" stroke="#1d4ed8" stroke-width="2"/>

      <!-- 钢球 -->
      <circle cx="110" cy="140" r="38" fill="#f8fafc" stroke="#0f172a" stroke-width="2.5"/>

      <!-- 对称径向力线 (α = 0°) -->
      <line x1="110" y1="20" x2="110" y2="260" stroke="#dc2626" stroke-width="2.5"/>
      <text x="120" y="145" class="t-red">α = 0° (纯径向)</text>

      <text x="20" y="25" class="t-bold">对称深沟双挡边外圈</text>
      <text x="20" y="280" class="t-bold">内圈深滚道</text>
    </g>

    <g transform="translate(390, 20)">
      <rect x="0" y="0" width="350" height="300" fill="#f8fafc" rx="6" stroke="#e2e8f0" stroke-width="1.2"/>
      <text x="20" y="30" class="t-bold" fill="#0f172a">深沟球轴承性能局限分析：</text>

      <g transform="translate(150, 90)">
        <line x1="0" y1="0" x2="0" y2="50" stroke="#dc2626" stroke-width="2.5" marker-end="url(#arr-red)"/>
        <text x="10" y="30" class="t-red">径向力 Fr (承载大)</text>
        <line x1="0" y1="0" x2="40" y2="0" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="3 3" marker-end="url(#arr)"/>
        <text x="45" y="5" class="t-sub">轴向力 Fa (很弱)</text>
      </g>

      <rect x="20" y="160" width="310" height="120" fill="#ffffff" rx="6" stroke="#cbd5e1"/>
      <text x="30" y="185" class="t-bold" fill="#dc2626">为什么不适用于航发高压主轴？</text>
      <text x="30" y="205" class="t-text">• 无法承受 CFM56 涡轮燃气产生的 25 kN 巨大轴向推力</text>
      <text x="30" y="225" class="t-text">• 内部存在径向游隙，高速下轴心晃动，无法达到0.005mm旋精</text>
      <text x="30" y="245" class="t-text">• 仅适合普通轻载电机、低速辅助轴或单纯径向支承工况</text>
    </g>
  </g>
''' + '</svg>'
    save("deep-groove-bearing.svg", svg)

# ==============================================================================
# 8. bearing-tapered.svg
# ==============================================================================
def make_bearing_tapered():
    svg = HEADER + banner("圆锥滚子轴承顶点共心与接触几何（30000系列）", "圆锥滚子滚道母线交于轴心同一点，线接触承受特大联合载荷，但摩擦极限转速受限", "GB/T 297-2015")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 轴线与交点 -->
    <line x1="30" y1="280" x2="750" y2="280" class="axis-line"/>
    <text x="755" y="284" class="t-sub">轴线</text>
    
    <!-- 共心交点 S -->
    <circle cx="710" cy="280" r="4" fill="#dc2626"/>
    <text x="690" y="305" class="t-red">共锥顶点 S</text>

    <!-- 圆锥滚子与滚道 (绘制倾斜圆锥) -->
    <!-- 外圈 -->
    <path d="M 80 40 L 220 40 L 220 90 L 80 125 Z" fill="url(#hatch-blue)" stroke="#1d4ed8" stroke-width="2"/>
    <text x="130" y="30" class="t-bold">外圈(外锥滚道)</text>

    <!-- 滚子 (倾斜梯形) -->
    <path d="M 95 130 L 205 100 L 215 155 L 105 185 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="2"/>
    <text x="145" y="145" class="t-bold" fill="#0f172a">圆锥滚子</text>

    <!-- 内圈 -->
    <path d="M 80 190 L 220 160 L 220 220 L 80 220 Z" fill="url(#hatch-blue)" stroke="#1d4ed8" stroke-width="2"/>
    <text x="130" y="240" class="t-bold">内圈(带大挡边)</text>

    <!-- 三线交于 S 虚线 -->
    <!-- 外滚道线: (80,125) 到 (220,90) 延长至 (710,280)? 80->710 dx=630, dy=155. slope ~ -0.246 -->
    <line x1="80" y1="125" x2="710" y2="280" stroke="#dc2626" stroke-dasharray="4 3"/>
    <line x1="100" y1="157" x2="710" y2="280" stroke="#dc2626" stroke-dasharray="4 3"/>
    <line x1="80" y1="190" x2="710" y2="280" stroke="#dc2626" stroke-dasharray="4 3"/>

    <!-- 右侧分析 -->
    <g transform="translate(380, 30)">
      <rect x="0" y="0" width="360" height="230" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="30" class="t-bold" fill="#0f172a">圆锥滚子轴承工程特性评价：</text>
      
      <text x="20" y="60" class="t-text">① <tspan font-weight="bold">纯滚动几何条件</tspan>：内/外滚道与滚子母线必须精准交于</text>
      <text x="35" y="80" class="t-text">轴线同一点 S，方可保证纯滚动并防止产生滑动擦伤；</text>

      <text x="20" y="110" class="t-text">② <tspan font-weight="bold">线接触高承载</tspan>：刚度远高于球轴承，耐冲击能力极强；</text>

      <text x="20" y="140" class="t-text">③ <tspan font-weight="bold" fill="#dc2626">转速瓶颈</tspan>：大挡边与滚子大端面存在滑动摩擦发热，</text>
      <text x="35" y="160" class="t-text">极限转速通常 &lt; 5000 rpm，无法适应 12000 rpm 高压轴。</text>
      <text x="35" y="180" class="t-sub">(常用于重载低速车桥、减速机或活塞发动机)</text>
    </g>
  </g>
''' + '</svg>'
    save("bearing-tapered.svg", svg)

# ==============================================================================
# 9. key-flat.svg
# ==============================================================================
def make_key_flat():
    svg = HEADER + banner("GB/T 1095 普通平键连接与对称度公差标注", "键宽配合代号标注（P9/h9 与 JS9/h9）及轴槽/毂槽对称度几何公差", "GB/T 1095 & GB/T 1182")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 左侧：横剖面装配图 -->
    <g transform="translate(50, 30)">
      <!-- 轮毂孔 (外圆环剖面) -->
      <circle cx="120" cy="140" r="110" fill="url(#hatch)" stroke="#334155" stroke-width="1.5"/>
      <!-- 轴横截面 -->
      <circle cx="120" cy="140" r="70" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>
      
      <!-- 平键 (宽 b=28, 高 h=16) -->
      <!-- 轴心(120, 140)，顶端在y=70。键嵌在y=60到y=85之间 -->
      <rect x="105" y="60" width="30" height="36" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/>
      <text x="120" y="82" class="t-bold" fill="#854d0e" text-anchor="middle">平键</text>

      <!-- 毂槽深度 t1 与 轴槽深度 t 标注 -->
      <line x1="140" y1="60" x2="165" y2="60" stroke="#0284c7" stroke-width="1"/>
      <line x1="140" y1="70" x2="165" y2="70" stroke="#0284c7" stroke-width="1"/>
      <line x1="140" y1="96" x2="165" y2="96" stroke="#0284c7" stroke-width="1"/>
      
      <line x1="160" y1="60" x2="160" y2="70" class="dim-line"/>
      <text x="175" y="68" class="t-dim">t1 (毂槽)</text>

      <line x1="160" y1="70" x2="160" y2="96" class="dim-line"/>
      <text x="175" y="86" class="t-dim">t (轴槽)</text>

      <!-- 侧面受压受力示意 -->
      <line x1="90" y1="75" x2="103" y2="75" stroke="#dc2626" stroke-width="2" marker-end="url(#arr-red)"/>
      <line x1="150" y1="70" x2="137" y2="70" stroke="#dc2626" stroke-width="2" marker-end="url(#arr-red)"/>
      <text x="120" y="115" class="t-tag" fill="#dc2626" text-anchor="middle">侧面工作受挤压传递扭矩</text>
    </g>

    <!-- 右侧：公差配合代号与几何公差框格规范 -->
    <g transform="translate(370, 30)">
      <rect x="0" y="0" width="370" height="290" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="30" class="t-bold" fill="#0f172a">GB/T 1095 配合代号规范要求：</text>

      <!-- 表格 -->
      <g transform="translate(20, 50)">
        <rect x="0" y="0" width="330" height="90" fill="#ffffff" stroke="#cbd5e1"/>
        <line x1="0" y1="30" x2="330" y2="30" stroke="#cbd5e1"/>
        <line x1="110" y1="0" x2="110" y2="90" stroke="#cbd5e1"/>
        <line x1="220" y1="0" x2="220" y2="90" stroke="#cbd5e1"/>
        
        <text x="55" y="20" class="t-bold" text-anchor="middle">联结类型</text>
        <text x="165" y="20" class="t-bold" text-anchor="middle">轴槽公差带</text>
        <text x="275" y="20" class="t-bold" text-anchor="middle">毂槽公差带</text>

        <text x="55" y="50" class="t-text" text-anchor="middle">较紧键联结</text>
        <text x="165" y="50" class="t-bold" fill="#dc2626" text-anchor="middle">P9</text>
        <text x="275" y="50" class="t-bold" fill="#16a34a" text-anchor="middle">P9</text>

        <text x="55" y="80" class="t-text" text-anchor="middle">一般键联结</text>
        <text x="165" y="80" class="t-bold" fill="#2563eb" text-anchor="middle">N9</text>
        <text x="275" y="80" class="t-bold" fill="#16a34a" text-anchor="middle">JS9</text>
      </g>

      <!-- 几何公差框格标注规范 -->
      <text x="20" y="170" class="t-bold" fill="#0f172a">键槽几何公差要求（对称度）：</text>
      <g transform="translate(20, 185)">
        <rect x="0" y="0" width="160" height="28" fill="#ffffff" stroke="#0f172a" stroke-width="1.2"/>
        <line x1="32" y1="0" x2="32" y2="28" stroke="#0f172a"/>
        <line x1="110" y1="0" x2="110" y2="28" stroke="#0f172a"/>
        <!-- 对称度符号 -->
        <text x="16" y="20" class="t-bold" text-anchor="middle" font-size="16">⌯</text>
        <text x="70" y="18" class="t-dim">0.025</text>
        <text x="135" y="18" class="t-bold">A-B</text>
      </g>
      <text x="195" y="203" class="t-sub">基准：轴径公共基准轴线</text>

      <text x="20" y="245" class="t-sub">局限：单键应力集中大，动平衡差，不适合高转速大扭矩航发主轴。</text>
    </g>
  </g>
''' + '</svg>'
    save("key-flat.svg", svg)

# ==============================================================================
# 10. key-spline.svg
# ==============================================================================
def make_key_spline():
    svg = HEADER + banner("GB/T 3478.1 渐开线花键联结几何参数与配合", "多齿均载、自动定心、传递超大扭矩，航空发动机主轴与涡轮盘标准联结方式", "GB/T 3478.1-2008")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 左侧：渐开线花键剖面齿廓 -->
    <g transform="translate(50, 20)">
      <!-- 花键多齿齿轮图形 -->
      <circle cx="120" cy="140" r="95" fill="none" stroke="#64748b" stroke-width="1.5"/>
      <text x="120" y="35" class="t-dim" text-anchor="middle">齿顶圆 da</text>

      <circle cx="120" cy="140" r="82" fill="none" stroke="#0284c7" stroke-width="1.8" stroke-dasharray="6 3"/>
      <text x="120" y="52" class="t-dim" text-anchor="middle">分度圆 d</text>

      <circle cx="120" cy="140" r="70" fill="none" stroke="#64748b" stroke-width="1.2"/>
      <text x="120" y="65" class="t-dim" text-anchor="middle">齿根圆 df</text>

      <!-- 齿廓简图 -->
      <circle cx="120" cy="140" r="82" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2"/>
      <!-- 多齿放射状线 -->
      <g stroke="#1d4ed8" stroke-width="2">
        <line x1="120" y1="45" x2="120" y2="60"/>
        <line x1="120" y1="220" x2="120" y2="235"/>
        <line x1="25" y1="140" x2="40" y2="140"/>
        <line x1="200" y1="140" x2="215" y2="140"/>
        <line x1="53" y1="73" x2="63" y2="83"/>
        <line x1="177" y1="197" x2="187" y2="207"/>
        <line x1="53" y1="207" x2="63" y2="197"/>
        <line x1="177" y1="83" x2="187" y2="73"/>
      </g>
      <text x="120" y="145" class="t-bold" fill="#1e40af" text-anchor="middle">渐开线花键</text>
      <text x="120" y="165" class="t-dim" text-anchor="middle">z = 24, m = 2.5</text>
    </g>

    <!-- 右侧：花键定心方式与公差代号规范 -->
    <g transform="translate(370, 20)">
      <rect x="0" y="0" width="370" height="300" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="30" class="t-bold" fill="#0f172a">GB/T 3478.1 标准标注与配合：</text>

      <rect x="20" y="45" width="330" height="40" fill="#ffffff" rx="4" stroke="#2563eb" stroke-width="1.2"/>
      <text x="35" y="70" class="code" font-size="14">INT/EXT 24Z × 2.5m × 45° × 6H/6h</text>

      <text x="20" y="115" class="t-bold" fill="#0f172a">定心方式对比：</text>
      <text x="20" y="135" class="t-text">• <tspan font-weight="bold" fill="#2563eb">齿侧定心（标准推荐）</tspan>：渐开线齿面接触，受载时齿面各向同性分力使配合副实现高精度自动定心；</text>
      <text x="20" y="175" class="t-text">• <tspan font-weight="bold">大径定心</tspan>：以齿顶圆柱面定心，工艺成本高，适合低速。</text>

      <rect x="20" y="205" width="330" height="80" fill="#eff6ff" rx="4" stroke="#bfdbfe"/>
      <text x="30" y="225" class="t-bold" fill="#1e40af">航发主轴选用理由：</text>
      <text x="30" y="245" class="t-text">• 承载能力是普通平键的 2.5~3 倍，应力集中显著减小</text>
      <text x="30" y="265" class="t-text">• 经受 12,000 rpm 剧烈扭转振动与频繁起动交变载荷</text>
    </g>
  </g>
''' + '</svg>'
    save("key-spline.svg", svg)

# ==============================================================================
# 11. gear-straight.svg
# ==============================================================================
def make_gear_straight():
    svg = HEADER + banner("GB/T 10095.1 直齿圆柱齿轮几何参数与公差评定", "四大公差组评定体系：运动准确性、工作平稳性、载荷分布均匀性与传动侧隙", "GB/T 10095.1-2008")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 左侧：直齿轮基本几何参数 -->
    <g transform="translate(40, 20)">
      <!-- 渐开线齿廓示意 -->
      <circle cx="120" cy="140" r="105" fill="none" stroke="#64748b" stroke-width="1.5"/>
      <text x="120" y="25" class="t-dim" text-anchor="middle">齿顶圆 da = m(z+2)</text>

      <circle cx="120" cy="140" r="85" fill="none" stroke="#0284c7" stroke-width="2" stroke-dasharray="6 3"/>
      <text x="120" y="45" class="t-dim" text-anchor="middle">分度圆 d = mz</text>

      <circle cx="120" cy="140" r="65" fill="none" stroke="#64748b" stroke-width="1.5"/>
      <text x="120" y="65" class="t-dim" text-anchor="middle">齿根圆 df = m(z-2.5)</text>

      <!-- 齿形示意 -->
      <path d="M 95 35 Q 120 50 145 35 L 140 140 L 100 140 Z" fill="#eff6ff" stroke="#1d4ed8" stroke-width="2"/>
      <text x="120" y="105" class="t-bold" fill="#1d4ed8" text-anchor="middle">压力角 α=20°</text>

      <!-- 齿厚 s 与 齿槽宽 e -->
      <line x1="90" y1="55" x2="150" y2="55" class="dim-line"/>
      <text x="120" y="170" class="t-sub" text-anchor="middle">无轴向力 (Fa=0)</text>
    </g>

    <!-- 右侧：互换性四大公差组精要 -->
    <g transform="translate(350, 20)">
      <rect x="0" y="0" width="400" height="300" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="25" class="t-bold" fill="#0f172a">GB/T 10095 四大公差组评定体系：</text>

      <g transform="translate(20, 40)">
        <!-- 第I组 -->
        <rect x="0" y="0" width="360" height="55" fill="#ffffff" rx="4" stroke="#e2e8f0"/>
        <text x="10" y="20" class="t-bold" fill="#1e40af">第Ⅰ公差组（传递运动的准确性）：</text>
        <text x="10" y="40" class="t-text">• 齿距累积总偏差 <tspan class="code">Fp</tspan>、切向综合总偏差 <tspan class="code">Fi'</tspan>（评定每转一转的最大转角误差）</text>

        <!-- 第II组 -->
        <rect x="0" y="65" width="360" height="55" fill="#ffffff" rx="4" stroke="#e2e8f0"/>
        <text x="10" y="85" class="t-bold" fill="#15803d">第Ⅱ公差组（传动的平稳性与噪音）：</text>
        <text x="10" y="105" class="t-text">• 单个齿距偏差 <tspan class="code">fpt</tspan>、齿廓总偏差 <tspan class="code">Fα</tspan>、基节偏差 <tspan class="code">fpb</tspan>（控制瞬时瞬态冲击）</text>

        <!-- 第III组 -->
        <rect x="0" y="130" width="360" height="55" fill="#ffffff" rx="4" stroke="#e2e8f0"/>
        <text x="10" y="150" class="t-bold" fill="#b45309">第Ⅲ公差组（载荷分布均匀性）：</text>
        <text x="10" y="170" class="t-text">• 螺旋线总偏差 <tspan class="code">Fβ</tspan>、接触斑点面积率（确保全齿长均匀接触，防止偏载）</text>

        <!-- 第IV组 -->
        <rect x="0" y="195" width="360" height="55" fill="#ffffff" rx="4" stroke="#e2e8f0"/>
        <text x="10" y="215" class="t-bold" fill="#475569">第Ⅳ公差组（传动侧隙）：</text>
        <text x="10" y="235" class="t-text">• 齿厚极限偏差 <tspan class="code">Ess, Esi</tspan>、公法线长度偏差（防止热膨胀咬死与润滑油储存）</text>
      </g>
    </g>
  </g>
''' + '</svg>'
    save("gear-straight.svg", svg)

# ==============================================================================
# 12. gear-helical.svg
# ==============================================================================
def make_gear_helical():
    svg = HEADER + banner("GB/T 10095 斜齿圆柱齿轮啮合特性与轴向力分析", "螺旋齿廓平稳逐渐进入啮合，总重合度 εγ > 2.0，运转噪音小，但产生轴向推力 Fa", "GB/T 10095.1-2008")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 左侧：斜齿轮受力分解立体简图 -->
    <g transform="translate(60, 30)">
      <rect x="0" y="0" width="280" height="280" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="140" y="25" class="t-bold" text-anchor="middle">啮合空间受力分解</text>

      <!-- 螺旋齿示意 -->
      <path d="M 60 70 Q 140 90 220 70 L 190 140 Q 110 160 30 140 Z" fill="#eff6ff" stroke="#2563eb" stroke-width="2"/>
      <line x1="80" y1="75" x2="50" y2="145" stroke="#dc2626" stroke-width="2"/>
      <text x="35" y="105" class="t-red">β 螺旋角</text>

      <!-- 受力矢量图 -->
      <g transform="translate(130, 180)">
        <!-- 圆周力 Ft -->
        <line x1="0" y1="0" x2="80" y2="0" stroke="#2563eb" stroke-width="2" marker-end="url(#arr)"/>
        <text x="40" y="-8" class="t-dim">切向力 Ft</text>

        <!-- 径向力 Fr -->
        <line x1="0" y1="0" x2="0" y2="60" stroke="#16a34a" stroke-width="2" marker-end="url(#arr-green)"/>
        <text x="10" y="40" class="t-green">径向力 Fr</text>

        <!-- 轴向力 Fa -->
        <line x1="0" y1="0" x2="-60" y2="30" stroke="#dc2626" stroke-width="2.5" marker-end="url(#arr-red)"/>
        <text x="-70" y="20" class="t-red">轴向力 Fa</text>
      </g>
      <text x="140" y="265" class="t-formula" text-anchor="middle">Fa = Ft · tan(β)</text>
    </g>

    <!-- 右侧：工程特性与参数规范 -->
    <g transform="translate(370, 30)">
      <rect x="0" y="0" width="370" height="280" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="30" class="t-bold" fill="#0f172a">斜齿传动优劣势与配合考点：</text>

      <g transform="translate(20, 50)">
        <text x="0" y="20" class="t-bold" fill="#16a34a">✓ 优点（适合航空高速传动）：</text>
        <text x="10" y="40" class="t-text">• 齿面接触线由短变长、逐渐进入与脱开，无瞬态刚度突变</text>
        <text x="10" y="60" class="t-text">• 总重合度 <tspan class="code">εγ = εα + εβ &gt; 2.0</tspan>，多齿同时啮合，承载大、极低振动噪音</text>

        <text x="0" y="100" class="t-bold" fill="#dc2626">✗ 关键约束（带来轴向推力）：</text>
        <text x="10" y="120" class="t-text">• 产生额外的轴向分力 <tspan class="code">Fa</tspan>，必须配合能够承受轴向力的轴承</text>
        <text x="10" y="140" class="t-text">• 与<tspan font-weight="bold" fill="#2563eb">角接触球轴承</tspan>组合是航空动力传动的黄金标配！</text>

        <rect x="0" y="165" width="330" height="55" fill="#ffffff" rx="4" stroke="#e2e8f0"/>
        <text x="10" y="185" class="t-bold" fill="#0f172a">模数标准：</text>
        <text x="10" y="205" class="t-formula">法面模数 mn 为标准值；端面模数 mt = mn / cos(β)</text>
      </g>
    </g>
  </g>
''' + '</svg>'
    save("gear-helical.svg", svg)

# ==============================================================================
# 13. micrometer.svg
# ==============================================================================
def make_micrometer():
    svg = HEADER + banner("GB/T 1216 内径千分尺与校对量规测量原理", "两点接触接长杆式内径千分尺：测微螺杆螺距 P=0.5mm，微分筒 50 等分，分度值 0.01mm", "GB/T 1216-2004")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 内径千分尺主体图 -->
    <g transform="translate(40, 40)">
      <!-- 固定测砧端 (左) -->
      <path d="M 30 100 Q 20 100 20 110 Q 20 120 30 120 L 70 120 L 70 100 Z" fill="#94a3b8" stroke="#334155" stroke-width="2"/>
      <circle cx="20" cy="110" r="3" fill="#dc2626"/>
      <text x="20" y="80" class="t-tag" fill="#dc2626">固定球面测头</text>
      <path d="M 20 85 L 20 100" class="callout"/>

      <!-- 绝热接长杆身 -->
      <rect x="70" y="95" width="220" height="30" fill="#cbd5e1" stroke="#334155" stroke-width="1.8"/>
      <rect x="110" y="90" width="140" height="40" fill="#334155" rx="4"/>
      <text x="180" y="115" class="t-tag" fill="#ffffff" text-anchor="middle">防手温绝热护套</text>

      <!-- 固定套管 (带毫米主尺与基准线) -->
      <rect x="290" y="98" width="150" height="24" fill="#e2e8f0" stroke="#334155" stroke-width="1.8"/>
      <!-- 基准线 -->
      <line x1="290" y1="110" x2="440" y2="110" stroke="#0f172a" stroke-width="1.5"/>
      <!-- 刻度线 -->
      <g stroke="#0f172a" stroke-width="1">
        <line x1="300" y1="110" x2="300" y2="102"/>
        <line x1="310" y1="110" x2="310" y2="102"/>
        <line x1="320" y1="110" x2="320" y2="102"/>
        <line x1="330" y1="110" x2="330" y2="102"/>
        <line x1="340" y1="110" x2="340" y2="102"/>
        <line x1="350" y1="110" x2="350" y2="98"/>
        <!-- 下刻度 (0.5mm) -->
        <line x1="305" y1="110" x2="305" y2="118"/>
        <line x1="315" y1="110" x2="315" y2="118"/>
        <line x1="325" y1="110" x2="325" y2="118"/>
        <line x1="335" y1="110" x2="335" y2="118"/>
      </g>
      <text x="350" y="92" class="t-dim" font-size="10">50 mm</text>

      <!-- 微分筒 (旋转副) -->
      <path d="M 410 90 L 430 90 L 430 130 L 410 130 Z" fill="#f8fafc" stroke="#334155" stroke-width="1.5"/>
      <rect x="430" y="85" width="110" height="50" fill="#f1f5f9" stroke="#334155" stroke-width="2" rx="2"/>
      <!-- 微分筒圆周50刻度 -->
      <g stroke="#0284c7" stroke-width="1">
        <line x1="430" y1="110" x2="445" y2="110"/>
        <line x1="430" y1="102" x2="440" y2="102"/>
        <line x1="430" y1="94" x2="440" y2="94"/>
        <line x1="430" y1="118" x2="440" y2="118"/>
        <line x1="430" y1="126" x2="440" y2="126"/>
      </g>
      <text x="450" y="114" class="t-dim" font-size="11">0 (0.01mm/格)</text>

      <!-- 测微活动螺杆及测头 (右) -->
      <rect x="540" y="103" width="70" height="14" fill="#94a3b8" stroke="#334155" stroke-width="1.5"/>
      <path d="M 610 100 Q 620 100 620 110 Q 620 120 610 120 Z" fill="#94a3b8" stroke="#334155" stroke-width="2"/>
      <circle cx="620" cy="110" r="3" fill="#dc2626"/>
      <text x="610" y="80" class="t-tag" fill="#dc2626">活动球面测头</text>
      <path d="M 610 85 L 618 100" class="callout"/>

      <!-- 总量程测量线 -->
      <line x1="20" y1="170" x2="620" y2="170" class="dim-line"/>
      <text x="320" y="190" class="t-bold" text-anchor="middle">被测内径尺寸范围 L = 100 mm ~ 125 mm</text>
    </g>

    <!-- 下方：操作规程与防错考点 -->
    <g transform="translate(40, 240)">
      <rect x="0" y="0" width="700" height="85" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="25" class="t-bold" fill="#0f172a">学术规范与操作要领：</text>
      <text x="20" y="48" class="t-text">1. <tspan font-weight="bold">找转折点（测准原理）</tspan>：在孔内摆动，在径向截面内找<tspan fill="#dc2626" font-weight="bold">最大值</tspan>，在轴向截面内找<tspan fill="#16a34a" font-weight="bold">最小值</tspan>，两者重合点即为孔真实直径；</text>
      <text x="20" y="70" class="t-text">2. <tspan font-weight="bold" fill="#dc2626">严禁工具混淆</tspan>：外径千分尺仅能测外圆/板厚，绝不可用于直接测量内圈内孔，测内孔必须用专用内径千分尺或内径量表！</text>
    </g>
  </g>
''' + '</svg>'
    save("micrometer.svg", svg)

# ==============================================================================
# 14. dial-indicator.svg
# ==============================================================================
def make_dial_indicator():
    svg = HEADER + banner("GB/T 1219 标准百分表（0.01mm）结构与表盘读数", "齿条-齿轮两级升速机构，游丝消除间隙，标准 0~100 等分大表盘与小针圈数指示", "GB/T 1219-2008")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 左侧：标准百分表表盘正视图 -->
    <g transform="translate(60, 20)">
      <!-- 外圈刻度盘 (可旋转调零外圈) -->
      <circle cx="140" cy="140" r="120" fill="#f1f5f9" stroke="#334155" stroke-width="4"/>
      <circle cx="140" cy="140" r="110" fill="#ffffff" stroke="#0f172a" stroke-width="2"/>

      <!-- 调零滚花与锁紧螺钉 -->
      <rect x="130" y="10" width="20" height="10" fill="#64748b" rx="2"/>
      <circle cx="215" cy="50" r="8" fill="#64748b" stroke="#334155"/>
      <text x="230" y="55" class="t-tag">表圈锁紧螺钉</text>

      <!-- 100等分主刻度 (每10格数字) -->
      <g stroke="#0f172a" stroke-width="1.5">
        <!-- 0/100 -->
        <line x1="140" y1="30" x2="140" y2="45"/>
        <text x="140" y="58" class="t-bold" text-anchor="middle" font-size="14" fill="#dc2626">0</text>
        
        <!-- 10 -->
        <line x1="205" y1="51" x2="195" y2="61"/>
        <text x="185" y="75" class="t-bold" text-anchor="middle">10</text>
        
        <!-- 20 -->
        <line x1="245" y1="103" x2="230" y2="108"/>
        <text x="215" y="115" class="t-bold" text-anchor="middle">20</text>

        <!-- 30 -->
        <line x1="245" y1="177" x2="230" y2="172"/>
        <text x="215" y="175" class="t-bold" text-anchor="middle">30</text>

        <!-- 40 -->
        <line x1="205" y1="229" x2="195" y2="219"/>
        <text x="185" y="215" class="t-bold" text-anchor="middle">40</text>

        <!-- 50 -->
        <line x1="140" y1="250" x2="140" y2="235"/>
        <text x="140" y="228" class="t-bold" text-anchor="middle">50</text>

        <!-- 60 -->
        <line x1="75" y1="229" x2="85" y2="219"/>
        <text x="95" y="215" class="t-bold" text-anchor="middle">60</text>

        <!-- 70 -->
        <line x1="35" y1="177" x2="50" y2="172"/>
        <text x="65" y="175" class="t-bold" text-anchor="middle">70</text>

        <!-- 80 -->
        <line x1="35" y1="103" x2="50" y2="108"/>
        <text x="65" y="115" class="t-bold" text-anchor="middle">80</text>

        <!-- 90 -->
        <line x1="75" y1="51" x2="85" y2="61"/>
        <text x="95" y="75" class="t-bold" text-anchor="middle">90</text>
      </g>

      <!-- 小指针表盘 (0~10mm 圈数指示) -->
      <circle cx="140" cy="180" r="28" fill="none" stroke="#64748b" stroke-width="1.2"/>
      <text x="140" y="170" class="t-dim" text-anchor="middle" font-size="9">0~10mm</text>
      <!-- 小指针 (指在第3圈) -->
      <line x1="140" y1="180" x2="155" y2="170" stroke="#dc2626" stroke-width="2"/>

      <!-- 主大指针 (指在 24 格处，读数 = 3.24 mm) -->
      <circle cx="140" cy="140" r="6" fill="#0f172a"/>
      <line x1="140" y1="140" x2="210" y2="115" stroke="#0f172a" stroke-width="2.5"/>
      <line x1="140" y1="140" x2="105" y2="152" stroke="#0f172a" stroke-width="2"/> <!-- 尾翼平衡 -->

      <text x="140" y="105" class="t-bold" text-anchor="middle" font-size="11">0.01 mm</text>
      <text x="140" y="120" class="t-sub" text-anchor="middle">SHANGHAI</text>
    </g>

    <!-- 右侧：内部机构原理与测量读数示例 -->
    <g transform="translate(380, 20)">
      <rect x="0" y="0" width="360" height="300" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="30" class="t-bold" fill="#0f172a">传动原理与读数方法：</text>

      <rect x="20" y="50" width="320" height="95" fill="#ffffff" rx="4" stroke="#e2e8f0"/>
      <text x="30" y="75" class="t-bold" fill="#1e40af">图中当前所示读数演示：</text>
      <text x="30" y="98" class="t-text">1. 小指针圈数：3 格整 → <tspan class="code">3.00 mm</tspan></text>
      <text x="30" y="120" class="t-text">2. 大指针刻度：24 格 × 0.01 → <tspan class="code">+0.24 mm</tspan></text>
      <text x="30" y="138" class="t-bold" fill="#dc2626">综合实测读数 = 3.24 mm</text>

      <text x="20" y="175" class="t-bold" fill="#0f172a">在互换性检测中的核心应用：</text>
      <text x="20" y="200" class="t-text">• <tspan font-weight="bold">径向/端面圆跳动 (TIR)</tspan>：工件回转一周指针最大变动量</text>
      <text x="20" y="225" class="t-text">• <tspan font-weight="bold">装配内径百分表</tspan>：配合专用表架测量深孔直径与圆度</text>
      <text x="20" y="250" class="t-text">• <tspan font-weight="bold">平面度/平行度检测</tspan>：滑台导轨直线度误差标定</text>
      <text x="20" y="275" class="t-text">• 游丝机构：用于消除齿轮反向间隙（回程误差 &lt; 3 μm）</text>
    </g>
  </g>
''' + '</svg>'
    save("dial-indicator.svg", svg)

# ==============================================================================
# 15. measure-roundness.svg
# ==============================================================================
def make_measure_roundness():
    svg = HEADER + banner("GB/T 7235 圆度误差极坐标评定（MZC 与 LSC 法）", "国标规定：圆度误差评定必须基于封闭横截面极坐标轮廓，严禁采用直角坐标色谱", "GB/T 7235 & GB/T 1182")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 左侧：极坐标记录图 -->
    <g transform="translate(60, 20)">
      <!-- 极坐标网格圆 -->
      <circle cx="140" cy="140" r="120" fill="none" stroke="#f1f5f9" stroke-width="2"/>
      <circle cx="140" cy="140" r="90" fill="none" stroke="#f1f5f9" stroke-width="1.5"/>
      <circle cx="140" cy="140" r="60" fill="none" stroke="#f1f5f9" stroke-width="1.5"/>
      <circle cx="140" cy="140" r="30" fill="none" stroke="#f1f5f9" stroke-width="1"/>
      
      <!-- 极坐标十字中心线 -->
      <line x1="140" y1="10" x2="140" y2="270" stroke="#cbd5e1" stroke-width="1"/>
      <line x1="10" y1="140" x2="270" y2="140" stroke="#cbd5e1" stroke-width="1"/>
      <text x="140" y="25" class="t-sub" text-anchor="middle">0°</text>
      <text x="260" y="145" class="t-sub">90°</text>
      <text x="140" y="265" class="t-sub" text-anchor="middle">180°</text>
      <text x="15" y="145" class="t-sub">270°</text>

      <!-- 放大 2000 倍的实际提取轮廓 (封闭波形，含局部剥落凹陷与椭圆度) -->
      <path d="M 140 45 
               C 185 45, 230 90, 235 140 
               C 240 190, 185 235, 140 230 
               C 90 225, 48 185, 45 140 
               C 42 105, 95 45, 140 45 Z" 
            fill="#eff6ff" stroke="#2563eb" stroke-width="2.5"/>
      
      <!-- 局部剥落凹陷槽点 (在 220° 处) -->
      <path d="M 68 185 Q 85 200 80 180" stroke="#dc2626" stroke-width="3" fill="none"/>
      <text x="35" y="210" class="t-red">滚道微剥落坑</text>

      <!-- 最小包容同心圆 MZC (两同心圆，半径差最小) -->
      <!-- 外包容圆 Rmax = 98 -->
      <circle cx="140" cy="138" r="98" fill="none" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="4 3"/>
      <!-- 内包容圆 Rmin = 80 -->
      <circle cx="140" cy="138" r="80" fill="none" stroke="#dc2626" stroke-width="1.8" stroke-dasharray="4 3"/>

      <!-- 同心圆心标注 -->
      <circle cx="140" cy="138" r="3" fill="#dc2626"/>
      <text x="145" y="132" class="t-red" font-size="10">MZC圆心</text>

      <!-- 半径差 ΔR 标注 -->
      <line x1="220" y1="138" x2="238" y2="138" class="dim-line"/>
      <text x="225" y="130" class="t-red" font-size="10">ΔR</text>
    </g>

    <!-- 右侧：评定方法对比与国标依据 -->
    <g transform="translate(380, 20)">
      <rect x="0" y="0" width="360" height="300" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="30" class="t-bold" fill="#0f172a">GB/T 7235 评定准则与计算：</text>

      <g transform="translate(20, 50)">
        <text x="0" y="15" class="t-bold" fill="#dc2626">1. 最小包容区域法 (MZC) —— 仲裁标准</text>
        <text x="10" y="35" class="t-text">由包容实际提取轮廓且半径差为最小的两个同心圆定义：</text>
        <rect x="10" y="45" width="320" height="30" fill="#ffffff" rx="4" stroke="#fca5a5"/>
        <text x="20" y="65" class="t-formula">圆度误差 Δ = Rmax - Rmin = <tspan fill="#dc2626" font-weight="bold">18.5 μm</tspan></text>

        <text x="0" y="105" class="t-bold" fill="#16a34a">2. 最小二乘圆法 (LSC) —— 工业常用</text>
        <text x="10" y="125" class="t-text">轮廓上各测点到拟合圆的偏离距离平方和最小。</text>

        <rect x="0" y="145" width="330" height="95" fill="#eff6ff" rx="4" stroke="#bfdbfe"/>
        <text x="10" y="165" class="t-bold" fill="#1e40af">航发轴承实训判据：</text>
        <text x="10" y="185" class="t-text">• 轴承内圈设计圆度公差：<tspan class="code">t = 5 μm (P5级)</tspan></text>
        <text x="10" y="205" class="t-text">• 现场实测圆度误差：<tspan class="code" fill="#dc2626">18.5 μm</tspan>（超差 270%）</text>
        <text x="10" y="225" class="t-red">结论：局部剥落与不均匀磨损导致圆度超差，引发高频振动！</text>
      </g>
    </g>
  </g>
''' + '</svg>'
    save("measure-roundness.svg", svg)

# ==============================================================================
# 16. roughness-meter.svg
# ==============================================================================
def make_roughness_meter():
    svg = HEADER + banner("GB/T 10610 触针式粗糙度仪扫描机理与Ra定义", "金刚石触针（r=2μm）水平匀速滑移扫描，高斯滤波提取微观轮廓算术平均偏差 Ra", "GB/T 1031 & GB/T 10610")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 顶部：水平滑移行程与触针机构 -->
    <g transform="translate(40, 20)">
      <!-- 滑动导轨 -->
      <rect x="10" y="20" width="360" height="15" fill="#94a3b8" stroke="#334155" rx="2"/>
      <text x="190" y="14" class="t-sub" text-anchor="middle">驱动箱水平精密导轨 (扫描速度 v = 0.5 mm/s)</text>

      <!-- 测头滑块及电感位移传感器 -->
      <rect x="140" y="25" width="70" height="40" fill="#334155" rx="4"/>
      <text x="175" y="48" class="t-tag" fill="#ffffff" text-anchor="middle">LVDT传感器</text>

      <!-- 测杆与触针 -->
      <line x1="175" y1="65" x2="175" y2="120" stroke="#0f172a" stroke-width="2.5"/>
      <!-- 金刚石针尖 (r=2μm) -->
      <polygon points="175,130 171,120 179,120" fill="#dc2626"/>
      <circle cx="175" cy="130" r="2" fill="#dc2626"/>
      <text x="190" y="115" class="t-red">金刚石针尖 (r=2μm, 60°)</text>

      <!-- 滑移方向箭头 -->
      <line x1="220" y1="45" x2="270" y2="45" stroke="#2563eb" stroke-width="2" marker-end="url(#arr)"/>
      <text x="245" y="38" class="t-dim">水平匀速移动</text>

      <!-- 工件微观表面波形 -->
      <path d="M 20 130 
               Q 40 115 60 130 T 100 130 T 140 125 T 160 132 T 175 130 T 200 122 T 240 130 T 280 126 T 320 130 T 360 125" 
            fill="none" stroke="#0f172a" stroke-width="2"/>
      <path d="M 20 130 
               Q 40 115 60 130 T 100 130 T 140 125 T 160 132 T 175 130 T 200 122 T 240 130 T 280 126 T 320 130 T 360 125 L 360 150 L 20 150 Z" 
            fill="url(#hatch)" stroke="none"/>
      <text x="40" y="165" class="t-bold">工件被测表面（轴承滚道微观轮廓）</text>
    </g>

    <!-- 右侧：Ra 参数数学定义与取样长度规范 -->
    <g transform="translate(420, 20)">
      <rect x="0" y="0" width="320" height="300" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="25" class="t-bold" fill="#0f172a">GB/T 1031 粗糙度参数标准：</text>

      <rect x="20" y="45" width="280" height="55" fill="#ffffff" rx="4" stroke="#e2e8f0"/>
      <text x="30" y="68" class="t-bold" fill="#1e40af">轮廓算术平均偏差 Ra：</text>
      <text x="30" y="88" class="t-formula">Ra = (1 / lr) · ∫ |Z(x)| dx</text>

      <g transform="translate(20, 115)">
        <text x="0" y="15" class="t-bold">取样长度与评定长度关系：</text>
        <text x="10" y="35" class="t-text">• 取样长度 <tspan class="code">lr = 0.8 mm</tspan>（基准截止波长 λc）</text>
        <text x="10" y="55" class="t-text">• 评定长度 <tspan class="code">ln = 5 · lr = 4.0 mm</tspan>（连续5个取样）</text>

        <rect x="0" y="70" width="280" height="85" fill="#eff6ff" rx="4" stroke="#bfdbfe"/>
        <text x="10" y="90" class="t-bold" fill="#1e40af">航发轴承质量等级：</text>
        <text x="10" y="110" class="t-text">• 出厂新品要求：<tspan class="code">Ra ≤ 0.10 μm</tspan>（超精研滚道）</text>
        <text x="10" y="130" class="t-text">• 磨损实测：<tspan class="code" fill="#dc2626">Ra = 0.72 μm</tspan>（粗糙度剧增7倍）</text>
        <text x="10" y="148" class="t-red">油膜无法建立，边界润滑导致金属直接粘着！</text>
      </g>
    </g>

    <!-- 底部：波形与中线图解 -->
    <g transform="translate(40, 200)">
      <rect x="0" y="0" width="370" height="120" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="15" y="20" class="t-bold">中线基准与高斯滤波示意图：</text>
      <line x1="15" y1="65" x2="355" y2="65" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="4 2"/>
      <text x="300" y="60" class="t-red" font-size="10">轮廓中线</text>
      <!-- 上下交替微观波形 -->
      <path d="M 20 65 Q 40 45 60 65 Q 80 85 100 65 Q 120 40 140 65 Q 160 90 180 65 Q 200 45 220 65 Q 240 85 260 65 Q 280 50 300 65 Q 320 80 340 65" fill="none" stroke="#2563eb" stroke-width="2"/>
      <text x="20" y="105" class="t-tag" fill="#2563eb">y1, y2, y3... 偏离中线绝对值平均即为 Ra</text>
    </g>
  </g>
''' + '</svg>'
    save("roughness-meter.svg", svg)

# ==============================================================================
# 17. measure-size.svg
# ==============================================================================
def make_measure_size():
    svg = HEADER + banner("航空主轴承内径测量（内径百分表配对千分尺）", "两点接触定心桥原理：用外径千分尺校对预调零位，深入孔内通过两向摆动找绝对转折点", "JJG 21 & GB/T 1800")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 左侧：外径千分尺预调校对零位 -->
    <g transform="translate(40, 25)">
      <rect x="0" y="0" width="340" height="295" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="170" y="25" class="t-bold" text-anchor="middle">步骤 1：外径千分尺配合校对规调零</text>

      <!-- 外径千分尺弓架 -->
      <path d="M 50 80 C 20 120, 20 180, 50 220 L 220 220 C 240 180, 240 120, 220 80 Z" fill="none" stroke="#334155" stroke-width="4"/>
      <!-- 左测砧 -->
      <rect x="60" y="140" width="20" height="20" fill="#94a3b8" stroke="#0f172a" stroke-width="1.5"/>
      <!-- 右测微螺杆 (锁在 100.000mm) -->
      <rect x="180" y="143" width="70" height="14" fill="#94a3b8" stroke="#0f172a" stroke-width="1.5"/>
      
      <!-- 内径表测头置于千分尺两测砧之间 -->
      <rect x="80" y="145" width="100" height="10" fill="#2563eb" rx="2"/>
      <circle cx="80" cy="150" r="5" fill="#dc2626"/>
      <circle cx="180" cy="150" r="5" fill="#dc2626"/>

      <line x1="80" y1="125" x2="180" y2="125" class="dim-line"/>
      <text x="130" y="118" class="t-dim" text-anchor="middle">调零基准 100.000 mm</text>

      <text x="170" y="260" class="t-text" text-anchor="middle">用外径千分尺把内径量表指针精确校准为零位</text>
    </g>

    <!-- 右侧：深入孔内真实测量操作规范 -->
    <g transform="translate(400, 25)">
      <rect x="0" y="0" width="340" height="295" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="170" y="25" class="t-bold" text-anchor="middle">步骤 2：内径量表在轴承内孔中寻点</text>

      <!-- 轴承内孔剖面 -->
      <circle cx="170" cy="145" r="85" fill="#ffffff" stroke="#1d4ed8" stroke-width="3"/>
      <text x="170" y="80" class="t-bold" fill="#1d4ed8" text-anchor="middle">轴承内孔被测面</text>

      <!-- 内径表活动测头与定心护桥 -->
      <!-- 测量杆 -->
      <line x1="85" y1="145" x2="255" y2="145" stroke="#0f172a" stroke-width="3"/>
      <circle cx="85" cy="145" r="6" fill="#dc2626"/>
      <circle cx="255" cy="145" r="6" fill="#dc2626"/>

      <!-- 定心护桥 (两弹性触脚) -->
      <path d="M 120 115 L 140 145 L 120 175" fill="none" stroke="#16a34a" stroke-width="2"/>
      <text x="100" y="195" class="t-green">定心护桥</text>

      <!-- 摆动轨迹指示线 -->
      <path d="M 85 130 Q 82 145 85 160" fill="none" stroke="#dc2626" stroke-width="2" stroke-dasharray="3 3"/>
      <text x="40" y="148" class="t-tag" fill="#dc2626">微幅摆动</text>

      <rect x="20" y="240" width="300" height="45" fill="#ffffff" rx="4" stroke="#e2e8f0"/>
      <text x="30" y="260" class="t-bold" fill="#0f172a">转折点读数：</text>
      <text x="30" y="278" class="t-text">摆动过程中指针反转极限即为正截面绝对直径！</text>
    </g>
  </g>
''' + '</svg>'
    save("measure-size.svg", svg)

# ==============================================================================
# 18. engine-turbofan.svg
# ==============================================================================
def make_engine_turbofan():
    svg = HEADER + banner("CFM56-7B 双转子高涵道比涡扇发动机主轴承布局", "波音737动力装置：高压转子（12,000 rpm）与低压转子双同轴系统及5组主轴承支承点", "CAAC & FAA 适航规范")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 双同轴回转中心线 -->
    <line x1="30" y1="200" x2="750" y2="200" class="axis-line"/>
    <text x="755" y="204" class="t-sub">转子轴线</text>

    <!-- 发动机外轮廓简图 (短舱与流道) -->
    <!-- 风扇机匣 (Fan Casing) -->
    <path d="M 60 70 L 160 70 L 220 110 L 720 130 L 740 180" fill="none" stroke="#64748b" stroke-width="2"/>
    <text x="110" y="60" class="t-bold" fill="#475569">外涵道进气机匣</text>

    <!-- 1. 风扇/低压压气机 LPC (左) -->
    <rect x="70" y="100" width="40" height="95" fill="#e2e8f0" stroke="#0f172a" stroke-width="1.5"/>
    <text x="90" y="150" class="t-bold" text-anchor="middle">Fan</text>

    <!-- 2. 高压压气机 HPC (中前) -->
    <polygon points="210,140 330,150 330,195 210,195" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
    <text x="270" y="175" class="t-bold" text-anchor="middle">HPC (9级)</text>

    <!-- 3. 燃烧室 -->
    <rect x="360" y="150" width="70" height="45" fill="#fee2e2" stroke="#dc2626" stroke-width="1.5"/>
    <text x="395" y="178" class="t-bold" fill="#dc2626" text-anchor="middle">燃烧室</text>

    <!-- 4. 高压涡轮 HPT (1级) -->
    <rect x="450" y="145" width="30" height="50" fill="#fef08a" stroke="#ca8a04" stroke-width="1.5"/>
    <text x="465" y="175" class="t-bold" fill="#854d0e" text-anchor="middle">HPT</text>

    <!-- 5. 低压涡轮 LPT (4级) -->
    <polygon points="510,145 610,135 610,195 510,195" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.5"/>
    <text x="560" y="170" class="t-bold" fill="#1e40af" text-anchor="middle">LPT (4级)</text>

    <!-- 轴系与5大轴承支承点标注 -->
    <!-- 1# 滚棒轴承 (Fan前支承) -->
    <circle cx="120" cy="195" r="5" fill="#2563eb"/>
    <text x="120" y="225" class="t-dim" text-anchor="middle">1# 滚棒</text>

    <!-- 2# 角接触推力球轴承 (低压转子主推力) -->
    <rect x="150" y="190" width="10" height="10" fill="#dc2626"/>
    <text x="155" y="240" class="t-red" text-anchor="middle">2# 球轴承</text>

    <!-- 3# 角接触球轴承 (高压主轴前推力 —— 本次实训对象！) -->
    <g transform="translate(260, 185)">
      <rect x="-8" y="-8" width="16" height="16" fill="#dc2626" stroke="#fef2f2" stroke-width="2"/>
      <circle cx="0" cy="0" r="14" fill="none" stroke="#dc2626" stroke-width="2" stroke-dasharray="3 3"/>
      <text x="0" y="-18" class="t-bold" fill="#dc2626" text-anchor="middle">★ 3# 主轴承（实训标的）</text>
      <text x="0" y="32" class="t-bold" fill="#dc2626" text-anchor="middle">高压推力球轴承</text>
      <text x="0" y="47" class="t-dim" text-anchor="middle">12,000 rpm / 25 kN</text>
    </g>

    <!-- 4# 滚棒轴承 (中介轴承) -->
    <circle cx="480" cy="195" r="5" fill="#2563eb"/>
    <text x="480" y="225" class="t-dim" text-anchor="middle">4# 中介</text>

    <!-- 5# 滚棒轴承 (低压后支承) -->
    <circle cx="630" cy="195" r="5" fill="#2563eb"/>
    <text x="630" y="225" class="t-dim" text-anchor="middle">5# 滚棒</text>

    <!-- 底部工况参数铭牌 -->
    <g transform="translate(40, 280)">
      <rect x="0" y="0" width="700" height="55" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="22" class="t-bold" fill="#0f172a">CFM56-7B 3#主轴承核心工况：</text>
      <text x="20" y="42" class="t-text">• 轴颈配合公差：<tspan class="code">Φ100 k6</tspan> | 转速：<tspan class="code">12,000 rpm</tspan> | 轴向推力：<tspan class="code">25 kN</tspan> | 润滑油：<tspan class="code">MIL-PRF-23699 航空合成油</tspan></text>
    </g>
  </g>
''' + '</svg>'
    save("engine-turbofan.svg", svg)

# ==============================================================================
# 19. engine-turbojet.svg
# ==============================================================================
def make_engine_turbojet():
    svg = HEADER + banner("航空涡轮喷气发动机主轴系统与轴承配置", "超音速高转速单/双转子架构（15,000~20,000 rpm），推力轴承配置于高压压气机前端", "航空燃气涡轮原理")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>
    <line x1="30" y1="180" x2="750" y2="180" class="axis-line"/>
    <text x="755" y="184" class="t-sub">轴线</text>

    <!-- 压气机、燃烧室、涡轮、尾喷管 -->
    <polygon points="100,120 280,140 280,180 100,180" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
    <text x="190" y="160" class="t-bold" text-anchor="middle">多级轴流压气机</text>

    <rect x="310" y="135" width="100" height="45" fill="#fee2e2" stroke="#dc2626" stroke-width="1.5"/>
    <text x="360" y="162" class="t-bold" fill="#dc2626" text-anchor="middle">环形燃烧室</text>

    <polygon points="440,140 520,130 520,180 440,180" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.5"/>
    <text x="480" y="162" class="t-bold" fill="#1e40af" text-anchor="middle">涡轮</text>

    <polygon points="550,130 700,150 700,180 550,180" fill="#f1f5f9" stroke="#64748b" stroke-width="1.5"/>
    <text x="625" y="162" class="t-sub" text-anchor="middle">收敛尾喷管</text>

    <!-- 主推力轴承标定 -->
    <g transform="translate(140, 180)">
      <rect x="-10" y="-10" width="20" height="20" fill="#dc2626"/>
      <text x="0" y="30" class="t-red" text-anchor="middle">主推力球轴承</text>
      <text x="0" y="45" class="t-dim" text-anchor="middle">15,000~20,000 rpm</text>
    </g>

    <g transform="translate(480, 180)">
      <circle cx="0" cy="0" r="8" fill="#2563eb"/>
      <text x="0" y="30" class="t-dim" text-anchor="middle">后支承滚棒轴承</text>
    </g>

    <!-- 特点卡片 -->
    <g transform="translate(50, 260)">
      <rect x="0" y="0" width="680" height="60" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="25" class="t-bold" fill="#0f172a">涡喷发动机工况特征：</text>
      <text x="20" y="45" class="t-text">结构径向尺寸紧凑，转速极高，气动轴向推力巨大，必须配置具备高接触角的高速角接触球轴承。</text>
    </g>
  </g>
''' + '</svg>'
    save("engine-turbojet.svg", svg)

# ==============================================================================
# 20. engine-turboshaft.svg
# ==============================================================================
def make_engine_turboshaft():
    svg = HEADER + banner("直升机涡轮轴发动机动力输出轴系结构", "自由涡轮输出大扭矩动力，经过花键及主减速器驱动直升机旋翼", "航空直升机动力")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>
    <line x1="30" y1="180" x2="750" y2="180" class="axis-line"/>
    <text x="755" y="184" class="t-sub">主轴线</text>

    <!-- 燃气发生器 + 自由动力涡轮 + 动力输出轴 -->
    <rect x="100" y="140" width="120" height="40" fill="#cbd5e1" stroke="#0f172a" stroke-width="1.5"/>
    <text x="160" y="165" class="t-bold" text-anchor="middle">燃气发生器转子</text>

    <rect x="250" y="135" width="80" height="45" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.5"/>
    <text x="290" y="162" class="t-bold" fill="#1e40af" text-anchor="middle">自由动力涡轮</text>

    <!-- 前出动力输出轴 (大扭矩花键) -->
    <line x1="330" y1="180" x2="680" y2="180" stroke="#0f172a" stroke-width="6"/>
    
    <!-- 渐开线花键输出端 -->
    <rect x="580" y="170" width="60" height="20" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/>
    <text x="610" y="155" class="t-tag" fill="#ca8a04" text-anchor="middle">大扭矩渐开线花键</text>

    <!-- 主减速齿轮箱 (主减速齿轮) -->
    <rect x="650" y="120" width="50" height="120" fill="url(#hatch-orange)" stroke="#c2410c" stroke-width="1.5"/>
    <text x="675" y="110" class="t-tag" fill="#c2410c" text-anchor="middle">直升机主减速器</text>

    <g transform="translate(50, 260)">
      <rect x="0" y="0" width="680" height="60" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="25" class="t-bold" fill="#0f172a">涡轴发动机工况特征：</text>
      <text x="20" y="45" class="t-text">强调超高功率扭矩比与转速稳定性，联结处必须采用承载能力极强的渐开线花键与成对角接触球轴承。</text>
    </g>
  </g>
''' + '</svg>'
    save("engine-turboshaft.svg", svg)

# ==============================================================================
# 21. engine-piston.svg
# ==============================================================================
def make_engine_piston():
    svg = HEADER + banner("航空活塞发动机曲轴与主轴承动载荷受力图", "低速轻型飞机动力（2,000~4,000 rpm）：周期性燃气交变冲击载荷与主轴承配合", "航空活塞动力系统")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 曲轴三维立体线图 -->
    <g transform="translate(80, 40)">
      <!-- 气缸活塞 -->
      <rect x="180" y="20" width="80" height="50" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>
      <text x="220" y="50" class="t-bold" text-anchor="middle">活塞 (交变爆压)</text>

      <!-- 连杆 -->
      <line x1="220" y1="70" x2="220" y2="150" stroke="#0f172a" stroke-width="4"/>
      <text x="235" y="110" class="t-dim">连杆</text>

      <!-- 曲柄销与曲轴臂 -->
      <circle cx="220" cy="150" r="14" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/>
      <rect x="120" y="170" width="200" height="25" fill="#64748b" stroke="#0f172a" stroke-width="2"/>
      <text x="220" y="187" class="t-bold" fill="#ffffff" text-anchor="middle">曲柄臂</text>

      <!-- 主轴颈 (两端支承) -->
      <rect x="70" y="173" width="50" height="19" fill="#2563eb" stroke="#0f172a" stroke-width="2"/>
      <rect x="320" y="173" width="50" height="19" fill="#2563eb" stroke="#0f172a" stroke-width="2"/>
      <text x="95" y="160" class="t-dim" text-anchor="middle">主轴颈</text>
      <text x="345" y="160" class="t-dim" text-anchor="middle">主轴颈</text>

      <!-- 交变载荷箭头 -->
      <line x1="220" y1="0" x2="220" y2="18" stroke="#dc2626" stroke-width="3" marker-end="url(#arr-red)"/>
      <text x="220" y="-8" class="t-red" text-anchor="middle">爆压冲击载荷 F(t)</text>
    </g>

    <g transform="translate(450, 40)">
      <rect x="0" y="0" width="280" height="260" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="30" class="t-bold" fill="#0f172a">活塞发动机配合设计考量：</text>
      <text x="20" y="60" class="t-text">• 载荷性质：周期性高冲击交变载荷</text>
      <text x="20" y="90" class="t-text">• 转速范围：2,000 ~ 4,500 rpm</text>
      <text x="20" y="120" class="t-text">• 主轴承常选：滑动轴瓦或圆柱滚子</text>
      <text x="20" y="150" class="t-text">• 传动直齿轮：无轴向力，效率极高</text>
      <text x="20" y="180" class="t-text">• 配合公差等级：IT6~IT7 级</text>
      <text x="20" y="210" class="t-sub">与航发高压主轴的万转超稳工况形成鲜明对照</text>
    </g>
  </g>
''' + '</svg>'
    save("engine-piston.svg", svg)

# ==============================================================================
# 22. fault-wear.svg
# ==============================================================================
def make_fault_wear():
    svg = HEADER + banner("航空主轴承内圈磨损微观形貌与轮廓劣化机理", "磨粒与粘着磨损导致滚道表面几何尺寸超差、粗糙度剧增（Ra 0.1→0.72μm）与微观划痕", "航空发动机机械故障物理学")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 左侧：内圈滚道微观划痕断面 -->
    <g transform="translate(50, 30)">
      <rect x="0" y="0" width="320" height="280" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="160" y="25" class="t-bold" text-anchor="middle">内圈滚道磨损宏微观表现</text>

      <!-- 轴承内圈局部截面 -->
      <path d="M 30 70 L 290 70 L 290 120 L 30 120 Z" fill="url(#hatch-blue)" stroke="#1d4ed8" stroke-width="1.5"/>
      
      <!-- 磨损带凹陷 (深度 24μm) -->
      <path d="M 100 70 Q 160 94 220 70 Z" fill="#fee2e2" stroke="#dc2626" stroke-width="2"/>
      <text x="160" y="85" class="t-red" text-anchor="middle">磨损深度 24 μm</text>

      <!-- 微观划痕形貌图 (扫描电镜 SEM 效果) -->
      <g transform="translate(30, 140)">
        <rect x="0" y="0" width="260" height="110" fill="#1e293b" rx="4"/>
        <text x="130" y="20" class="t-tag" fill="#94a3b8" text-anchor="middle">SEM 显微形貌：纵向磨粒犁沟划痕</text>
        <!-- 磨粒犁沟 -->
        <line x1="20" y1="40" x2="240" y2="42" stroke="#64748b" stroke-width="1.5"/>
        <line x1="20" y1="55" x2="240" y2="57" stroke="#ef4444" stroke-width="2"/>
        <line x1="20" y1="70" x2="240" y2="72" stroke="#64748b" stroke-width="1"/>
        <line x1="20" y1="85" x2="240" y2="87" stroke="#cbd5e1" stroke-width="1.5"/>
        <text x="130" y="102" class="t-tag" fill="#ef4444" text-anchor="middle">硬质颗粒犁削造成表面粗糙度Ra严重超差</text>
      </g>
    </g>

    <!-- 右侧：互换性与精密检测参数变化 -->
    <g transform="translate(400, 30)">
      <rect x="0" y="0" width="340" height="280" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="30" class="t-bold" fill="#0f172a">几何量与精度指标劣变检测对比：</text>

      <g transform="translate(20, 50)">
        <rect x="0" y="0" width="300" height="50" fill="#ffffff" rx="4" stroke="#e2e8f0"/>
        <text x="15" y="20" class="t-bold" fill="#0f172a">1. 滚道尺寸精度：</text>
        <text x="15" y="38" class="t-formula">标准基准 Φ100.000 → 实测 <tspan fill="#dc2626" font-weight="bold">Φ100.024 mm (+24μm)</tspan></text>

        <rect x="0" y="60" width="300" height="50" fill="#ffffff" rx="4" stroke="#e2e8f0"/>
        <text x="15" y="80" class="t-bold" fill="#0f172a">2. 表面粗糙度 Ra：</text>
        <text x="15" y="98" class="t-formula">设计限值 ≤ 0.10 μm → 实测 <tspan fill="#dc2626" font-weight="bold">0.72 μm (超差620%)</tspan></text>

        <rect x="0" y="120" width="300" height="50" fill="#ffffff" rx="4" stroke="#e2e8f0"/>
        <text x="15" y="140" class="t-bold" fill="#0f172a">3. 振动监测表现：</text>
        <text x="15" y="158" class="t-text">整体宽带高频振动抬升，油膜破坏，轴承温升 180°C</text>

        <rect x="0" y="180" width="300" height="40" fill="#fef2f2" rx="4" stroke="#fca5a5"/>
        <text x="15" y="205" class="t-red">维修决策：配合间隙丧失，轴承需报废更换！</text>
      </g>
    </g>
  </g>
''' + '</svg>'
    save("fault-wear.svg", svg)

# ==============================================================================
# 23. fault-pitting.svg
# ==============================================================================
def make_fault_pitting():
    svg = HEADER + banner("航空主轴承滚道接触疲劳剥落（Spalling）失效机理", "高周交变剪应力在次表层萌生微裂纹，沿最大剪应力方向扩展并脱落形成浅凹坑", "航空轴承疲劳寿命标准")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 左侧：次表层剪应力分布与裂纹扩展 -->
    <g transform="translate(50, 30)">
      <rect x="0" y="0" width="330" height="280" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="165" y="25" class="t-bold" text-anchor="middle">赫兹接触交变剪应力机理</text>

      <!-- 接触面 -->
      <line x1="30" y1="70" x2="300" y2="70" stroke="#0f172a" stroke-width="2"/>
      <text x="40" y="62" class="t-bold">滚道接触表面</text>

      <!-- 滚珠正压力 Fn -->
      <line x1="165" y1="20" x2="165" y2="68" stroke="#dc2626" stroke-width="3" marker-end="url(#arr-red)"/>
      <text x="175" y="45" class="t-red">Fn (25 kN)</text>

      <!-- 次表层最大正交剪应力曲线 -->
      <path d="M 50 70 Q 120 130 165 140 Q 210 130 280 70" fill="none" stroke="#2563eb" stroke-width="2" stroke-dasharray="4 2"/>
      <circle cx="165" cy="140" r="4" fill="#dc2626"/>
      <text x="175" y="145" class="t-red">最大剪应力点 τmax (深 0.78b ≈ 0.2mm)</text>

      <!-- 疲劳裂纹扩展向表面脱落形成坑 -->
      <path d="M 120 70 Q 140 100 165 140" stroke="#dc2626" stroke-width="2"/>
      <polygon points="110,70 150,70 130,90" fill="#fee2e2" stroke="#dc2626"/>
      <text x="145" y="85" class="t-tag" fill="#dc2626">剥落凹坑 (深28μm)</text>

      <text x="165" y="260" class="t-sub" text-anchor="middle">伴随周期性冲击脉冲金属撞击噪音</text>
    </g>

    <!-- 右侧：故障特征频率分析 -->
    <g transform="translate(410, 30)">
      <rect x="0" y="0" width="330" height="280" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="30" class="t-bold" fill="#0f172a">故障特征频率（FFT）理论推导：</text>

      <g transform="translate(20, 50)">
        <rect x="0" y="0" width="290" height="50" fill="#ffffff" rx="4" stroke="#e2e8f0"/>
        <text x="15" y="20" class="t-bold" fill="#1e40af">内圈故障频率 BPFI：</text>
        <text x="15" y="38" class="t-formula">BPFI = (z/2) · fr · (1 + (d/D)·cos α) = <tspan fill="#dc2626" font-weight="bold">1860 Hz</tspan></text>

        <rect x="0" y="60" width="290" height="50" fill="#ffffff" rx="4" stroke="#e2e8f0"/>
        <text x="15" y="80" class="t-bold" fill="#16a34a">外圈故障频率 BPFO：</text>
        <text x="15" y="98" class="t-formula">BPFO = (z/2) · fr · (1 - (d/D)·cos α) = <tspan fill="#16a34a" font-weight="bold">1340 Hz</tspan></text>

        <rect x="0" y="120" width="290" height="85" fill="#eff6ff" rx="4" stroke="#bfdbfe"/>
        <text x="10" y="140" class="t-bold" fill="#1e40af">形貌计量要求：</text>
        <text x="10" y="160" class="t-text">• 剥落坑深度：<tspan class="code">28 μm</tspan> | 直径：<tspan class="code">1.2 mm</tspan></text>
        <text x="10" y="180" class="t-text">• 导致圆度误差劣变至 <tspan class="code" fill="#dc2626">18.5 μm</tspan></text>
        <text x="10" y="198" class="t-red">严重威胁飞行安全，必须紧急大修下发！</text>
      </g>
    </g>
  </g>
''' + '</svg>'
    save("fault-pitting.svg", svg)

# ==============================================================================
# 24. diagnosis-wear.svg
# ==============================================================================
def make_diagnosis_wear():
    svg = HEADER + banner("CFM56-7B 航发主轴承综合计量检测与诊断报告单", "国家精密工程计量与适航检定标准报告：尺寸、几何公差、表面粗糙度与振动频谱", "CAAC & ISO 10816")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 报告头 -->
    <g transform="translate(30, 20)">
      <rect x="0" y="0" width="720" height="38" fill="#f8fafc" rx="4" stroke="#cbd5e1"/>
      <text x="20" y="24" class="t-bold" fill="#0f172a">受检部件：CFM56-7B 3#高压主轴角接触球轴承 (P5级)</text>
      <text x="460" y="24" class="t-dim">检定工单编号：AC-2026-0915-01</text>
    </g>

    <!-- 四项计量数据对比表 -->
    <g transform="translate(30, 70)">
      <rect x="0" y="0" width="720" height="150" fill="#ffffff" stroke="#cbd5e1"/>
      <!-- 表头 -->
      <rect x="0" y="0" width="720" height="30" fill="#eff6ff"/>
      <line x1="0" y1="30" x2="720" y2="30" stroke="#cbd5e1"/>
      <line x1="160" y1="0" x2="160" y2="150" stroke="#cbd5e1"/>
      <line x1="280" y1="0" x2="280" y2="150" stroke="#cbd5e1"/>
      <line x1="420" y1="0" x2="420" y2="150" stroke="#cbd5e1"/>
      <line x1="560" y1="0" x2="560" y2="150" stroke="#cbd5e1"/>

      <text x="80" y="20" class="t-bold" text-anchor="middle">检测项目</text>
      <text x="220" y="20" class="t-bold" text-anchor="middle">选用测量仪器</text>
      <text x="350" y="20" class="t-bold" text-anchor="middle">图纸技术要求</text>
      <text x="490" y="20" class="t-bold" text-anchor="middle">现场实测值</text>
      <text x="640" y="20" class="t-bold" text-anchor="middle">单项结论</text>

      <!-- 行1: 尺寸精度 -->
      <text x="80" y="55" class="t-text" text-anchor="middle">内圈孔径尺寸</text>
      <text x="220" y="55" class="t-text" text-anchor="middle">内径千分尺/内径量表</text>
      <text x="350" y="55" class="t-formula" text-anchor="middle">Φ100 (0 ~ -10 μm)</text>
      <text x="490" y="55" class="t-formula" fill="#dc2626" text-anchor="middle">Φ100.024 mm</text>
      <text x="640" y="55" class="t-red" text-anchor="middle">超差 (+24μm)</text>
      <line x1="0" y1="60" x2="720" y2="60" stroke="#e2e8f0"/>

      <!-- 行2: 几何公差 -->
      <text x="80" y="85" class="t-text" text-anchor="middle">滚道圆度误差</text>
      <text x="220" y="85" class="t-text" text-anchor="middle">高精转台式圆度仪</text>
      <text x="350" y="85" class="t-formula" text-anchor="middle">圆度 ≤ 5.0 μm</text>
      <text x="490" y="85" class="t-formula" fill="#dc2626" text-anchor="middle">18.5 μm (MZC)</text>
      <text x="640" y="85" class="t-red" text-anchor="middle">严重超差</text>
      <line x1="0" y1="90" x2="720" y2="90" stroke="#e2e8f0"/>

      <!-- 行3: 表面粗糙度 -->
      <text x="80" y="115" class="t-text" text-anchor="middle">滚道表面粗糙度</text>
      <text x="220" y="115" class="t-text" text-anchor="middle">触针式表面粗糙度仪</text>
      <text x="350" y="115" class="t-formula" text-anchor="middle">Ra ≤ 0.10 μm</text>
      <text x="490" y="115" class="t-formula" fill="#dc2626" text-anchor="middle">Ra = 0.72 μm</text>
      <text x="640" y="115" class="t-red" text-anchor="middle">超差 (划痕磨损)</text>
      <line x1="0" y1="120" x2="720" y2="120" stroke="#e2e8f0"/>

      <!-- 行4: 失效形貌 -->
      <text x="80" y="142" class="t-text" text-anchor="middle">疲劳剥落凹坑</text>
      <text x="220" y="142" class="t-text" text-anchor="middle">光学3D形貌测量仪</text>
      <text x="350" y="142" class="t-formula" text-anchor="middle">不允许出现麻点剥落</text>
      <text x="490" y="142" class="t-formula" fill="#dc2626" text-anchor="middle">深28μm, 宽1.2mm</text>
      <text x="640" y="142" class="t-red" text-anchor="middle">疲劳剥落</text>
    </g>

    <!-- 综合诊断结论与航修方案 -->
    <g transform="translate(30, 230)">
      <rect x="0" y="0" width="720" height="100" fill="#fef2f2" rx="6" stroke="#fca5a5"/>
      <text x="20" y="25" class="t-bold" fill="#991b1b">最终综合诊断结论：复合型失效（高周疲劳剥落 + 磨粒磨损）</text>
      <text x="20" y="48" class="t-text">1. <tspan font-weight="bold">失效归因</tspan>：内圈在高速交变剪切应力下萌生疲劳剥落，脱落的硬质金属碎屑进入润滑油路引发磨粒磨损；</text>
      <text x="20" y="70" class="t-text">2. <tspan font-weight="bold">工程维修方案</tspan>：更换全新 P4 级角接触球轴承；按规定加注 <tspan font-weight="bold" fill="#dc2626">MIL-PRF-23699 航空专用机油</tspan>；主轴轴颈清洗并超声探伤；</text>
      <text x="20" y="90" class="t-text">3. <tspan font-weight="bold">适航标准</tspan>：禁止采用民用电机级轴承（如6205）或普通工业机油（ISO VG 32），必须使用原厂航空专用件。</text>
    </g>
  </g>
''' + '</svg>'
    save("diagnosis-wear.svg", svg)

# ==============================================================================
# 25. diagnosis-pitting.svg
# ==============================================================================
def make_diagnosis_pitting():
    svg = HEADER + banner("航空主轴承疲劳剥落振动频谱与微观诊断报告", "包络解调谱提取内圈特征频率 BPFI (1860 Hz)，铁谱分析检测微米级疲劳磨屑", "ISO 13373 状态监测")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 左侧：振动包络解调谱 (FFT) -->
    <g transform="translate(40, 20)">
      <rect x="0" y="0" width="330" height="295" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="165" y="25" class="t-bold" text-anchor="middle">振动包络解调频谱 (Envelope FFT)</text>

      <!-- 坐标轴 -->
      <line x1="40" y1="230" x2="300" y2="230" stroke="#0f172a" stroke-width="1.5"/>
      <line x1="40" y1="50" x2="40" y2="230" stroke="#0f172a" stroke-width="1.5"/>
      <text x="300" y="250" class="t-dim">频率 (Hz)</text>
      <text x="30" y="45" class="t-dim">幅值 (m/s²)</text>

      <!-- 频谱谱峰 -->
      <!-- BPFI 基频 1860 Hz -->
      <line x1="120" y1="230" x2="120" y2="90" stroke="#dc2626" stroke-width="2.5"/>
      <polygon points="120,80 116,92 124,92" fill="#dc2626"/>
      <text x="120" y="75" class="t-red" text-anchor="middle">BPFI 1860Hz</text>

      <!-- 2倍频 3720 Hz -->
      <line x1="200" y1="230" x2="200" y2="130" stroke="#dc2626" stroke-width="2"/>
      <text x="200" y="120" class="t-red" text-anchor="middle">2×BPFI</text>

      <!-- 3倍频 5580 Hz -->
      <line x1="270" y1="230" x2="270" y2="160" stroke="#dc2626" stroke-width="1.5"/>
      <text x="270" y="150" class="t-red" text-anchor="middle">3×BPFI</text>

      <!-- 边频带 (以转频 fr=200Hz 调制) -->
      <line x1="110" y1="230" x2="110" y2="140" stroke="#2563eb" stroke-width="1"/>
      <line x1="130" y1="230" x2="130" y2="140" stroke="#2563eb" stroke-width="1"/>
      <text x="165" y="210" class="t-dim" text-anchor="middle">伴随转频 fr=200Hz 调制边频</text>
    </g>

    <!-- 右侧：油液铁谱分析与结论 -->
    <g transform="translate(390, 20)">
      <rect x="0" y="0" width="350" height="295" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="20" y="30" class="t-bold" fill="#0f172a">润滑油微米铁谱形貌分析：</text>

      <rect x="20" y="50" width="310" height="110" fill="#1e293b" rx="4"/>
      <text x="175" y="75" class="t-tag" fill="#94a3b8" text-anchor="middle">铁谱显微镜 (Ferrography) 500×</text>
      <!-- 金属磨屑颗粒 (片状疲劳剥落碎片) -->
      <polygon points="60,95 90,85 110,105 80,120" fill="#ef4444" stroke="#ffffff" stroke-width="1"/>
      <polygon points="180,90 220,100 210,125 170,115" fill="#ef4444" stroke="#ffffff" stroke-width="1"/>
      <circle cx="260" cy="110" r="10" fill="#f59e0b"/>
      <text x="175" y="145" class="t-tag" fill="#fca5a5" text-anchor="middle">厚径比 &gt; 0.1 的金属疲劳剥落鳞片</text>

      <g transform="translate(20, 180)">
        <text x="0" y="20" class="t-bold" fill="#dc2626">诊断判定结论：</text>
        <text x="10" y="40" class="t-text">• 轴承内圈出现不可逆的高周接触疲劳点蚀与剥落</text>
        <text x="10" y="60" class="t-text">• 振动加速度 RMS 超标 15%（触发飞机健康管理告警）</text>
        <text x="10" y="80" class="t-text">• 必须执行适航维修指令，全寿命周期记录归档</text>
      </g>
    </g>
  </g>
''' + '</svg>'
    save("diagnosis-pitting.svg", svg)

# ==============================================================================
# 26. result-summary.svg
# ==============================================================================
def make_result_summary():
    svg = HEADER + banner("《互换性与测量技术》航空发动机主轴承设计实训成果工程图", "完整装配纵剖面、公差配合标定（Φ100 k6 / Φ180 J7）、形位公差框格与表面结构规范", "GB/T 4458 & GB/T 1182")
    svg += '''
  <g transform="translate(60, 105)">
    <rect x="0" y="0" width="780" height="350" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1.5"/>

    <!-- 轴承主装配工程剖面图 -->
    <g transform="translate(40, 20)">
      <!-- 轴体 -->
      <path d="M 40 180 L 40 90 L 150 90 L 150 140 L 400 140 L 400 120 L 480 120 L 480 180 Z" fill="url(#hatch)" stroke="#0f172a" stroke-width="2"/>
      <line x1="20" y1="180" x2="500" y2="180" class="axis-line"/>
      <text x="505" y="184" class="t-sub">轴线 A-B</text>

      <!-- 轴承外圈与座孔 -->
      <rect x="160" y="30" width="100" height="40" fill="url(#hatch-blue)" stroke="#1d4ed8" stroke-width="2"/>
      <rect x="280" y="30" width="100" height="40" fill="url(#hatch-blue)" stroke="#1d4ed8" stroke-width="2"/>

      <!-- 滚珠与接触角 -->
      <circle cx="210" cy="100" r="22" fill="#f8fafc" stroke="#0f172a" stroke-width="2"/>
      <circle cx="330" cy="100" r="22" fill="#f8fafc" stroke="#0f172a" stroke-width="2"/>

      <!-- 轴承内圈 -->
      <rect x="160" y="120" width="100" height="20" fill="url(#hatch-blue)" stroke="#1d4ed8" stroke-width="2"/>
      <rect x="280" y="120" width="100" height="20" fill="url(#hatch-blue)" stroke="#1d4ed8" stroke-width="2"/>

      <!-- 配合标注 -->
      <line x1="270" y1="140" x2="270" y2="220" class="dim-line-single"/>
      <rect x="200" y="210" width="140" height="26" fill="#ffffff" rx="4" stroke="#2563eb" stroke-width="1.2"/>
      <text x="270" y="228" class="t-dim" text-anchor="middle">轴颈 Φ100 k6</text>

      <!-- 表面结构标注 (工作面 Ra 0.1, 非工作面 Ra 1.6) -->
      <g transform="translate(180, 80)">
        <path d="M 0 10 L 8 0 L 16 10 Z" fill="none" stroke="#0f172a" stroke-width="1.2"/>
        <line x1="8" y1="0" x2="25" y2="0" stroke="#0f172a" stroke-width="1.2"/>
        <text x="12" y="-3" class="t-tag">Ra 0.1</text>
      </g>

      <!-- 形位公差框格 (径向圆跳动) -->
      <g transform="translate(60, 240)">
        <rect x="0" y="0" width="130" height="26" fill="#ffffff" stroke="#0f172a" stroke-width="1.2"/>
        <line x1="28" y1="0" x2="28" y2="26" stroke="#0f172a"/>
        <line x1="85" y1="0" x2="85" y2="26" stroke="#0f172a"/>
        <text x="14" y="18" class="t-bold" text-anchor="middle">↗</text>
        <text x="56" y="18" class="t-dim">0.005</text>
        <text x="107" y="18" class="t-bold">A-B</text>
        <path d="M 65 0 L 65 -40 L 90 -40 L 120 -50" class="callout"/>
      </g>
    </g>

    <!-- 右侧：设计成果考核评价雷达汇总 -->
    <g transform="translate(540, 20)">
      <rect x="0" y="0" width="210" height="295" fill="#f8fafc" rx="6" stroke="#cbd5e1"/>
      <text x="105" y="25" class="t-bold" text-anchor="middle">实训方案考核评分</text>

      <g transform="translate(15, 45)">
        <text x="0" y="20" class="t-bold" fill="#16a34a">✓ 轴承选型：角接触球轴承</text>
        <text x="10" y="38" class="t-text">背对背安装，适应25kN推力 (100分)</text>

        <text x="0" y="65" class="t-bold" fill="#16a34a">✓ 配合代号：Φ100 k6 过盈</text>
        <text x="10" y="83" class="t-text">基孔制下置产生3~31μm过盈 (100分)</text>

        <text x="0" y="110" class="t-bold" fill="#16a34a">✓ 轴连接：渐开线花键</text>
        <text x="10" y="128" class="t-text">齿侧定心，大扭矩高刚度 (100分)</text>

        <text x="0" y="155" class="t-bold" fill="#16a34a">✓ 齿轮传动：斜齿圆柱齿轮</text>
        <text x="10" y="173" class="t-text">εγ&gt;2.0，运转平稳噪音低 (100分)</text>

        <rect x="0" y="195" width="180" height="40" fill="#eff6ff" rx="4" stroke="#bfdbfe"/>
        <text x="90" y="220" class="t-bold" fill="#1e40af" text-anchor="middle">综合专业得分：100 分</text>
      </g>
    </g>
  </g>
''' + '</svg>'
    save("result-summary.svg", svg)

if __name__ == "__main__":
    make_fit_tolerance_zone()
    make_fit_interference_k6()
    make_fit_transition_js6()
    make_fit_clearance_h7()
    make_bearing_fit()
    make_angular_contact_bearing()
    make_deep_groove_bearing()
    make_bearing_tapered()
    make_key_flat()
    make_key_spline()
    make_gear_straight()
    make_gear_helical()
    make_micrometer()
    make_dial_indicator()
    make_measure_roundness()
    make_roughness_meter()
    make_measure_size()
    make_engine_turbofan()
    make_engine_turbojet()
    make_engine_turboshaft()
    make_engine_piston()
    make_fault_wear()
    make_fault_pitting()
    make_diagnosis_wear()
    make_diagnosis_pitting()
    make_result_summary()
    print("All 26 standard SVGs successfully generated!")
