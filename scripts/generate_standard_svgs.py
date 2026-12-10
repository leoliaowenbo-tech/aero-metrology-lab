import os
import math

PUBLIC_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public")

def svg_header(width=900, height=560, title="工程规范示意图"):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="100%" height="100%">
  <defs>
    <style>
      .title {{ font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; font-size: 20px; font-weight: bold; fill: #0f172a; }}
      .subtitle {{ font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; font-size: 13px; fill: #64748b; }}
      .label {{ font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; font-size: 12px; fill: #334155; }}
      .label-bold {{ font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; font-size: 12px; font-weight: bold; fill: #1e293b; }}
      .code {{ font-family: 'SF Mono', 'Menlo', 'Consolas', monospace; font-size: 12px; fill: #2563eb; font-weight: 600; }}
      .dim {{ font-family: 'SF Mono', 'Menlo', 'Consolas', monospace; font-size: 11px; fill: #0284c7; }}
      .note {{ font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif; font-size: 11px; fill: #475569; }}
      .axis {{ stroke: #94a3b8; stroke-width: 1.5; stroke-dasharray: 8 4 2 4; }}
      .zeroline {{ stroke: #dc2626; stroke-width: 2; }}
      .dimline {{ stroke: #0284c7; stroke-width: 1.2; marker-end: url(#arrow); marker-start: url(#arrow-start); }}
      .dimline-single {{ stroke: #0284c7; stroke-width: 1.2; marker-end: url(#arrow); }}
      .leader {{ stroke: #64748b; stroke-width: 1.2; fill: none; }}
    </style>
    <marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#0284c7" />
    </marker>
    <marker id="arrow-start" viewBox="0 0 10 10" refX="2" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 8 1.5 L 0 5 L 8 8.5 z" fill="#0284c7" />
    </marker>
    <marker id="arrow-red" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto">
      <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#dc2626" />
    </marker>
    <marker id="dot" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4">
      <circle cx="5" cy="5" r="3" fill="#64748b" />
    </marker>
    <pattern id="hatch-steel" width="10" height="10" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="10" stroke="#cbd5e1" stroke-width="1.2" />
    </pattern>
    <pattern id="hatch-copper" width="10" height="10" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="10" stroke="#fed7aa" stroke-width="1" />
      <line x1="5" y1="0" x2="5" y2="10" stroke="#fdba74" stroke-width="1" stroke-dasharray="3 3" />
    </pattern>
    <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#f1f5f9" stroke-width="1" />
    </pattern>
  </defs>
  <rect width="{width}" height="{height}" fill="#ffffff" rx="12" stroke="#e2e8f0" stroke-width="2"/>
  <rect width="{width}" height="{height}" fill="url(#grid)" rx="12"/>
'''

def svg_footer():
    return '</svg>'

print("Helper defined.")
