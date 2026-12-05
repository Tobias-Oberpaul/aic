var ct=Object.defineProperty;var lt=(a,e)=>{for(var t in e)ct(a,t,{get:e[t],enumerable:!0})};window.HW={DIAMETER:55,DEPTH:15.05,TP_DIAMETER:48.96,AA_DIAMETER:43.76,BACK_PAD_RADIUS:18,BUTTON_RADIAL_TOP:28,CLEARANCE:.3,FRONT_OPENING_RADIUS:24.85,PROFILE:[[23.732,0],[24.295,.135],[24.84,.305],[25.284,.676],[25.679,1.097],[26.044,1.545],[26.33,2.047],[26.599,2.553],[26.845,3.071],[27.066,3.602],[27.202,4.151],[27.331,4.707],[27.452,5.271],[27.492,5.847],[27.504,6.426],[27.5,7.005],[27.445,7.579],[27.354,8.145],[27.242,8.707],[27.08,9.259],[26.867,9.792],[26.625,10.313],[26.367,10.827],[26.058,11.316],[25.708,11.776],[25.315,12.199],[24.864,12.559],[24.415,12.906],[23.964,13.26],[23.482,13.581],[22.996,13.895],[22.505,14.202],[21.974,14.431],[21.435,14.642],[20.879,14.789],[20.306,14.869],[19.733,14.95],[19.157,15.008],[18.579,15.029],[18,15.05]],PORTS:{buttons:[{name:"button_long",angle:40,depth:4.9,tangential:9.081,axial:3.2,radial_top:28},{name:"button_short",angle:-39.99,depth:4.9,tangential:5.539,axial:3.2,radial_top:28}],usb:{name:"usb_c",angle:-90,depth:6.59,tangential:8.94,axial:3.26,radial_top:27.5},usb_plug_overmold:[12.35,6.5],usb_clearance:.5,mics:[{name:"mic_0",angle:117,depth:4.3,tangential:1.2,axial:1.2,radial_top:27.4},{name:"mic_1",angle:-117,depth:4.3,tangential:1.2,axial:1.2,radial_top:27.4}],mic_channel_d:2,speaker:[{name:"spk_0",angle:-9.275254961646882,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_1",angle:-4.637627480823441,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_2",angle:0,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_3",angle:4.637627480823441,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_4",angle:9.275254961646882,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34}],speaker_channel_d:2,speaker_channel_angle:35,lanyard:{name:"lanyard",angle:90,depth:6.45,tangential:6.59,axial:1.8,radial_top:27.5},lanyard_margin:.7,button_cfg:{pocket:.35,membrane:.7,ring:1.4,elevation:.6,nub_gap:.15},opening_chamfer_deg:35,lip_depth:.6,scoops:{blend:3,floor_blend:1.5,features:{button_long:[8.5,5,10],button_short:[6.5,5,10],usb:[10,7,14],lanyard:[5.5,4.5,9],mic_0:[3,3,6],mic_1:[3,3,6],speaker:[6.5,3,7.5]}},round_openings:{usb:[13.35,7.5,1],lanyard:[8,3.2,.8]}}};window.SHADER_VS=`#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;window.SHADER_FS=`#version 300 es
// @DEFINES@
precision highp float;
precision highp int;
uniform sampler2D uData;
uniform int uN;
uniform ivec3 uMarchLimits;
uniform ivec4 uLightingLimits;
uniform float uK;
uniform int uBlend, uCore, uDevice, uGrid, uSel, uPick;   // uPick 1: shape under the pixel, 2: case button under uPickPx
uniform vec2 uPickPx;           // pixel for uPick 2 (rendered into a 1x1 target)
uniform float uWin;
uniform vec4 uShell;     // wall, front lip, front rounding, back rounding (mode "nur Mantel")
uniform float uShellK;   // blend width shell <-> shapes (mm)
uniform int uBodyMode;   // 1: front cylinder + hemisphere (uOuter), 0: plain mantle cylinder
uniform vec4 uOuter;     // R, z of the seam (hemisphere centre), z of the front face, front rounding
uniform float uClear;    // radial/axial clearance device <-> pocket
uniform vec2 uPoly[42];  // device side profile as a closed (radius, z) polygon through the axis
uniform int uPorts, uLanyard;   // openings + buttons, lanyard slot
uniform float uBtnG[2];         // radius of the groove floor around each pad (membrane hinge on top)
uniform float uBtnH;            // button pad height above the surface
uniform vec3 uColor;            // filament colour (linear-ish rgb)
uniform float uTransp;          // 0 opaque .. 1 clear (translucent filament)
uniform float uGloss;           // 0 matte .. 1 glossy
uniform int uLayers;            // show print layer lines
uniform vec3 uLayerDir;         // build direction (world)
uniform int uEmbed;             // face preview: active area transparent
uniform int uFaceOn;            // 3D case view: active area dark, its mask in outAux (face added later)
uniform float uAA;              // active display area radius
uniform int uBack;              // round opening in the back, on the hemisphere axis
uniform float uBackR;           // its radius
uniform vec3 uBG;               // background behind translucent filament
uniform vec3 uKey, uFill;       // light directions (towards the light)
uniform int uGroundOn;          // ground plane with a soft shadow (dot(n, p) + w = 0, n up)
uniform vec4 uGround;
uniform float uShadow;          // shadow opacity on the ground
uniform int uPersp;             // 0: orthographic (uTarget, uHalf), 1: perspective from uEye
uniform vec3 uEye;
uniform float uTan;             // tan(fov / 2), vertical
uniform vec3 uTarget, uDir, uRight, uUp;
uniform float uHalf;
uniform vec2 uRes;
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outAux;   // r: active display area (only read by the 3D case view)

const float ZF = 7.525;
const float R_DEV = 27.5;
const float MIN_EDGE = 1.0;   // minimum edge rounding of all shapes (mm), same in editor_form.py
// @CONSTS@

vec4 fetch(int i, int k) { return texelFetch(uData, ivec2(k, i), 0); }

float sdEll(vec3 p, vec3 r) {
  float k0 = length(p / r);
  float k1 = max(length(p / (r * r)), 1e-6);
  return k0 * (k0 - 1.0) / k1;
}

float sdTri(vec2 p, vec2 p0, vec2 p1, vec2 p2) {
  vec2 e0 = p1 - p0, e1 = p2 - p1, e2 = p0 - p2;
  vec2 v0 = p - p0, v1 = p - p1, v2 = p - p2;
  vec2 pq0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
  vec2 pq1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 pq2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(pq0, pq0), s * (v0.x * e0.y - v0.y * e0.x)),
                   vec2(dot(pq1, pq1), s * (v1.x * e1.y - v1.y * e1.x))),
                   vec2(dot(pq2, pq2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}

// exact 2D distance (p = (radial, z)) to a sphere of radius R cut by the plane z = h, keeping z <= h
float sdCutSphere(vec2 p, float R, float h) {
  float c = sqrt(max(R * R - h * h, 0.0));
  vec2 corner = vec2(c, h);
  if (p.y > h) return p.x <= c ? p.y - h : length(p - corner);
  float l = length(p);
  if (l > R) return (p.y * R / l <= h) ? l - R : length(p - corner);
  return max(l - R, p.y - h);
}

// 2D (radial, z) distance to: hemisphere radius R (centre z = 0, z <= 0) plus cylinder radius R
// from z = 0 up to z = h. h < 0: the sphere is cut by the plane z = h instead.
float sdCapS(vec2 p, float R, float h) {
  if (h < 0.0) return sdCutSphere(p, R, h);
  if (p.y <= 0.0) return max(length(p) - R, p.y - h);
  if (p.y <= h) return max(p.x - R, p.y - h);
  return p.x <= R ? p.y - h : length(p - vec2(R, h));
}

// main shell: cylinder (radius R) from the seam zc to the front face zf, hemisphere behind the seam,
// front edge rounded by rf (shrink by rf, then grow, so the outer size stays R / zf)
float outerD(vec3 p) {
  float R = uOuter.x, zc = uOuter.y, zf = uOuter.z, rf = min(uOuter.w, uOuter.x * 0.45);
  return sdCapS(vec2(length(p.xy), p.z - zc), R - rf, zf - rf - zc) - rf;
}

// device: revolved official profile (exact 2D polygon distance), with a cheap bound far away
float devD(vec3 p) {
  vec2 q = vec2(length(p.xy), p.z);
  vec2 bq = vec2(q.x - R_DEV - 0.05, abs(q.y) - ZF - 0.05);
  float bound = length(max(bq, 0.0)) + min(max(bq.x, bq.y), 0.0);
  if (bound > 1.0) return bound;
  float d = dot(q - uPoly[0], q - uPoly[0]);
  float s = 1.0;
  for (int i = 0, j = uMarchLimits.z - 1; i < uMarchLimits.z; j = i, i++) {
    vec2 e = uPoly[j] - uPoly[i], w = q - uPoly[i];
    vec2 b = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
    d = min(d, dot(b, b));
    bvec3 c = bvec3(q.y >= uPoly[i].y, q.y < uPoly[j].y, e.x * w.y > e.y * w.x);
    if (all(c) || all(not(c))) s = -s;
  }
  return s * sqrt(d);
}

float sdCyl(vec3 q, float r, float h, float rr) {
  rr = min(rr, min(r, h) * 0.95);
  vec2 d = vec2(length(q.xy) - r + rr, abs(q.z) - h + rr);
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - rr;
}

float shapeD(int i, vec3 p) {
  vec4 A = fetch(i, 0), B = fetch(i, 1), C = fetch(i, 2);
  vec3 w = p - A.xyz;
  vec3 q = vec3(dot(fetch(i, 3).xyz, w), dot(fetch(i, 4).xyz, w), dot(fetch(i, 5).xyz, w));
  int t = int(A.w + 0.5);
  vec3 s = B.xyz;
  float r = max(B.w, MIN_EDGE);                   // no razor edges (they print badly and alias)
  if (t <= 1) return sdEll(q, s);
  if (t == 2) {                                   // hemisphere: flat face local z = 0, dome to -z
    float rr = min(r, min(s.x, min(s.y, s.z)) * 0.45);
    if (abs(s.x - s.y) < 1e-3 && abs(s.x - s.z) < 1e-3) {
      // exact: sphere (R - rr) cut at z = -rr, grown by rr -> truly round front edge
      return sdCutSphere(vec2(length(q.xy), q.z), s.x - rr, -rr) - rr;
    }
    // ellipsoid: rounded intersection of dome and flat face (max() alone keeps a sharp edge)
    vec2 e = vec2(sdEll(q, s - rr), q.z + rr);
    return min(max(e.x, e.y), 0.0) + length(max(e, 0.0)) - rr;
  }
  if (t == 3) {                                   // triangle prism, depth tapers toward the apex
    vec4 T0 = fetch(i, 6), T1 = fetch(i, 7);
    float d2 = sdTri(q.xy, T0.xy, T0.zw, T1.xy) - B.w;   // outline radius as designed
    float k = clamp((q.y - T1.z) / max(T1.w - T1.z, 1e-3), 0.0, 1.0);
    float h = 0.5 * s.z * mix(1.0, C.x, k);
    float re = min(r, h * 0.9);
    vec2 e = vec2(d2 + re, abs(q.z) - h + re);
    return min(max(e.x, e.y), 0.0) + length(max(e, 0.0)) - re;
  }
  if (t == 4) {                                   // capsule along local y
    q.y -= clamp(q.y, -0.5 * s.y, 0.5 * s.y);
    return length(q) - s.x;
  }
  if (t == 5) {                                   // rounded box
    vec3 h = 0.5 * s;
    float rr = min(r, min(h.x, min(h.y, h.z)) * 0.95);
    vec3 d = abs(q) - h + rr;
    return length(max(d, 0.0)) + min(max(d.x, max(d.y, d.z)), 0.0) - rr;
  }
  return sdCyl(q, s.x, 0.5 * s.z, r);             // disc along local z
}

float shapeDM(int i, vec3 p, out bool mirrored) {
  float d = shapeD(i, p);
  mirrored = false;
  if (fetch(i, 2).y > 0.5) {
    float d2 = shapeD(i, vec3(-p.x, p.y, p.z));
    if (d2 < d) { d = d2; mirrored = true; }
  }
  return d;
}

float sminPoly(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
float smaxPoly(float a, float b, float k) { return -sminPoly(-a, -b, k); }

float shellD(vec3 p) {
  float zb = -ZF - uShell.x, zf = ZF + uShell.y;
  float zc = 0.5 * (zb + zf), h = 0.5 * (zf - zb);
  return sdCyl(p - vec3(0.0, 0.0, zc), R_DEV + uClear + uShell.x, h, p.z > zc ? uShell.z : uShell.w);
}

float hullD(vec3 p) { return uBodyMode == 1 ? outerD(p) : shellD(p); }

// ---- ports (same rules as companion_case/mechanics.py + character.py, pocket family) ----
// rim feature frame: (tangential, axial, radial - r0); axial = depth offset from the feature
vec3 rimLocal(vec3 p, float aDeg, float depth, float r0) {
  float a = radians(aDeg);
  vec3 pd = vec3(p.xy, p.z - ZF);                  // device frame: glass at z = 0
  return vec3(-pd.x * sin(a) + pd.y * cos(a), pd.z + depth, pd.x * cos(a) + pd.y * sin(a) - r0);
}
vec3 rimPoint(float aDeg, float r, float depth) {
  float a = radians(aDeg);
  return vec3(r * cos(a), r * sin(a), ZF - depth);
}
float sdRRect(vec2 q, vec2 h, float rc) {
  rc = min(rc, min(h.x, h.y));
  vec2 d = abs(q) - h + rc;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - rc;
}
// rounded-rectangle prism along the radial direction, from r0 to r1
float rimPrism(vec3 p, float a, float depth, float w, float h, float r0, float r1, float rc) {
  vec3 l = rimLocal(p, a, depth, 0.0);
  return max(sdRRect(l.xy, 0.5 * vec2(w, h), rc), max(r0 - l.z, l.z - r1));
}
float channel(vec3 p, vec3 a, vec3 u, float L, float r) {
  vec3 w = p - a;
  float t = dot(w, u);
  return max(length(w - u * t) - r, max(-t, t - L));
}
float ellD(vec3 q, vec3 c, vec3 r) { return sdEll(q - c, r); }

// raised pad footprint: rounded-rect prism along the radial direction, from r0 outwards
// (the top is the surface offset, see portPads)
float padFoot(vec3 p, float a, float depth, float w, float h, float r0) {
  vec3 l = rimLocal(p, a, depth, 0.0);
  return max(sdRRect(l.xy, 0.5 * vec2(w, h), 0.5 * min(w, h) - 0.05), r0 - l.z);
}

// @PORTS@  (generated in case-sdf.js from hardware.js: portPads, portRound, portExact, portNubs, ...)

float caseD(vec3 p) {
  float M = -1e30, S = 0.0, hm = 1e5;
  bool any = false;
  for (int i = 0; i < uN; i++) {
    vec4 C = fetch(i, 2);
    if (C.z > 0.5) continue;
    any = true;
    for (int m = 0; m < 2; m++) {
      if (m == 1 && C.y < 0.5) break;
      float d = shapeD(i, m == 0 ? p : vec3(-p.x, p.y, p.z));
      hm = min(hm, d);
      float x = -uK * d;
      if (x > M) { S = S * exp(M - x) + 1.0; M = x; } else { S += exp(x - M); }
    }
  }
  float f = !any ? 1e5 : (uBlend == 1 ? -(M + log(S)) / uK : hm);
  for (int i = 0; i < uN; i++) {
    vec4 C = fetch(i, 2);
    if (C.z < 0.5) continue;
    bool mi;
    float dc = shapeDM(i, p, mi);
    f = smaxPoly(f, -dc, max(fetch(i, 1).w, 0.05));
  }
  if (uCore == 1) {
    // main shell. Mode 1: its radius is computed in case-sdf.js (bodyGeo) so that the wall
    // around the real device profile holds; blending with the modules only adds material.
    float core = hullD(p);
    f = uShellK > 0.01 ? sminPoly(f, core, uShellK) : min(f, core);
    if (uBodyMode == 0) {
      // plain mantle: 0.8 mm safety floor, whatever the rounding does
      float zb = -ZF - 0.82, zf = ZF + max(uShell.y, 0.8);
      f = sminPoly(f, sdCyl(p - vec3(0.0, 0.0, 0.5 * (zb + zf)), R_DEV + 1.3, 0.5 * (zf - zb), 0.8), 1.0);
    }
    float dv = devD(p);
    // back opening: straight hole on the axis from the device back pad to the outside,
    // rounded edge outside (the exact cut below keeps the true diameter)
    float back = max(length(p.xy) - uBackR, p.z + ZF - 0.5);
    if (uBack == 1) f = smaxPoly(f, -back, 1.5);
    float fo = f;                                                   // outer surface without pads
    if (uPorts == 1) {
      // no dishes: plain holes with a small fillet, raised button pads on the measured surface
      f = portRound(p, f);
      fo = f;
      f = smaxPoly(f, -portClear(p), 0.4);                       // free the button area
      f = sminPoly(f, portPads(p), 0.5);                          // pads on the base shell
    }
    // display window: free from 0.6 mm behind the glass, chamfered outwards (as the generator)
    float zl = ZF - LIP_DEPTH;
    float win = max(length(p.xy) - uWin - max(p.z - zl, 0.0) * CHAMFER, zl - 0.01 - p.z);
    float pocket = dv - uClear;                                     // device pocket (exact, not blended)
    float cuts = min(win, pocket);
    if (uBack == 1) cuts = min(cuts, back);
    if (uPorts == 1) {
      cuts = min(cuts, portExact(p));
      // button shafts: only where the body is deeper than the membrane, so a skin of
      // MEMBRANE mm stays everywhere over the shaft, also where the surface curves away
      cuts = min(cuts, max(portShafts(p), fo + MEMBRANE));
      cuts = min(cuts, portGrooves(p));
    }
    f = max(f, -cuts);
    if (uPorts == 1) f = min(f, portNubs(p));                      // press nubs under the button pads
  }
  return f;
}

float sceneD(vec3 p, out int mat) {
  float f = caseD(p);
  mat = 0;
  if (uDevice == 1) {
    float dev = devD(p);
    if (dev < f) { mat = 1; return dev; }
  }
  return f;
}

float sceneOnly(vec3 p) { int m; return sceneD(p, m); }

vec3 normalAt(vec3 p) {
  const vec2 k = vec2(1.0, -1.0);
  const float e = 0.02;
  const vec3 offsets[4] = vec3[4](k.xyy, k.yyx, k.yxy, k.xxx);
  vec3 gradient = vec3(0.0);
  for (int i = 0; i < uMarchLimits.x; i++) {
    vec3 d = offsets[i];
    gradient += d * sceneOnly(p + d * e);
  }
  return normalize(gradient);
}

vec3 keyL() { return uKey; }
vec3 fillL() { return uFill; }
vec3 specular(vec3 n, vec3 rd) {
  vec3 h = normalize(keyL() - rd);
  return vec3(1.0) * pow(max(dot(n, h), 0.0), mix(18.0, 70.0, uGloss)) * mix(0.10, 0.55, uGloss);
}
vec3 shadeDevice(vec3 n, vec3 rd) {
  vec3 h = normalize(keyL() - rd);
  return vec3(0.13, 0.14, 0.16) * (0.6 + 0.4 * max(dot(n, keyL()), 0.0)) + vec3(0.5) * pow(max(dot(n, h), 0.0), 60.0);
}
vec3 deviceColor(vec3 p, vec3 rd) { return shadeDevice(normalAt(p), rd); }
float ao(vec3 p, vec3 n);
// printed TPU: soft diffuse, light wrap (TPU scatters a little), faint layer lines (0.2 mm)
vec3 shadeTpu(vec3 p, vec3 n, vec3 rd, vec3 base, float occ) {
  float dif = max(dot(n, keyL()), 0.0);
  float wrap = max((dot(n, keyL()) + 0.35) / 1.35, 0.0);
  float fill = max(dot(n, fillL()), 0.0);
  float facing = max(dot(n, -rd), 0.0);
  float lines = uLayers == 1 ? 0.035 * smoothstep(0.35, 0.5, abs(fract(dot(p, uLayerDir) / 0.2) - 0.5)) : 0.0;
  vec3 c = base * (0.28 + 0.42 * dif + 0.18 * wrap + 0.14 * fill) * (0.55 + 0.45 * occ) * (1.0 - lines);
  c *= mix(0.62, 1.0, smoothstep(0.0, 0.45, facing));    // soft contour
  return c + specular(n, rd);
}
vec3 tpuSurface(vec3 p, vec3 n, vec3 rd, vec3 base) { return shadeTpu(p, n, rd, base, ao(p, n)); }

float ao(vec3 p, vec3 n) {
  float o = 0.0, w = 1.0;
  for (int i = 1; i <= uLightingLimits.x; i++) {
    float h = 1.2 * float(i);
    o += w * (h - sceneOnly(p + n * h));
    w *= 0.6;
  }
  return clamp(1.0 - 0.06 * o, 0.0, 1.0);
}

// soft shadow towards the key light (ground only)
float softShadow(vec3 o, vec3 l) {
  float res = 1.0, s = 0.4;
  for (int i = 0; i < uLightingLimits.y; i++) {
    float h = sceneOnly(o + l * s);
    res = min(res, 9.0 * h / s);
    s += clamp(h, 0.25, 6.0);
    if (res < 0.003 || s > 160.0) break;
  }
  return clamp(res, 0.0, 1.0);
}

#ifdef CASE_FACE_OPAQUE
// The face preview only uses perspective, button picking and the opaque surface.
// March and shade through one distance-field call site to avoid duplicating the
// whole field in the graphics driver's generated code.
void main() {
  outAux = vec4(0.0);
  vec2 frag = uPick == 2 ? uPickPx : gl_FragCoord.xy;
  vec2 uv = (frag - 0.5 * uRes) / (0.5 * uRes.y);
  vec3 rd = normalize(uDir + (uRight * uv.x + uUp * uv.y) * uTan);
  vec3 ro = uEye, p = ro, samplePos = ro;
  const int MARCH = 0, NORMAL = 1, AMBIENT = 2, SHADOW = 3, CONTACT = 4;
  const vec3 offsets[4] = vec3[4](vec3(1,-1,-1), vec3(-1,-1,1), vec3(-1,1,-1), vec3(1,1,1));
  int phase = MARCH, step = 0, mat = 0;
  float t = 0.0, s = 0.4, shadow = 1.0, fade = 0.0;
  float occ = 0.0, weight = 1.0;
  bool hit = false;
  vec3 normal = vec3(0.0);
  int budget = uMarchLimits.y + uMarchLimits.x + uLightingLimits.x + uLightingLimits.y + 1;
  for (int i = 0; i < budget; i++) {
    int material;
    float d = sceneD(samplePos, material);
    if (phase == MARCH) {
      hit = d < 0.01;
      if (!hit) t += d * 0.85;
      if (!hit && t <= 900.0 && i + 1 < uMarchLimits.y) {
        samplePos = ro + rd * t;
        continue;
      }
      p = ro + rd * t;
      mat = material;
      if (uPick == 2) {
        int b = hit && mat == 0 && uPorts == 1 ? portButtonAt(p) : 0;
        outColor = vec4(float(b) / 255.0, hit ? 1.0 : 0.0, 0.0, 1.0);
        return;
      }
      if (uGroundOn == 1) {
        float den = dot(uGround.xyz, rd);
        float tg = den < -1e-4 ? -(dot(uGround.xyz, ro) + uGround.w) / den : -1.0;
        if (tg > 0.0 && (!hit || tg < t)) {
          p = ro + rd * tg;
          fade = 1.0 - smoothstep(50.0, 130.0, length(p + uGround.xyz * uGround.w));
          if (fade <= 0.0) { outColor = vec4(0.0); return; }
          phase = SHADOW;
          samplePos = p + uGround.xyz * 0.05 + uKey * s;
          continue;
        }
      }
      if (!hit) { outColor = vec4(0.0); return; }
      if (mat == 1 && p.z > ZF - 0.05) {
        vec3 h = normalize(keyL() - rd);
        vec3 col = vec3(0.012) + vec3(0.35) * pow(max(h.z, 0.0), 90.0);
        if (length(p.xy) < uAA) outAux = vec4(1.0, 0.0, 0.0, 1.0);
        outColor = vec4(pow(col, vec3(0.95)), 1.0);
        return;
      }
      phase = NORMAL;
      samplePos = p + offsets[0] * 0.02;
    } else if (phase == NORMAL) {
      normal += offsets[step] * d;
      if (++step < uMarchLimits.x) {
        samplePos = p + offsets[step] * 0.02;
        continue;
      }
      normal = normalize(normal);
      if (mat == 1) {
        outColor = vec4(pow(shadeDevice(normal, rd), vec3(0.95)), 1.0);
        return;
      }
      phase = AMBIENT;
      step = 1;
      samplePos = p + normal * 1.2;
    } else if (phase == AMBIENT) {
      occ += weight * (1.2 * float(step) - d);
      weight *= 0.6;
      if (++step <= uLightingLimits.x) {
        samplePos = p + normal * (1.2 * float(step));
        continue;
      }
      vec3 col = shadeTpu(p, normal, rd, uColor, clamp(1.0 - 0.06 * occ, 0.0, 1.0));
      outColor = vec4(pow(col, vec3(0.95)), 1.0);
      return;
    } else if (phase == SHADOW) {
      shadow = min(shadow, 9.0 * d / s);
      s += clamp(d, 0.25, 6.0);
      if (shadow >= 0.003 && s <= 160.0 && ++step < uLightingLimits.y) {
        samplePos = p + uGround.xyz * 0.05 + uKey * s;
        continue;
      }
      phase = CONTACT;
      samplePos = p + uGround.xyz * 2.0;
    } else {
      float contact = clamp(d / 4.0, 0.0, 1.0);
      float alpha = uShadow * fade * max(1.0 - clamp(shadow, 0.0, 1.0), 0.6 * (1.0 - contact));
      outColor = vec4(0.0, 0.0, 0.0, alpha);
      return;
    }
  }
  outColor = vec4(0.0);
}
#else
void main() {
  outAux = vec4(0.0);
  vec2 frag = uPick == 2 ? uPickPx : gl_FragCoord.xy;
  vec2 uv = (frag - 0.5 * uRes) / (0.5 * uRes.y);
  vec3 ro, rd;
  if (uPersp == 1) {
    ro = uEye;
    rd = normalize(uDir + (uRight * uv.x + uUp * uv.y) * uTan);
  } else {
    ro = uTarget + (uRight * uv.x + uUp * uv.y) * uHalf - uDir * 400.0;
    rd = uDir;
  }
  float t = 0.0;
  int mat = 0;
  bool hit = false;
  for (int i = 0; i < uMarchLimits.y; i++) {
    float d = sceneD(ro + rd * t, mat);
    if (d < 0.01) { hit = true; break; }
    t += d * 0.85;
    if (t > 900.0) break;
  }

  if (uPick == 2) {
    // case button at the visible hit point (occlusion and grazing views included)
    int b = hit && mat == 0 && uPorts == 1 ? portButtonAt(ro + rd * t) : 0;
    outColor = vec4(float(b) / 255.0, hit ? 1.0 : 0.0, 0.0, 1.0);
    return;
  }

  if (uPick == 1) {
    if (!hit || mat == 1) { outColor = vec4(0.0); return; }
    vec3 p = ro + rd * t;
    float best = 1e9; int bi = -1; bool bm = false;
    for (int i = 0; i < uN; i++) {
      bool mi;
      float d = shapeDM(i, p, mi);
      if (d < best) { best = d; bi = i; bm = mi; }
    }
    if (uCore == 1 && hullD(p) < best) bi = -1;     // the shell is edited in the panel, not dragged
    outColor = vec4(float(bi + 1) / 255.0, bm ? 1.0 : 0.0, 0.0, 1.0);
    return;
  }

  if (uGroundOn == 1) {
    // ground in front of the hit (or nothing hit): transparent, only the shadow darkens it
    float den = dot(uGround.xyz, rd);
    float tg = den < -1e-4 ? -(dot(uGround.xyz, ro) + uGround.w) / den : -1.0;
    if (tg > 0.0 && (!hit || tg < t)) {
      vec3 pg = ro + rd * tg;
      float fade = 1.0 - smoothstep(50.0, 130.0, length(pg + uGround.xyz * uGround.w));
      float a = 0.0;
      if (fade > 0.0) {
        float sh = softShadow(pg + uGround.xyz * 0.05, uKey);
        float occ = clamp(sceneOnly(pg + uGround.xyz * 2.0) / 4.0, 0.0, 1.0);   // contact darkening
        a = uShadow * fade * max(1.0 - sh, 0.6 * (1.0 - occ));
      }
      outColor = vec4(0.0, 0.0, 0.0, a);
      return;
    }
  }

  if (!hit) {
    vec4 bg = vec4(0.0);
    if (uGrid == 1) {
      vec2 g = vec2(dot(uTarget, uRight), dot(uTarget, uUp)) + uv * uHalf;
      float px = 2.0 * uHalf / uRes.y;
      vec2 a = abs(fract(g / 10.0 + 0.5) - 0.5) * 10.0;
      float line = 1.0 - smoothstep(0.0, px * 1.2, min(a.x, a.y));
      // the two world axes that lie in the view plane
      float axis = 1.0 - smoothstep(0.0, px * 1.5, min(abs(g.x), abs(g.y)));
      float al = max(line * 0.10, axis * 0.28);
      bg = vec4(vec3(0.42, 0.38, 0.33) * al, al);
    }
    outColor = bg;
    return;
  }

  vec3 p = ro + rd * t;
  vec3 col;
  if (mat == 1) {
    // embed (face preview): the active display area stays transparent, the face is drawn behind
    bool glass = p.z > ZF - 0.05;
    if (uEmbed == 1 && glass && length(p.xy) < uAA) { outColor = vec4(0.0); return; }
    if (uFaceOn == 1 && glass) {
      // 3D case view: black glass with a faint reflection; the face is added in the composite
      vec3 h = normalize(keyL() - rd);
      col = vec3(0.012) + vec3(0.35) * pow(max(h.z, 0.0), 90.0);
      if (length(p.xy) < uAA) outAux = vec4(1.0, 0.0, 0.0, 1.0);
    } else {
      col = uEmbed == 1 && glass ? vec3(0.02) : deviceColor(p, rd);         // black glass border
    }
  } else {
    vec3 n = normalAt(p);
    vec3 base = uColor;
    if (uSel >= 0 && uSel < uN) {
      bool mi;
      float ds = shapeDM(uSel, p, mi);
      float k = 1.0 - smoothstep(0.3, 1.6, ds);
      base = mix(base, vec3(0.98, 0.55, 0.30), 0.35 * k);
    }
    col = tpuSurface(p, n, rd, base);
    if (uTransp > 0.001) {
      // translucent filament: walk through the material, then look at what is behind it
      // (device, a second wall, or the background); Beer-Lambert absorption tinted by the colour
      float T = 0.0;
      vec3 behind = uBG;
      vec3 q = p + rd * 0.05;
      for (int layer = 0; layer < 2; layer++) {
        float s = 0.0;
        for (int i = 0; i < uLightingLimits.z; i++) { // inside: until we leave the material
          float d = caseD(q + rd * s);
          if (d > 0.0) break;
          s += max(-d, 0.04);
        }
        T += s;
        q += rd * (s + 0.05);
        float s2 = 0.0; int m2 = 0; bool h2 = false;
        for (int i = 0; i < uLightingLimits.w; i++) { // outside: next surface behind
          float d = sceneD(q + rd * s2, m2);
          if (d < 0.01) { h2 = true; break; }
          s2 += d * 0.85;
          if (s2 > 200.0) break;
        }
        if (!h2) { behind = uBG; break; }
        vec3 q2 = q + rd * s2;
        if (m2 == 1) { behind = deviceColor(q2, rd); break; }
        behind = tpuSurface(q2, normalAt(q2), rd, uColor) * 0.85;   // a second wall
        q = q2 + rd * 0.05;
      }
      // printed "transparent" TPU is milky: strong absorption + scattering, never glass clear
      float k = mix(0.75, 0.16, uTransp);                           // absorption per mm
      vec3 tr = exp(-T * k * (1.25 - 1.15 * uColor));
      float fres = 0.04 + 0.96 * pow(1.0 - max(dot(n, -rd), 0.0), 5.0);
      // light scattered inside the filament makes thick parts glow in their colour
      vec3 glow = uColor * (1.0 - exp(-T * 0.12)) * 0.45;
      vec3 through = behind * tr * mix(vec3(1.0), uColor, 0.35 * uTransp) + glow;
      col = mix(col, through + specular(n, rd) * 0.6, 0.7 * uTransp * (1.0 - fres));
    }
  }
  outColor = vec4(pow(col, vec3(0.95)), 1.0);
}
#endif
`;window.CaseSDF=(()=>{"use strict";let a=window.HW,e=a.DEPTH/2,t=a.DIAMETER/2,n=64,s=[[0,e],...a.PROFILE.map(([i,c])=>[i,e-c]),[0,-e]],l={kugel:{code:0,label:"Kugel",size:[["Radius",0,1,60]],def:{size:[10,10,10]}},oval:{code:1,label:"Oval",size:[["Radius X",0,1,60],["Radius Y",1,1,60],["Radius Z",2,1,60]],def:{size:[6,14,6]}},halbkugel:{code:2,label:"Halbkugel",size:[["Radius X",0,1,60],["Radius Y",1,1,60],["Tiefe",2,1,60]],def:{size:[10,10,10],round:1.5},round:!0},dreieck:{code:3,label:"Dreieck",size:[["Breite",0,2,120],["H\xF6he",1,2,120],["Tiefe",2,1,60]],def:{size:[20,16,10],round:2,taper:1,skew:0},round:!0,tri:!0},kapsel:{code:4,label:"Kapsel",size:[["Radius",0,1,40],["L\xE4nge",1,0,120]],def:{size:[5,16,5]}},box:{code:5,label:"Box",size:[["Breite",0,1,120],["H\xF6he",1,1,120],["Tiefe",2,1,120]],def:{size:[16,16,10],round:2},round:!0},scheibe:{code:6,label:"Scheibe",size:[["Radius",0,1,60],["Dicke",2,.5,60]],def:{size:[10,10,4],round:1},round:!0}},h={K:.7,blend:!0,core:!0,bezel:+(t-a.FRONT_OPENING_RADIUS).toFixed(2),device:!0,grid:!0,shellWall:1.8,shellLip:1,shellRoundFront:3,shellRoundBack:3,shellBlend:1.5,body:"hull",frontLen:99,bodyExtra:0,anchorOffset:10,ports:!0,lanyard:!0,btnHeight:1.5,btnGrooveDepth:2,backHole:!1,backHoleD:20,matColor:"#ece6dc",matClear:0,matGloss:.3,matLayers:!0},d=[["Natur","#ece6dc",0],["Wei\xDF","#f4f3ef",0],["Schwarz","#2a2b2e",0],["Grau","#9a9ca0",0],["Rot","#d8443a",0],["Orange","#ef8a2c",0],["Gelb","#f3d23a",0],["Gr\xFCn","#4fb569",0],["Blau","#3f7fd4",0],["Rosa","#f2a5c0",0],["Klar","#f2f6f7",.85],["Transp. Gelb","#e7f23a",.7],["Transp. Blau","#5aa0ee",.7],["Transp. Gr\xFCn","#6fe07a",.7],["Transp. Rot","#ee5a5a",.7]];function g(i,c){let u=l[i].def;return Object.assign({name:l[i].label,type:i,mirror:!1,op:"add",anchor:!1,pos:[0,0,0],size:u.size.slice(),rot:[0,0,0],round:u.round||0,taper:u.taper??1,skew:u.skew??0},c)}function x(i){let c={...i.globals||{}};return c.body===void 0&&i.shapes.some(u=>u.type==="halbkugel"&&u.name==="K\xF6rper")&&(c.body="off"),c.body==="behind"&&(c.body="hull",c.frontLen=99),c.body==="front"&&(c.body="hull",c.frontLen=0,c.bodyRound!=null&&(c.shellRoundFront=c.bodyRound)),delete c.bodyRound,{globals:{...h,...c},shapes:i.shapes.filter(u=>l[u.type]).slice(0,n).map(u=>g(u.type,u))}}function m(i,c,u,r){let o=Math.sqrt(Math.max(u*u-r*r,0));if(c>r)return i<=o?c-r:Math.hypot(i-o,c-r);let v=Math.hypot(i,c);return v>u?c*u/v<=r?v-u:Math.hypot(i-o,c-r):Math.max(v-u,c-r)}function w(i,c,u,r){return r<0?m(i,c,u,r):c<=0?Math.max(Math.hypot(i,c)-u,c-r):c<=r?Math.max(i-u,c-r):i<=u?c-r:Math.hypot(i-u,c-r)}function _(i,c,u,r,o,v){return v=Math.min(v,u*.45),w(i,c-r,u-v,o-v-r)-v}function C(i){let c=a.CLEARANCE,u=i.shellWall,r=e+i.shellLip,o=-e-c-u,v=Math.max(...a.PROFILE.map(P=>P[0]))+c+u,y=r-o;if(i.body==="off")return{zf:r,zb:o,rmin:v,depthMin:y,R:v,zc:o,L:y,total:y,anchor:o};let b=Math.max(0,Math.min(i.frontLen,y)),k=r-b,f=i.shellRoundFront,T=s.map(([,P])=>Math.min(c+u,i.shellLip+(e-P))),E=P=>s.every(([H,j],X)=>_(H,j,P,k,r,f)<=-T[X]+1e-6),B=10,N=200;for(let P=0;P<50;P++){let H=(B+N)/2;E(H)?N=H:B=H}let U=N+i.bodyExtra;return{zf:r,zb:o,rmin:v,depthMin:y,R:U,zc:k,L:b,rf:f,total:b+U,anchor:b>.5?k:r-i.anchorOffset}}function I(i,c){let u=C(i),r=e-c.depth;if(i.body==="off")return u.rmin;let o=20,v=80;for(let y=0;y<40;y++){let b=(o+v)/2;_(b,r,u.R,u.zc,u.zf,i.shellRoundFront)>0?v=b:o=b}return(o+v)/2}function W(i){let c=a.PORTS.button_cfg;return new Float32Array(a.PORTS.buttons.map(u=>Math.max(I(i,u)-i.btnGrooveDepth,u.radial_top+c.pocket+c.membrane+.3)))}function D(i){return new Float32Array(a.PORTS.buttons.map(c=>I(i,c)))}function F(i,c,u){let r=i*Math.PI/180;return[c*Math.cos(r),c*Math.sin(r),e-u]}function Y({opaqueFace:i=!1}={}){let c=a.PORTS,u=c.button_cfg,r=p=>(+p).toFixed(4),o=p=>`float(${r(p)})`,v=(p,A,S,M,O)=>{let G=S/2-.05,Re=`{ vec3 l = rimLocal(p, ${o(p.angle)}, ${o(p.depth)}, 26.0);
    float d2 = l.z > 0.0 ? sdRRect(l.xy, vec2(${o(A/2)}, ${o(S/2)}), ${o(G)}) : 1e3;
    f = smaxPoly(f, -d2, ${o(M)}); }`;return O?`  if (${O}) ${Re}`:`  ${Re}`},y=p=>[p.tangential+2*u.pocket-.4,p.axial+2*u.pocket-.4],b=c.buttons.map((p,A)=>{let[S,M]=y(p);return`  d = min(d, smaxPoly(padFoot(p, ${o(p.angle)}, ${o(p.depth)}, ${o(S)}, ${o(M)}, uBtnG[${A}] - 1.0), hullD(p) - uBtnH, min(uBtnH, 1.0) * 0.8));`}).join(`
`),k=c.buttons.map((p,A)=>{let[S,M]=y(p),O=S+2*u.ring,G=M+2*u.ring;return`  c = min(c, rimPrism(p, ${o(p.angle)}, ${o(p.depth)}, ${o(O)}, ${o(G)}, uBtnG[${A}], 90.0, ${o(G/2-.05)}));`}).join(`
`),[f,T]=c.usb_plug_overmold,E=c.usb_clearance,B=c.lanyard_margin,N=c.speaker_channel_angle*Math.PI/180,U=[`  c = min(c, rimPrism(p, ${o(c.usb.angle)}, ${o(c.usb.depth)}, ${o(f+2*E)}, ${o(T+2*E)}, 26.0, 60.0, ${o((T+2*E)/2-.2)}));`,`  if (uLanyard == 1) c = min(c, rimPrism(p, ${o(c.lanyard.angle)}, ${o(c.lanyard.depth)}, ${o(c.lanyard.tangential+2*B)}, ${o(c.lanyard.axial+2*B)}, 26.0, 60.0, ${o((c.lanyard.axial+2*B)/2-.1)}));`,...c.mics.map(p=>{let A=p.angle*Math.PI/180,S=[Math.cos(A),Math.sin(A),0];return`  c = min(c, channel(p, vec3(${F(p.angle,26.6,p.depth).map(o)}), vec3(${S.map(o)}), 30.0, ${o(c.mic_channel_d/2)}));`}),...c.speaker.map(p=>{let A=p.angle*Math.PI/180,S=[Math.cos(N)*Math.cos(A),Math.cos(N)*Math.sin(A),Math.sin(N)];return`  c = min(c, channel(p, vec3(${F(p.angle,27,p.depth).map(o)}), vec3(${S.map(o)}), 45.0, ${o(c.speaker_channel_d/2)}));`}),(()=>{let p=c.speaker,A=Math.abs(p[4].angle-p[0].angle)*Math.PI/180*27.2;return`  c = min(c, rimPrism(p, ${o(p[2].angle)}, ${o(p[2].depth)}, ${o(A+2)}, 2.6, 26.4, ${o(27.5+a.CLEARANCE+.25)}, 1.2));`})(),...c.buttons.map(p=>`  c = min(c, rimPrism(p, ${o(p.angle)}, ${o(p.depth)}, ${o(p.tangential+2*u.pocket)}, ${o(p.axial+2*u.pocket)}, 26.0, ${o(p.radial_top+u.pocket)}, 1.2));`)].join(`
`),P=c.buttons.map((p,A)=>{let[S,M]=y(p),O=S+2*u.ring,G=M+2*u.ring;return`  c = min(c, rimPrism(p, ${o(p.angle)}, ${o(p.depth)}, ${o(O)}, ${o(G)}, 26.0, uBtnG[${A}] - MEMBRANE, 1.6));`}).join(`
`),H=c.buttons.map((p,A)=>{let[S,M]=y(p),O=S+2*u.ring,G=M+2*u.ring;return[`  c = min(c, max(rimPrism(p, ${o(p.angle)}, ${o(p.depth)}, ${o(O)}, ${o(G)}, uBtnG[${A}], 90.0, ${o(G/2-.05)}),`,`                -rimPrism(p, ${o(p.angle)}, ${o(p.depth)}, ${o(S)}, ${o(M)}, 26.0, 91.0, ${o(M/2-.05)})));`].join(`
`)}).join(`
`),j=c.buttons.map((p,A)=>{let[S,M]=y(p),O=S+2*u.ring+3,G=M+2*u.ring+4;return`  { vec3 l = rimLocal(p, ${o(p.angle)}, ${o(p.depth)}, 0.0);
    if (abs(l.x) < ${o(O/2)} && abs(l.y) < ${o(G/2)} && l.z > uBtnG[${A}] - 1.5) return ${A+1}; }`}).join(`
`),X=c.buttons.map((p,A)=>`  d = min(d, rimPrism(p, ${o(p.angle)}, ${o(p.depth)}, ${o(Math.max(2.4,.6*p.tangential))}, 2.0, ${o(p.radial_top+u.nub_gap)}, uBtnG[${A}] - MEMBRANE + 0.05, 0.8));`).join(`
`),at=`const float LIP_DEPTH = ${o(c.lip_depth)};
const float MEMBRANE = ${o(u.membrane)};
const float CHAMFER = ${o(Math.tan(c.opening_chamfer_deg*Math.PI/180))};
`,ot=`float portRound(vec3 p, float f) {
${v(c.usb,...c.round_openings.usb)}
${v(c.lanyard,...c.round_openings.lanyard,"uLanyard == 1")}
  return f;
}
float portPads(vec3 p) {
  float d = 1e5;
${b}
  return d;
}
float portClear(vec3 p) {
  float c = 1e5;
${k}
  return c;
}
float portExact(vec3 p) {
  float c = 1e5;
${U}
  return c;
}
float portNubs(vec3 p) {
  float d = 1e5;
${X}
  return d;
}
float portShafts(vec3 p) {
  float c = 1e5;
${P}
  return c;
}
float portGrooves(vec3 p) {
  float c = 1e5;
${H}
  return c;
}
int portButtonAt(vec3 p) {
${j}
  return 0;
}
`;return window.SHADER_FS.replace("// @DEFINES@",i?"#define CASE_FACE_OPAQUE":"").replace("// @CONSTS@",at).replace(/\/\/ @PORTS@.*\n/,ot)}function Qe(i){let[c,u,r]=i.map(E=>E*Math.PI/180),o=Math.cos(c),v=Math.sin(c),y=Math.cos(u),b=Math.sin(u),k=Math.cos(r),f=Math.sin(r),T=[[k*y,k*b*v-f*o,k*b*o+f*v],[f*y,f*b*v+k*o,f*b*o-k*v],[-b,y*v,y*o]];return[0,1,2].map(E=>[T[0][E],T[1][E],T[2][E]])}let me=(i,c)=>Math.hypot(i[0]-c[0],i[1]-c[1]);function et(i){let c=i.size[0],u=i.size[1],r=[[i.skew*c/2,2*u/3],[-c/2,-u/3],[c/2,-u/3]],o=[me(r[1],r[2]),me(r[2],r[0]),me(r[0],r[1])],v=o[0]+o[1]+o[2],y=[0,1].map(E=>(o[0]*r[0][E]+o[1]*r[1][E]+o[2]*r[2][E])/v),b=v/2,k=Math.sqrt(Math.max(b*(b-o[0])*(b-o[1])*(b-o[2]),1e-9))/b,f=Math.min(i.round,k*.9),T=1-f/k;return{v:r.map(E=>[y[0]+(E[0]-y[0])*T,y[1]+(E[1]-y[1])*T]),r:f,ymin:-u/3,ymax:2*u/3}}function tt(i){let c=C(i.globals);return i.shapes.map(u=>u.anchor?{...u,pos:[u.pos[0],u.pos[1],c.anchor+u.pos[2]]}:u)}function nt(i,c){c.fill(0);let u=tt(i);return u.forEach((r,o)=>{let v=o*32,y=l[r.type],b=r.type==="kugel"?[r.size[0],r.size[0],r.size[0]]:r.type==="scheibe"?[r.size[0],r.size[0],r.size[2]]:r.size,k=r.round;if(c.set([...r.pos,y.code,...b,0,r.taper,r.mirror?1:0,r.op==="cut"?1:0,0],v),Qe(r.rot).forEach((f,T)=>c.set([...f,0],v+12+T*4)),y.tri){let f=et(r);k=f.r,c.set([...f.v[0],...f.v[1],...f.v[2],f.ymin,f.ymax],v+24)}c[v+7]=k}),u.length}let it=["uMarchLimits","uLightingLimits","uData","uN","uK","uBlend","uCore","uDevice","uGrid","uSel","uPick","uWin","uShell","uShellK","uBodyMode","uOuter","uClear","uPoly","uPorts","uLanyard","uBtnG","uBtnH","uBack","uBackR","uColor","uTransp","uGloss","uLayers","uLayerDir","uEmbed","uAA","uFaceOn","uBG","uKey","uFill","uGroundOn","uGround","uShadow","uPersp","uEye","uTan","uPickPx","uTarget","uDir","uRight","uUp","uHalf","uRes"];function Ae(i,c,u,r=!0){let o=i.createShader(c);if(i.shaderSource(o,u),i.compileShader(o),r&&!i.getShaderParameter(o,i.COMPILE_STATUS))throw new Error(i.getShaderInfoLog(o));return o}function oe(i,c,u,r=!0){let o=i.createProgram();for(let[v,y]of[[i.VERTEX_SHADER,c],[i.FRAGMENT_SHADER,u]]){let b=Ae(i,v,y,r);i.attachShader(o,b),i.deleteShader(b)}if(i.bindAttribLocation(o,0,"aPos"),i.linkProgram(o),r&&!i.getProgramParameter(o,i.LINK_STATUS))throw new Error(i.getProgramInfoLog(o));return o}function Se(i){let c=i.createVertexArray();i.bindVertexArray(c);let u=i.createBuffer();return i.bindBuffer(i.ARRAY_BUFFER,u),i.bufferData(i.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),i.STATIC_DRAW),i.enableVertexAttribArray(0),i.vertexAttribPointer(0,2,i.FLOAT,!1,0,0),i.bindVertexArray(null),c}let st=i=>{let c=/^#?([0-9a-f]{6})$/i.exec(i||"")?i.replace("#",""):"ece6dc";return[0,2,4].map(u=>parseInt(c.slice(u,u+2),16)/255)},pe=i=>{let c=Math.hypot(...i)||1;return i.map(u=>u/c)};async function rt(i,c){let u=Y(c),r=i.getExtension("KHR_parallel_shader_compile");if(!r)return fe(i,oe(i,window.SHADER_VS,u));let o=oe(i,window.SHADER_VS,u,!1);for(;!i.getProgramParameter(o,r.COMPLETION_STATUS_KHR);){if(i.isContextLost())throw new Error("WebGL context lost during shader compilation");await new Promise(v=>setTimeout(v,50))}if(!i.getProgramParameter(o,i.LINK_STATUS))throw new Error(i.getProgramInfoLog(o));return fe(i,o)}function fe(i,c=oe(i,window.SHADER_VS,Y())){i.useProgram(c);let u=Se(i),r={};for(let b of it)r[b]=i.getUniformLocation(c,b);i.uniform3i(r.uMarchLimits,4,300,a.PROFILE.length+2),i.uniform4i(r.uLightingLimits,5,72,80,120),i.uniform2fv(r.uPoly,new Float32Array([[-30,e],...a.PROFILE.map(([b,k])=>[b,e-k]),[-30,-e]].flat())),i.uniform1i(r.uData,0);let o=i.createTexture();i.bindTexture(i.TEXTURE_2D,o),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.NEAREST);let v=new Float32Array(8*4*n),y=0;return{U:r,prog:c,upload(b){y=nt(b,v),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,o),i.texImage2D(i.TEXTURE_2D,0,i.RGBA32F,8,n,0,i.RGBA,i.FLOAT,v)},setScene(b,k={}){let f=b.globals,T=C(f);i.useProgram(c),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,o),i.uniform1i(r.uN,y),i.uniform1f(r.uK,f.K),i.uniform1i(r.uBlend,f.blend?1:0),i.uniform1i(r.uCore,f.core?1:0),i.uniform1i(r.uDevice,f.device?1:0),i.uniform1i(r.uGrid,0),i.uniform1i(r.uSel,-1),i.uniform1i(r.uPick,0),i.uniform1i(r.uEmbed,0),i.uniform1i(r.uFaceOn,0),i.uniform1i(r.uGroundOn,0),i.uniform1i(r.uPersp,0),i.uniform1f(r.uAA,a.AA_DIAMETER/2),i.uniform1f(r.uWin,t-f.bezel),i.uniform4f(r.uShell,f.shellWall,f.shellLip,f.shellRoundFront,f.shellRoundBack),i.uniform1f(r.uShellK,f.shellBlend),i.uniform1i(r.uBodyMode,f.body==="off"?0:1),i.uniform4f(r.uOuter,T.R,T.zc,T.zf,f.shellRoundFront),i.uniform1f(r.uClear,a.CLEARANCE),i.uniform1i(r.uPorts,f.ports?1:0),i.uniform1i(r.uLanyard,f.lanyard?1:0),i.uniform1fv(r.uBtnG,W(f)),i.uniform1f(r.uBtnH,f.btnHeight),i.uniform3f(r.uColor,...st(f.matColor)),i.uniform1f(r.uTransp,f.matClear),i.uniform1f(r.uGloss,f.matGloss),i.uniform1i(r.uLayers,f.matLayers?1:0),i.uniform3fv(r.uLayerDir,k.layerDir||[0,1,0]),i.uniform3fv(r.uBG,k.bg||[.98,.972,.957]),i.uniform1i(r.uBack,f.backHole?1:0),i.uniform1f(r.uBackR,f.backHoleD/2)},setOrtho({target:b,dir:k,right:f,up:T,half:E,width:B,height:N}){i.uniform1i(r.uPersp,0),i.uniform3fv(r.uTarget,b),i.uniform3fv(r.uDir,k),i.uniform3fv(r.uRight,f),i.uniform3fv(r.uUp,T),i.uniform1f(r.uHalf,E),i.uniform2f(r.uRes,B,N);let U=(P,H,j)=>pe([0,1,2].map(X=>P*k[X]+H*T[X]+j*f[X]));i.uniform3fv(r.uKey,U(-.7,.65,-.45)),i.uniform3fv(r.uFill,U(-.5,-.2,.8))},setPersp({eye:b,dir:k,right:f,up:T,tan:E,width:B,height:N,key:U,fill:P}){i.uniform1i(r.uPersp,1),i.uniform3fv(r.uEye,b),i.uniform3fv(r.uTarget,b),i.uniform3fv(r.uDir,k),i.uniform3fv(r.uRight,f),i.uniform3fv(r.uUp,T),i.uniform1f(r.uTan,E),i.uniform1f(r.uHalf,1),i.uniform2f(r.uRes,B,N),i.uniform3fv(r.uKey,pe(U)),i.uniform3fv(r.uFill,pe(P))},draw(){i.useProgram(c),i.bindVertexArray(u),i.drawArrays(i.TRIANGLES,0,3),i.bindVertexArray(null)}}}return{HW:a,ZF:e,R_DEV:t,MAX:n,TYPES:l,GLOBAL_DEFAULTS:h,FILAMENTS:d,shape:g,normalize:x,outer2:_,bodyGeo:C,baseR:I,btnGroove:W,btnBase:D,rimPointJS:F,fragmentSource:Y,createRenderer:fe,createRendererAsync:rt,program:oe,screenVAO:Se,compile:Ae}})();var Me={version:1,globals:{K:.5,blend:!0,core:!0,bezel:3,device:!0,grid:!0,shellWall:2,shellLip:2,shellRoundFront:4,shellRoundBack:0,shellBlend:8,body:"hull",frontLen:8,bodyExtra:0,anchorOffset:10,ports:!0,lanyard:!0,btnHeight:2,btnGrooveDepth:2,scoops:!0,matColor:"#e7f23a",matClear:0,matGloss:.3,matLayers:!0},shapes:[{name:"Ohr",type:"oval",mirror:!0,op:"add",anchor:!1,pos:[-12,16,-8],size:[12,32,12],rot:[-12,0,32],round:4,taper:.4,skew:-.25},{name:"Arm",type:"oval",mirror:!0,op:"add",anchor:!1,pos:[-24,0,-8],size:[12,24,12],rot:[0,0,-32],round:0,taper:1,skew:0},{name:"Fu\xDF",type:"halbkugel",mirror:!0,op:"add",anchor:!1,pos:[-18,-32,-16],size:[14,14,12],rot:[110,0,0],round:0,taper:1,skew:0}]};var we={};lt(we,{STORE:()=>Z,TEMPLATES:()=>xe,applyTemplate:()=>Tt,canRedo:()=>yt,canUndo:()=>xt,change:()=>Le,commit:()=>ye,edit:()=>Fe,exportScene:()=>Et,getScene:()=>ft,getShapeVersion:()=>vt,getVersion:()=>gt,initScene:()=>pt,redo:()=>kt,replace:()=>_t,subscribe:()=>bt,undo:()=>wt});var $=window.CaseSDF,Z="companion-form-editor-v1",ht=200,be=new Set,z=null,q="",K=[],ee=[],Pe=0,ze=0,dt=["matColor","matClear","matGloss","matLayers"],Q=()=>JSON.stringify({globals:z.globals,shapes:z.shapes}),mt=a=>{let e={...a.globals};return dt.forEach(t=>delete e[t]),JSON.stringify({g:e,shapes:a.shapes})},De="";function J(){Pe++;let a=mt(z);a!==De&&(De=a,ze++),be.forEach(e=>e())}var ge=()=>[$.shape("dreieck",{name:"Ohr",mirror:!0,anchor:!0,pos:[-12,28,0],size:[32,24,16],rot:[0,0,20],skew:-.25,taper:.2,round:4}),$.shape("oval",{name:"Arm",mirror:!0,anchor:!0,pos:[-30,0,0],size:[8,16,8],rot:[0,0,-24]}),$.shape("halbkugel",{name:"Fu\xDF",mirror:!0,anchor:!0,pos:[-20,-38,0],size:[12,12,12],rot:[90,0,0],round:2})],ve={shellRoundFront:0,shellRoundBack:0,shellBlend:10},xe={A:()=>({globals:{...ve,body:"hull",frontLen:99},shapes:ge()}),H:()=>({globals:{...ve,body:"hull",frontLen:9,shellRoundFront:4},shapes:ge()}),B:()=>({globals:{...ve,body:"hull",frontLen:0,shellRoundFront:8,anchorOffset:10},shapes:ge()}),N:()=>({globals:{body:"hull",frontLen:0,shellRoundFront:3,shellBlend:1.5},shapes:[]})};async function pt(){if(z)return z;try{let a=JSON.parse(localStorage.getItem(Z));a&&Array.isArray(a.shapes)&&(z=$.normalize(a))}catch{}if(!z){let a=await fetch("/case/scene-default.json").catch(()=>null),e=a?.ok?await a.json():null;z=e?$.normalize(e):(()=>{let t=xe.A();return{globals:{...$.GLOBAL_DEFAULTS,...t.globals},shapes:t.shapes}})(),localStorage.setItem(Z,Q())}return q=Q(),window.addEventListener("storage",a=>{if(!(a.key!==Z||!a.newValue||a.newValue===q))try{z=$.normalize(JSON.parse(a.newValue)),q=Q(),J()}catch{}}),J(),z}var ft=()=>z,gt=()=>Pe,vt=()=>ze;function bt(a){return be.add(a),()=>be.delete(a)}function Le(a){a(z),J()}function ye(){let a=Q();a!==q&&(K.push(q),K.length>ht&&K.shift(),ee=[],q=a,localStorage.setItem(Z,a),J())}function Fe(a){Le(a),ye()}function Ne(a){z=$.normalize(JSON.parse(a)),q=a,localStorage.setItem(Z,a),J()}var xt=()=>K.length>0,yt=()=>ee.length>0;function wt(){K.length&&(ee.push(q),Ne(K.pop()))}function kt(){ee.length&&(K.push(q),Ne(ee.pop()))}function _t(a){z=$.normalize(a),ye(),J()}function Tt(a){let e=xe[a]();Fe(t=>{t.shapes=e.shapes,t.globals={...t.globals,...e.globals}})}var Et=()=>({version:1,...JSON.parse(Q())});function Ge(a){return new ImageData(new Uint8ClampedArray(a.memory.buffer,a.framebuffer(),480*480*4),480,480)}function Ce(a,e,t){return a.render()?(e.putImageData(t,0,0),!0):!1}function Be(a,e,t){let n=(s,l)=>Math.min(l-1,Math.max(0,Math.round(s*l)));return{x:n(.5+a/(2*t),480),y:n(.5-e/(2*t),480),inside:Math.hypot(a,e)<=t}}var ie=window.CaseSDF,qe=window.HW,ce=ie.ZF,Oe=qe.AA_DIAMETER/2,At=450,St=160,te=Math.tan(24/2*Math.PI/180),Ie=[-.45,.65,.7],Ue=[.8,-.2,.5],He=[90,600],Rt={front:[0,.12,1],side:[1,.1,.02],back:[0,.18,-1],iso:[.75,.35,.9]},Mt=`#version 300 es
precision highp float;
uniform sampler2D uCol, uAux, uFace;
uniform vec2 uRes;
uniform vec3 uEye, uDir, uRight, uUp;
uniform float uTan, uAA, uZF, uBright;
out vec4 outColor;
void main() {
  vec2 st = gl_FragCoord.xy / uRes;
  vec4 c = texture(uCol, st);
  float m = texture(uAux, st).r;
  // display pixel from the ray / glass plane intersection: smooth uv, so mipmaps and
  // anisotropic filtering work at any angle
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / (0.5 * uRes.y);
  vec3 rd = normalize(uDir + (uRight * uv.x + uUp * uv.y) * uTan);
  vec3 p = uEye + rd * ((uZF - uEye.z) / min(rd.z, -1e-4));
  vec2 fuv = vec2(p.x / uAA * 0.5 + 0.5, 0.5 - p.y / uAA * 0.5);
  vec3 f = textureGrad(uFace, fuv, dFdx(fuv), dFdy(fuv)).rgb;
  c.rgb += m * f * uBright;
  outColor = c;
}
`,Dt=(a,e)=>[a[0]-e[0],a[1]-e[1],a[2]-e[2]],ke=(a,e,t=1)=>[a[0]+e[0]*t,a[1]+e[1]*t,a[2]+e[2]*t],Pt=(a,e)=>a[0]*e[0]+a[1]*e[1]+a[2]*e[2],$e=(a,e)=>[a[1]*e[2]-a[2]*e[1],a[2]*e[0]-a[0]*e[2],a[0]*e[1]-a[1]*e[0]],ne=a=>{let e=Math.hypot(...a)||1;return a.map(t=>t/e)},V=(a,e)=>a?[0,1,2].map(t=>a[0][t]*e[0]+a[1][t]*e[1]+a[2][t]*e[2]):e.slice(),zt=(a,e)=>a?a.map(t=>Pt(t,e)):e.slice();function Lt(a){let e=a.map(h=>h[2]),t=-Math.atan2(e[0],e[2]),n=Math.cos(t),s=Math.sin(t);return[[n,0,s],[0,1,0],[-s,0,n]].map(h=>[0,1,2].map(d=>h[0]*a[0][d]+h[1]*a[1][d]+h[2]*a[2][d]))}var le=class{constructor({engine:e,onStatus:t,scene:n=we,loadPose:s,validateScene:l}){this.engine=e,this.onStatus=t,this.scene=n,this.loadPose=s,this.validateScene=l,this.canvas=document.createElement("canvas"),this.canvas.setAttribute("role","img"),this.canvas.tabIndex=0,this.pose={R:null,Rq:null,groundY:-40},this.posedOn=!0,this.cam={yaw:0,pitch:.12,dist:300,target:[0,0,0]},this.dirty=!0,this.moving=!1,this.running=!1,this.checking=!1,this.checkAgain=!1,this.lastKey="",this.bg=[.06,.07,.09]}status(e,t){this.onStatus?.({key:e,vars:t})}async mount(e,t){this.container=e,this.canvas.setAttribute("aria-label",t),e.append(this.canvas),this.ro||(this.canvas.addEventListener("webglcontextlost",s=>{s.preventDefault(),cancelAnimationFrame(this.raf),this.status("case3d.contextLost")}),this.canvas.addEventListener("webglcontextrestored",async()=>{this.gl=null;try{await this.initGL(),this.uploaded=-1,this.dirty=!0,this.running&&this.loop(),this.status("case3d.contextRestored")}catch{this.status("case.noWebgl")}}),this.ro=new ResizeObserver(()=>this.resize()));let n=this.mountId=Symbol();!this.gl&&(this.pendingGL??=this.initGL().finally(()=>{this.pendingGL=null}),await this.pendingGL,this.mountId!==n)||(this.ro.observe(e),this.unsub=this.scene.subscribe?.(()=>{this.dirty=!0,this.useSceneMaterial().catch(()=>this.status("case.noWebgl")),this.validateScene&&this.scene.getShapeVersion()!==this.checkedShape&&(clearTimeout(this.checkT),this.checkT=setTimeout(()=>this.check(),1500))}),this.running=!0,this.uploaded=-1,this.started||(this.started=!0,this.bindInput(),this.loadPose?.().then(s=>{s&&this.setPose(s)}).catch(()=>{}),this.setCam("front")),this.resize(),this.loop(),this.check())}unmount(){this.mountId=null,this.running=!1,cancelAnimationFrame(this.raf),this.unsub?.(),this.ro?.disconnect(),this.canvas.remove()}setBackground(e){this.bg=e,this.dirty=!0}async check(e=!1){if(!this.validateScene||!this.scene.getScene())return;let t=this.scene.getShapeVersion();if(!(!e&&t===this.checkedShape)){if(this.checking){this.checkAgain=!0;return}this.checking=!0,this.checkedShape=t,this.status("case3d.checking");try{let n=await this.validateScene();this.setPose(n.qa),this.onStatus?.({summary:n.summary})}catch(n){this.status("case3d.checkFailed",{error:n.message})}finally{this.checking=!1,this.checkAgain&&(this.checkAgain=!1,this.check())}}}setPose(e){let t=e?.stability,n=t?._R?Lt(t._R):null;this.pose={R:t?.stands?n:null,Rq:n,groundY:t?._ground_y??-40},this.aimTarget(),this.dirty=!0}posed(){return this.posedOn&&this.pose.R?this.pose.R:null}setPosed(e){this.posedOn=e,this.aimTarget(),this.dirty=!0}aimTarget(){let e=this.scene.getScene(),t=e?ie.bodyGeo(e.globals):{zf:ce,zc:0,R:30},n=e?.globals.body==="off"?t.zb:t.zc-t.R;this.cam.target=zt(this.posed(),[0,0,(t.zf+n)/2])}setCam(e){let t=ne(Rt[e]);Object.assign(this.cam,{yaw:Math.atan2(t[0],t[2]),pitch:Math.asin(t[1]),dist:300}),this.aimTarget(),this.dirty=!0}async initGL(){let e=this.canvas.getContext("webgl2",{antialias:!1,alpha:!0,premultipliedAlpha:!0});if(!e)throw new Error("WebGL 2 unavailable");this.renderers=new Map;let t=this.opaqueScene();this.R=await this.rendererFor(e,t),this.gl=e;let n=ie.program(e,window.SHADER_VS,Mt),s={};for(let h of["uCol","uAux","uFace","uRes","uEye","uDir","uRight","uUp","uTan","uAA","uZF","uBright"])s[h]=e.getUniformLocation(n,h);e.useProgram(n),e.uniform1i(s.uCol,1),e.uniform1i(s.uAux,2),e.uniform1i(s.uFace,3),this.comp={prog:n,U:s,vao:ie.screenVAO(e)},this.faceTex=e.createTexture(),e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,this.faceTex),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let l=e.getExtension("EXT_texture_filter_anisotropic");l&&e.texParameterf(e.TEXTURE_2D,l.TEXTURE_MAX_ANISOTROPY_EXT,e.getParameter(l.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),this.cache=null,this.pickFbo=null,this.pickTex=null}opaqueScene(){return(this.scene.getScene()?.globals.matClear??0)<=.001}rendererFor(e,t){return this.renderers.has(t)||this.renderers.set(t,ie.createRendererAsync(e,{opaqueFace:t})),this.renderers.get(t)}async useSceneMaterial(){let e=this.gl,t=this.renderers,n=this.opaqueScene();if(!e||e.isContextLost())return;let s=await this.rendererFor(e,n);t!==this.renderers||n!==this.opaqueScene()||this.R===s||(this.R=s,this.uploaded=-1,this.dirty=!0)}cacheTarget(e,t){let n=this.gl;if(this.cache&&this.cache.w===e&&this.cache.h===t)return this.cache;this.cache&&(n.deleteFramebuffer(this.cache.fbo),this.cache.tex.forEach(h=>n.deleteTexture(h)));let s=n.createFramebuffer();n.bindFramebuffer(n.FRAMEBUFFER,s);let l=[0,1].map(h=>{let d=n.createTexture();return n.activeTexture(n.TEXTURE1+h),n.bindTexture(n.TEXTURE_2D,d),n.texImage2D(n.TEXTURE_2D,0,n.RGBA8,e,t,0,n.RGBA,n.UNSIGNED_BYTE,null),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+h,n.TEXTURE_2D,d,0),d});return n.drawBuffers([n.COLOR_ATTACHMENT0,n.COLOR_ATTACHMENT1]),n.bindFramebuffer(n.FRAMEBUFFER,null),this.cache={fbo:s,tex:l,w:e,h:t},this.cache}resize(){let e=Math.min(devicePixelRatio||1,2),t=Math.round(this.container.clientWidth*e),n=Math.round(this.container.clientHeight*e);!t||!n||this.canvas.width===t&&this.canvas.height===n||(this.canvas.width=t,this.canvas.height=n,this.dirty=!0)}camera(){let e=this.cam,t=this.posed(),n=[Math.cos(e.pitch)*Math.sin(e.yaw),Math.sin(e.pitch),Math.cos(e.pitch)*Math.cos(e.yaw)],s=ke(e.target,n,e.dist),l=ne(Dt(e.target,s)),h=ne($e(l,[0,1,0])),d=$e(h,l);return{R:t,eye:V(t,s),dir:V(t,l),right:V(t,h),up:V(t,d)}}renderCase(){let e=this.gl,t=this.R,n=t.U,s=this.camera(),l=this.scene.getScene();this.uploaded!==this.scene.getShapeVersion()&&(t.upload(l),this.uploaded=this.scene.getShapeVersion());let h=this.moving?.5:1,d=this.cacheTarget(Math.max(1,Math.round(this.canvas.width*h)),Math.max(1,Math.round(this.canvas.height*h)));e.bindFramebuffer(e.FRAMEBUFFER,d.fbo),e.viewport(0,0,d.w,d.h);let g=this.pose.Rq;t.setScene(l,{layerDir:g?ne([g[1][0],g[1][1],g[1][2]]):[0,1,0],bg:this.bg}),t.setPersp({...s,tan:te,width:d.w,height:d.h,key:V(s.R,Ie),fill:V(s.R,Ue)}),e.uniform1i(n.uDevice,1),e.uniform1i(n.uFaceOn,1),s.R&&(e.uniform1i(n.uGroundOn,1),e.uniform4f(n.uGround,...V(s.R,[0,1,0]),-this.pose.groundY),e.uniform1f(n.uShadow,.45)),t.draw(),e.bindFramebuffer(e.FRAMEBUFFER,null)}composite(){let e=this.gl,{prog:t,U:n,vao:s}=this.comp,l=this.camera();e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,this.faceTex),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,this.engine.canvas),e.generateMipmap(e.TEXTURE_2D),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,this.cache.tex[0]),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,this.cache.tex[1]),e.viewport(0,0,this.canvas.width,this.canvas.height),e.useProgram(t),e.uniform2f(n.uRes,this.canvas.width,this.canvas.height),e.uniform3fv(n.uEye,l.eye),e.uniform3fv(n.uDir,l.dir),e.uniform3fv(n.uRight,l.right),e.uniform3fv(n.uUp,l.up),e.uniform1f(n.uTan,te),e.uniform1f(n.uAA,Oe),e.uniform1f(n.uZF,ce),e.uniform1f(n.uBright,this.engine.x.output_brightness()/100),e.bindVertexArray(s),e.drawArrays(e.TRIANGLES,0,3),e.bindVertexArray(null)}moved(){this.moving=!0,this.dirty=!0,clearTimeout(this.idleT),this.idleT=setTimeout(()=>{this.moving=!1,this.dirty=!0},160)}loop(){this.running&&(this.raf=requestAnimationFrame(()=>this.loop()),!(!this.gl||this.gl.isContextLost()||!this.scene.getScene()||!this.engine.x)&&(this.resize(),(this.dirty||!this.cache)&&(this.dirty=!1,this.renderCase()),this.composite()))}rayAt(e){let t=this.canvas.getBoundingClientRect(),n=this.camera(),s=(e.clientX-t.left-t.width/2)/(t.height/2),l=-(e.clientY-t.top-t.height/2)/(t.height/2);return{eye:n.eye,rd:ne(ke(ke(n.dir,n.right,s*te),n.up,l*te))}}displayPx(e){let{eye:t,rd:n}=this.rayAt(e);if(t[2]<=ce||n[2]>-.001)return null;let s=(ce-t[2])/n[2],l=t[0]+n[0]*s,h=t[1]+n[1]*s;return Be(l,h,Oe)}caseButton(e){let t=this.gl;if(!t||!this.scene.getScene()?.globals.ports)return null;let n=this.canvas.getBoundingClientRect(),s=(e.clientX-n.left)*this.canvas.width/n.width,l=this.canvas.height-(e.clientY-n.top)*this.canvas.height/n.height;this.pickFbo||(this.pickFbo=t.createFramebuffer(),this.pickTex=t.createTexture(),t.activeTexture(t.TEXTURE4),t.bindTexture(t.TEXTURE_2D,this.pickTex),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,1,1,0,t.RGBA,t.UNSIGNED_BYTE,null),t.bindFramebuffer(t.FRAMEBUFFER,this.pickFbo),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,this.pickTex,0));let h=this.R,d=h.U,g=this.camera(),x=this.scene.getScene();this.uploaded!==this.scene.getShapeVersion()&&(h.upload(x),this.uploaded=this.scene.getShapeVersion()),t.bindFramebuffer(t.FRAMEBUFFER,this.pickFbo),t.viewport(0,0,1,1),h.setScene(x,{bg:this.bg}),h.setPersp({...g,tan:te,width:this.canvas.width,height:this.canvas.height,key:V(g.R,Ie),fill:V(g.R,Ue)}),t.uniform1i(d.uDevice,1),t.uniform1i(d.uPick,2),t.uniform2f(d.uPickPx,s,l),h.draw();let m=new Uint8Array(4);t.readPixels(0,0,1,1,t.RGBA,t.UNSIGNED_BYTE,m),t.bindFramebuffer(t.FRAMEBUFFER,null);let w=qe.PORTS.buttons[m[0]-1];return w?w.angle>0?"right":"left":null}zoom(e){this.cam.dist=Math.max(He[0],Math.min(He[1],this.cam.dist*e)),this.moved()}bindInput(){let e=this.canvas,t=this.engine,n=null,s=null,l=null,h=null,d=new Map,g=()=>{clearTimeout(s),clearInterval(l),s=l=null};e.addEventListener("contextmenu",m=>m.preventDefault()),e.addEventListener("pointerdown",m=>{if(m.button!==0)return;try{e.setPointerCapture(m.pointerId)}catch{}if(d.set(m.pointerId,[m.clientX,m.clientY]),d.size>1){n="pinch";return}let w=this.displayPx(m);if(w?.inside){n="touch",t.audio(),t.x.touch(0,w.x,w.y);return}let _=this.caseButton(m);if(_){n="key",t.pressButton(_),s=setTimeout(()=>{l=setInterval(()=>t.holdButton(_),St)},At),this.status(_==="right"?"case3d.keyRight":"case3d.keyLeft");return}n="orbit",h=[m.clientX,m.clientY]}),e.addEventListener("pointermove",m=>{let w=d.get(m.pointerId);if(w&&d.set(m.pointerId,[m.clientX,m.clientY]),n==="touch"){let _=this.displayPx(m);_&&t.x.touch(1,_.x,_.y)}else if(n==="orbit"&&h)this.cam.yaw-=(m.clientX-h[0])*.01,this.cam.pitch=Math.max(-1.45,Math.min(1.45,this.cam.pitch+(m.clientY-h[1])*.01)),h=[m.clientX,m.clientY],this.moved();else if(n==="pinch"&&w&&d.size===2){let[_,C]=[...d.values()],I=[...d.entries()].find(([F])=>F!==m.pointerId)[1],W=Math.hypot(w[0]-I[0],w[1]-I[1]),D=Math.hypot(_[0]-C[0],_[1]-C[1]);W>0&&D>0&&this.zoom(W/D)}else if(!n){clearTimeout(this.hoverT);let _={clientX:m.clientX,clientY:m.clientY};this.hoverT=setTimeout(()=>{e.style.cursor=this.displayPx(_)?.inside||this.caseButton(_)?"pointer":"grab"},60)}});let x=m=>{if(d.delete(m.pointerId),n==="touch"){let w=this.displayPx(m)??{x:480/2,y:480/2};t.x.touch(2,w.x,w.y)}g(),(n!=="pinch"||d.size===0)&&(n=null,h=null)};e.addEventListener("pointerup",x),e.addEventListener("pointercancel",x),e.addEventListener("wheel",m=>{m.preventDefault(),this.zoom(Math.exp(m.deltaY*.0012))},{passive:!1}),e.addEventListener("keydown",m=>{let w={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[m.key],_={1:"front",2:"side",3:"back",4:"iso"};w?(m.preventDefault(),m.stopPropagation(),this.cam.yaw+=w[0],this.cam.pitch=Math.max(-1.45,Math.min(1.45,this.cam.pitch+w[1])),this.moved()):m.key==="+"||m.key==="="?this.zoom(.9):m.key==="-"?this.zoom(1.1):_[m.key]&&(m.stopPropagation(),this.setCam(_[m.key]))})}};var R={TAP:1,DOUBLE:2,SLEEP:3,WAKE:4,MENU_OPEN:5,MENU_CLOSE:6,MENU_PAGE:7,MENU_TICK:8,SETTINGS:9,AGENT_REQUEST:10,AGENT_DECISION:11,SHAKE:12,NOTE:13,SONG_END:14,MOOD:15,AGENT_DONE:16,EMOTION:17},Ft=["none","chirp","trill","warm","question","surprise","sad","grumble","fanfare","wobble","sigh","shy"],Nt={sing:0,volume_up:1,volume_down:2,mute:3,unmute:4,mute_toggle:5,brighter:6,darker:7},Ve={left:0,middle:1,right:2},We=[["kiro","$ npm install --save-exact vite",!1],["codex","EDIT src/app.ts",!1],["kiro","$ pytest -q tests/test_face.py",!1],["codex","mcp__github__create_pull_request",!1]],Xe=[["kiro","$ git push origin main",!0],["codex","$ rm -rf build dist",!0],["kiro","$ sudo chown -R me /usr/local",!0]];var Gt=["hue","sat","lum"];var Ke=/^[a-z][a-z0-9_]{0,31}$/,_e="aic-device-nvs",Te=6e3,Ct=[{cmd:"unmute",re:/\b(unmute|ton (wieder )?an|sound on|stumm aus)\b/i},{cmd:"mute",re:/\b(mute|stumm|ton aus|sound off|ruhe|be quiet|silence)\b/i},{cmd:"brighter",re:/\b(heller|brighter|mehr licht|more light|helligkeit (hoch|rauf|mehr)|bright(ness)? up|turn up the (brightness|light))\b/i},{cmd:"darker",re:/\b(dunkler|darker|dimmer|dim|weniger licht|less light|helligkeit (runter|weniger)|bright(ness)? down|turn down the (brightness|light))\b/i},{cmd:"volume_up",re:/\b(lauter|louder|volume up|lautstärke (hoch|rauf|mehr)|turn (it )?up)\b/i},{cmd:"volume_down",re:/\b(leiser|quieter|softer|volume down|lautstärke (runter|weniger)|turn (it )?down)\b/i},{cmd:"sing",re:/\b(sing|singen|lied|song)\b/i}],ue=(a,e=4)=>Math.round(a*10**e)/10**e,Ee=a=>"#"+(a>>>0).toString(16).padStart(6,"0").slice(-6),L=a=>[...Array(a).keys()],Bt=new TextDecoder;function Ot(a){let e=parseInt(a.slice(1),16),t=(e>>16&255)/255,n=(e>>8&255)/255,s=(e&255)/255,l=Math.max(t,n,s),h=Math.min(t,n,s),d=l-h,g=(l+h)/2,x=0,m=0;return d>1e-6&&(m=g>.5?d/(2-l-h):d/(l+h),x=l===t?(n-s)/d+(n<s?6:0):l===n?(s-t)/d+2:(t-n)/d+4,x*=60),[x,m*100,g*100]}var he=class{constructor(){this.x=null,this.canvas=document.createElement("canvas"),this.canvas.width=480,this.canvas.height=480,this.canvas.className="face-screen",this.ctx=this.canvas.getContext("2d"),this.listeners=new Map,this.t=e=>e,this.baseline="",this.baseValues=null,this.motion={tx:0,ty:0,spin:0,rock:0,shake:0},this.ac=null,this.noteCursor=0,this.reqId=1,this.sampleIdx=0,this.riskyIdx=0,this.agentLines=[],this.forwardToDevice=!1,this.voiceName=localStorage.getItem("aic.voiceName")||"Dot",this.voiceLang="de-DE",this.voiceOn=!1,this.wakeUntil=0,this.listenedFromVoice=!1,this.recognizer=null,this.Recognition=window.SpeechRecognition||window.webkitSpeechRecognition,this.sym=null,this.stats={fps:0,grid:0,expr:"",mode:0}}on(e,t){return this.listeners.has(e)||this.listeners.set(e,new Set),this.listeners.get(e).add(t),()=>this.listeners.get(e).delete(t)}emit(e,t){this.listeners.get(e)?.forEach(n=>n(t))}status(e){this.lastStatus=e,this.emit("status",e)}audio(){this.ac??=new AudioContext}async load({wasmUrl:e="/dotface.wasm",standalone:t=!1}={}){let n=await fetch(e);if(!n.ok)throw new Error(`${await n.text()}
${this.t("engine.loadHint")}`);({instance:{exports:this.x}}=await WebAssembly.instantiateStreaming(n,{}));let s=this.x;if(s.init(Math.random()*2**32>>>0),this.raw={},!t)try{this.raw=await(await fetch("/api/faces")).json()}catch{}this.img=Ge(s),this.baseline=JSON.stringify(this.exportJson()),this.baseValues=JSON.parse(this.baseline),this.restoreNvs(),this.bindTouch(),this.applyBrightness(),this.last=performance.now(),this.frames=0,this.statsAt=this.last,requestAnimationFrame(l=>this.frame(l)),t||(this.connectEvents(),window.companion={engine:s,parseVoice:(l,h)=>this.parseVoice(l,h),requestAgent:(...l)=>this.requestAgent(...l),runCommand:l=>this.runCommand(l),pressButton:l=>this.pressButton(l)}),this.emit("ready")}cstr(e){let t=new Uint8Array(this.x.memory.buffer,e),n=0;for(;t[n];)n++;return Bt.decode(t.subarray(0,n))}params(){let e=this.x;return L(e.param_count()).map(t=>({i:t,name:this.cstr(e.param_name(t)),label:this.cstr(e.param_label(t)),min:e.param_min(t),max:e.param_max(t)}))}settings(){let e=this.x;return L(e.set_count()).map(t=>({i:t,name:this.cstr(e.set_name(t)),label:this.cstr(e.set_label(t)),min:e.set_min(t),max:e.set_max(t)}))}exprs(){return L(this.x.expr_count()).map(e=>this.cstr(this.x.expr_name(e)))}syms(){return L(this.x.sym_count()).map(e=>this.cstr(this.x.sym_name(e)))}emotions(){return L(this.x.emotion_count()).map(e=>this.cstr(this.x.emotion_name(e)))}causes(){return L(this.x.cause_count()).map(e=>this.cstr(this.x.cause_name(e)))}showEmotion(e){this.audio(),this.x.show_emotion(e,0)}cause(e){this.audio(),this.x.cause(e)}presets(){return L(this.x.preset_count()).map(e=>[this.cstr(this.x.preset_name(e)),Ee(this.x.preset_color(e))])}settingIndex(e){return this.settings().find(t=>t.name===e)?.i??-1}getSetting(e){return this.x.set_get(this.settingIndex(e))}color(){return Ee(this.x.get_color())}identities(){return L(this.x.identity_count()).map(e=>({i:e,name:this.cstr(this.x.identity_name(e)),organic:!!this.x.identity_organic(e)}))}identity(){return Math.round(this.getSetting("identity"))}exportJson(){let e=this.x,t={color:Ee(e.get_color())};for(let g of this.settings())t[g.name]=ue(e.set_get(g.i));let n={},s=this.params(),l=this.exprs();l.forEach((g,x)=>{n[g]=Object.fromEntries(s.map(m=>[m.name,ue(e.id_expr_get(0,x,m.i))]))});let h={};Object.entries(this.raw?.identities??{}).forEach(([g,x],m)=>{let{expressions:w,..._}=x,C={};m>0&&l.forEach((I,W)=>{for(let D of s){let F=n[I][D.name];x.scale?.[D.name]!==void 0&&(F*=x.scale[D.name]),x.face?.[D.name]!==void 0&&(F=x.face[D.name]),F=Math.min(D.max,Math.max(D.min,F));let Y=ue(e.id_expr_get(m,W,D.i));Math.abs(Y-ue(F))>1e-4&&((C[I]??={})[D.name]=Y)}}),h[g]={..._,expressions:C}});let d={};return this.syms().forEach((g,x)=>{d[g]=L(e.sym_h(x)).map(m=>L(e.sym_w(x)).map(w=>e.sym_get(x,w,m)?"#":".").join(""))}),{...this.raw,settings:t,expressions:n,symbols:d,identities:h}}saveNvs(){clearTimeout(this.nvsT),this.nvsT=setTimeout(()=>{let e=this.x,t={};for(let n of this.settings())t[n.name]=e.set_get(n.i);try{localStorage.setItem(_e,JSON.stringify({color:e.get_color(),settings:t}))}catch{}},250)}restoreNvs(){let e=null;try{e=JSON.parse(localStorage.getItem(_e))}catch{}if(!e?.settings)return;let t=this.x;Number.isFinite(e.color)&&t.set_color(e.color>>>0);for(let n of this.settings()){let s=e.settings[n.name];Number.isFinite(s)&&t.set_set(n.i,Math.min(n.max,Math.max(n.min,s)))}this.applyBrightness()}clearNvs(){clearTimeout(this.nvsT),localStorage.removeItem(_e)}setRound(e){this.x?.set_round(e?1:0)}isDirty(){return!!this.x&&JSON.stringify(this.exportJson())!==this.baseline}hasUnkeptEdits(){if(!this.x)return!1;let{expressions:e,symbols:t,identities:n}=this.exportJson(),s=JSON.parse(this.baseline);return JSON.stringify({expressions:e,symbols:t,identities:n})!==JSON.stringify({expressions:s.expressions,symbols:s.symbols,identities:s.identities})}updateDirty(){let e=this.isDirty();return this.emit("dirty",e),e}async save(e=this.exportJson(),t=this.t("save.saved")){try{let s=await(await fetch("/api/faces",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)})).json();if(!s.ok)throw new Error(s.error);this.raw=e,this.baseline=JSON.stringify(this.exportJson()),this.clearNvs(),this.updateDirty(),this.emit("banner",{title:this.t("save.regenerating",{message:t}),text:s.warnings?.join(`
`)??""})}catch(n){this.emit("banner",{title:this.t("save.failed"),text:n.message,error:!0}),this.updateDirty()}}volume(){return this.x.output_volume()/100}voice(){let e=this.x;return{wave:["sine","triangle","square"][e.voice_wave()]??"sine",pitch:e.voice_pitch(),tempo:e.voice_tempo()}}sweep(e,t,n,s=0){let l=this.ac;if(!l)return;let h=this.voice(),d=l.currentTime+s*h.tempo/1e3,g=n*h.tempo/1e3,x=l.createOscillator(),m=l.createGain();x.type=h.wave,x.frequency.setValueAtTime(e*h.pitch,d),x.frequency.exponentialRampToValueAtTime(t*h.pitch,d+g);let w=this.volume()*.25*(h.wave==="square"?.4:1);m.gain.setValueAtTime(0,d),m.gain.linearRampToValueAtTime(w,d+.005),m.gain.setValueAtTime(w,d+g-.008),m.gain.linearRampToValueAtTime(0,d+g),x.connect(m).connect(l.destination),x.start(d),x.stop(d+g+.02)}sound(e){let t=(...h)=>this.sweep(...h),n=()=>{t(1300,1500,60),t(1700,1900,60,90)},s=()=>t(1800,1800,18);({[R.TAP]:()=>t(900,1600,70),[R.DOUBLE]:n,[R.SLEEP]:()=>t(1100,450,260),[R.WAKE]:()=>t(500,1300,200),[R.MENU_OPEN]:()=>t(1e3,1e3,45),[R.MENU_CLOSE]:n,[R.MENU_PAGE]:s,[R.MENU_TICK]:s,[R.AGENT_REQUEST]:()=>{t(880,880,90),t(1320,1320,120,150)},[R.AGENT_DONE]:()=>{t(1568,1568,120),t(1047,1047,240,165)},yes:()=>{t(1e3,1500,60),t(1500,2e3,80,80)},no:()=>t(700,450,160),chirp:()=>t(900,1600,70),trill:()=>{t(1400,1900,50),t(1900,1500,50,65)},warm:()=>{t(660,740,140),t(880,990,180,180)},question:()=>{t(800,800,90),t(900,1350,140,120)},surprise:()=>t(500,1300,200),sad:()=>{t(620,440,190),t(500,300,260,230)},grumble:()=>{t(420,260,110),t(470,230,190,160)},fanfare:()=>{t(1568,1568,120),t(1047,1047,240,165)},wobble:()=>{t(1200,700,160),t(900,400,200,180)},sigh:()=>t(700,420,380),shy:()=>{t(1500,1200,50),t(1300,900,70,65)}})[e]?.()}singNote(e,t){let n=this.ac;if(!n)return;let s=Math.max(n.currentTime+.01,this.noteCursor);if(this.noteCursor=s+t/1e3,!e)return;let l=Math.max(.03,(t-20)/1e3),h=n.createOscillator(),d=n.createGain(),g=n.createOscillator(),x=n.createGain(),m=this.voice();e*=m.pitch,h.type=m.wave==="sine"?"triangle":m.wave,h.frequency.setValueAtTime(e*.944,s),h.frequency.linearRampToValueAtTime(e,s+.035),g.frequency.value=6,x.gain.setValueAtTime(0,s),x.gain.setValueAtTime(e*.012,s+.035),g.connect(x).connect(h.frequency);let w=this.volume()*.28*(m.wave==="square"?.4:1);d.gain.setValueAtTime(0,s),d.gain.linearRampToValueAtTime(w,s+.012),d.gain.setValueAtTime(w,s+Math.max(.013,l-.04)),d.gain.linearRampToValueAtTime(0,s+l),h.connect(d).connect(n.destination);for(let _ of[h,g])_.start(s),_.stop(s+l+.02)}applyBrightness(){this.canvas.style.filter=`brightness(${this.x.output_brightness()/100})`}feedImu(){let e=this.motion,t=9.81,n=e.tx*t,s=e.ty*t,l=Math.sqrt(Math.max(0,t*t-n*n-s*s)),h=0;e.spin>0&&(h=110,e.spin--),e.rock>0&&(h=(Math.floor(e.rock/8)%2?1:-1)*260,e.rock--),e.shake>0&&(n+=(e.shake%2?1:-1)*22,e.shake--),this.x.imu(n,s,l,0,h,0)}frame(e){let t=this.x,n=Math.min(100,Math.max(1,Math.round(e-this.last)));this.last=e,this.feedImu(),t.update(n),Ce(t,this.ctx,this.img);for(let s=t.poll_event();s;s=t.poll_event()){if(this.sound(s),s===R.SETTINGS&&(this.applyBrightness(),this.saveNvs(),t.event_value()&9&&(this.emit("settings"),this.updateDirty())),s===R.NOTE&&this.singNote(t.event_value(),t.event_id()),s===R.SONG_END&&(this.noteCursor=0,this.status("")),s===R.EMOTION){let l=Ft[t.event_id()];l&&l!=="none"&&this.sound(l),this.emit("emotion",t.event_value())}if(s===R.AGENT_DECISION){let l=t.event_value()===1;this.sound(l?"yes":"no"),this.logAgent(this.t(l?"agent.allowedOnDevice":"agent.deniedOnDevice",{id:t.event_id()}))}}this.frames++,e-this.statsAt>500&&(this.stats={fps:Math.round(this.frames*1e3/(e-this.statsAt)),grid:t.grid_w(),expr:this.exprs()[t.get_expression()],mode:t.get_mode()},this.frames=0,this.statsAt=e,this.emit("stats",this.stats)),requestAnimationFrame(s=>this.frame(s))}pointerPos(e){let t=this.canvas.getBoundingClientRect();return[Math.round(Math.min(479,Math.max(0,(e.clientX-t.left)*480/t.width))),Math.round(Math.min(479,Math.max(0,(e.clientY-t.top)*480/t.height)))]}bindTouch(){let e=this.canvas;e.addEventListener("pointerdown",t=>{this.audio(),e.setPointerCapture(t.pointerId),this.x.touch(0,...this.pointerPos(t))}),e.addEventListener("pointermove",t=>{t.buttons&&this.x.touch(1,...this.pointerPos(t))});for(let t of["pointerup","pointercancel"])e.addEventListener(t,n=>this.x.touch(2,...this.pointerPos(n)))}setMode(e){this.x.set_mode(e)}poke(){this.audio(),this.x.poke(),this.sound(R.TAP)}toggleMenu(){this.audio(),this.x.menu_is_open()?this.x.menu_close():this.x.menu_open(0)}pressButton(e){this.audio(),this.x.button(Ve[e])}holdButton(e){this.audio(),this.x.button_hold(Ve[e])}controls(){let e=this.x,t=(s,l)=>this.cstr(s(l)),n=L(e.input_count()).map(s=>t(e.input_name,s));return L(e.context_count()).map(s=>({ctx:t(e.context_name,s),cells:n.map((l,h)=>({input:l,action:t(e.action_name,e.control_action(s,h))}))}))}shake(){this.audio(),this.motion.shake=6}spin(){this.audio(),this.motion.spin=15,this.status(this.t("events.spinStatus"))}rock(){this.audio(),this.motion.rock=170,this.status(this.t("events.rockStatus"))}tilt(e,t){this.motion.tx=e,this.motion.ty=t}setAudioLevel(e){this.x.set_audio_level(e<0?-1:e)}sing(){this.audio();let e=!!this.x.sing();return this.status(e?this.t("events.singing"):this.t("events.singBlocked")),e}agentStatus(e){e===2&&this.audio(),this.x.agent_status(e),this.status(this.t(e===1?"agent.working":"agent.done")),this.logAgent(this.t(e===1?"agent.logWorking":"agent.logDone"))}runCommand(e){this.audio();let t=e==="sing"?this.sing():!!this.x.command(Nt[e]);return this.forwardToDevice&&fetch("/api/device-command",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({command:e})}).then(n=>n.json()).then(n=>{n.ok||this.status(this.t("device.error",{error:n.error??this.t("device.unreachable")}))}).catch(()=>this.status(this.t("device.noBridge"))),t}logAgent(e){this.agentLines.unshift(`${new Date().toLocaleTimeString()}  ${e}`),this.agentLines.length=Math.min(this.agentLines.length,8),this.emit("agentLog",[...this.agentLines])}writeCString(e,t,n){let s=new TextEncoder().encode(n).slice(0,t-1),l=new Uint8Array(this.x.memory.buffer,e,t);l.set(s),l[s.length]=0}requestAgent(e,t,n){this.audio();let s=this.x;this.writeCString(s.agent_buffer(),16,e),this.writeCString(s.text_buffer(),s.text_buffer_len(),t);let l=this.reqId++,h=s.agent_request(l,n?1:0),d=this.t(["agent.result.full","agent.result.auto","agent.result.denied","agent.result.waiting"][h]);this.logAgent(`#${l} ${e}: ${t} \u2192 ${d}`),this.status(`${e}: ${t} \u2192 ${d}${h===3?` \xB7 ${this.t("agent.swipeHint")}`:""}`),h===1&&this.sound("yes")}sampleRequest(){this.requestAgent(...We[this.sampleIdx++%We.length])}riskyRequest(){this.requestAgent(...Xe[this.riskyIdx++%Xe.length])}queueRequests(){for(let e=0;e<3;e++)this.sampleRequest();this.status(this.t("events.queueStatus"))}setVoiceName(e){this.voiceName=e.trim()||"Dot",localStorage.setItem("aic.voiceName",this.voiceName),this.wakeUntil=0}setVoiceLang(e){this.voiceLang=e,this.voiceOn&&(this.setVoice(!1),this.setVoice(!0))}parseVoice(e,t){let n=this.voiceName.split(/\s+/).map(g=>g.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("\\s+"),s=new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:hi|hey|hallo)[\\s,]+${n}(?![\\p{L}\\p{N}])`,"iu").exec(e),l=t<this.wakeUntil;if(!s&&!l)return[!1,null];let h=s?e.slice(s.index+s[0].length):e,d=Ct.find(g=>g.re.test(h));return[!!s,d?d.cmd:null]}setVoice(e){let t=this.x;if(this.voiceOn=e,this.emit("voice",e),!e){this.wakeUntil=0,this.recognizer?.stop(),this.listenedFromVoice&&(t.set_mode(0),this.listenedFromVoice=!1),this.status(this.t("voice.off"));return}this.audio();let n=this.recognizer=new this.Recognition;n.lang=this.voiceLang,n.continuous=!0,n.interimResults=!1,n.onresult=s=>{let l=s.results[s.results.length-1][0].transcript.trim(),h=performance.now(),[d,g]=this.parseVoice(l,h);if(!d&&!g&&h>=this.wakeUntil){this.status(this.t("voice.ignored",{said:l,name:this.voiceName}));return}if(g){this.wakeUntil=0,this.listenedFromVoice&&(t.set_mode(0),this.listenedFromVoice=!1);let x=this.runCommand(g);this.status(this.t(x?"voice.command":"voice.commandBlocked",{said:l,cmd:g}))}else d?(this.wakeUntil=h+Te,t.get_mode()===0&&(t.set_mode(1),this.listenedFromVoice=!0),this.status(this.t("voice.listening",{name:this.voiceName,seconds:Te/1e3})),setTimeout(()=>{performance.now()>=this.wakeUntil&&this.listenedFromVoice&&(t.set_mode(0),this.listenedFromVoice=!1)},Te+50)):this.status(this.t("voice.noCommand",{said:l}))},n.onerror=s=>{this.status(this.t("voice.error",{error:s.error})),(s.error==="not-allowed"||s.error==="service-not-allowed")&&this.setVoice(!1)},n.onend=()=>{this.voiceOn&&n.start()},n.start(),this.status(this.t("voice.hint",{name:this.voiceName}))}showExpression(e){this.x.get_mode()!==0&&this.x.set_mode(0),this.x.set_expression(e,0),this.x.activity()}setExpressionParam(e,t,n){this.x.expr_set(e,t,n),this.x.get_expression()!==e&&this.showExpression(e),this.x.activity(),this.updateDirty()}newExpression(e,t){let n=this.exprs();if(!Ke.test(t)||n.includes(t))return!1;let s=this.exportJson();return s.expressions[t]={...s.expressions[n[e]]},this.save(s,this.t("expr.created",{name:t})),!0}setSetting(e,t){let n=this.x;Gt.includes(e)&&n.set_set(this.settingIndex("custom_color"),1),n.set_set(this.settingIndex(e),t),e==="brightness"&&this.applyBrightness(),this.saveNvs(),this.emit("settings"),this.updateDirty()}setPresetColor(e){this.x.set_set(this.settingIndex("custom_color"),0),this.x.set_color(parseInt(e.slice(1),16)),this.saveNvs(),this.emit("settings"),this.updateDirty()}setCustomColor(e){let[t,n,s]=Ot(e);this.x.set_set(this.settingIndex("hue"),t),this.x.set_set(this.settingIndex("sat"),n),this.x.set_set(this.settingIndex("lum"),s),this.x.set_set(this.settingIndex("custom_color"),1),this.saveNvs(),this.emit("settings"),this.updateDirty()}loadSymbol(e){let t=this.x,n=t.sym_max(),s={s:e,w:t.sym_w(e),h:t.sym_h(e),bits:new Uint8Array(n*n),max:n};for(let l=0;l<s.h;l++)for(let h=0;h<s.w;h++)s.bits[l*n+h]=t.sym_get(e,h,l);return s}commitSymbol(e){let t=this.x,n=t.sym_max(),s=new Uint8Array(t.memory.buffer,t.sym_buffer(),n*n);for(let l=0;l<e.h;l++)for(let h=0;h<e.w;h++)s[l*e.w+h]=e.bits[l*n+h];t.sym_commit(e.s,e.w,e.h),this.updateDirty()}showSymbol(e){this.x.spawn_symbol(e)}newSymbol(e){let t=this.syms();if(!Ke.test(e)||t.includes(e))return!1;let n=this.exportJson();return n.symbols[e]=Array(8).fill("........"),this.save(n,this.t("sym.created",{name:e})),!0}connectEvents(){let e=new EventSource("/events");e.onmessage=t=>{let n=JSON.parse(t.data);n.type==="reload"?(this.updateDirty(),this.hasUnkeptEdits()?this.emit("banner",{title:this.t("reload.rebuilt"),action:{label:this.t("reload.reloadLose"),run:()=>location.reload()}}):location.reload()):n.type==="status"&&!n.ok&&this.emit("banner",{title:this.t("reload.buildError"),text:n.output,error:!0}),this.emit("server",n)}}};var Ye={"app.name":"AI Companion Creator","app.short":"Creator","nav.label":"Creator-Ansicht","nav.face":"Gesicht","nav.case":"Geh\xE4use","header.language":"Sprache","header.languageSystem":"System ({lang})","header.dark":"Dunkelmodus","header.toLight":"Zum hellen Modus wechseln","header.toDark":"Zum dunklen Modus wechseln","header.reduced":"Reduzierte Bewegung","header.reducedSystem":"Reduzierte Bewegung ist im System eingeschaltet","header.reducedOn":"Reduzierte Bewegung ausschalten","header.reducedOff":"Reduzierte Bewegung einschalten","header.panel":"Inspektor","header.panelShow":"Inspektor zeigen","header.panelHide":"Inspektor ausblenden","header.panelClose":"Inspektor schlie\xDFen","common.close":"Schlie\xDFen","common.cancel":"Abbrechen","common.create":"Anlegen","common.name":"Name","common.loading":"L\xE4dt \u2026","engine.loading":"Gesichts-Engine wird geladen \u2026","engine.loadFailed":"Die Gesichts-Engine konnte nicht geladen werden","engine.loadHint":"Tipp: npm run setup, dann npm run preview","save.unsaved":"Ungespeichert","save.discard":"Verwerfen","save.discardConfirm":"Alle ungespeicherten \xC4nderungen verwerfen?","save.save":"In Firmware speichern","save.saved":"Gespeichert","save.regenerating":"{message}. Firmware-Quellen werden neu erzeugt \u2026","save.failed":"Speichern fehlgeschlagen","reload.rebuilt":"Die Engine wurde neu gebaut","reload.reloadLose":"Neu laden (ungespeicherte \xC4nderungen gehen verloren)","reload.buildError":"Build-Fehler","face.stage":"Ger\xE4te-Vorschau","face.screen":"Companion-Display. Tippen, doppeltippen, lange dr\xFCcken oder wischen.","face.view":"Ansicht","face.viewDevice":"Ger\xE4t 2.16","face.viewCase":"Im Geh\xE4use (3D)","face.viewCaseHint":"Gesicht im gedruckten TPU-Geh\xE4use (1.75C, rundes Display), drehbar. Form aus der Ansicht Geh\xE4use.","face.keys":"Hardware-Tasten (Tastatur 1 / 2 / 3)","face.keyLeft":"Taste links: leiser, bei Anfrage Nein","face.keyMiddle":"Taste Mitte: stumm an oder aus","face.keyRight":"Taste rechts: lauter, bei Anfrage Ja","face.modes":"Modus","face.mode.0":"Idle","face.mode.1":"Zuh\xF6ren","face.mode.2":"Sprechen","face.mode.3":"Schlafen","face.poke":"Anstupsen","face.menu":"Men\xFC","face.audio":"Audio-Pegel","face.audioAuto":"auto","face.stats":"{fps} fps \xB7 Raster {grid}\xD7{grid} \xB7 Ausdruck: {expr} \xB7 Modus: {mode}","face.gestures":"Steuerung","events.label":"Events simulieren","events.request":"Agent fragt","events.risky":"Riskante Anfrage","events.queue":"3 Anfragen","events.working":"Agent arbeitet","events.done":"Agent fertig","events.sing":"Singen","events.shake":"Sch\xFCtteln","events.spin":"Drehen","events.spinHint":"Ger\xE4t nach rechts wegdrehen (Gyro um die Hochachse)","events.rock":"Schaukeln","events.rockHint":"Wild hin und her schaukeln","events.voice":"Sprachbefehl","events.voiceHint":"Spracherkennung des Browsers (in Chrome laufen die Audiodaten \xFCber Google-Server).","events.voiceUnsupported":"Spracherkennung wird von diesem Browser nicht unterst\xFCtzt (Chrome oder Edge nutzen).","events.voiceName":"Name","events.voiceLang":"Sprache der Erkennung","events.toDevice":"Ans Ger\xE4t senden","events.toDeviceHint":"Befehle zus\xE4tzlich \xFCber die Bridge ans echte Ger\xE4t senden","events.spinStatus":"Weggedreht: die Augen schauen dich noch kurz an","events.rockStatus":"Schaukeln: erst traurig, dann sauer","events.queueStatus":"3 Anfragen: die Zahl unten z\xE4hlt mit jeder Entscheidung runter.","events.singing":"\u266A singt","events.singBlocked":"Singen geht gerade nicht (Men\xFC oder Agent-Anfrage offen).","emo.title":"Emotionen","emo.current":"Gerade: {name}","emo.emotion":"Emotion","emo.show":"Zeigen","emo.cause":"Ausl\xF6ser","emo.trigger":"Ausl\xF6sen","emotion.neutral":"Neutral","emotion.content":"Zufrieden","emotion.joy":"Freude","emotion.excited":"Begeistert","emotion.love":"Zuneigung","emotion.proud":"Stolz","emotion.curious":"Neugierig","emotion.thinking":"Nachdenklich","emotion.surprised":"\xDCberrascht","emotion.worried":"Besorgt","emotion.sad":"Traurig","emotion.angry":"Sauer","emotion.embarrassed":"Verlegen","emotion.dizzy":"Schwindelig","emotion.bored":"Gelangweilt","cause.tap":"Antippen","cause.double_tap":"Doppeltippen","cause.stroke":"Streicheln","cause.shake":"Sch\xFCtteln","cause.rock_sad":"Schaukeln (traurig)","cause.rock_angry":"Schaukeln (sauer)","cause.wake":"Aufwachen","cause.menu_close":"Men\xFC geschlossen","cause.agent_auto":"Agent automatisch erlaubt","cause.agent_allow":"Agent erlaubt","cause.agent_deny":"Agent abgelehnt","cause.agent_working":"Agent arbeitet","cause.agent_done":"Agent fertig","cause.song_end":"Lied zu Ende","cause.voice_unclear":"Sprache unklar","cause.idle_curious":"Leerlauf: umherschauen","cause.idle_content":"Leerlauf: zufrieden","cause.idle_bored":"Leerlauf: gelangweilt","agent.working":"Agent arbeitet","agent.done":"Agent fertig","agent.logWorking":"Status: arbeitet","agent.logDone":"Status: fertig","agent.allowedOnDevice":"#{id} erlaubt (auf dem Ger\xE4t)","agent.deniedOnDevice":"#{id} abgelehnt (auf dem Ger\xE4t)","agent.result.full":"keine Entscheidung (Warteschlange voll)","agent.result.auto":"automatisch erlaubt","agent.result.denied":"abgelehnt","agent.result.waiting":"wartet auf Wischen","agent.swipeHint":"rechts = erlauben, links = ablehnen","device.error":"Ger\xE4t: {error} (l\xE4uft die Bridge?)","device.unreachable":"nicht erreichbar","device.noBridge":"Ger\xE4t: Bridge nicht erreichbar (Bridge starten)","voice.off":"Sprachbefehl aus.","voice.ignored":"geh\xF6rt: \u201E{said}\u201C (ohne \u201EHi {name}\u201C ignoriert)","voice.command":"geh\xF6rt: \u201E{said}\u201C \u2192 {cmd}","voice.commandBlocked":"geh\xF6rt: \u201E{said}\u201C \u2192 {cmd} (geht gerade nicht)","voice.listening":"\u201EHi {name}\u201C erkannt, ich h\xF6re \u2026 ({seconds} s)","voice.noCommand":"geh\xF6rt: \u201E{said}\u201C (kein Befehl)","voice.error":"Spracherkennung: {error}","voice.hint":"Sag \u201EHi {name}, lauter / leiser / stumm / heller / dunkler / sing\u201C (Browser-Spracherkennung)","tabs.label":"Gesichts-Daten","tabs.expr":"Ausdr\xFCcke","tabs.look":"Look & Settings","tabs.sym":"Symbole","tabs.sim":"Simulation","expr.new":"Neuer Ausdruck (Kopie)","expr.newTitle":"Neuer Ausdruck","expr.newHint":"Kopie von \u201E{from}\u201C. Name: a\u2013z, 0\u20139, _","expr.created":"Ausdruck \u201E{name}\u201C angelegt","expr.invalid":"Ung\xFCltiger oder doppelter Name","expr.changed":"ge\xE4ndert","look.color":"Farbe","look.colorPicker":"Freie Farbe","look.preset":"Farbe {name}","look.note":"Diese Werte werden als Standard in die Firmware \xFCbernommen. Was am Ger\xE4t im Men\xFC ge\xE4ndert wird, bleibt dort gespeichert und hat Vorrang.","sym.width":"Breite","sym.height":"H\xF6he","sym.clear":"Leeren","sym.show":"Auf Gesicht zeigen","sym.new":"Neues Symbol","sym.newTitle":"Neues Symbol","sym.newHint":"Name: a\u2013z, 0\u20139, _","sym.created":"Symbol \u201E{name}\u201C angelegt","sym.editor":"Pixel-Editor","sym.dot":"Punkt {x}/{y}","sim.motion":"Bewegung (IMU)","sim.tiltX":"Neigung links/rechts","sim.tiltY":"Neigung vor/zur\xFCck","sim.level":"Gerade","sim.spin":"Drehen (weckt auf)","sim.shake":"Sch\xFCtteln","sim.agent":"AI-Agent","sim.agentName":"Agent","sim.command":"Befehl","sim.risky":"Riskant (immer fragen)","sim.send":"Anfrage senden","sim.note":"Auf dem Ger\xE4t: nach rechts wischen = erlauben, nach links = ablehnen. Modus (fragen/automatisch) im Men\xFC unter AGENT oder unter Look & Settings.","case3d.label":"TPU-Geh\xE4use in 3D. Ziehen neben dem Display dreht, Mausrad zoomt. Auf dem Display wie am Ger\xE4t tippen und wischen. Tasten am Geh\xE4use anklicken, halten wiederholt.","case3d.views":"3D-Ansicht","case3d.front":"Vorne","case3d.side":"Seite","case3d.back":"Hinten","case3d.iso":"Schr\xE4g","case3d.posed":"Aufgestellt","case3d.recheck":"Neu pr\xFCfen","case3d.recheckHint":"Generator pr\xFCft die Druckgeometrie und berechnet die Standlage neu","case3d.checking":"Generator pr\xFCft die Druckgeometrie \u2026","case3d.checkFailed":"Pr\xFCfung nicht m\xF6glich: {error}","case3d.checkOk":"Pr\xFCfung ok","case3d.checkWarn":"Bitte pr\xFCfen","case3d.contextLost":"Grafikkontext verloren, wird wiederhergestellt \u2026","case3d.contextRestored":"Grafik wiederhergestellt.","case3d.keyRight":"Obere Taste: lauter \xB7 bei Anfrage Ja","case3d.keyLeft":"Untere Taste: leiser \xB7 bei Anfrage Nein","case.noWebgl":"WebGL2 wird von diesem Browser nicht unterst\xFCtzt.","case.stage":"3D-Ansicht der Form","case.hint":"Form ziehen = verschieben \xB7 daneben ziehen = drehen \xB7 Shift oder Rechtsklick ziehen = Ansicht verschieben \xB7 Rad = Zoom \xB7 Pfeiltasten bewegen die Auswahl (Shift = 0,1 mm)","case.views":"Ansicht","case.view.front":"Vorne","case.view.side":"Seite","case.view.top":"Oben","case.view.iso":"3D","case.undo":"R\xFCckg\xE4ngig","case.redo":"Wiederholen","case.template":"Vorlage","case.templateChoose":"w\xE4hlen \u2026","case.template.A":"K stehend \xB7 A (Mantel ganz + Halbkugel)","case.template.H":"K stehend \xB7 \xBD (Mantel halb in der Halbkugel)","case.template.B":"K stehend \xB7 B (alles in der Halbkugel)","case.template.N":"N (nur K\xF6rper)","case.exportJson":"JSON speichern","case.importJson":"JSON laden","case.importFailed":"Datei konnte nicht gelesen werden: {error}","case.png":"PNG","case.build":"Druckdatei erstellen","case.buildHint":"Druckdatei (3MF, 0,35 mm) mit dem Generator erstellen und pr\xFCfen","case.building":"Generator l\xE4uft (ca. 15 s) \u2026","case.buildPass":"Pr\xFCfung bestanden","case.buildCheck":"Bitte pr\xFCfen","case.buildSummary":"Wand \u2265 {wall} mm \xB7 {size} mm \xB7 ~{mass} g \xB7 {stands}","case.stands":"steht","case.standsNot":"steht nicht allein","case.download3mf":"3MF laden","case.report":"Pr\xFCfbericht","case.buildError":"Fehler: {error}","case.add":"Formen hinzuf\xFCgen","case.scene":"Szene","case.sceneList":"Formen in der Szene","case.rule":"Regel","case.material":"Material (Ansicht)","case.shell":"Haupth\xFClle","case.sketch":"Skizze unterlegen","case.props":"Eigenschaften","case.propsOf":"Eigenschaften \xB7 {name}","case.noSelection":"Keine Form gew\xE4hlt.","case.mirrored":"\xD72","case.cut":"Mulde","shape.kugel":"Kugel","shape.oval":"Oval","shape.halbkugel":"Halbkugel","shape.dreieck":"Dreieck","shape.kapsel":"Kapsel","shape.box":"Box","shape.scheibe":"Scheibe","dim.radius":"Radius","dim.radiusX":"Radius X","dim.radiusY":"Radius Y","dim.radiusZ":"Radius Z","dim.depth":"Tiefe","dim.width":"Breite","dim.height":"H\xF6he","dim.length":"L\xE4nge","dim.thickness":"Dicke","g.K":"K (1/mm)","g.blend":"Verschmelzen (aus = harte Kanten)","g.device":"Ger\xE4t zeigen","g.grid":"Raster 10 mm","g.core":"Haupth\xFClle + Fenster","g.form":"Form","g.formHull":"Mantel vorne + Halbkugel","g.formOff":"nur Mantel (Zylinder)","g.frontLen":"Mantel vorne","g.frontA":"Mantel vorne ganz (A)","g.frontHalf":"Mantel vorne halb","g.frontB":"Mantel vorne null (B)","g.wall":"Wand","g.lip":"Rand vorne","g.bezel":"Display-Rand","g.roundFront":"Rundung vorne","g.roundBack":"Rundung hinten","g.blendShell":"\xDCbergang","g.radiusPlus":"Radius +","g.anchorOffset":"Modul-Versatz","g.openings":"\xD6ffnungen","g.ports":"L\xF6cher + Tasten (USB-C, Mikros, Lautsprecher, Tasten)","g.btnHeight":"Tasten-H\xF6he","g.groove":"Rille tief","g.lanyard":"\xD6se oben (Band)","g.backHole":"\xD6ffnung hinten (zum Herausdr\xFCcken)","g.backHoleD":"\xD8 hinten","g.hullHelp":"Mantel vorne = wie lang der Zylinder vor der Halbkugel ist (A = ganz, B = 0). Der Radius wird aus dem echten Ger\xE4teprofil berechnet, damit die Wand \xFCberall h\xE4lt. Module mit Naht-Ausrichtung sitzen auf der Naht, bei B um den Versatz hinter der Front.","g.offHelp":"Rand vorne = wie weit die H\xFClle vor dem Glas steht, Display-Rand = wie weit sie \xFCber das Glas greift. 0,8 mm Mindestwand ums Ger\xE4t bleibt immer stehen.","info.min":"Mindesth\xFClle \xD8 {d} \xD7 {depth} mm","info.offModules":"Module an der Mantel-R\xFCckseite","info.hull":"\xD8 {d} \xB7 Tiefe {depth} mm (Mantel {len} + Halbkugel r {r}) \xB7 Fenster \xD8 {win} \xB7 {min} \xB7 Module {where}","info.onSeam":"auf der Naht","info.behindFront":"{mm} mm hinter der Front","info.back":"\xD6ffnung hinten \xD8 {d}, {depth} mm tief bis zum Ger\xE4t \xB7 ","info.buttons":"Tasten: ","info.button":"{which}: {h} mm \xFCber der Grundform, Rille {g} mm, St\xF6\xDFel {p} mm","info.top":"oben","info.bottom":"unten","m.kind":"Material","m.opaque":"TPU 95A (blickdicht)","m.clear":"TPU transparent (milchig)","m.color":"Farbe","m.swatches":"Filament-Farben","m.clarity":"Klarheit","m.gloss":"Glanz","m.layers":"Druckschichten zeigen (0,2 mm)","m.note":"Nur Ansicht. Transparentes TPU wird gedruckt milchig-durchscheinend, nicht glasklar.","filament.Natur":"Natur","filament.Wei\xDF":"Wei\xDF","filament.Schwarz":"Schwarz","filament.Grau":"Grau","filament.Rot":"Rot","filament.Orange":"Orange","filament.Gelb":"Gelb","filament.Gr\xFCn":"Gr\xFCn","filament.Blau":"Blau","filament.Rosa":"Rosa","filament.Klar":"Klar","filament.Transp. Gelb":"Transp. Gelb","filament.Transp. Blau":"Transp. Blau","filament.Transp. Gr\xFCn":"Transp. Gr\xFCn","filament.Transp. Rot":"Transp. Rot","p.type":"Typ","p.effect":"Wirkung","p.add":"Hinzuf\xFCgen","p.cut":"Mulde (abziehen)","p.mirror":"Spiegeln (links + rechts)","p.anchor":"An der Naht ausrichten (Z relativ)","p.position":"Position (mm)","p.positionSeam":"Position (mm) \xB7 Z = Abstand zur Naht, + = nach vorne","p.size":"Gr\xF6\xDFe (mm)","p.rotation":"Drehung (\xB0)","p.shape":"Form","p.hollow":"Mulde","p.round":"Rundung","p.soft":"Weichheit","p.skew":"Spitze \u2194","p.taper":"Spitze d\xFCnn","p.duplicate":"Duplizieren","p.delete":"L\xF6schen","sk.choose":"Bild w\xE4hlen","sk.remove":"Entfernen","sk.width":"Breite mm","sk.x":"Mitte X","sk.y":"Mitte Y","sk.opacity":"Deckkraft","sk.help":"Liegt hinter der Form, passt in jeder geraden Ansicht. Breite so w\xE4hlen, dass der K\xF6rperkreis 63 mm misst.","param.eye_x":"Augen: Abstand","param.eye_y":"Augen: Position Y","param.eye_w":"Augen: Breite","param.eye_h":"Augen: H\xF6he","param.eye_round":"Augen: Rundung","param.eye_bend":"Augen: Biegung","param.eye_ring":"Augen: Hohl (Ring)","param.lid_top":"Lid oben","param.lid_tilt":"Lid Neigung","param.lid_bot":"Lid unten (L\xE4cheln)","param.pupil":"Pupille: Gr\xF6\xDFe","param.pupil_slit":"Pupille: Schlitz","param.pupil_angle":"Pupille: Winkel","param.pupil_dot":"Pupille: Glanzlicht","param.star":"Stern-Form","param.mouth_y":"Mund: Position Y","param.mouth_w":"Mund: Breite","param.mouth_h":"Mund: H\xF6he","param.mouth_bend":"Mund: Biegung","param.mouth_ring":"Mund: Hohl","param.blink_rate":"Blinzeln: H\xE4ufigkeit","param.energy":"Energie (Blicke)","param.bob":"H\xFCpfen","set.glow":"Glow","set.streak":"Zeilen-Verschmelzung","set.dot_size":"Punktgr\xF6\xDFe","set.bg_dots":"Unbeleuchtete Punkte","set.hot_core":"Heller Kern","set.vignette":"Rand-Abdunklung","set.pitch":"Punktabstand (px)","set.custom_color":"Eigene Farbe (HSL)","set.hue":"Farbton H (\xB0)","set.sat":"S\xE4ttigung S (%)","set.lum":"Helligkeit L (%)","set.brightness":"Display-Helligkeit","set.volume":"Lautst\xE4rke","set.agent_auto":"Agent: automatisch best\xE4tigen","header.left":"Steuerung","header.leftShow":"Steuerung zeigen","header.leftHide":"Steuerung ausblenden","header.leftClose":"Steuerung schlie\xDFen","sim.custom":"Eigene Anfrage \u2026","sim.customTitle":"Eigene Agent-Anfrage","sim.log":"Agent-Protokoll","sim.voice":"Sprache & Ton","case.file":"Datei","case.addShape":"Form","header.float":"Panels schwebend","header.dock":"Panels andocken","expr.pick":"Ausdruck","expr.params":"Parameter \xB7 {name}","look.dots":"Punkte","look.device":"Ger\xE4t","sym.pick":"Symbol","sym.editTitle":"Bearbeiten \xB7 {name}","controls.intro":"Steuerung des Ger\xE4ts, direkt aus der Tabelle der Engine. Jede Eingabe hat pro Situation genau eine Wirkung. Sprache: \u201EHi NAME\u201C, dann lauter, leiser, stumm, Ton an, heller, dunkler, sing.","controls.now":"gerade aktiv","controls.ctx.request":"Agent-Anfrage","controls.ctx.menu_sub":"Men\xFC, Unterseite (H/S/L)","controls.ctx.menu":"Men\xFC","controls.ctx.asleep":"Schl\xE4ft","controls.ctx.face":"Gesicht","controls.in.tap":"Tippen","controls.in.double_tap":"Doppeltippen","controls.in.long_press":"Lang dr\xFCcken","controls.in.drag_v":"Hoch/runter ziehen","controls.in.drag_h":"Links/rechts wischen","controls.in.stroke":"Hin und her streichen","controls.in.btn_left":"Taste links","controls.in.btn_right":"Taste rechts","controls.in.btn_middle":"Taste Mitte","controls.in.btn_left_hold":"Taste links halten","controls.in.btn_right_hold":"Taste rechts halten","controls.in.shake":"Sch\xFCtteln","controls.in.rock":"Wild schaukeln","controls.in.move":"Bewegen, anheben","controls.act.none":"nichts","controls.act.poke":"Reaktion","controls.act.wake":"Aufwecken","controls.act.face_double":"Oben: Herz, unten: singen","controls.act.pet":"Zufrieden, bei mehr Zuneigung","controls.act.menu_open":"Men\xFC \xF6ffnen","controls.act.brightness":"Helligkeit (hoch = heller)","controls.act.volume_down":"Leiser","controls.act.volume_up":"Lauter","controls.act.mute_toggle":"Stumm an/aus","controls.act.menu_tap":"N\xE4chste Option, bei HSL: H, S oder L \xF6ffnen","controls.act.menu_back":"Zur\xFCck","controls.act.menu_close":"Men\xFC schlie\xDFen","controls.act.menu_value":"Wert \xE4ndern","controls.act.menu_swipe":"Seite wechseln","controls.act.request_allow":"Erlauben","controls.act.request_deny":"Ablehnen","controls.act.request_swipe":"Rechts erlauben, links ablehnen","controls.act.request_scroll":"Text scrollen","controls.act.shake_react":"Aufwecken, schwindelig","controls.act.shake_wake":"Aufwecken","controls.act.rock_react":"Traurig, dann sauer","look.identity":"Companion","look.identityNote":"Jede Identit\xE4t bringt eigene Augen, Mimik und Stimme mit (faces.json \u201Eidentities\u201C). Der Ausdr\xFCcke-Tab bearbeitet die gew\xE4hlte.","expr.identity":"Werte der Identit\xE4t {name}. Bei DOT sind es die Basiswerte, bei den anderen werden Abweichungen als eigene Werte gespeichert.","set.identity":"Companion"};var Ut=document.querySelector("#case-stage"),ae=document.querySelector("#case-status"),Ze=document.querySelector("#case-states"),de=a=>Ye[a]||a,Ht=new URL(import.meta.url).search,Je=a=>new URL(`./${a}${Ht}`,import.meta.url),$t=0,qt=1,je=3;function Vt(a){let e=[...Ze.querySelectorAll("button[data-state]")],t;function n(s){clearInterval(t),a.x.reset_agent_preview(),a.setAudioLevel(-1),a.setMode(s==="listening"?qt:$t);for(let l of e)l.setAttribute("aria-pressed",String(l.dataset.state===s));switch(s){case"listening":{let l=performance.now(),h=()=>{let d=(performance.now()-l)/1e3;a.setAudioLevel(.18+.62*Math.abs(Math.sin(d*3.2)*Math.cos(d*7.6)))};h(),t=setInterval(h,70);break}case"working":a.x.agent_status(je),t=setInterval(()=>a.x.agent_status(je),3e3);break;case"done":a.agentStatus(2),t=setTimeout(()=>n("idle"),4400);break}}for(let s of e)s.addEventListener("click",()=>n(s.dataset.state));Ze.hidden=!1}async function Wt(){let a=new he;a.t=de,await a.load({wasmUrl:Je("dotface.wasm"),standalone:!0}),a.setRound(!0),a.x.set_battery(75,1);let e=window.CaseSDF.normalize(Me),t=new le({engine:a,scene:{getScene:()=>e,getShapeVersion:()=>1},loadPose:async()=>{let n=await fetch(Je("case-pose.json"));return n.ok?n.json():null},onStatus({key:n}){n==="case3d.contextRestored"&&(ae.hidden=!0),(n==="case3d.contextLost"||n==="case.noWebgl")&&(ae.textContent=de(n),ae.hidden=!1)}});t.canvas.setAttribute("aria-describedby","case-instructions"),await t.mount(Ut,de("case3d.label")),ae.hidden=!0,Vt(a)}Wt().catch(a=>{console.warn("Companion 3D preview unavailable",a),ae.textContent=de("case.noWebgl")});
