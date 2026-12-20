var It=Object.defineProperty;var Ut=(s,e)=>{for(var t in e)It(s,t,{get:e[t],enumerable:!0})};window.HW={DIAMETER:55,DEPTH:15.05,TP_DIAMETER:48.96,AA_DIAMETER:43.76,BACK_PAD_RADIUS:18,BUTTON_RADIAL_TOP:28,CLEARANCE:.3,FRONT_OPENING_RADIUS:24.85,PROFILE:[[23.732,0],[24.295,.135],[24.84,.305],[25.284,.676],[25.679,1.097],[26.044,1.545],[26.33,2.047],[26.599,2.553],[26.845,3.071],[27.066,3.602],[27.202,4.151],[27.331,4.707],[27.452,5.271],[27.492,5.847],[27.504,6.426],[27.5,7.005],[27.445,7.579],[27.354,8.145],[27.242,8.707],[27.08,9.259],[26.867,9.792],[26.625,10.313],[26.367,10.827],[26.058,11.316],[25.708,11.776],[25.315,12.199],[24.864,12.559],[24.415,12.906],[23.964,13.26],[23.482,13.581],[22.996,13.895],[22.505,14.202],[21.974,14.431],[21.435,14.642],[20.879,14.789],[20.306,14.869],[19.733,14.95],[19.157,15.008],[18.579,15.029],[18,15.05]],PORTS:{buttons:[{name:"button_long",angle:40,depth:4.9,tangential:9.081,axial:3.2,radial_top:28},{name:"button_short",angle:-39.99,depth:4.9,tangential:5.539,axial:3.2,radial_top:28}],usb:{name:"usb_c",angle:-90,depth:6.59,tangential:8.94,axial:3.26,radial_top:27.5},usb_plug_overmold:[12.35,6.5],usb_clearance:.5,mics:[{name:"mic_0",angle:117,depth:4.3,tangential:1.2,axial:1.2,radial_top:27.4},{name:"mic_1",angle:-117,depth:4.3,tangential:1.2,axial:1.2,radial_top:27.4}],mic_channel_d:2,speaker:[{name:"spk_0",angle:-9.275254961646882,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_1",angle:-4.637627480823441,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_2",angle:0,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_3",angle:4.637627480823441,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_4",angle:9.275254961646882,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34}],speaker_channel_d:2,speaker_channel_angle:35,lanyard:{name:"lanyard",angle:90,depth:6.45,tangential:6.59,axial:1.8,radial_top:27.5},lanyard_margin:.7,button_cfg:{pocket:.35,membrane:.7,ring:1.4,elevation:.6,nub_gap:.15},opening_chamfer_deg:35,lip_depth:.6,scoops:{blend:3,floor_blend:1.5,features:{button_long:[8.5,5,10],button_short:[6.5,5,10],usb:[10,7,14],lanyard:[5.5,4.5,9],mic_0:[3,3,6],mic_1:[3,3,6],speaker:[6.5,3,7.5]}},round_openings:{usb:[13.35,7.5,1],lanyard:[8,3.2,.8]}}};window.SHADER_VS=`#version 300 es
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
uniform int uBlend, uCore, uDevice, uBare, uGrid, uSel, uPick;   // uBare 1: device only, no case
uniform int uBlendUnused;   // uPick 1: shape under the pixel, 2: case button under uPickPx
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
  if (uBare == 1) { mat = 1; return bareD(p); }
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
// The device profile is a polygon, so its field normal is constant per segment and the
// revolved housing shows rings. On the plain housing the normal is blended between the
// neighbouring segment normals along each segment instead (continuous, no rings). Grooves,
// holes and buttons keep the field normal (they differ from the profile normal).
vec3 bareSmoothN(vec3 p, vec3 n) {
  vec2 q = vec2(length(p.xy), p.z);
  int cnt = uMarchLimits.z, best = 0;
  float bd = 1e9, bt = 0.0;
  for (int i = 0; i < cnt; i++) {
    vec2 a = uPoly[i], e = uPoly[(i + 1) % cnt] - a;
    float t = clamp(dot(q - a, e) / dot(e, e), 0.0, 1.0);
    float d = length(q - a - e * t);
    if (d < bd) { bd = d; best = i; bt = t; }
  }
  if (bd > 0.3 || q.x < 1.0) return n;
  vec2 e0 = uPoly[best] - uPoly[(best + cnt - 1) % cnt];
  vec2 e1 = uPoly[(best + 1) % cnt] - uPoly[best];
  vec2 e2 = uPoly[(best + 2) % cnt] - uPoly[(best + 1) % cnt];
  vec2 n0 = normalize(vec2(e0.y, -e0.x)), n1 = normalize(vec2(e1.y, -e1.x)), n2 = normalize(vec2(e2.y, -e2.x));
  vec2 m = bt < 0.5 ? normalize(mix(n0, n1, bt + 0.5)) : normalize(mix(n1, n2, bt - 0.5));
  vec3 s = normalize(vec3(p.xy / q.x * m.x, m.y));
  if (dot(s, n) < 0.0) s = -s;
  return dot(s, n) > 0.92 ? s : n;
}
// bare device (product photos): bead-blasted aluminium with soft studio reflections, a black
// glass edge, matte grey rubber over the USB port and dark holes
vec3 shadeBare(vec3 p, vec3 n, vec3 rd) {
  if (p.z - ZF > -0.45 && length(p.xy) < 25.0) {
    vec3 h = normalize(keyL() - rd);
    return vec3(0.015) + vec3(0.45) * pow(max(dot(n, h), 0.0), 80.0);
  }
  int part = barePart(p);
  if (part == 3) return vec3(0.03);
  if (part == 0) n = bareSmoothN(p, n);
  vec3 h = normalize(keyL() - rd), r = reflect(rd, n);
  float dif = max(dot(n, keyL()), 0.0), fill = max(dot(n, fillL()), 0.0);
  float env = smoothstep(-0.3, 0.9, dot(r, keyL())) * 0.75 + smoothstep(-0.2, 0.9, dot(r, fillL())) * 0.35;
  float facing = max(dot(n, -rd), 0.0);
  if (part == 2) {
    vec3 rub = vec3(0.60, 0.61, 0.63);
    return rub * (0.50 + 0.30 * dif + 0.12 * fill) + vec3(0.05) * pow(max(dot(n, h), 0.0), 12.0);
  }
  // light silver like the product photos: high ambient, soft key, broad studio reflection
  vec3 al = part == 1 ? vec3(0.86, 0.87, 0.89) : vec3(0.80, 0.81, 0.83);
  vec3 c = al * (0.50 + 0.26 * dif + 0.12 * fill) + vec3(0.96, 0.97, 0.99) * env * 0.26;
  c += vec3(1.0) * pow(max(dot(n, h), 0.0), 28.0) * 0.30;
  c *= mix(0.78, 1.0, smoothstep(0.0, 0.5, facing));    // a little darker towards the silhouette
  return c;
}
vec3 deviceColor(vec3 p, vec3 rd) { vec3 n = normalAt(p); return uBare == 1 ? shadeBare(p, n, rd) : shadeDevice(n, rd); }
float ao(vec3 p, vec3 n);
// printed TPU: soft diffuse, light wrap (TPU scatters a little)
vec3 shadeTpu(vec3 p, vec3 n, vec3 rd, vec3 base, float occ) {
  float dif = max(dot(n, keyL()), 0.0);
  float wrap = max((dot(n, keyL()) + 0.35) / 1.35, 0.0);
  float fill = max(dot(n, fillL()), 0.0);
  float facing = max(dot(n, -rd), 0.0);
  vec3 c = base * (0.28 + 0.42 * dif + 0.18 * wrap + 0.14 * fill) * (0.55 + 0.45 * occ);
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
        int b = !hit ? 0 : uBare == 1 ? bareButtonAt(p) : mat == 0 && uPorts == 1 ? portButtonAt(p) : 0;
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
        outColor = vec4(pow(uBare == 1 ? shadeBare(p, normal, rd) : shadeDevice(normal, rd), vec3(0.95)), 1.0);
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
    int b = !hit ? 0 : uBare == 1 ? bareButtonAt(ro + rd * t) : mat == 0 && uPorts == 1 ? portButtonAt(ro + rd * t) : 0;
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
`;window.CaseSDF=(()=>{"use strict";let s=window.HW,e=s.DEPTH/2,t=s.DIAMETER/2,n=64,a=[[0,e],...s.PROFILE.map(([i,u])=>[i,e-u]),[0,-e]],o={kugel:{code:0,label:"Kugel",size:[["Radius",0,1,60]],def:{size:[10,10,10]}},oval:{code:1,label:"Oval",size:[["Radius X",0,1,60],["Radius Y",1,1,60],["Radius Z",2,1,60]],def:{size:[6,14,6]}},halbkugel:{code:2,label:"Halbkugel",size:[["Radius X",0,1,60],["Radius Y",1,1,60],["Tiefe",2,1,60]],def:{size:[10,10,10],round:1.5},round:!0},dreieck:{code:3,label:"Dreieck",size:[["Breite",0,2,120],["H\xF6he",1,2,120],["Tiefe",2,1,60]],def:{size:[20,16,10],round:2,taper:1,skew:0},round:!0,tri:!0},kapsel:{code:4,label:"Kapsel",size:[["Radius",0,1,40],["L\xE4nge",1,0,120]],def:{size:[5,16,5]}},box:{code:5,label:"Box",size:[["Breite",0,1,120],["H\xF6he",1,1,120],["Tiefe",2,1,120]],def:{size:[16,16,10],round:2},round:!0},scheibe:{code:6,label:"Scheibe",size:[["Radius",0,1,60],["Dicke",2,.5,60]],def:{size:[10,10,4],round:1},round:!0}},r={K:.7,blend:!0,core:!0,bezel:+(t-s.FRONT_OPENING_RADIUS).toFixed(2),device:!0,grid:!0,shellWall:1.8,shellLip:1,shellRoundFront:3,shellRoundBack:3,shellBlend:1.5,body:"hull",frontLen:99,bodyExtra:0,anchorOffset:10,ports:!0,lanyard:!0,btnHeight:1.5,btnGrooveDepth:2,backHole:!1,backHoleD:20,matColor:"#ece6dc",matClear:0,matGloss:.3},h=[["Natur","#ece6dc",0],["Wei\xDF","#f4f3ef",0],["Schwarz","#2a2b2e",0],["Grau","#9a9ca0",0],["Rot","#d8443a",0],["Orange","#ef8a2c",0],["Gelb","#f3d23a",0],["Gr\xFCn","#4fb569",0],["Blau","#3f7fd4",0],["Rosa","#f2a5c0",0],["Klar","#f2f6f7",.85],["Transp. Gelb","#e7f23a",.7],["Transp. Blau","#5aa0ee",.7],["Transp. Gr\xFCn","#6fe07a",.7],["Transp. Rot","#ee5a5a",.7]];function p(i,u){let d=o[i].def;return Object.assign({name:o[i].label,type:i,mirror:!1,op:"add",anchor:!1,pos:[0,0,0],size:d.size.slice(),rot:[0,0,0],round:d.round||0,taper:d.taper??1,skew:d.skew??0},u)}function g(i){let u={...i.globals||{}};return u.body===void 0&&i.shapes.some(d=>d.type==="halbkugel"&&d.name==="K\xF6rper")&&(u.body="off"),u.body==="behind"&&(u.body="hull",u.frontLen=99),u.body==="front"&&(u.body="hull",u.frontLen=0,u.bodyRound!=null&&(u.shellRoundFront=u.bodyRound)),delete u.bodyRound,{globals:{...r,...u},shapes:i.shapes.filter(d=>o[d.type]).slice(0,n).map(d=>p(d.type,d))}}function m(i,u,d,l){let c=Math.sqrt(Math.max(d*d-l*l,0));if(u>l)return i<=c?u-l:Math.hypot(i-c,u-l);let b=Math.hypot(i,u);return b>d?u*d/b<=l?b-d:Math.hypot(i-c,u-l):Math.max(b-d,u-l)}function y(i,u,d,l){return l<0?m(i,u,d,l):u<=0?Math.max(Math.hypot(i,u)-d,u-l):u<=l?Math.max(i-d,u-l):i<=d?u-l:Math.hypot(i-d,u-l)}function x(i,u,d,l,c,b){return b=Math.min(b,d*.45),y(i,u-l,d-b,c-b-l)-b}function S(i){let u=s.CLEARANCE,d=i.shellWall,l=e+i.shellLip,c=-e-u-d,b=Math.max(...s.PROFILE.map(N=>N[0]))+u+d,_=l-c;if(i.body==="off")return{zf:l,zb:c,rmin:b,depthMin:_,R:b,zc:c,L:_,total:_,anchor:c};let w=Math.max(0,Math.min(i.frontLen,_)),A=l-w,v=i.shellRoundFront,D=a.map(([,N])=>Math.min(u+d,i.shellLip+(e-N))),P=N=>a.every(([W,he],ee)=>x(W,he,N,A,l,v)<=-D[ee]+1e-6),q=10,H=200;for(let N=0;N<50;N++){let W=(q+H)/2;P(W)?H=W:q=W}let V=H+i.bodyExtra;return{zf:l,zb:c,rmin:b,depthMin:_,R:V,zc:A,L:w,rf:v,total:w+V,anchor:w>.5?A:l-i.anchorOffset}}function T(i,u){let d=S(i),l=e-u.depth;if(i.body==="off")return d.rmin;let c=20,b=80;for(let _=0;_<40;_++){let w=(c+b)/2;x(w,l,d.R,d.zc,d.zf,i.shellRoundFront)>0?b=w:c=w}return(c+b)/2}function E(i){let u=s.PORTS.button_cfg;return new Float32Array(s.PORTS.buttons.map(d=>Math.max(T(i,d)-i.btnGrooveDepth,d.radial_top+u.pocket+u.membrane+.3)))}function k(i){return new Float32Array(s.PORTS.buttons.map(u=>T(i,u)))}function R(i,u,d){let l=i*Math.PI/180;return[u*Math.cos(l),u*Math.sin(l),e-d]}function z({opaqueFace:i=!1}={}){let u=s.PORTS,d=u.button_cfg,l=f=>(+f).toFixed(4),c=f=>`float(${l(f)})`,b=(f,M,L,F,$)=>{let I=L/2-.05,Qe=`{ vec3 l = rimLocal(p, ${c(f.angle)}, ${c(f.depth)}, 26.0);
    float d2 = l.z > 0.0 ? sdRRect(l.xy, vec2(${c(M/2)}, ${c(L/2)}), ${c(I)}) : 1e3;
    f = smaxPoly(f, -d2, ${c(F)}); }`;return $?`  if (${$}) ${Qe}`:`  ${Qe}`},_=f=>[f.tangential+2*d.pocket-.4,f.axial+2*d.pocket-.4],w=u.buttons.map((f,M)=>{let[L,F]=_(f);return`  d = min(d, smaxPoly(padFoot(p, ${c(f.angle)}, ${c(f.depth)}, ${c(L)}, ${c(F)}, uBtnG[${M}] - 1.0), hullD(p) - uBtnH, min(uBtnH, 1.0) * 0.8));`}).join(`
`),A=u.buttons.map((f,M)=>{let[L,F]=_(f),$=L+2*d.ring,I=F+2*d.ring;return`  c = min(c, rimPrism(p, ${c(f.angle)}, ${c(f.depth)}, ${c($)}, ${c(I)}, uBtnG[${M}], 90.0, ${c(I/2-.05)}));`}).join(`
`),[v,D]=u.usb_plug_overmold,P=u.usb_clearance,q=u.lanyard_margin,H=u.speaker_channel_angle*Math.PI/180,V=[`  c = min(c, rimPrism(p, ${c(u.usb.angle)}, ${c(u.usb.depth)}, ${c(v+2*P)}, ${c(D+2*P)}, 26.0, 60.0, ${c((D+2*P)/2-.2)}));`,`  if (uLanyard == 1) c = min(c, rimPrism(p, ${c(u.lanyard.angle)}, ${c(u.lanyard.depth)}, ${c(u.lanyard.tangential+2*q)}, ${c(u.lanyard.axial+2*q)}, 26.0, 60.0, ${c((u.lanyard.axial+2*q)/2-.1)}));`,...u.mics.map(f=>{let M=f.angle*Math.PI/180,L=[Math.cos(M),Math.sin(M),0];return`  c = min(c, channel(p, vec3(${R(f.angle,26.6,f.depth).map(c)}), vec3(${L.map(c)}), 30.0, ${c(u.mic_channel_d/2)}));`}),...u.speaker.map(f=>{let M=f.angle*Math.PI/180,L=[Math.cos(H)*Math.cos(M),Math.cos(H)*Math.sin(M),Math.sin(H)];return`  c = min(c, channel(p, vec3(${R(f.angle,27,f.depth).map(c)}), vec3(${L.map(c)}), 45.0, ${c(u.speaker_channel_d/2)}));`}),(()=>{let f=u.speaker,M=Math.abs(f[4].angle-f[0].angle)*Math.PI/180*27.2;return`  c = min(c, rimPrism(p, ${c(f[2].angle)}, ${c(f[2].depth)}, ${c(M+2)}, 2.6, 26.4, ${c(27.5+s.CLEARANCE+.25)}, 1.2));`})(),...u.buttons.map(f=>`  c = min(c, rimPrism(p, ${c(f.angle)}, ${c(f.depth)}, ${c(f.tangential+2*d.pocket)}, ${c(f.axial+2*d.pocket)}, 26.0, ${c(f.radial_top+d.pocket)}, 1.2));`)].join(`
`),N=u.buttons.map((f,M)=>{let[L,F]=_(f),$=L+2*d.ring,I=F+2*d.ring;return`  c = min(c, rimPrism(p, ${c(f.angle)}, ${c(f.depth)}, ${c($)}, ${c(I)}, 26.0, uBtnG[${M}] - MEMBRANE, 1.6));`}).join(`
`),W=u.buttons.map((f,M)=>{let[L,F]=_(f),$=L+2*d.ring,I=F+2*d.ring;return[`  c = min(c, max(rimPrism(p, ${c(f.angle)}, ${c(f.depth)}, ${c($)}, ${c(I)}, uBtnG[${M}], 90.0, ${c(I/2-.05)}),`,`                -rimPrism(p, ${c(f.angle)}, ${c(f.depth)}, ${c(L)}, ${c(F)}, 26.0, 91.0, ${c(F/2-.05)})));`].join(`
`)}).join(`
`),he=u.buttons.map((f,M)=>{let[L,F]=_(f),$=L+2*d.ring+3,I=F+2*d.ring+4;return`  { vec3 l = rimLocal(p, ${c(f.angle)}, ${c(f.depth)}, 0.0);
    if (abs(l.x) < ${c($/2)} && abs(l.y) < ${c(I/2)} && l.z > uBtnG[${M}] - 1.5) return ${M+1}; }`}).join(`
`),ee=u.buttons.map((f,M)=>`  d = min(d, rimPrism(p, ${c(f.angle)}, ${c(f.depth)}, ${c(Math.max(2.4,.6*f.tangential))}, 2.0, ${c(f.radial_top+d.nub_gap)}, uBtnG[${M}] - MEMBRANE + 0.05, 0.8));`).join(`
`),Ct=[...u.mics,...u.speaker].map(f=>`  { vec3 l = rimLocal(p, ${c(f.angle)}, ${c(f.depth)}, 0.0); hm = min(hm, max(length(l.xy) - 0.55, 25.0 - l.z)); }`).join(`
`),Je=u.lanyard,Ft=`  { vec3 l = rimLocal(p, ${c(Je.angle)}, ${c(Je.depth)}, 0.0); hm = min(hm, max(sdRRect(l.xy, vec2(1.7, 0.6), 0.55), 25.0 - l.z)); }`,je=`vec3 l = rimLocal(p, ${c(u.usb.angle)}, ${c(u.usb.depth)}, 0.0); float fl = l.z > 20.0 ? sdRRect(l.xy, vec2(${c(u.usb_plug_overmold[0]/2+.4)}, 2.9), 2.7) : 1e3;`,Bt=u.buttons.map(f=>`  { vec3 l = rimLocal(p, ${c(f.angle)}, ${c(f.depth)}, 0.0);
    // pill with a rounded top edge (0.6 mm), from inside the housing up to radial_top
    vec2 e = vec2(sdRRect(l.xy, vec2(${c(f.tangential/2-.6)}, ${c(f.axial/2-.6)}), ${c(f.axial/2-.65)}), l.z - ${c(f.radial_top-.6)});
    float k = max(min(max(e.x, e.y), 0.0) + length(max(e, 0.0)) - 0.6, 26.0 - l.z);
    bt = min(bt, k); }`).join(`
`),Nt=u.buttons.map((f,M)=>`  { vec3 l = rimLocal(p, ${c(f.angle)}, ${c(f.depth)}, 0.0);
    if (abs(l.x) < ${c(f.tangential/2+2.5)} && abs(l.y) < ${c(f.axial/2+2.5)} && l.z > 26.0) return ${M+1}; }`).join(`
`),Ot=`float bareHoles(vec3 p) {
  float hm = 1e5;
${Ct}
${Ft}
  return hm;
}
float bareButtons(vec3 p) {
  float bt = 1e5;
${Bt}
  return bt;
}
float bareD(vec3 p) {
  float d0 = devD(p);
  if (d0 > 1.5) return d0;
  float d = d0;
  // seam to the back cover: a thin groove that follows the surface
  d = max(d, -max(abs(p.z - ZF + BARE_SEAM) - 0.09, -d0 - 0.2));
  { ${je} d = max(d, -max(abs(fl) - 0.11, -d0 - 0.22)); }
  d = max(d, -bareHoles(p));
  return min(d, bareButtons(p));
}
// surface part of the bare device for shading: 0 housing, 1 button, 2 USB cover, 3 hole
int barePart(vec3 p) {
  if (bareButtons(p) < 0.04) return 1;
  if (bareHoles(p) < 0.03) return 3;
  { ${je} if (fl < -0.1) return 2; }
  return 0;
}
int bareButtonAt(vec3 p) {
${Nt}
  return 0;
}
`,Gt=`const float BARE_SEAM = 11.9;
const float LIP_DEPTH = ${c(u.lip_depth)};
const float MEMBRANE = ${c(d.membrane)};
const float CHAMFER = ${c(Math.tan(u.opening_chamfer_deg*Math.PI/180))};
`,Ht=`float portRound(vec3 p, float f) {
${b(u.usb,...u.round_openings.usb)}
${b(u.lanyard,...u.round_openings.lanyard,"uLanyard == 1")}
  return f;
}
float portPads(vec3 p) {
  float d = 1e5;
${w}
  return d;
}
float portClear(vec3 p) {
  float c = 1e5;
${A}
  return c;
}
float portExact(vec3 p) {
  float c = 1e5;
${V}
  return c;
}
float portNubs(vec3 p) {
  float d = 1e5;
${ee}
  return d;
}
float portShafts(vec3 p) {
  float c = 1e5;
${N}
  return c;
}
float portGrooves(vec3 p) {
  float c = 1e5;
${W}
  return c;
}
int portButtonAt(vec3 p) {
${he}
  return 0;
}
${Ot}`;return window.SHADER_FS.replace("// @DEFINES@",i?"#define CASE_FACE_OPAQUE":"").replace("// @CONSTS@",Gt).replace(/\/\/ @PORTS@.*\n/,Ht)}function K(i){let[u,d,l]=i.map(P=>P*Math.PI/180),c=Math.cos(u),b=Math.sin(u),_=Math.cos(d),w=Math.sin(d),A=Math.cos(l),v=Math.sin(l),D=[[A*_,A*w*b-v*c,A*w*c+v*b],[v*_,v*w*b+A*c,v*w*c-A*b],[-w,_*b,_*c]];return[0,1,2].map(P=>[D[0][P],D[1][P],D[2][P]])}let Q=(i,u)=>Math.hypot(i[0]-u[0],i[1]-u[1]);function Re(i){let u=i.size[0],d=i.size[1],l=[[i.skew*u/2,2*d/3],[-u/2,-d/3],[u/2,-d/3]],c=[Q(l[1],l[2]),Q(l[2],l[0]),Q(l[0],l[1])],b=c[0]+c[1]+c[2],_=[0,1].map(P=>(c[0]*l[0][P]+c[1]*l[1][P]+c[2]*l[2][P])/b),w=b/2,A=Math.sqrt(Math.max(w*(w-c[0])*(w-c[1])*(w-c[2]),1e-9))/w,v=Math.min(i.round,A*.9),D=1-v/A;return{v:l.map(P=>[_[0]+(P[0]-_[0])*D,_[1]+(P[1]-_[1])*D]),r:v,ymin:-d/3,ymax:2*d/3}}function Me(i){let u=S(i.globals);return i.shapes.map(d=>d.anchor?{...d,pos:[d.pos[0],d.pos[1],u.anchor+d.pos[2]]}:d)}function De(i,u){u.fill(0);let d=Me(i);return d.forEach((l,c)=>{let b=c*32,_=o[l.type],w=l.type==="kugel"?[l.size[0],l.size[0],l.size[0]]:l.type==="scheibe"?[l.size[0],l.size[0],l.size[2]]:l.size,A=l.round;if(u.set([...l.pos,_.code,...w,0,l.taper,l.mirror?1:0,l.op==="cut"?1:0,0],b),K(l.rot).forEach((v,D)=>u.set([...v,0],b+12+D*4)),_.tri){let v=Re(l);A=v.r,u.set([...v.v[0],...v.v[1],...v.v[2],v.ymin,v.ymax],b+24)}u[b+7]=A}),d.length}let ie=["uMarchLimits","uLightingLimits","uData","uN","uK","uBlend","uCore","uDevice","uBare","uGrid","uSel","uPick","uWin","uShell","uShellK","uBodyMode","uOuter","uClear","uPoly","uPorts","uLanyard","uBtnG","uBtnH","uBack","uBackR","uColor","uTransp","uGloss","uEmbed","uAA","uFaceOn","uBG","uKey","uFill","uGroundOn","uGround","uShadow","uPersp","uEye","uTan","uPickPx","uTarget","uDir","uRight","uUp","uHalf","uRes"];function be(i,u,d,l=!0){let c=i.createShader(u);if(i.shaderSource(c,d),i.compileShader(c),l&&!i.getShaderParameter(c,i.COMPILE_STATUS))throw new Error(i.getShaderInfoLog(c));return c}function oe(i,u,d,l=!0){let c=i.createProgram();for(let[b,_]of[[i.VERTEX_SHADER,u],[i.FRAGMENT_SHADER,d]]){let w=be(i,b,_,l);i.attachShader(c,w),i.deleteShader(w)}if(i.bindAttribLocation(c,0,"aPos"),i.linkProgram(c),l&&!i.getProgramParameter(c,i.LINK_STATUS))throw new Error(i.getProgramInfoLog(c));return c}function Ze(i){let u=i.createVertexArray();i.bindVertexArray(u);let d=i.createBuffer();return i.bindBuffer(i.ARRAY_BUFFER,d),i.bufferData(i.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),i.STATIC_DRAW),i.enableVertexAttribArray(0),i.vertexAttribPointer(0,2,i.FLOAT,!1,0,0),i.bindVertexArray(null),u}let Lt=i=>{let u=/^#?([0-9a-f]{6})$/i.exec(i||"")?i.replace("#",""):"ece6dc";return[0,2,4].map(d=>parseInt(u.slice(d,d+2),16)/255)},Pe=i=>{let u=Math.hypot(...i)||1;return i.map(d=>d/u)};async function zt(i,u){let d=z(u),l=i.getExtension("KHR_parallel_shader_compile");if(!l)return Le(i,oe(i,window.SHADER_VS,d));let c=oe(i,window.SHADER_VS,d,!1);for(;!i.getProgramParameter(c,l.COMPLETION_STATUS_KHR);){if(i.isContextLost())throw new Error("WebGL context lost during shader compilation");await new Promise(b=>setTimeout(b,50))}if(!i.getProgramParameter(c,i.LINK_STATUS))throw new Error(i.getProgramInfoLog(c));return Le(i,c)}function Le(i,u=oe(i,window.SHADER_VS,z())){i.useProgram(u);let d=Ze(i),l={};for(let w of ie)l[w]=i.getUniformLocation(u,w);i.uniform3i(l.uMarchLimits,4,300,s.PROFILE.length+2),i.uniform4i(l.uLightingLimits,5,72,80,120),i.uniform2fv(l.uPoly,new Float32Array([[-30,e],...s.PROFILE.map(([w,A])=>[w,e-A]),[-30,-e]].flat())),i.uniform1i(l.uData,0);let c=i.createTexture();i.bindTexture(i.TEXTURE_2D,c),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.NEAREST);let b=new Float32Array(8*4*n),_=0;return{U:l,prog:u,upload(w){_=De(w,b),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,c),i.texImage2D(i.TEXTURE_2D,0,i.RGBA32F,8,n,0,i.RGBA,i.FLOAT,b)},setScene(w,A={}){let v=w.globals,D=S(v);i.useProgram(u),i.activeTexture(i.TEXTURE0),i.bindTexture(i.TEXTURE_2D,c),i.uniform1i(l.uN,_),i.uniform1f(l.uK,v.K),i.uniform1i(l.uBlend,v.blend?1:0),i.uniform1i(l.uCore,v.core?1:0),i.uniform1i(l.uDevice,v.device?1:0),i.uniform1i(l.uBare,v.bare?1:0),i.uniform1i(l.uGrid,0),i.uniform1i(l.uSel,-1),i.uniform1i(l.uPick,0),i.uniform1i(l.uEmbed,0),i.uniform1i(l.uFaceOn,0),i.uniform1i(l.uGroundOn,0),i.uniform1i(l.uPersp,0),i.uniform1f(l.uAA,s.AA_DIAMETER/2),i.uniform1f(l.uWin,t-v.bezel),i.uniform4f(l.uShell,v.shellWall,v.shellLip,v.shellRoundFront,v.shellRoundBack),i.uniform1f(l.uShellK,v.shellBlend),i.uniform1i(l.uBodyMode,v.body==="off"?0:1),i.uniform4f(l.uOuter,D.R,D.zc,D.zf,v.shellRoundFront),i.uniform1f(l.uClear,s.CLEARANCE),i.uniform1i(l.uPorts,v.ports?1:0),i.uniform1i(l.uLanyard,v.lanyard?1:0),i.uniform1fv(l.uBtnG,E(v)),i.uniform1f(l.uBtnH,v.btnHeight),i.uniform3f(l.uColor,...Lt(v.matColor)),i.uniform1f(l.uTransp,v.matClear),i.uniform1f(l.uGloss,v.matGloss),i.uniform3fv(l.uBG,A.bg||[.98,.972,.957]),i.uniform1i(l.uBack,v.backHole?1:0),i.uniform1f(l.uBackR,v.backHoleD/2)},setOrtho({target:w,dir:A,right:v,up:D,half:P,width:q,height:H}){i.uniform1i(l.uPersp,0),i.uniform3fv(l.uTarget,w),i.uniform3fv(l.uDir,A),i.uniform3fv(l.uRight,v),i.uniform3fv(l.uUp,D),i.uniform1f(l.uHalf,P),i.uniform2f(l.uRes,q,H);let V=(N,W,he)=>Pe([0,1,2].map(ee=>N*A[ee]+W*D[ee]+he*v[ee]));i.uniform3fv(l.uKey,V(-.7,.65,-.45)),i.uniform3fv(l.uFill,V(-.5,-.2,.8))},setPersp({eye:w,dir:A,right:v,up:D,tan:P,width:q,height:H,key:V,fill:N}){i.uniform1i(l.uPersp,1),i.uniform3fv(l.uEye,w),i.uniform3fv(l.uTarget,w),i.uniform3fv(l.uDir,A),i.uniform3fv(l.uRight,v),i.uniform3fv(l.uUp,D),i.uniform1f(l.uTan,P),i.uniform1f(l.uHalf,1),i.uniform2f(l.uRes,q,H),i.uniform3fv(l.uKey,Pe(V)),i.uniform3fv(l.uFill,Pe(N))},draw(){i.useProgram(u),i.bindVertexArray(d),i.drawArrays(i.TRIANGLES,0,3),i.bindVertexArray(null)}}}return{HW:s,ZF:e,R_DEV:t,MAX:n,TYPES:o,GLOBAL_DEFAULTS:r,FILAMENTS:h,shape:p,normalize:g,outer2:x,bodyGeo:S,baseR:T,btnGroove:E,btnBase:k,rimPointJS:R,fragmentSource:z,createRenderer:Le,createRendererAsync:zt,program:oe,screenVAO:Ze,compile:be}})();var et={version:1,globals:{K:.5,blend:!0,core:!0,bezel:3,device:!0,grid:!0,shellWall:2,shellLip:2,shellRoundFront:4,shellRoundBack:0,shellBlend:8,body:"hull",frontLen:8,bodyExtra:0,anchorOffset:10,ports:!0,lanyard:!0,btnHeight:3,btnGrooveDepth:2,backHole:!1,backHoleD:20,matColor:"#e7f23a",matClear:0,matGloss:.3,scoops:!0},shapes:[{name:"Ohr",type:"oval",mirror:!0,op:"add",anchor:!1,pos:[-12,16,-8],size:[12,32,12],rot:[-12,0,32],round:4,taper:.4,skew:-.25},{name:"Arm",type:"oval",mirror:!0,op:"add",anchor:!1,pos:[-20,2,-8],size:[12,24,12],rot:[0,0,-60],round:0,taper:1,skew:0},{name:"Fu\xDF",type:"halbkugel",mirror:!0,op:"add",anchor:!1,pos:[-18,-32,-16],size:[14,14,12],rot:[110,0,0],round:0,taper:1,skew:0}]};var Ge={};Ut(Ge,{STORE:()=>ne,TEMPLATES:()=>Ne,applyTemplate:()=>sn,canRedo:()=>Qt,canUndo:()=>jt,change:()=>at,commit:()=>Oe,deleteDesign:()=>un,designId:()=>ut,edit:()=>it,exportScene:()=>rt,getActiveDesign:()=>lt,getDesigns:()=>on,getScene:()=>Kt,getShapeVersion:()=>Zt,getVersion:()=>Yt,initScene:()=>Xt,isDirty:()=>rn,makeDefaultDesign:()=>hn,openDesign:()=>cn,redo:()=>tn,refreshDesigns:()=>we,replace:()=>nn,saveDesign:()=>ln,subscribe:()=>Jt,undo:()=>en});var U=window.CaseSDF,ne="companion-form-editor-v1",$t=200,Fe=new Set,B=null,O="",Y=[],ce=[],nt=0,st=0,Vt=["matColor","matClear","matGloss"],Z=()=>JSON.stringify({globals:B.globals,shapes:B.shapes}),Wt=s=>{let e={...s.globals};return Vt.forEach(t=>delete e[t]),JSON.stringify({g:e,shapes:s.shapes})},tt="";function j(){nt++;let s=Wt(B);s!==tt&&(tt=s,st++),Fe.forEach(e=>e())}var ze=()=>[U.shape("dreieck",{name:"Ohr",mirror:!0,anchor:!0,pos:[-12,28,0],size:[32,24,16],rot:[0,0,20],skew:-.25,taper:.2,round:4}),U.shape("oval",{name:"Arm",mirror:!0,anchor:!0,pos:[-30,0,0],size:[8,16,8],rot:[0,0,-24]}),U.shape("halbkugel",{name:"Fu\xDF",mirror:!0,anchor:!0,pos:[-20,-38,0],size:[12,12,12],rot:[90,0,0],round:2})],Ce={shellRoundFront:0,shellRoundBack:0,shellBlend:10},Ne={A:()=>({globals:{...Ce,body:"hull",frontLen:99},shapes:ze()}),H:()=>({globals:{...Ce,body:"hull",frontLen:9,shellRoundFront:4},shapes:ze()}),B:()=>({globals:{...Ce,body:"hull",frontLen:0,shellRoundFront:8,anchorOffset:10},shapes:ze()}),N:()=>({globals:{body:"hull",frontLen:0,shellRoundFront:3,shellBlend:1.5},shapes:[]})};async function Xt(){if(B)return B;try{let s=JSON.parse(localStorage.getItem(ne));s&&Array.isArray(s.shapes)&&(B=U.normalize(s))}catch{}if(!B){let s=await fetch("/case/scene-default.json").catch(()=>null),e=s?.ok?await s.json():null;B=e?U.normalize(e):(()=>{let t=Ne.A();return{globals:{...U.GLOBAL_DEFAULTS,...t.globals},shapes:t.shapes}})(),localStorage.setItem(ne,Z())}return O=Z(),window.addEventListener("storage",s=>{if(!(s.key!==ne||!s.newValue||s.newValue===O))try{B=U.normalize(JSON.parse(s.newValue)),O=Z(),j()}catch{}}),j(),B}var Kt=()=>B,Yt=()=>nt,Zt=()=>st;function Jt(s){return Fe.add(s),()=>Fe.delete(s)}function at(s){s(B),j()}function Oe(){let s=Z();s!==O&&(Y.push(O),Y.length>$t&&Y.shift(),ce=[],O=s,localStorage.setItem(ne,s),j())}function it(s){at(s),Oe()}function ot(s){B=U.normalize(JSON.parse(s)),O=s,localStorage.setItem(ne,s),j()}var jt=()=>Y.length>0,Qt=()=>ce.length>0;function en(){Y.length&&(ce.push(O),ot(Y.pop()))}function tn(){ce.length&&(Y.push(O),ot(ce.pop()))}function nn(s){B=U.normalize(s),Oe(),j()}function sn(s){let e=Ne[s]();it(t=>{t.shapes=e.shapes,t.globals={...t.globals,...e.globals}})}var rt=()=>({version:1,...JSON.parse(Z())}),Be="companion-case-design",re=[],te=localStorage.getItem(Be)||null,J=null,de=(s,e)=>fetch(s,e).then(async t=>{let n=await t.json().catch(()=>({}));if(!t.ok||n.ok===!1)throw new Error(n.error||`HTTP ${t.status}`);return n}),ct=(s,e,t)=>de(s,{method:e,headers:{"Content-Type":"application/json"},body:JSON.stringify(t)}),an=s=>JSON.stringify({globals:s.globals,shapes:s.shapes}),on=()=>re,lt=()=>re.find(s=>s.id===te)??null,rn=()=>!!J&&J!==Z(),ut=s=>s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/ß/g,"ss").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40)||"form";function ye(s){te=s,s?localStorage.setItem(Be,s):localStorage.removeItem(Be)}async function we(){if(re=await de("/api/case-designs").catch(()=>re),te&&!re.some(s=>s.id===te)&&(ye(null),J=null),te&&J===null){let s=await de(`/api/case-designs/${te}`).catch(()=>null);s&&(J=an(U.normalize(s)))}return j(),re}async function cn(s){let e=await de(`/api/case-designs/${s}`);B=U.normalize(e),O=Z(),J=O,Y=[],ce=[],localStorage.setItem(ne,O),ye(s),j()}async function ln(s){let e=lt(),t=(s??e?.name??"").trim();if(!t)throw new Error("name missing");let n=s?ut(t):e.id;return await ct(`/api/case-designs/${n}`,"PUT",{name:t,scene:rt()}),J=Z(),ye(n),await we(),n}async function un(s){await de(`/api/case-designs/${s}`,{method:"DELETE"}),s===te&&(ye(null),J=null),await we()}async function hn(s){let e=await ct(`/api/case-designs/${s}`,"POST",{});return await we(),e}function ht(s){return new ImageData(new Uint8ClampedArray(s.memory.buffer,s.framebuffer(),480*480*4),480,480)}function dt(s,e,t){return s.render()?(e.putImageData(t,0,0),!0):!1}function mt(s,e,t){let n=(a,o)=>Math.min(o-1,Math.max(0,Math.round(a*o)));return{x:n(.5+s/(2*t),480),y:n(.5-e/(2*t),480),inside:Math.hypot(s,e)<=t}}var le=window.CaseSDF,Se=window.HW,me=le.ZF,xe=Se.AA_DIAMETER/2,dn=450,mn=160,se=Math.tan(24/2*Math.PI/180),pt=[-.45,.65,.7],ft=[.8,-.2,.5],gt=[90,600],pn=8e6,vt=[.5,.71,1,1.41,2],fn=24,gn=14,vn={front:[0,.12,1],side:[1,.1,.02],back:[0,.18,-1],iso:[.75,.35,.9]},bn=`#version 300 es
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
`,bt=(s,e)=>[s[0]-e[0],s[1]-e[1],s[2]-e[2]],He=(s,e,t=1)=>[s[0]+e[0]*t,s[1]+e[1]*t,s[2]+e[2]*t],pe=(s,e)=>s[0]*e[0]+s[1]*e[1]+s[2]*e[2],yt=(s,e)=>[s[1]*e[2]-s[2]*e[1],s[2]*e[0]-s[0]*e[2],s[0]*e[1]-s[1]*e[0]],ke=s=>{let e=Math.hypot(...s)||1;return s.map(t=>t/e)},X=(s,e)=>s?[0,1,2].map(t=>s[0][t]*e[0]+s[1][t]*e[1]+s[2][t]*e[2]):e.slice();function yn(s){let e=s.globals;if(e.bare)return[0,0,0];let t=le.bodyGeo(e),n=e.body==="off"?t.zb:t.zc-t.R,a=[-t.R,-t.R,n],o=[t.R,t.R,t.zf],r=h=>{for(let p=0;p<3;p++)a[p]=Math.min(a[p],h[p]),o[p]=Math.max(o[p],h[p])};for(let h of s.shapes){if(h.op==="cut")continue;let p=[h.pos[0],h.pos[1],h.anchor?t.anchor+h.pos[2]:h.pos[2]],g=h.type==="kugel"?[h.size[0],h.size[0],h.size[0]]:h.size,[m,y,x]=h.rot.map(Q=>Q*Math.PI/180),S=Math.cos(m),T=Math.sin(m),E=Math.cos(y),k=Math.sin(y),R=Math.cos(x),z=Math.sin(x),K=[[R*E,R*k*T-z*S,R*k*S+z*T],[z*E,z*k*T+R*S,z*k*S-R*T],[-k,E*T,E*S]];for(let Q of[-1,1])for(let Re of[-1,1])for(let Me of[-1,1]){let De=[Q*g[0],Re*g[1],Me*g[2]],ie=K.map((be,oe)=>p[oe]+pe(be,De));r(ie),h.mirror&&r([-ie[0],ie[1],ie[2]])}}return[0,1,2].map(h=>(a[h]+o[h])/2)}var wn=(s,e)=>s?s.map(t=>pe(t,e)):e.slice();function xn(s){let e=s.map(r=>r[2]),t=-Math.atan2(e[0],e[2]),n=Math.cos(t),a=Math.sin(t);return[[n,0,a],[0,1,0],[-a,0,n]].map(r=>[0,1,2].map(h=>r[0]*s[0][h]+r[1]*s[1][h]+r[2]*s[2][h]))}var _e=class{constructor({engine:e,onStatus:t,scene:n=Ge,loadPose:a,validateScene:o,allowZoom:r=!0,showGround:h=!0}){this.engine=e,this.onStatus=t,this.scene=n,this.loadPose=a,this.validateScene=o,this.allowZoom=r,this.showGround=h,this.canvas=document.createElement("canvas"),this.canvas.setAttribute("role","img"),this.canvas.tabIndex=0,this.pose={R:null,Rq:null,groundY:-40},this.posedOn=!0,this.cam={yaw:0,pitch:.12,dist:300,target:[0,0,0]},this.dirty=!0,this.moving=!1,this.running=!1,this.checking=!1,this.checkAgain=!1,this.lastKey="",this.bg=[.06,.07,.09]}status(e,t){this.onStatus?.({key:e,vars:t})}async mount(e,t){this.container=e,this.canvas.setAttribute("aria-label",t),e.append(this.canvas),this.ro||(this.canvas.addEventListener("webglcontextlost",a=>{a.preventDefault(),cancelAnimationFrame(this.raf),this.status("case3d.contextLost")}),this.canvas.addEventListener("webglcontextrestored",async()=>{this.gl=null;try{await this.initGL(),this.uploaded=-1,this.dirty=!0,this.running&&this.loop(),this.status("case3d.contextRestored")}catch{this.status("case.noWebgl")}}),this.ro=new ResizeObserver(()=>this.resize()));let n=this.mountId=Symbol();!this.gl&&(this.pendingGL??=this.initGL().finally(()=>{this.pendingGL=null}),await this.pendingGL,this.mountId!==n)||(this.ro.observe(e),this.unsub=this.scene.subscribe?.(()=>{this.dirty=!0,this.useSceneMaterial().catch(()=>this.status("case.noWebgl")),this.validateScene&&this.scene.getShapeVersion()!==this.checkedShape&&(clearTimeout(this.checkT),this.checkT=setTimeout(()=>this.check(),1500))}),this.running=!0,this.uploaded=-1,this.started||(this.started=!0,this.bindInput(),this.loadPose?.().then(a=>{a&&this.setPose(a)}).catch(()=>{}),this.setCam("front")),this.resize(),this.loop(),this.check())}unmount(){this.mountId=null,this.running=!1,cancelAnimationFrame(this.raf),this.unsub?.(),this.ro?.disconnect(),this.canvas.remove()}setBackground(e){this.bg=e,this.dirty=!0}async check(e=!1){if(!this.validateScene||!this.scene.getScene())return;let t=this.scene.getShapeVersion();if(!(!e&&t===this.checkedShape)){if(this.checking){this.checkAgain=!0;return}this.checking=!0,this.checkedShape=t,this.status("case3d.checking");try{let n=await this.validateScene();this.setPose(n.qa),this.onStatus?.({summary:n.summary})}catch(n){this.status("case3d.checkFailed",{error:n.message})}finally{this.checking=!1,this.checkAgain&&(this.checkAgain=!1,this.check())}}}setPose(e){let t=e?.stability,n=t?._R?xn(t._R):null;this.pose={R:t?.stands?n:null,Rq:n,groundY:t?._ground_y??-40},this.aimTarget(),this.dirty=!0}posed(){return this.posedOn&&this.pose.R?this.pose.R:null}setPosed(e){this.posedOn=e,this.aimTarget(),this.dirty=!0}aimTarget(){let e=this.scene.getScene();this.cam.target=wn(this.posed(),e?yn(e):[0,0,0])}setCam(e){let t=ke(vn[e]);Object.assign(this.cam,{yaw:Math.atan2(t[0],t[2]),pitch:Math.asin(t[1]),dist:300}),this.aimTarget(),this.dirty=!0}async initGL(){let e=this.canvas.getContext("webgl2",{antialias:!0,alpha:!0,premultipliedAlpha:!0});if(!e)throw new Error("WebGL 2 unavailable");this.renderers=new Map;let t=this.opaqueScene();this.R=await this.rendererFor(e,t),this.gl=e;let n=le.program(e,window.SHADER_VS,bn),a={};for(let r of["uCol","uAux","uFace","uRes","uEye","uDir","uRight","uUp","uTan","uAA","uZF","uBright"])a[r]=e.getUniformLocation(n,r);e.useProgram(n),e.uniform1i(a.uCol,1),e.uniform1i(a.uAux,2),e.uniform1i(a.uFace,3),this.comp={prog:n,U:a,vao:le.screenVAO(e)},this.faceTex=e.createTexture(),e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,this.faceTex),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let o=e.getExtension("EXT_texture_filter_anisotropic");o&&e.texParameterf(e.TEXTURE_2D,o.TEXTURE_MAX_ANISOTROPY_EXT,e.getParameter(o.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),this.cache=null,this.pickFbo=null,this.pickTex=null}opaqueScene(){return(this.scene.getScene()?.globals.matClear??0)<=.001}rendererFor(e,t){return this.renderers.has(t)||this.renderers.set(t,le.createRendererAsync(e,{opaqueFace:t})),this.renderers.get(t)}async useSceneMaterial(){let e=this.gl,t=this.renderers,n=this.opaqueScene();if(!e||e.isContextLost())return;let a=await this.rendererFor(e,n);t!==this.renderers||n!==this.opaqueScene()||this.R===a||(this.R=a,this.uploaded=-1,this.dirty=!0)}cacheTarget(e,t){let n=this.gl;if(this.cache&&this.cache.w===e&&this.cache.h===t)return this.cache;this.cache&&(n.deleteFramebuffer(this.cache.fbo),this.cache.tex.forEach(r=>n.deleteTexture(r)));let a=n.createFramebuffer();n.bindFramebuffer(n.FRAMEBUFFER,a);let o=[0,1].map(r=>{let h=n.createTexture();return n.activeTexture(n.TEXTURE1+r),n.bindTexture(n.TEXTURE_2D,h),n.texImage2D(n.TEXTURE_2D,0,n.RGBA8,e,t,0,n.RGBA,n.UNSIGNED_BYTE,null),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR_MIPMAP_LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+r,n.TEXTURE_2D,h,0),h});return n.drawBuffers([n.COLOR_ATTACHMENT0,n.COLOR_ATTACHMENT1]),n.bindFramebuffer(n.FRAMEBUFFER,null),this.cache={fbo:a,tex:o,w:e,h:t},this.cache}resize(){let e=Math.min(devicePixelRatio||1,2),t=Math.round(this.container.clientWidth*e),n=Math.round(this.container.clientHeight*e);!t||!n||this.canvas.width===t&&this.canvas.height===n||(this.canvas.width=t,this.canvas.height=n,this.dirty=!0)}camera(){let e=this.cam,t=this.posed(),n=[Math.cos(e.pitch)*Math.sin(e.yaw),Math.sin(e.pitch),Math.cos(e.pitch)*Math.cos(e.yaw)],a=this.allowZoom?1:Math.max(1,this.canvas.height/Math.max(1,this.canvas.width)),o=He(e.target,n,e.dist*a),r=ke(bt(e.target,o)),h=ke(yt(r,[0,1,0])),p=yt(h,r);return{R:t,eye:X(t,o),dir:X(t,r),right:X(t,h),up:X(t,p)}}renderCase(){let e=this.gl,t=this.R,n=t.U,a=this.camera(),o=this.scene.getScene();this.uploaded!==this.scene.getShapeVersion()&&(t.upload(o),this.uploaded=this.scene.getShapeVersion());let r=this.canvas.width*this.canvas.height,h=Math.max(1,Math.min(2,Math.sqrt(pn/Math.max(1,r)))),p=this.moving?Math.min(vt[this.moveStep??2],h):h,g=this.cacheTarget(Math.max(1,Math.round(this.canvas.width*p)),Math.max(1,Math.round(this.canvas.height*p)));e.bindFramebuffer(e.FRAMEBUFFER,g.fbo),e.viewport(0,0,g.w,g.h),t.setScene(o,{bg:this.bg}),t.setPersp({...a,tan:se,width:g.w,height:g.h,key:X(a.R,pt),fill:X(a.R,ft)}),e.uniform1i(n.uDevice,1),e.uniform1i(n.uFaceOn,1),a.R&&this.showGround&&(e.uniform1i(n.uGroundOn,1),e.uniform4f(n.uGround,...X(a.R,[0,1,0]),-this.pose.groundY),e.uniform1f(n.uShadow,.45)),t.draw(),e.bindFramebuffer(e.FRAMEBUFFER,null);for(let m=0;m<2;m++)e.activeTexture(e.TEXTURE1+m),e.bindTexture(e.TEXTURE_2D,g.tex[m]),e.generateMipmap(e.TEXTURE_2D)}composite(){let e=this.gl,{prog:t,U:n,vao:a}=this.comp,o=this.camera();e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,this.faceTex),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,this.engine.canvas),e.generateMipmap(e.TEXTURE_2D),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,this.cache.tex[0]),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,this.cache.tex[1]),e.viewport(0,0,this.canvas.width,this.canvas.height),e.useProgram(t),e.uniform2f(n.uRes,this.canvas.width,this.canvas.height),e.uniform3fv(n.uEye,o.eye),e.uniform3fv(n.uDir,o.dir),e.uniform3fv(n.uRight,o.right),e.uniform3fv(n.uUp,o.up),e.uniform1f(n.uTan,se),e.uniform1f(n.uAA,xe),e.uniform1f(n.uZF,me),e.uniform1f(n.uBright,this.engine.x.output_brightness()/100),e.bindVertexArray(a),e.drawArrays(e.TRIANGLES,0,3),e.bindVertexArray(null)}moved(){this.moving=!0,this.dirty=!0,clearTimeout(this.idleT),this.idleT=setTimeout(()=>{this.moving=!1,this.dirty=!0},160)}adaptMove(e){let t=this.lastFrame?e-this.lastFrame:0;if(this.lastFrame=e,!this.moving||!t||t>250){this.frameSum=0,this.frameCount=0;return}if(this.frameSum=(this.frameSum||0)+t,++this.frameCount<8)return;let n=this.frameSum/this.frameCount;this.frameSum=0,this.frameCount=0;let a=this.moveStep??2;n>fn&&a>0?this.moveStep=a-1:n<gn&&a<vt.length-1&&(this.moveStep=a+1)}loop(){this.running&&(this.raf=requestAnimationFrame(e=>this.loop(e)),this.adaptMove(performance.now()),!(!this.gl||this.gl.isContextLost()||!this.scene.getScene()||!this.engine.x)&&(this.resize(),(this.dirty||!this.cache)&&(this.dirty=!1,this.renderCase()),this.composite()))}rayAt(e){let t=this.canvas.getBoundingClientRect(),n=this.camera(),a=(e.clientX-t.left-t.width/2)/(t.height/2),o=-(e.clientY-t.top-t.height/2)/(t.height/2);return{eye:n.eye,rd:ke(He(He(n.dir,n.right,a*se),n.up,o*se))}}displayPx(e){let{eye:t,rd:n}=this.rayAt(e);if(t[2]<=me||n[2]>-.001)return null;let a=(me-t[2])/n[2],o=t[0]+n[0]*a,r=t[1]+n[1]*a;return mt(o,r,xe)}screenPoint(e){let t=this.camera(),n=this.canvas.getBoundingClientRect(),a=bt(e,t.eye),o=pe(a,t.dir);if(o<=.001)return null;let r=pe(a,t.right)/(o*se),h=pe(a,t.up)/(o*se);return{x:n.left+n.width/2+r*n.height/2,y:n.top+n.height/2-h*n.height/2}}buttonPoint(e){let t=this.scene.getScene(),n=Se.PORTS.buttons.findIndex(p=>(p.angle>0?"right":"left")===e);if(!t||n<0)return null;let a=Se.PORTS.buttons[n],o=t.globals,r=o.bare?a.radial_top:le.btnBase(o)[n]+(o.btnHeight??0),h=a.angle*Math.PI/180;return this.screenPoint([r*Math.cos(h),r*Math.sin(h),me-a.depth])}displayScreenPoint(e,t){return this.screenPoint([e*xe,t*xe,me])}caseButton(e){let t=this.gl;if(!t||!this.scene.getScene()?.globals.ports)return null;let n=this.canvas.getBoundingClientRect(),a=(e.clientX-n.left)*this.canvas.width/n.width,o=this.canvas.height-(e.clientY-n.top)*this.canvas.height/n.height;this.pickFbo||(this.pickFbo=t.createFramebuffer(),this.pickTex=t.createTexture(),t.activeTexture(t.TEXTURE4),t.bindTexture(t.TEXTURE_2D,this.pickTex),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,1,1,0,t.RGBA,t.UNSIGNED_BYTE,null),t.bindFramebuffer(t.FRAMEBUFFER,this.pickFbo),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,this.pickTex,0));let r=this.R,h=r.U,p=this.camera(),g=this.scene.getScene();this.uploaded!==this.scene.getShapeVersion()&&(r.upload(g),this.uploaded=this.scene.getShapeVersion()),t.bindFramebuffer(t.FRAMEBUFFER,this.pickFbo),t.viewport(0,0,1,1),r.setScene(g,{bg:this.bg}),r.setPersp({...p,tan:se,width:this.canvas.width,height:this.canvas.height,key:X(p.R,pt),fill:X(p.R,ft)}),t.uniform1i(h.uDevice,1),t.uniform1i(h.uPick,2),t.uniform2f(h.uPickPx,a,o),r.draw();let m=new Uint8Array(4);t.readPixels(0,0,1,1,t.RGBA,t.UNSIGNED_BYTE,m),t.bindFramebuffer(t.FRAMEBUFFER,null);let y=Se.PORTS.buttons[m[0]-1];return y?y.angle>0?"right":"left":null}zoom(e){this.cam.dist=Math.max(gt[0],Math.min(gt[1],this.cam.dist*e)),this.moved()}bindInput(){let e=this.canvas,t=this.engine,n=null,a=null,o=null,r=null,h=new Map,p=()=>{clearTimeout(a),clearInterval(o),a=o=null};e.addEventListener("contextmenu",m=>m.preventDefault()),e.addEventListener("pointerdown",m=>{if(m.button!==0||!this.allowZoom&&h.size>0)return;try{e.setPointerCapture(m.pointerId)}catch{}if(h.set(m.pointerId,[m.clientX,m.clientY]),h.size>1){n="pinch";return}let y=this.displayPx(m);if(y?.inside){n="touch",t.audio(),t.x.touch(0,y.x,y.y);return}let x=this.caseButton(m);if(x){n="key",t.pressButton(x),a=setTimeout(()=>{o=setInterval(()=>t.holdButton(x),mn)},dn),this.status(x==="right"?"case3d.keyRight":"case3d.keyLeft");return}n="orbit",r=[m.clientX,m.clientY]}),e.addEventListener("pointermove",m=>{let y=h.get(m.pointerId);if(!(h.size&&!y)){if(y&&h.set(m.pointerId,[m.clientX,m.clientY]),n==="touch"){let x=this.displayPx(m);x&&t.x.touch(1,x.x,x.y)}else if(n==="orbit"&&r)this.cam.yaw-=(m.clientX-r[0])*.01,this.cam.pitch=Math.max(-1.45,Math.min(1.45,this.cam.pitch+(m.clientY-r[1])*.01)),r=[m.clientX,m.clientY],this.moved();else if(n==="pinch"&&y&&h.size===2){let[x,S]=[...h.values()],T=[...h.entries()].find(([R])=>R!==m.pointerId)[1],E=Math.hypot(y[0]-T[0],y[1]-T[1]),k=Math.hypot(x[0]-S[0],x[1]-S[1]);E>0&&k>0&&this.zoom(E/k)}else if(!n){clearTimeout(this.hoverT);let x={clientX:m.clientX,clientY:m.clientY};this.hoverT=setTimeout(()=>{e.style.cursor=this.displayPx(x)?.inside||this.caseButton(x)?"pointer":"grab"},60)}}});let g=m=>{if(h.delete(m.pointerId)){if(n==="touch"){let y=this.displayPx(m)??{x:480/2,y:480/2};t.x.touch(2,y.x,y.y)}p(),(n!=="pinch"||h.size===0)&&(n=null,r=null)}};e.addEventListener("pointerup",g),e.addEventListener("pointercancel",g),this.allowZoom&&e.addEventListener("wheel",m=>{m.preventDefault(),this.zoom(Math.exp(m.deltaY*.0012))},{passive:!1}),e.addEventListener("keydown",m=>{let y={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[m.key],x={1:"front",2:"side",3:"back",4:"iso"};y?(m.preventDefault(),m.stopPropagation(),this.cam.yaw+=y[0],this.cam.pitch=Math.max(-1.45,Math.min(1.45,this.cam.pitch+y[1])),this.moved()):this.allowZoom&&["+","=","-"].includes(m.key)?this.zoom(m.key==="-"?1.1:.9):x[m.key]&&(m.stopPropagation(),this.setCam(x[m.key]))})}};var C={TAP:1,DOUBLE:2,SLEEP:3,WAKE:4,MENU_OPEN:5,MENU_CLOSE:6,MENU_PAGE:7,MENU_TICK:8,SETTINGS:9,AGENT_REQUEST:10,AGENT_DECISION:11,SHAKE:12,NOTE:13,SONG_END:14,MOOD:15,AGENT_DONE:16,EMOTION:17},kn=["none","chirp","trill","warm","question","surprise","sad","grumble","fanfare","wobble","sigh","shy"],Sn={sing:0,volume_up:1,volume_down:2,mute:3,unmute:4,mute_toggle:5,brighter:6,darker:7},wt={left:0,middle:1,right:2},xt=[["kiro","$ npm install --save-exact vite",!1],["codex","EDIT src/app.ts",!1],["kiro","$ pytest -q tests/test_face.py",!1],["codex","mcp__github__create_pull_request",!1]],kt=[["kiro","$ git push origin main",!0],["codex","$ rm -rf build dist",!0],["kiro","$ sudo chown -R me /usr/local",!0]];var _n=["hue","sat","lum"];var St=/^[a-z][a-z0-9_]{0,31}$/,Ie="aic-device-nvs",Ue=6e3,Tn=[{cmd:"unmute",re:/\b(unmute|ton (wieder )?an|sound on|stumm aus)\b/i},{cmd:"mute",re:/\b(mute|stumm|ton aus|sound off|ruhe|be quiet|silence)\b/i},{cmd:"brighter",re:/\b(heller|brighter|mehr licht|more light|helligkeit (hoch|rauf|mehr)|bright(ness)? up|turn up the (brightness|light))\b/i},{cmd:"darker",re:/\b(dunkler|darker|dimmer|dim|weniger licht|less light|helligkeit (runter|weniger)|bright(ness)? down|turn down the (brightness|light))\b/i},{cmd:"volume_up",re:/\b(lauter|louder|volume up|lautstärke (hoch|rauf|mehr)|turn (it )?up)\b/i},{cmd:"volume_down",re:/\b(leiser|quieter|softer|volume down|lautstärke (runter|weniger)|turn (it )?down)\b/i},{cmd:"sing",re:/\b(sing|singen|lied|song)\b/i}],Te=(s,e=4)=>Math.round(s*10**e)/10**e,qe=s=>"#"+(s>>>0).toString(16).padStart(6,"0").slice(-6),G=s=>[...Array(s).keys()],En=new TextDecoder;function $e(s){let e=parseInt(s.slice(1),16),t=(e>>16&255)/255,n=(e>>8&255)/255,a=(e&255)/255,o=Math.max(t,n,a),r=Math.min(t,n,a),h=o-r,p=(o+r)/2,g=0,m=0;return h>1e-6&&(m=p>.5?h/(2-o-r):h/(o+r),g=o===t?(n-a)/h+(n<a?6:0):o===n?(a-t)/h+2:(t-n)/h+4,g*=60),[g,m*100,p*100]}var Ee=class{constructor(){this.x=null,this.canvas=document.createElement("canvas"),this.canvas.width=480,this.canvas.height=480,this.canvas.className="face-screen",this.ctx=this.canvas.getContext("2d"),this.listeners=new Map,this.t=e=>e,this.baseline="",this.baseValues=null,this.motion={tx:0,ty:0,spin:0,rock:0,shake:0},this.ac=null,this.noteCursor=0,this.reqId=1,this.sampleIdx=0,this.riskyIdx=0,this.agentLines=[],this.forwardToDevice=!1,this.voiceName=localStorage.getItem("aic.voiceName")||"Dot",this.voiceLang="de-DE",this.voiceOn=!1,this.wakeUntil=0,this.listenedFromVoice=!1,this.recognizer=null,this.Recognition=window.SpeechRecognition||window.webkitSpeechRecognition,this.sym=null,this.stats={fps:0,grid:0,expr:"",mode:0}}on(e,t){return this.listeners.has(e)||this.listeners.set(e,new Set),this.listeners.get(e).add(t),()=>this.listeners.get(e).delete(t)}emit(e,t){this.listeners.get(e)?.forEach(n=>n(t))}status(e){this.lastStatus=e,this.emit("status",e)}audio(){this.ac??=new AudioContext}async load({wasmUrl:e="/dotface.wasm",standalone:t=!1}={}){let n=await fetch(e);if(!n.ok)throw new Error(`${await n.text()}
${this.t("engine.loadHint")}`);({instance:{exports:this.x}}=await WebAssembly.instantiateStreaming(n,{}));let a=this.x;if(a.init(Math.random()*2**32>>>0),this.raw={},!t)try{this.raw=await(await fetch("/api/faces")).json()}catch{}this.img=ht(a),this.baseline=JSON.stringify(this.exportJson()),this.baseValues=JSON.parse(this.baseline),this.restoreNvs(),this.bindTouch(),this.applyBrightness(),this.last=performance.now(),this.frames=0,this.statsAt=this.last,requestAnimationFrame(o=>this.frame(o)),t||(this.connectEvents(),window.companion={engine:a,parseVoice:(o,r)=>this.parseVoice(o,r),requestAgent:(...o)=>this.requestAgent(...o),runCommand:o=>this.runCommand(o),pressButton:o=>this.pressButton(o)}),this.emit("ready")}cstr(e){let t=new Uint8Array(this.x.memory.buffer,e),n=0;for(;t[n];)n++;return En.decode(t.subarray(0,n))}params(){let e=this.x;return G(e.param_count()).map(t=>({i:t,name:this.cstr(e.param_name(t)),label:this.cstr(e.param_label(t)),min:e.param_min(t),max:e.param_max(t)}))}settings(){let e=this.x;return G(e.set_count()).map(t=>({i:t,name:this.cstr(e.set_name(t)),label:this.cstr(e.set_label(t)),min:e.set_min(t),max:e.set_max(t)}))}exprs(){return G(this.x.expr_count()).map(e=>this.cstr(this.x.expr_name(e)))}syms(){return G(this.x.sym_count()).map(e=>this.cstr(this.x.sym_name(e)))}emotions(){return G(this.x.emotion_count()).map(e=>this.cstr(this.x.emotion_name(e)))}causes(){return G(this.x.cause_count()).map(e=>this.cstr(this.x.cause_name(e)))}showEmotion(e){this.audio(),this.x.show_emotion(e,0)}cause(e){this.audio(),this.x.cause(e)}presets(){return G(this.x.preset_count()).map(e=>[this.cstr(this.x.preset_name(e)),qe(this.x.preset_color(e))])}settingIndex(e){return this.settings().find(t=>t.name===e)?.i??-1}getSetting(e){return this.x.set_get(this.settingIndex(e))}color(){return qe(this.x.get_color())}identities(){return G(this.x.identity_count()).map(e=>({i:e,name:this.cstr(this.x.identity_name(e)),organic:!!this.x.identity_organic(e)}))}identity(){return Math.round(this.getSetting("identity"))}exportJson(){let e=this.x,t={color:qe(e.get_color())};for(let p of this.settings())t[p.name]=Te(e.set_get(p.i));let n={},a=this.params(),o=this.exprs();o.forEach((p,g)=>{n[p]=Object.fromEntries(a.map(m=>[m.name,Te(e.id_expr_get(0,g,m.i))]))});let r={};Object.entries(this.raw?.identities??{}).forEach(([p,g],m)=>{let{expressions:y,...x}=g,S={};m>0&&o.forEach((T,E)=>{for(let k of a){let R=n[T][k.name];g.scale?.[k.name]!==void 0&&(R*=g.scale[k.name]),g.face?.[k.name]!==void 0&&(R=g.face[k.name]),R=Math.min(k.max,Math.max(k.min,R));let z=Te(e.id_expr_get(m,E,k.i));Math.abs(z-Te(R))>1e-4&&((S[T]??={})[k.name]=z)}}),r[p]={...x,expressions:S}});let h={};return this.syms().forEach((p,g)=>{h[p]=G(e.sym_h(g)).map(m=>G(e.sym_w(g)).map(y=>e.sym_get(g,y,m)?"#":".").join(""))}),{...this.raw,settings:t,expressions:n,symbols:h,identities:r}}saveNvs(){clearTimeout(this.nvsT),this.nvsT=setTimeout(()=>{let e=this.x,t={};for(let n of this.settings())t[n.name]=e.set_get(n.i);try{localStorage.setItem(Ie,JSON.stringify({color:e.get_color(),settings:t}))}catch{}},250)}restoreNvs(){let e=null;try{e=JSON.parse(localStorage.getItem(Ie))}catch{}if(!e?.settings)return;let t=this.x;Number.isFinite(e.color)&&t.set_color(e.color>>>0);for(let n of this.settings()){let a=e.settings[n.name];Number.isFinite(a)&&t.set_set(n.i,Math.min(n.max,Math.max(n.min,a)))}this.applyBrightness()}clearNvs(){clearTimeout(this.nvsT),localStorage.removeItem(Ie)}setRound(e){this.x?.set_round(e?1:0)}isDirty(){return!!this.x&&JSON.stringify(this.exportJson())!==this.baseline}hasUnkeptEdits(){if(!this.x)return!1;let{expressions:e,symbols:t,identities:n}=this.exportJson(),a=JSON.parse(this.baseline);return JSON.stringify({expressions:e,symbols:t,identities:n})!==JSON.stringify({expressions:a.expressions,symbols:a.symbols,identities:a.identities})}updateDirty(){let e=this.isDirty();return this.emit("dirty",e),e}async save(e=this.exportJson(),t=this.t("save.saved")){try{let a=await(await fetch("/api/faces",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)})).json();if(!a.ok)throw new Error(a.error);this.raw=e,this.baseline=JSON.stringify(this.exportJson()),this.clearNvs(),this.updateDirty(),this.emit("banner",{title:this.t("save.regenerating",{message:t}),text:a.warnings?.join(`
`)??""})}catch(n){this.emit("banner",{title:this.t("save.failed"),text:n.message,error:!0}),this.updateDirty()}}volume(){return this.x.output_volume()/100}voice(){let e=this.x;return{wave:["sine","triangle","square"][e.voice_wave()]??"sine",pitch:e.voice_pitch(),tempo:e.voice_tempo()}}sweep(e,t,n,a=0){let o=this.ac;if(!o)return;let r=this.voice(),h=o.currentTime+a*r.tempo/1e3,p=n*r.tempo/1e3,g=o.createOscillator(),m=o.createGain();g.type=r.wave,g.frequency.setValueAtTime(e*r.pitch,h),g.frequency.exponentialRampToValueAtTime(t*r.pitch,h+p);let y=this.volume()*.25*(r.wave==="square"?.4:1);m.gain.setValueAtTime(0,h),m.gain.linearRampToValueAtTime(y,h+.005),m.gain.setValueAtTime(y,h+p-.008),m.gain.linearRampToValueAtTime(0,h+p),g.connect(m).connect(o.destination),g.start(h),g.stop(h+p+.02)}sound(e){let t=(...r)=>this.sweep(...r),n=()=>{t(1300,1500,60),t(1700,1900,60,90)},a=()=>t(1800,1800,18);({[C.TAP]:()=>t(900,1600,70),[C.DOUBLE]:n,[C.SLEEP]:()=>t(1100,450,260),[C.WAKE]:()=>t(500,1300,200),[C.MENU_OPEN]:()=>t(1e3,1e3,45),[C.MENU_CLOSE]:n,[C.MENU_PAGE]:a,[C.MENU_TICK]:a,[C.AGENT_REQUEST]:()=>{t(880,880,90),t(1320,1320,120,150)},[C.AGENT_DONE]:()=>{t(1568,1568,120),t(1047,1047,240,165)},yes:()=>{t(1e3,1500,60),t(1500,2e3,80,80)},no:()=>t(700,450,160),chirp:()=>t(900,1600,70),trill:()=>{t(1400,1900,50),t(1900,1500,50,65)},warm:()=>{t(660,740,140),t(880,990,180,180)},question:()=>{t(800,800,90),t(900,1350,140,120)},surprise:()=>t(500,1300,200),sad:()=>{t(620,440,190),t(500,300,260,230)},grumble:()=>{t(420,260,110),t(470,230,190,160)},fanfare:()=>{t(1568,1568,120),t(1047,1047,240,165)},wobble:()=>{t(1200,700,160),t(900,400,200,180)},sigh:()=>t(700,420,380),shy:()=>{t(1500,1200,50),t(1300,900,70,65)}})[e]?.()}singNote(e,t){let n=this.ac;if(!n)return;let a=Math.max(n.currentTime+.01,this.noteCursor);if(this.noteCursor=a+t/1e3,!e)return;let o=Math.max(.03,(t-20)/1e3),r=n.createOscillator(),h=n.createGain(),p=n.createOscillator(),g=n.createGain(),m=this.voice();e*=m.pitch,r.type=m.wave==="sine"?"triangle":m.wave,r.frequency.setValueAtTime(e*.944,a),r.frequency.linearRampToValueAtTime(e,a+.035),p.frequency.value=6,g.gain.setValueAtTime(0,a),g.gain.setValueAtTime(e*.012,a+.035),p.connect(g).connect(r.frequency);let y=this.volume()*.28*(m.wave==="square"?.4:1);h.gain.setValueAtTime(0,a),h.gain.linearRampToValueAtTime(y,a+.012),h.gain.setValueAtTime(y,a+Math.max(.013,o-.04)),h.gain.linearRampToValueAtTime(0,a+o),r.connect(h).connect(n.destination);for(let x of[r,p])x.start(a),x.stop(a+o+.02)}applyBrightness(){this.canvas.style.filter=`brightness(${this.x.output_brightness()/100})`}feedImu(){let e=this.motion,t=9.81,n=e.tx*t,a=e.ty*t,o=Math.sqrt(Math.max(0,t*t-n*n-a*a)),r=0;e.spin>0&&(r=110,e.spin--),e.rock>0&&(r=(Math.floor(e.rock/8)%2?1:-1)*260,e.rock--),e.shake>0&&(n+=(e.shake%2?1:-1)*22,e.shake--),this.x.imu(n,a,o,0,r,0)}setPaused(e){this.paused=!!e}frame(e){if(this.paused){this.last=e,requestAnimationFrame(a=>this.frame(a));return}let t=this.x,n=Math.min(100,Math.max(1,Math.round(e-this.last)));this.last=e,this.feedImu(),t.update(n),dt(t,this.ctx,this.img);for(let a=t.poll_event();a;a=t.poll_event()){if(this.sound(a),a===C.SETTINGS&&(this.applyBrightness(),this.saveNvs(),t.event_value()&9&&(this.emit("settings"),this.updateDirty())),a===C.NOTE&&this.singNote(t.event_value(),t.event_id()),a===C.SONG_END&&(this.noteCursor=0,this.status("")),a===C.EMOTION){let o=kn[t.event_id()];o&&o!=="none"&&this.sound(o),this.emit("emotion",t.event_value())}if(a===C.AGENT_DECISION){let o=t.event_value()===1;this.sound(o?"yes":"no"),this.logAgent(this.t(o?"agent.allowedOnDevice":"agent.deniedOnDevice",{id:t.event_id()})),this.emit("agentDecision",o)}}this.frames++,e-this.statsAt>500&&(this.stats={fps:Math.round(this.frames*1e3/(e-this.statsAt)),grid:t.grid_w(),expr:this.exprs()[t.get_expression()],mode:t.get_mode()},this.frames=0,this.statsAt=e,this.emit("stats",this.stats)),requestAnimationFrame(a=>this.frame(a))}pointerPos(e){let t=this.canvas.getBoundingClientRect();return[Math.round(Math.min(479,Math.max(0,(e.clientX-t.left)*480/t.width))),Math.round(Math.min(479,Math.max(0,(e.clientY-t.top)*480/t.height)))]}bindTouch(){let e=this.canvas;e.addEventListener("pointerdown",t=>{this.audio(),e.setPointerCapture(t.pointerId),this.x.touch(0,...this.pointerPos(t))}),e.addEventListener("pointermove",t=>{t.buttons&&this.x.touch(1,...this.pointerPos(t))});for(let t of["pointerup","pointercancel"])e.addEventListener(t,n=>this.x.touch(2,...this.pointerPos(n)))}setMode(e){this.x.set_mode(e)}poke(){this.audio(),this.x.poke(),this.sound(C.TAP)}toggleMenu(){this.audio(),this.x.menu_is_open()?this.x.menu_close():this.x.menu_open(0)}pressButton(e){this.audio(),this.x.button(wt[e])}holdButton(e){this.audio(),this.x.button_hold(wt[e])}controls(){let e=this.x,t=(a,o)=>this.cstr(a(o)),n=G(e.input_count()).map(a=>t(e.input_name,a));return G(e.context_count()).map(a=>({ctx:t(e.context_name,a),cells:n.map((o,r)=>({input:o,action:t(e.action_name,e.control_action(a,r))}))}))}shake(){this.audio(),this.motion.shake=6}spin(){this.audio(),this.motion.spin=15,this.status(this.t("events.spinStatus"))}rock(){this.audio(),this.motion.rock=170,this.status(this.t("events.rockStatus"))}tilt(e,t){this.motion.tx=e,this.motion.ty=t}setAudioLevel(e){this.x.set_audio_level(e<0?-1:e)}sing(){this.audio();let e=!!this.x.sing();return this.status(e?this.t("events.singing"):this.t("events.singBlocked")),e}agentStatus(e){e===2&&this.audio(),this.x.agent_status(e),this.status(this.t(e===1?"agent.working":"agent.done")),this.logAgent(this.t(e===1?"agent.logWorking":"agent.logDone"))}runCommand(e){this.audio();let t=e==="sing"?this.sing():!!this.x.command(Sn[e]);return this.forwardToDevice&&fetch("/api/device-command",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({command:e})}).then(n=>n.json()).then(n=>{n.ok||this.status(this.t("device.error",{error:n.error??this.t("device.unreachable")}))}).catch(()=>this.status(this.t("device.noBridge"))),t}logAgent(e){this.agentLines.unshift(`${new Date().toLocaleTimeString()}  ${e}`),this.agentLines.length=Math.min(this.agentLines.length,8),this.emit("agentLog",[...this.agentLines])}writeCString(e,t,n){let a=new TextEncoder().encode(n).slice(0,t-1),o=new Uint8Array(this.x.memory.buffer,e,t);o.set(a),o[a.length]=0}requestAgent(e,t,n){this.audio();let a=this.x;this.writeCString(a.agent_buffer(),16,e),this.writeCString(a.text_buffer(),a.text_buffer_len(),t);let o=this.reqId++,r=a.agent_request(o,n?1:0),h=this.t(["agent.result.full","agent.result.auto","agent.result.denied","agent.result.waiting"][r]);this.logAgent(`#${o} ${e}: ${t} \u2192 ${h}`),this.status(`${e}: ${t} \u2192 ${h}${r===3?` \xB7 ${this.t("agent.swipeHint")}`:""}`),r===1&&this.sound("yes")}sampleRequest(){this.requestAgent(...xt[this.sampleIdx++%xt.length])}riskyRequest(){this.requestAgent(...kt[this.riskyIdx++%kt.length])}queueRequests(){for(let e=0;e<3;e++)this.sampleRequest();this.status(this.t("events.queueStatus"))}setVoiceName(e){this.voiceName=e.trim()||"Dot",localStorage.setItem("aic.voiceName",this.voiceName),this.wakeUntil=0}setVoiceLang(e){this.voiceLang=e,this.voiceOn&&(this.setVoice(!1),this.setVoice(!0))}parseVoice(e,t){let n=this.voiceName.split(/\s+/).map(p=>p.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("\\s+"),a=new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:hi|hey|hallo)[\\s,]+${n}(?![\\p{L}\\p{N}])`,"iu").exec(e),o=t<this.wakeUntil;if(!a&&!o)return[!1,null];let r=a?e.slice(a.index+a[0].length):e,h=Tn.find(p=>p.re.test(r));return[!!a,h?h.cmd:null]}setVoice(e){let t=this.x;if(this.voiceOn=e,this.emit("voice",e),!e){this.wakeUntil=0,this.recognizer?.stop(),this.listenedFromVoice&&(t.set_mode(0),this.listenedFromVoice=!1),this.status(this.t("voice.off"));return}this.audio();let n=this.recognizer=new this.Recognition;n.lang=this.voiceLang,n.continuous=!0,n.interimResults=!1,n.onresult=a=>{let o=a.results[a.results.length-1][0].transcript.trim(),r=performance.now(),[h,p]=this.parseVoice(o,r);if(!h&&!p&&r>=this.wakeUntil){this.status(this.t("voice.ignored",{said:o,name:this.voiceName}));return}if(p){this.wakeUntil=0,this.listenedFromVoice&&(t.set_mode(0),this.listenedFromVoice=!1);let g=this.runCommand(p);this.status(this.t(g?"voice.command":"voice.commandBlocked",{said:o,cmd:p}))}else h?(this.wakeUntil=r+Ue,t.get_mode()===0&&(t.set_mode(1),this.listenedFromVoice=!0),this.status(this.t("voice.listening",{name:this.voiceName,seconds:Ue/1e3})),setTimeout(()=>{performance.now()>=this.wakeUntil&&this.listenedFromVoice&&(t.set_mode(0),this.listenedFromVoice=!1)},Ue+50)):this.status(this.t("voice.noCommand",{said:o}))},n.onerror=a=>{this.status(this.t("voice.error",{error:a.error})),(a.error==="not-allowed"||a.error==="service-not-allowed")&&this.setVoice(!1)},n.onend=()=>{this.voiceOn&&n.start()},n.start(),this.status(this.t("voice.hint",{name:this.voiceName}))}showExpression(e){this.x.get_mode()!==0&&this.x.set_mode(0),this.x.set_expression(e,0),this.x.activity()}setExpressionParam(e,t,n){this.x.expr_set(e,t,n),this.x.get_expression()!==e&&this.showExpression(e),this.x.activity(),this.updateDirty()}newExpression(e,t){let n=this.exprs();if(!St.test(t)||n.includes(t))return!1;let a=this.exportJson();return a.expressions[t]={...a.expressions[n[e]]},this.save(a,this.t("expr.created",{name:t})),!0}setSetting(e,t){let n=this.x;_n.includes(e)&&n.set_set(this.settingIndex("custom_color"),1),n.set_set(this.settingIndex(e),t),e==="brightness"&&this.applyBrightness(),this.saveNvs(),this.emit("settings"),this.updateDirty()}setPresetColor(e){this.x.set_set(this.settingIndex("custom_color"),0),this.x.set_color(parseInt(e.slice(1),16)),this.saveNvs(),this.emit("settings"),this.updateDirty()}setCustomColor(e){let[t,n,a]=$e(e);this.x.set_set(this.settingIndex("hue"),t),this.x.set_set(this.settingIndex("sat"),n),this.x.set_set(this.settingIndex("lum"),a),this.x.set_set(this.settingIndex("custom_color"),1),this.saveNvs(),this.emit("settings"),this.updateDirty()}loadSymbol(e){let t=this.x,n=t.sym_max(),a={s:e,w:t.sym_w(e),h:t.sym_h(e),bits:new Uint8Array(n*n),max:n};for(let o=0;o<a.h;o++)for(let r=0;r<a.w;r++)a.bits[o*n+r]=t.sym_get(e,r,o);return a}commitSymbol(e){let t=this.x,n=t.sym_max(),a=new Uint8Array(t.memory.buffer,t.sym_buffer(),n*n);for(let o=0;o<e.h;o++)for(let r=0;r<e.w;r++)a[o*e.w+r]=e.bits[o*n+r];t.sym_commit(e.s,e.w,e.h),this.updateDirty()}showSymbol(e){this.x.spawn_symbol(e)}newSymbol(e){let t=this.syms();if(!St.test(e)||t.includes(e))return!1;let n=this.exportJson();return n.symbols[e]=Array(8).fill("........"),this.save(n,this.t("sym.created",{name:e})),!0}connectEvents(){let e=new EventSource("/events");e.onmessage=t=>{let n=JSON.parse(t.data);n.type==="reload"?(this.updateDirty(),this.hasUnkeptEdits()?this.emit("banner",{title:this.t("reload.rebuilt"),action:{label:this.t("reload.reloadLose"),run:()=>location.reload()}}):location.reload()):n.type==="status"&&!n.ok&&this.emit("banner",{title:this.t("reload.buildError"),text:n.output,error:!0}),this.emit("server",n)}}};var _t={"app.name":"AI Companion Creator","app.short":"Creator","nav.label":"Creator view","nav.face":"Face","nav.case":"Case","header.language":"Language","header.languageSystem":"System ({lang})","header.dark":"Dark mode","header.toLight":"Switch to light mode","header.toDark":"Switch to dark mode","header.reduced":"Reduced motion","header.reducedSystem":"Reduced motion is enabled by your system","header.reducedOn":"Disable reduced motion","header.reducedOff":"Enable reduced motion","header.panel":"Inspector","header.panelShow":"Show inspector","header.panelHide":"Hide inspector","header.panelClose":"Close inspector","common.close":"Close","common.cancel":"Cancel","common.create":"Create","common.name":"Name","common.loading":"Loading\u2026","engine.loading":"Loading the face engine\u2026","engine.loadFailed":"The face engine could not be loaded","engine.loadHint":"Hint: npm run setup, then npm run preview","save.unsaved":"Unsaved","save.discard":"Discard","save.discardConfirm":"Discard all unsaved changes?","save.save":"Save to firmware","save.saved":"Saved","save.regenerating":"{message}. Regenerating firmware sources\u2026","save.failed":"Saving failed","reload.rebuilt":"The engine was rebuilt","reload.reloadLose":"Reload (unsaved changes are lost)","reload.buildError":"Build error","face.stage":"Device preview","face.screen":"Companion display. Tap, double tap, long press or swipe.","face.view":"View","face.viewDevice":"Device 2.16","face.viewCase":"In the case (3D)","face.viewCaseHint":"Face in the printed TPU case (1.75C, round display), rotatable. Shape from the Case view.","face.keys":"Hardware buttons (keys 1 / 2 / 3)","face.keyLeft":"Left button: quieter, on a request No","face.keyMiddle":"Middle button: mute on or off","face.keyRight":"Right button: louder, on a request Yes","face.modes":"Mode","face.mode.0":"Idle","face.mode.1":"Listening","face.mode.2":"Speaking","face.mode.3":"Sleeping","face.poke":"Poke","face.menu":"Menu","face.audio":"Audio level","face.audioAuto":"auto","face.stats":"{fps} fps \xB7 grid {grid}\xD7{grid} \xB7 expression: {expr} \xB7 mode: {mode}","face.gestures":"Controls","events.label":"Simulate events","events.request":"Agent asks","events.risky":"Risky request","events.queue":"3 requests","events.working":"Agent working","events.done":"Agent done","events.sing":"Sing","events.shake":"Shake","events.spin":"Turn","events.spinHint":"Turn the device away to the right (gyro about the vertical axis)","events.rock":"Rock","events.rockHint":"Rock it wildly back and forth","events.voice":"Voice command","events.voiceHint":"Browser speech recognition (in Chrome the audio goes through Google servers).","events.voiceUnsupported":"Speech recognition is not supported by this browser (use Chrome or Edge).","events.voiceName":"Name","events.voiceLang":"Recognition language","events.toDevice":"Send to device","events.toDeviceHint":"Also send commands to the real device through the bridge","events.spinStatus":"Turned away: the eyes still look at you for a moment","events.rockStatus":"Rocking: first sad, then angry","events.queueStatus":"3 requests: the number at the bottom counts down with every decision.","events.singing":"\u266A singing","emo.title":"Emotions","emo.current":"Now: {name}","emo.emotion":"Emotion","emo.show":"Show","emo.cause":"Cause","emo.trigger":"Trigger","emotion.neutral":"Neutral","emotion.content":"Content","emotion.joy":"Joy","emotion.excited":"Excited","emotion.love":"Affection","emotion.proud":"Proud","emotion.curious":"Curious","emotion.thinking":"Thinking","emotion.surprised":"Surprised","emotion.worried":"Worried","emotion.sad":"Sad","emotion.angry":"Angry","emotion.embarrassed":"Embarrassed","emotion.dizzy":"Dizzy","emotion.bored":"Bored","cause.tap":"Tap","cause.double_tap":"Double tap","cause.stroke":"Stroke","cause.shake":"Shake","cause.rock_sad":"Rocking (sad)","cause.rock_angry":"Rocking (angry)","cause.wake":"Wake up","cause.menu_close":"Menu closed","cause.agent_auto":"Agent auto-allowed","cause.agent_allow":"Agent allowed","cause.agent_deny":"Agent denied","cause.agent_working":"Agent working","cause.agent_done":"Agent done","cause.song_end":"Song finished","cause.voice_unclear":"Voice unclear","cause.idle_curious":"Idle: look around","cause.idle_content":"Idle: content","cause.idle_bored":"Idle: bored","events.singBlocked":"Singing is not possible right now (menu or agent request open).","agent.working":"Agent working","agent.done":"Agent done","agent.logWorking":"Status: working","agent.logDone":"Status: done","agent.allowedOnDevice":"#{id} allowed (on the device)","agent.deniedOnDevice":"#{id} denied (on the device)","agent.result.full":"no decision (queue full)","agent.result.auto":"allowed automatically","agent.result.denied":"denied","agent.result.waiting":"waiting for a swipe","agent.swipeHint":"right = allow, left = deny","device.error":"Device: {error} (is the bridge running?)","device.unreachable":"not reachable","device.noBridge":"Device: bridge not reachable (start the bridge)","voice.off":"Voice command off.","voice.ignored":"heard: \u201C{said}\u201D (ignored without \u201CHi {name}\u201D)","voice.command":"heard: \u201C{said}\u201D \u2192 {cmd}","voice.commandBlocked":"heard: \u201C{said}\u201D \u2192 {cmd} (not possible right now)","voice.listening":"\u201CHi {name}\u201D recognised, listening\u2026 ({seconds} s)","voice.noCommand":"heard: \u201C{said}\u201D (no command)","voice.error":"Speech recognition: {error}","voice.hint":"Say \u201CHi {name}, louder / quieter / mute / brighter / darker / sing\u201D (browser speech recognition)","tabs.label":"Face assets","tabs.expr":"Expressions","tabs.look":"Look & settings","tabs.sym":"Symbols","tabs.sim":"Simulation","expr.new":"New expression (copy)","expr.newTitle":"New expression","expr.newHint":"Copy of \u201C{from}\u201D. Name: a\u2013z, 0\u20139, _","expr.created":"Expression \u201C{name}\u201D created","expr.invalid":"Invalid or duplicate name","expr.changed":"changed","look.color":"Colour","look.colorPicker":"Free colour","look.preset":"Colour {name}","look.note":"These values become the firmware defaults. What is changed in the device menu stays stored there and takes precedence.","sym.width":"Width","sym.height":"Height","sym.clear":"Clear","sym.show":"Show on the face","sym.new":"New symbol","sym.newTitle":"New symbol","sym.newHint":"Name: a\u2013z, 0\u20139, _","sym.created":"Symbol \u201C{name}\u201D created","sym.editor":"Pixel editor","sym.dot":"Dot {x}/{y}","sim.motion":"Motion (IMU)","sim.tiltX":"Tilt left/right","sim.tiltY":"Tilt forward/back","sim.level":"Level","sim.spin":"Turn (wakes up)","sim.shake":"Shake","sim.agent":"AI agent","sim.agentName":"Agent","sim.command":"Command","sim.risky":"Risky (always ask)","sim.send":"Send request","sim.note":"On the device: swipe right = allow, swipe left = deny. Mode (ask / automatic) in the menu under AGENT or under Look & settings.","case3d.label":"TPU case in 3D. Drag next to the display to rotate, scroll to zoom. Tap and swipe on the display like on the device. Click the case buttons, hold to repeat.","case3d.views":"3D view","case3d.front":"Front","case3d.side":"Side","case3d.back":"Back","case3d.iso":"Oblique","case3d.posed":"Standing","case3d.recheck":"Check again","case3d.recheckHint":"The generator checks the print geometry and recomputes the standing pose","case3d.checking":"The generator is checking the print geometry\u2026","case3d.checkFailed":"Check not possible: {error}","case3d.checkOk":"Check passed","case3d.checkWarn":"Please check","case3d.contextLost":"Graphics context lost, restoring\u2026","case3d.contextRestored":"Graphics restored.","case3d.keyRight":"Top button: louder \xB7 on a request Yes","case3d.keyLeft":"Bottom button: quieter \xB7 on a request No","case.noWebgl":"WebGL2 is not supported by this browser.","case.stage":"3D view of the shape","case.hint":"Drag a shape to move it \xB7 drag next to it to rotate \xB7 Shift or right drag = pan \xB7 wheel = zoom \xB7 arrows move the selection (Shift = 0.1 mm)","case.views":"View","case.view.front":"Front","case.view.side":"Side","case.view.top":"Top","case.view.iso":"3D","case.undo":"Undo","case.redo":"Redo","case.template":"Template","case.templateChoose":"Choose\u2026","case.template.A":"K standing \xB7 A (full mantle + hemisphere)","case.template.H":"K standing \xB7 \xBD (half mantle in the hemisphere)","case.template.B":"K standing \xB7 B (all in the hemisphere)","case.template.N":"N (body only)","case.exportJson":"Save JSON","case.importJson":"Load JSON","case.importFailed":"The file could not be read: {error}","case.png":"PNG","case.build":"Create print file","case.buildHint":"Create and check the print file (3MF, 0.35 mm) with the generator","case.building":"Generator running (about 15 s)\u2026","case.buildPass":"Check passed","case.buildCheck":"Please check","case.buildSummary":"wall \u2265 {wall} mm \xB7 {size} mm \xB7 ~{mass} g \xB7 {stands}","case.stands":"stands","case.standsNot":"does not stand on its own","case.download3mf":"Download 3MF","case.report":"Check report","case.buildError":"Error: {error}","case.add":"Add shapes","case.scene":"Scene","case.sceneList":"Shapes in the scene","case.rule":"Rule","case.material":"Material (view)","case.shell":"Main shell","case.sketch":"Sketch underlay","case.props":"Properties","case.propsOf":"Properties \xB7 {name}","case.noSelection":"No shape selected.","case.mirrored":"\xD72","case.cut":"Hollow","shape.kugel":"Sphere","shape.oval":"Oval","shape.halbkugel":"Hemisphere","shape.dreieck":"Triangle","shape.kapsel":"Capsule","shape.box":"Box","shape.scheibe":"Disc","dim.radius":"Radius","dim.radiusX":"Radius X","dim.radiusY":"Radius Y","dim.radiusZ":"Radius Z","dim.depth":"Depth","dim.width":"Width","dim.height":"Height","dim.length":"Length","dim.thickness":"Thickness","g.K":"K (1/mm)","g.blend":"Merge (off = hard edges)","g.device":"Show device","g.grid":"Grid 10 mm","g.core":"Main shell + window","g.form":"Form","g.formHull":"Front mantle + hemisphere","g.formOff":"Mantle only (cylinder)","g.frontLen":"Front mantle","g.frontA":"Full front mantle (A)","g.frontHalf":"Half front mantle","g.frontB":"No front mantle (B)","g.wall":"Wall","g.lip":"Front rim","g.bezel":"Display rim","g.roundFront":"Front rounding","g.roundBack":"Back rounding","g.blendShell":"Transition","g.radiusPlus":"Radius +","g.anchorOffset":"Module offset","g.openings":"Openings","g.ports":"Holes + buttons (USB-C, mics, speaker, buttons)","g.btnHeight":"Button height","g.groove":"Groove depth","g.lanyard":"Eyelet on top (lanyard)","g.backHole":"Opening at the back (to push the device out)","g.backHoleD":"Back \xD8","g.hullHelp":"Front mantle = how long the cylinder in front of the hemisphere is (A = full, B = 0). The radius is computed from the real device profile so the wall holds everywhere. Modules aligned to the seam sit on the seam, for B by the offset behind the front.","g.offHelp":"Front rim = how far the shell stands in front of the glass, display rim = how far it reaches over the glass. A 0.8 mm minimum wall around the device always stays.","info.min":"Minimum shell \xD8 {d} \xD7 {depth} mm","info.offModules":"modules at the back of the mantle","info.hull":"\xD8 {d} \xB7 depth {depth} mm (mantle {len} + hemisphere r {r}) \xB7 window \xD8 {win} \xB7 {min} \xB7 modules {where}","info.onSeam":"on the seam","info.behindFront":"{mm} mm behind the front","info.back":"Back opening \xD8 {d}, {depth} mm deep to the device \xB7 ","info.buttons":"Buttons: ","info.button":"{which}: {h} mm above the base shape, groove {g} mm, plunger {p} mm","info.top":"top","info.bottom":"bottom","m.kind":"Material","m.opaque":"TPU 95A (opaque)","m.clear":"TPU transparent (milky)","m.color":"Colour","m.swatches":"Filament colours","m.clarity":"Clarity","m.gloss":"Gloss","m.note":"View only. Transparent TPU prints milky and translucent, not glass clear.","filament.Natur":"Natural","filament.Wei\xDF":"White","filament.Schwarz":"Black","filament.Grau":"Grey","filament.Rot":"Red","filament.Orange":"Orange","filament.Gelb":"Yellow","filament.Gr\xFCn":"Green","filament.Blau":"Blue","filament.Rosa":"Pink","filament.Klar":"Clear","filament.Transp. Gelb":"Transl. yellow","filament.Transp. Blau":"Transl. blue","filament.Transp. Gr\xFCn":"Transl. green","filament.Transp. Rot":"Transl. red","p.type":"Type","p.effect":"Effect","p.add":"Add","p.cut":"Hollow (subtract)","p.mirror":"Mirror (left + right)","p.anchor":"Align to the seam (Z relative)","p.position":"Position (mm)","p.positionSeam":"Position (mm) \xB7 Z = distance to the seam, + = forwards","p.size":"Size (mm)","p.rotation":"Rotation (\xB0)","p.shape":"Shape","p.hollow":"Hollow","p.round":"Rounding","p.soft":"Softness","p.skew":"Apex \u2194","p.taper":"Thin apex","p.duplicate":"Duplicate","p.delete":"Delete","sk.choose":"Choose image","sk.remove":"Remove","sk.width":"Width mm","sk.x":"Centre X","sk.y":"Centre Y","sk.opacity":"Opacity","sk.help":"Lies behind the shape and fits in every straight view. Choose the width so that the body circle measures 63 mm.","param.eye_x":"Eyes: spacing","param.eye_y":"Eyes: position Y","param.eye_w":"Eyes: width","param.eye_h":"Eyes: height","param.eye_round":"Eyes: rounding","param.eye_bend":"Eyes: bend","param.eye_ring":"Eyes: hollow (ring)","param.lid_top":"Lid top","param.lid_tilt":"Lid tilt","param.lid_bot":"Lid bottom (smile)","param.pupil":"Pupil: size","param.pupil_slit":"Pupil: slit","param.pupil_angle":"Pupil: angle","param.pupil_dot":"Pupil: highlight","param.star":"Star shape","param.mouth_y":"Mouth: position Y","param.mouth_w":"Mouth: width","param.mouth_h":"Mouth: height","param.mouth_bend":"Mouth: bend","param.mouth_ring":"Mouth: hollow","param.blink_rate":"Blinking: rate","param.energy":"Energy (glances)","param.bob":"Bobbing","set.glow":"Glow","set.streak":"Row merging","set.dot_size":"Dot size","set.bg_dots":"Unlit dots","set.hot_core":"Hot core","set.vignette":"Edge darkening","set.pitch":"Dot pitch (px)","set.custom_color":"Custom colour (HSL)","set.hue":"Hue H (\xB0)","set.sat":"Saturation S (%)","set.lum":"Lightness L (%)","set.brightness":"Display brightness","set.volume":"Volume","set.agent_auto":"Agent: confirm automatically","header.left":"Controls","header.leftShow":"Show controls","header.leftHide":"Hide controls","header.leftClose":"Close controls","sim.custom":"Own request\u2026","sim.customTitle":"Own agent request","sim.log":"Agent log","sim.voice":"Voice & sound","case.file":"File","case.addShape":"Shape","header.float":"Floating panels","header.dock":"Dock panels","expr.pick":"Expression","expr.params":"Parameters \xB7 {name}","look.dots":"Dots","look.device":"Device","sym.pick":"Symbol","sym.editTitle":"Edit \xB7 {name}","controls.intro":"Device controls, straight from the engine table. Every input does exactly one thing per situation. Voice: \u201CHi NAME\u201D, then louder, quieter, mute, sound on, brighter, darker, sing.","controls.now":"active now","controls.ctx.request":"Agent request","controls.ctx.menu_sub":"Menu, sub page (H/S/L)","controls.ctx.menu":"Menu","controls.ctx.asleep":"Asleep","controls.ctx.face":"Face","controls.in.tap":"Tap","controls.in.double_tap":"Double tap","controls.in.long_press":"Long press","controls.in.drag_v":"Drag up/down","controls.in.drag_h":"Swipe left/right","controls.in.stroke":"Stroke back and forth","controls.in.btn_left":"Left button","controls.in.btn_right":"Right button","controls.in.btn_middle":"Middle button","controls.in.btn_left_hold":"Hold left button","controls.in.btn_right_hold":"Hold right button","controls.in.shake":"Shake","controls.in.rock":"Rock hard","controls.in.move":"Move, lift","controls.act.none":"nothing","controls.act.poke":"Reaction","controls.act.wake":"Wake up","controls.act.face_double":"Top: heart, bottom: sing","controls.act.pet":"Content, then affection","controls.act.menu_open":"Open the menu","controls.act.brightness":"Brightness (up = brighter)","controls.act.volume_down":"Quieter","controls.act.volume_up":"Louder","controls.act.mute_toggle":"Mute on/off","controls.act.menu_tap":"Next option, with HSL: open H, S or L","controls.act.menu_back":"Back","controls.act.menu_close":"Close the menu","controls.act.menu_value":"Change the value","controls.act.menu_swipe":"Change the page","controls.act.request_allow":"Allow","controls.act.request_deny":"Deny","controls.act.request_swipe":"Right allows, left denies","controls.act.request_scroll":"Scroll the text","controls.act.shake_react":"Wake up, dizzy","controls.act.shake_wake":"Wake up","controls.act.rock_react":"Sad, then angry","look.identity":"Companion","look.identityNote":'Each identity has its own eyes, mimik and voice (faces.json "identities"). The Expressions tab edits the selected one.',"expr.identity":"Values of the identity {name}. For DOT these are the base values; for the others differences are saved as their own values.","set.identity":"Companion","set.rest":"Rest: display off after (min asleep)","design.label":"Form: {name}","design.forms":"Saved forms","design.none":"No form saved yet.","design.unsaved":"Unsaved form","design.default":"Default","design.save":"Save","design.saveAs":"Save as \u2026","design.saveAsHint":"The form is saved in the project (enclosure/editor/designs) and can be opened again at any time.","design.name":"Name","design.overwrite":"\u201C{name}\u201D already exists. Overwrite it?","design.saved":"\u201C{name}\u201D saved.","design.makeDefault":"Use as default","design.makeDefaultHint":"\u201C{name}\u201D becomes the form of the website preview, and the favicon, website logo and app icons are generated from it (about 20 s).","design.making":"Generating icons \u2026","design.madeDefault":"\u201C{name}\u201D is now the default. Icons and website preview are updated.","design.delete":"Delete","design.deleteConfirm":"Delete \u201C{name}\u201D?","design.discard":"Discard unsaved changes to this form?","design.discardUnsaved":"The current form is not saved. Switch anyway?","design.failed":"Error: {error}"};var Tt={"app.name":"AI Companion Creator","app.short":"Creator","nav.label":"Creator-Ansicht","nav.face":"Gesicht","nav.case":"Geh\xE4use","header.language":"Sprache","header.languageSystem":"System ({lang})","header.dark":"Dunkelmodus","header.toLight":"Zum hellen Modus wechseln","header.toDark":"Zum dunklen Modus wechseln","header.reduced":"Reduzierte Bewegung","header.reducedSystem":"Reduzierte Bewegung ist im System eingeschaltet","header.reducedOn":"Reduzierte Bewegung ausschalten","header.reducedOff":"Reduzierte Bewegung einschalten","header.panel":"Inspektor","header.panelShow":"Inspektor zeigen","header.panelHide":"Inspektor ausblenden","header.panelClose":"Inspektor schlie\xDFen","common.close":"Schlie\xDFen","common.cancel":"Abbrechen","common.create":"Anlegen","common.name":"Name","common.loading":"L\xE4dt \u2026","engine.loading":"Gesichts-Engine wird geladen \u2026","engine.loadFailed":"Die Gesichts-Engine konnte nicht geladen werden","engine.loadHint":"Tipp: npm run setup, dann npm run preview","save.unsaved":"Ungespeichert","save.discard":"Verwerfen","save.discardConfirm":"Alle ungespeicherten \xC4nderungen verwerfen?","save.save":"In Firmware speichern","save.saved":"Gespeichert","save.regenerating":"{message}. Firmware-Quellen werden neu erzeugt \u2026","save.failed":"Speichern fehlgeschlagen","reload.rebuilt":"Die Engine wurde neu gebaut","reload.reloadLose":"Neu laden (ungespeicherte \xC4nderungen gehen verloren)","reload.buildError":"Build-Fehler","face.stage":"Ger\xE4te-Vorschau","face.screen":"Companion-Display. Tippen, doppeltippen, lange dr\xFCcken oder wischen.","face.view":"Ansicht","face.viewDevice":"Ger\xE4t 2.16","face.viewCase":"Im Geh\xE4use (3D)","face.viewCaseHint":"Gesicht im gedruckten TPU-Geh\xE4use (1.75C, rundes Display), drehbar. Form aus der Ansicht Geh\xE4use.","face.keys":"Hardware-Tasten (Tastatur 1 / 2 / 3)","face.keyLeft":"Taste links: leiser, bei Anfrage Nein","face.keyMiddle":"Taste Mitte: stumm an oder aus","face.keyRight":"Taste rechts: lauter, bei Anfrage Ja","face.modes":"Modus","face.mode.0":"Idle","face.mode.1":"Zuh\xF6ren","face.mode.2":"Sprechen","face.mode.3":"Schlafen","face.poke":"Anstupsen","face.menu":"Men\xFC","face.audio":"Audio-Pegel","face.audioAuto":"auto","face.stats":"{fps} fps \xB7 Raster {grid}\xD7{grid} \xB7 Ausdruck: {expr} \xB7 Modus: {mode}","face.gestures":"Steuerung","events.label":"Events simulieren","events.request":"Agent fragt","events.risky":"Riskante Anfrage","events.queue":"3 Anfragen","events.working":"Agent arbeitet","events.done":"Agent fertig","events.sing":"Singen","events.shake":"Sch\xFCtteln","events.spin":"Drehen","events.spinHint":"Ger\xE4t nach rechts wegdrehen (Gyro um die Hochachse)","events.rock":"Schaukeln","events.rockHint":"Wild hin und her schaukeln","events.voice":"Sprachbefehl","events.voiceHint":"Spracherkennung des Browsers (in Chrome laufen die Audiodaten \xFCber Google-Server).","events.voiceUnsupported":"Spracherkennung wird von diesem Browser nicht unterst\xFCtzt (Chrome oder Edge nutzen).","events.voiceName":"Name","events.voiceLang":"Sprache der Erkennung","events.toDevice":"Ans Ger\xE4t senden","events.toDeviceHint":"Befehle zus\xE4tzlich \xFCber die Bridge ans echte Ger\xE4t senden","events.spinStatus":"Weggedreht: die Augen schauen dich noch kurz an","events.rockStatus":"Schaukeln: erst traurig, dann sauer","events.queueStatus":"3 Anfragen: die Zahl unten z\xE4hlt mit jeder Entscheidung runter.","events.singing":"\u266A singt","events.singBlocked":"Singen geht gerade nicht (Men\xFC oder Agent-Anfrage offen).","emo.title":"Emotionen","emo.current":"Gerade: {name}","emo.emotion":"Emotion","emo.show":"Zeigen","emo.cause":"Ausl\xF6ser","emo.trigger":"Ausl\xF6sen","emotion.neutral":"Neutral","emotion.content":"Zufrieden","emotion.joy":"Freude","emotion.excited":"Begeistert","emotion.love":"Zuneigung","emotion.proud":"Stolz","emotion.curious":"Neugierig","emotion.thinking":"Nachdenklich","emotion.surprised":"\xDCberrascht","emotion.worried":"Besorgt","emotion.sad":"Traurig","emotion.angry":"Sauer","emotion.embarrassed":"Verlegen","emotion.dizzy":"Schwindelig","emotion.bored":"Gelangweilt","cause.tap":"Antippen","cause.double_tap":"Doppeltippen","cause.stroke":"Streicheln","cause.shake":"Sch\xFCtteln","cause.rock_sad":"Schaukeln (traurig)","cause.rock_angry":"Schaukeln (sauer)","cause.wake":"Aufwachen","cause.menu_close":"Men\xFC geschlossen","cause.agent_auto":"Agent automatisch erlaubt","cause.agent_allow":"Agent erlaubt","cause.agent_deny":"Agent abgelehnt","cause.agent_working":"Agent arbeitet","cause.agent_done":"Agent fertig","cause.song_end":"Lied zu Ende","cause.voice_unclear":"Sprache unklar","cause.idle_curious":"Leerlauf: umherschauen","cause.idle_content":"Leerlauf: zufrieden","cause.idle_bored":"Leerlauf: gelangweilt","agent.working":"Agent arbeitet","agent.done":"Agent fertig","agent.logWorking":"Status: arbeitet","agent.logDone":"Status: fertig","agent.allowedOnDevice":"#{id} erlaubt (auf dem Ger\xE4t)","agent.deniedOnDevice":"#{id} abgelehnt (auf dem Ger\xE4t)","agent.result.full":"keine Entscheidung (Warteschlange voll)","agent.result.auto":"automatisch erlaubt","agent.result.denied":"abgelehnt","agent.result.waiting":"wartet auf Wischen","agent.swipeHint":"rechts = erlauben, links = ablehnen","device.error":"Ger\xE4t: {error} (l\xE4uft die Bridge?)","device.unreachable":"nicht erreichbar","device.noBridge":"Ger\xE4t: Bridge nicht erreichbar (Bridge starten)","voice.off":"Sprachbefehl aus.","voice.ignored":"geh\xF6rt: \u201E{said}\u201C (ohne \u201EHi {name}\u201C ignoriert)","voice.command":"geh\xF6rt: \u201E{said}\u201C \u2192 {cmd}","voice.commandBlocked":"geh\xF6rt: \u201E{said}\u201C \u2192 {cmd} (geht gerade nicht)","voice.listening":"\u201EHi {name}\u201C erkannt, ich h\xF6re \u2026 ({seconds} s)","voice.noCommand":"geh\xF6rt: \u201E{said}\u201C (kein Befehl)","voice.error":"Spracherkennung: {error}","voice.hint":"Sag \u201EHi {name}, lauter / leiser / stumm / heller / dunkler / sing\u201C (Browser-Spracherkennung)","tabs.label":"Gesichts-Daten","tabs.expr":"Ausdr\xFCcke","tabs.look":"Look & Settings","tabs.sym":"Symbole","tabs.sim":"Simulation","expr.new":"Neuer Ausdruck (Kopie)","expr.newTitle":"Neuer Ausdruck","expr.newHint":"Kopie von \u201E{from}\u201C. Name: a\u2013z, 0\u20139, _","expr.created":"Ausdruck \u201E{name}\u201C angelegt","expr.invalid":"Ung\xFCltiger oder doppelter Name","expr.changed":"ge\xE4ndert","look.color":"Farbe","look.colorPicker":"Freie Farbe","look.preset":"Farbe {name}","look.note":"Diese Werte werden als Standard in die Firmware \xFCbernommen. Was am Ger\xE4t im Men\xFC ge\xE4ndert wird, bleibt dort gespeichert und hat Vorrang.","sym.width":"Breite","sym.height":"H\xF6he","sym.clear":"Leeren","sym.show":"Auf Gesicht zeigen","sym.new":"Neues Symbol","sym.newTitle":"Neues Symbol","sym.newHint":"Name: a\u2013z, 0\u20139, _","sym.created":"Symbol \u201E{name}\u201C angelegt","sym.editor":"Pixel-Editor","sym.dot":"Punkt {x}/{y}","sim.motion":"Bewegung (IMU)","sim.tiltX":"Neigung links/rechts","sim.tiltY":"Neigung vor/zur\xFCck","sim.level":"Gerade","sim.spin":"Drehen (weckt auf)","sim.shake":"Sch\xFCtteln","sim.agent":"AI-Agent","sim.agentName":"Agent","sim.command":"Befehl","sim.risky":"Riskant (immer fragen)","sim.send":"Anfrage senden","sim.note":"Auf dem Ger\xE4t: nach rechts wischen = erlauben, nach links = ablehnen. Modus (fragen/automatisch) im Men\xFC unter AGENT oder unter Look & Settings.","case3d.label":"TPU-Geh\xE4use in 3D. Ziehen neben dem Display dreht, Mausrad zoomt. Auf dem Display wie am Ger\xE4t tippen und wischen. Tasten am Geh\xE4use anklicken, halten wiederholt.","case3d.views":"3D-Ansicht","case3d.front":"Vorne","case3d.side":"Seite","case3d.back":"Hinten","case3d.iso":"Schr\xE4g","case3d.posed":"Aufgestellt","case3d.recheck":"Neu pr\xFCfen","case3d.recheckHint":"Generator pr\xFCft die Druckgeometrie und berechnet die Standlage neu","case3d.checking":"Generator pr\xFCft die Druckgeometrie \u2026","case3d.checkFailed":"Pr\xFCfung nicht m\xF6glich: {error}","case3d.checkOk":"Pr\xFCfung ok","case3d.checkWarn":"Bitte pr\xFCfen","case3d.contextLost":"Grafikkontext verloren, wird wiederhergestellt \u2026","case3d.contextRestored":"Grafik wiederhergestellt.","case3d.keyRight":"Obere Taste: lauter \xB7 bei Anfrage Ja","case3d.keyLeft":"Untere Taste: leiser \xB7 bei Anfrage Nein","case.noWebgl":"WebGL2 wird von diesem Browser nicht unterst\xFCtzt.","case.stage":"3D-Ansicht der Form","case.hint":"Form ziehen = verschieben \xB7 daneben ziehen = drehen \xB7 Shift oder Rechtsklick ziehen = Ansicht verschieben \xB7 Rad = Zoom \xB7 Pfeiltasten bewegen die Auswahl (Shift = 0,1 mm)","case.views":"Ansicht","case.view.front":"Vorne","case.view.side":"Seite","case.view.top":"Oben","case.view.iso":"3D","case.undo":"R\xFCckg\xE4ngig","case.redo":"Wiederholen","case.template":"Vorlage","case.templateChoose":"w\xE4hlen \u2026","case.template.A":"K stehend \xB7 A (Mantel ganz + Halbkugel)","case.template.H":"K stehend \xB7 \xBD (Mantel halb in der Halbkugel)","case.template.B":"K stehend \xB7 B (alles in der Halbkugel)","case.template.N":"N (nur K\xF6rper)","case.exportJson":"JSON speichern","case.importJson":"JSON laden","case.importFailed":"Datei konnte nicht gelesen werden: {error}","case.png":"PNG","case.build":"Druckdatei erstellen","case.buildHint":"Druckdatei (3MF, 0,35 mm) mit dem Generator erstellen und pr\xFCfen","case.building":"Generator l\xE4uft (ca. 15 s) \u2026","case.buildPass":"Pr\xFCfung bestanden","case.buildCheck":"Bitte pr\xFCfen","case.buildSummary":"Wand \u2265 {wall} mm \xB7 {size} mm \xB7 ~{mass} g \xB7 {stands}","case.stands":"steht","case.standsNot":"steht nicht allein","case.download3mf":"3MF laden","case.report":"Pr\xFCfbericht","case.buildError":"Fehler: {error}","case.add":"Formen hinzuf\xFCgen","case.scene":"Szene","case.sceneList":"Formen in der Szene","case.rule":"Regel","case.material":"Material (Ansicht)","case.shell":"Haupth\xFClle","case.sketch":"Skizze unterlegen","case.props":"Eigenschaften","case.propsOf":"Eigenschaften \xB7 {name}","case.noSelection":"Keine Form gew\xE4hlt.","case.mirrored":"\xD72","case.cut":"Mulde","shape.kugel":"Kugel","shape.oval":"Oval","shape.halbkugel":"Halbkugel","shape.dreieck":"Dreieck","shape.kapsel":"Kapsel","shape.box":"Box","shape.scheibe":"Scheibe","dim.radius":"Radius","dim.radiusX":"Radius X","dim.radiusY":"Radius Y","dim.radiusZ":"Radius Z","dim.depth":"Tiefe","dim.width":"Breite","dim.height":"H\xF6he","dim.length":"L\xE4nge","dim.thickness":"Dicke","g.K":"K (1/mm)","g.blend":"Verschmelzen (aus = harte Kanten)","g.device":"Ger\xE4t zeigen","g.grid":"Raster 10 mm","g.core":"Haupth\xFClle + Fenster","g.form":"Form","g.formHull":"Mantel vorne + Halbkugel","g.formOff":"nur Mantel (Zylinder)","g.frontLen":"Mantel vorne","g.frontA":"Mantel vorne ganz (A)","g.frontHalf":"Mantel vorne halb","g.frontB":"Mantel vorne null (B)","g.wall":"Wand","g.lip":"Rand vorne","g.bezel":"Display-Rand","g.roundFront":"Rundung vorne","g.roundBack":"Rundung hinten","g.blendShell":"\xDCbergang","g.radiusPlus":"Radius +","g.anchorOffset":"Modul-Versatz","g.openings":"\xD6ffnungen","g.ports":"L\xF6cher + Tasten (USB-C, Mikros, Lautsprecher, Tasten)","g.btnHeight":"Tasten-H\xF6he","g.groove":"Rille tief","g.lanyard":"\xD6se oben (Band)","g.backHole":"\xD6ffnung hinten (zum Herausdr\xFCcken)","g.backHoleD":"\xD8 hinten","g.hullHelp":"Mantel vorne = wie lang der Zylinder vor der Halbkugel ist (A = ganz, B = 0). Der Radius wird aus dem echten Ger\xE4teprofil berechnet, damit die Wand \xFCberall h\xE4lt. Module mit Naht-Ausrichtung sitzen auf der Naht, bei B um den Versatz hinter der Front.","g.offHelp":"Rand vorne = wie weit die H\xFClle vor dem Glas steht, Display-Rand = wie weit sie \xFCber das Glas greift. 0,8 mm Mindestwand ums Ger\xE4t bleibt immer stehen.","info.min":"Mindesth\xFClle \xD8 {d} \xD7 {depth} mm","info.offModules":"Module an der Mantel-R\xFCckseite","info.hull":"\xD8 {d} \xB7 Tiefe {depth} mm (Mantel {len} + Halbkugel r {r}) \xB7 Fenster \xD8 {win} \xB7 {min} \xB7 Module {where}","info.onSeam":"auf der Naht","info.behindFront":"{mm} mm hinter der Front","info.back":"\xD6ffnung hinten \xD8 {d}, {depth} mm tief bis zum Ger\xE4t \xB7 ","info.buttons":"Tasten: ","info.button":"{which}: {h} mm \xFCber der Grundform, Rille {g} mm, St\xF6\xDFel {p} mm","info.top":"oben","info.bottom":"unten","m.kind":"Material","m.opaque":"TPU 95A (blickdicht)","m.clear":"TPU transparent (milchig)","m.color":"Farbe","m.swatches":"Filament-Farben","m.clarity":"Klarheit","m.gloss":"Glanz","m.note":"Nur Ansicht. Transparentes TPU wird gedruckt milchig-durchscheinend, nicht glasklar.","filament.Natur":"Natur","filament.Wei\xDF":"Wei\xDF","filament.Schwarz":"Schwarz","filament.Grau":"Grau","filament.Rot":"Rot","filament.Orange":"Orange","filament.Gelb":"Gelb","filament.Gr\xFCn":"Gr\xFCn","filament.Blau":"Blau","filament.Rosa":"Rosa","filament.Klar":"Klar","filament.Transp. Gelb":"Transp. Gelb","filament.Transp. Blau":"Transp. Blau","filament.Transp. Gr\xFCn":"Transp. Gr\xFCn","filament.Transp. Rot":"Transp. Rot","p.type":"Typ","p.effect":"Wirkung","p.add":"Hinzuf\xFCgen","p.cut":"Mulde (abziehen)","p.mirror":"Spiegeln (links + rechts)","p.anchor":"An der Naht ausrichten (Z relativ)","p.position":"Position (mm)","p.positionSeam":"Position (mm) \xB7 Z = Abstand zur Naht, + = nach vorne","p.size":"Gr\xF6\xDFe (mm)","p.rotation":"Drehung (\xB0)","p.shape":"Form","p.hollow":"Mulde","p.round":"Rundung","p.soft":"Weichheit","p.skew":"Spitze \u2194","p.taper":"Spitze d\xFCnn","p.duplicate":"Duplizieren","p.delete":"L\xF6schen","sk.choose":"Bild w\xE4hlen","sk.remove":"Entfernen","sk.width":"Breite mm","sk.x":"Mitte X","sk.y":"Mitte Y","sk.opacity":"Deckkraft","sk.help":"Liegt hinter der Form, passt in jeder geraden Ansicht. Breite so w\xE4hlen, dass der K\xF6rperkreis 63 mm misst.","param.eye_x":"Augen: Abstand","param.eye_y":"Augen: Position Y","param.eye_w":"Augen: Breite","param.eye_h":"Augen: H\xF6he","param.eye_round":"Augen: Rundung","param.eye_bend":"Augen: Biegung","param.eye_ring":"Augen: Hohl (Ring)","param.lid_top":"Lid oben","param.lid_tilt":"Lid Neigung","param.lid_bot":"Lid unten (L\xE4cheln)","param.pupil":"Pupille: Gr\xF6\xDFe","param.pupil_slit":"Pupille: Schlitz","param.pupil_angle":"Pupille: Winkel","param.pupil_dot":"Pupille: Glanzlicht","param.star":"Stern-Form","param.mouth_y":"Mund: Position Y","param.mouth_w":"Mund: Breite","param.mouth_h":"Mund: H\xF6he","param.mouth_bend":"Mund: Biegung","param.mouth_ring":"Mund: Hohl","param.blink_rate":"Blinzeln: H\xE4ufigkeit","param.energy":"Energie (Blicke)","param.bob":"H\xFCpfen","set.glow":"Glow","set.streak":"Zeilen-Verschmelzung","set.dot_size":"Punktgr\xF6\xDFe","set.bg_dots":"Unbeleuchtete Punkte","set.hot_core":"Heller Kern","set.vignette":"Rand-Abdunklung","set.pitch":"Punktabstand (px)","set.custom_color":"Eigene Farbe (HSL)","set.hue":"Farbton H (\xB0)","set.sat":"S\xE4ttigung S (%)","set.lum":"Helligkeit L (%)","set.brightness":"Display-Helligkeit","set.volume":"Lautst\xE4rke","set.agent_auto":"Agent: automatisch best\xE4tigen","header.left":"Steuerung","header.leftShow":"Steuerung zeigen","header.leftHide":"Steuerung ausblenden","header.leftClose":"Steuerung schlie\xDFen","sim.custom":"Eigene Anfrage \u2026","sim.customTitle":"Eigene Agent-Anfrage","sim.log":"Agent-Protokoll","sim.voice":"Sprache & Ton","case.file":"Datei","case.addShape":"Form","header.float":"Panels schwebend","header.dock":"Panels andocken","expr.pick":"Ausdruck","expr.params":"Parameter \xB7 {name}","look.dots":"Punkte","look.device":"Ger\xE4t","sym.pick":"Symbol","sym.editTitle":"Bearbeiten \xB7 {name}","controls.intro":"Steuerung des Ger\xE4ts, direkt aus der Tabelle der Engine. Jede Eingabe hat pro Situation genau eine Wirkung. Sprache: \u201EHi NAME\u201C, dann lauter, leiser, stumm, Ton an, heller, dunkler, sing.","controls.now":"gerade aktiv","controls.ctx.request":"Agent-Anfrage","controls.ctx.menu_sub":"Men\xFC, Unterseite (H/S/L)","controls.ctx.menu":"Men\xFC","controls.ctx.asleep":"Schl\xE4ft","controls.ctx.face":"Gesicht","controls.in.tap":"Tippen","controls.in.double_tap":"Doppeltippen","controls.in.long_press":"Lang dr\xFCcken","controls.in.drag_v":"Hoch/runter ziehen","controls.in.drag_h":"Links/rechts wischen","controls.in.stroke":"Hin und her streichen","controls.in.btn_left":"Taste links","controls.in.btn_right":"Taste rechts","controls.in.btn_middle":"Taste Mitte","controls.in.btn_left_hold":"Taste links halten","controls.in.btn_right_hold":"Taste rechts halten","controls.in.shake":"Sch\xFCtteln","controls.in.rock":"Wild schaukeln","controls.in.move":"Bewegen, anheben","controls.act.none":"nichts","controls.act.poke":"Reaktion","controls.act.wake":"Aufwecken","controls.act.face_double":"Oben: Herz, unten: singen","controls.act.pet":"Zufrieden, bei mehr Zuneigung","controls.act.menu_open":"Men\xFC \xF6ffnen","controls.act.brightness":"Helligkeit (hoch = heller)","controls.act.volume_down":"Leiser","controls.act.volume_up":"Lauter","controls.act.mute_toggle":"Stumm an/aus","controls.act.menu_tap":"N\xE4chste Option, bei HSL: H, S oder L \xF6ffnen","controls.act.menu_back":"Zur\xFCck","controls.act.menu_close":"Men\xFC schlie\xDFen","controls.act.menu_value":"Wert \xE4ndern","controls.act.menu_swipe":"Seite wechseln","controls.act.request_allow":"Erlauben","controls.act.request_deny":"Ablehnen","controls.act.request_swipe":"Rechts erlauben, links ablehnen","controls.act.request_scroll":"Text scrollen","controls.act.shake_react":"Aufwecken, schwindelig","controls.act.shake_wake":"Aufwecken","controls.act.rock_react":"Traurig, dann sauer","look.identity":"Companion","look.identityNote":"Jede Identit\xE4t bringt eigene Augen, Mimik und Stimme mit (faces.json \u201Eidentities\u201C). Der Ausdr\xFCcke-Tab bearbeitet die gew\xE4hlte.","expr.identity":"Werte der Identit\xE4t {name}. Bei DOT sind es die Basiswerte, bei den anderen werden Abweichungen als eigene Werte gespeichert.","set.identity":"Companion","set.rest":"Ruhe: Display aus nach (Min. Schlaf)","design.label":"Form: {name}","design.forms":"Gespeicherte Formen","design.none":"Noch keine Form gespeichert.","design.unsaved":"Ungespeicherte Form","design.default":"Standard","design.save":"Speichern","design.saveAs":"Speichern unter \u2026","design.saveAsHint":"Die Form wird im Projekt gespeichert (enclosure/editor/designs) und l\xE4sst sich jederzeit wieder \xF6ffnen.","design.name":"Name","design.overwrite":"\u201E{name}\u201C gibt es schon. \xDCberschreiben?","design.saved":"\u201E{name}\u201C gespeichert.","design.makeDefault":"Als Standard verwenden","design.makeDefaultHint":"\u201E{name}\u201C wird zur Form der Website-Vorschau, und Favicon, Website-Logo und App-Icons werden daraus neu erzeugt (ca. 20 s).","design.making":"Icons werden erzeugt \u2026","design.madeDefault":"\u201E{name}\u201C ist jetzt der Standard. Icons und Website-Vorschau sind aktualisiert.","design.delete":"L\xF6schen","design.deleteConfirm":"\u201E{name}\u201C l\xF6schen?","design.discard":"Ungespeicherte \xC4nderungen an dieser Form verwerfen?","design.discardUnsaved":"Die aktuelle Form ist nicht gespeichert. Trotzdem wechseln?","design.failed":"Fehler: {error}"};var ue=document.querySelector("#case-stage"),ve=document.querySelector("#case-status"),Ve=document.querySelector("#case-states"),We=document.querySelector("#case-shell"),Mt=document.documentElement.lang==="de"?"de":"en",Mn=Mt==="de"?Tt:_t,Ye=s=>Mn[s]||s,ae={en:{colors:{Yellow:"Yellow",Orange:"Orange",Pink:"Pink",Purple:"Purple",Blue:"Blue",Clear:"Clear",Red:"Red",Green:"Green"},showFull:"Show ears and feet",showBase:"Show base shell",showDevice:"Show the device without a case",hints:{hold:"Press and hold: menu",swipe:"Swipe up or down: brightness",louder:"Button: louder",quieter:"Button: quieter",double:"Double-tap: a heart"},canvas:"Interactive 3D Companion. Drag outside the display or use the arrow keys to rotate. Tap or swipe the display to interact."},de:{colors:{Yellow:"Gelb",Orange:"Orange",Pink:"Pink",Purple:"Lila",Blue:"Blau",Clear:"Klar",Red:"Rot",Green:"Gr\xFCn"},showFull:"Ohren und F\xFC\xDFe zeigen",showBase:"Basish\xFClle zeigen",showDevice:"Ger\xE4t ohne H\xFClle zeigen",hints:{hold:"Gedr\xFCckt halten: Men\xFC",swipe:"Hoch oder runter wischen: Helligkeit",louder:"Taste: lauter",quieter:"Taste: leiser",double:"Doppeltippen: Herz"},canvas:"Interaktiver 3D-Companion. Ziehen neben dem Display oder die Pfeiltasten drehen ihn. Auf dem Display tippen oder wischen."}}[Mt],Dn=new URL(import.meta.url).search,Et=s=>new URL(`./${s}${Dn}`,import.meta.url),Pn=0,Ln=1,At=3,Xe=[["Yellow","#e7f23a",0],["Orange","#ff6a1a",0],["Pink","#ea1f7f",0],["Purple","#8424d6",0],["Blue","#1f63e6",0],["Clear","#eef3f5",.7],["Red","#d81b24",0],["Green","#46dd1f",0]],Dt="aic-preview-shell";function zn(){try{return JSON.parse(localStorage.getItem(Dt))||{}}catch{return{}}}function Pt(s){let e=null,t=()=>{let a=[...s.children].filter(o=>!o.classList.contains("is-active"));for(let o of s.children){let r=String(a.indexOf(o)+1);o.style.getPropertyValue("--i")!==r&&o.style.setProperty("--i",r)}s.style.setProperty("--n",String(a.length))};new MutationObserver(t).observe(s,{subtree:!0,childList:!0,attributeFilter:["class"]}),t();let n=a=>s.toggleAttribute("data-open",a);s.addEventListener("pointerenter",a=>{a.pointerType==="mouse"&&n(!0)}),s.addEventListener("pointerleave",a=>{a.pointerType==="mouse"&&n(!1)}),s.addEventListener("pointerdown",a=>{e=a.pointerType}),s.addEventListener("keydown",a=>{e=null,!(a.key!=="Escape"||!s.hasAttribute("data-open"))&&(s.querySelector(":scope > .is-active input, :scope > button.is-active")?.focus(),n(!1))}),s.addEventListener("focusin",a=>{a.target.matches(":focus-visible")&&n(!0)}),s.addEventListener("focusout",a=>{a.relatedTarget&&!s.contains(a.relatedTarget)&&n(!1)}),s.addEventListener("click",a=>{let o=[...s.children].find(r=>r.contains(a.target));!o||s.hasAttribute("data-open")||!o.classList.contains("is-active")||(a.preventDefault(),a.stopPropagation(),n(!0))},!0),s.addEventListener("click",()=>{e&&n(!1)}),document.addEventListener("pointerdown",a=>{s.contains(a.target)||n(!1)})}var Cn=6e3;function Fn(s){let e=document.documentElement,t=()=>e.dataset.reducedMotion==="true",n=!1,a,o=()=>{clearTimeout(a),s.setPaused(!1),!(!t()||n)&&(a=setTimeout(()=>{t()&&!n&&s.setPaused(!0)},Cn))};for(let r of["pointerdown","wheel","keydown"])ue.addEventListener(r,o,{passive:!0});return new MutationObserver(o).observe(e,{attributes:!0,attributeFilter:["data-reduced-motion"]}),o(),{wake:o,hold(r){n=r,o()}}}var Ae=[{key:"hold",at:s=>s.displayScreenPoint(0,-.05)},{key:"swipe",at:s=>s.displayScreenPoint(0,-.05)},{key:"louder",at:s=>s.buttonPoint("right")},{key:"quieter",at:s=>s.buttonPoint("left")},{key:"double",at:s=>s.displayScreenPoint(0,.35)}],Rt=3200;function Bn(s){let e=document.createElement("div");e.className="tap-hint",e.setAttribute("aria-hidden","true"),e.innerHTML='<span class="tap-hint-ring"></span><svg viewBox="0 0 24 24"><path d="M22 14a8 8 0 0 1-8 8"/><path d="M18 11v-1a2 2 0 0 0-4 0"/><path d="M14 10V9a2 2 0 0 0-4 0v1"/><path d="M10 9.5V4a2 2 0 0 0-4 0v10"/><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg><span class="tap-hint-label"></span>';let t=e.querySelector(".tap-hint-label");ue.append(e);let n=-1,a=0,o=0,r=700,h=null,p=null,g=0,m=()=>document.documentElement.dataset.reducedMotion==="true"||matchMedia("(prefers-reduced-motion: reduce)").matches,y=E=>E<.5?2*E*E:1-(-2*E+2)**2/2,x=E=>{a=requestAnimationFrame(x);let k=Ae[n]?.at(s),R=ue.getBoundingClientRect();if(!k){e.style.opacity="0";return}e.style.opacity="";let z={x:k.x-R.left,y:k.y-R.top},K=p?Math.min(1,(E-g)/r):1;h=K<1?{x:p.x+(z.x-p.x)*y(K),y:p.y+(z.y-p.y)*y(K)}:z,K>=1&&p&&(p=null,e.classList.remove("is-moving"),e.classList.add("is-run")),e.style.transform=`translate(${h.x-22}px, ${h.y-4}px)`},S=()=>{n=(n+1)%Ae.length,e.dataset.gesture=Ae[n].key,t.textContent=ae.hints[Ae[n].key],e.classList.remove("is-run"),h&&!m()?(p=h,g=performance.now(),e.classList.add("is-moving")):(e.offsetWidth,e.classList.add("is-run")),o=setTimeout(S,m()?Rt*1.5:Rt+(h?r:0))},T=()=>{clearTimeout(o),cancelAnimationFrame(a),e.classList.add("is-gone"),setTimeout(()=>e.remove(),300);for(let E of["pointerdown","wheel","keydown"])ue.removeEventListener(E,T,!0)};for(let E of["pointerdown","wheel","keydown"])ue.addEventListener(E,T,{capture:!0,passive:!0});S(),requestAnimationFrame(x)}function Nn(s,e){let t=[...Ve.querySelectorAll("button[data-state]")],n;function a(o){clearInterval(n),clearTimeout(n),s.x.reset_agent_preview(),s.setAudioLevel(-1),s.setMode(o==="listening"?Ln:Pn);for(let r of t)r.setAttribute("aria-pressed",String(r.dataset.state===o)),r.classList.toggle("is-active",r.dataset.state===o);switch(e.hold(o==="listening"||o==="working"||o==="approval"),o){case"listening":{let r=performance.now(),h=()=>{let p=(performance.now()-r)/1e3;s.setAudioLevel(.18+.62*Math.abs(Math.sin(p*3.2)*Math.cos(p*7.6)))};h(),n=setInterval(h,70);break}case"working":s.x.agent_status(At),n=setInterval(()=>s.x.agent_status(At),3e3);break;case"done":s.agentStatus(2),n=setTimeout(()=>a("idle"),4400);break;case"approval":s.requestAgent("Codex","$ git push origin main",!0);break}}s.on("agentDecision",o=>{if(t.some(r=>r.dataset.state==="approval"&&r.getAttribute("aria-pressed")==="true")){if(!o){a("idle");return}a("working"),n=setTimeout(()=>a("done"),2600)}});for(let o of t)o.addEventListener("click",()=>a(o.dataset.state));Pt(Ve),Ve.hidden=!1}var On=50,Ke=s=>Math.round(s/5)*5;function Gn(s,e,t){let n=S=>{let[T,E,k]=$e(S);e.setSetting("hue",Ke(T)%360),e.setSetting("sat",Ke(E)),e.setSetting("lum",Math.min(90,Math.max(On,Ke(k))))},a=s.shapes,o=zn(),r=Xe.find(([S])=>S===o.color)??Xe[0],h=["full","base","device"],p={full:ae.showFull,base:ae.showBase,device:ae.showDevice},g=h.includes(o.shape)?o.shape:"full",m=We.querySelector("#case-colors");for(let S of Xe){let[T,E]=S,k=document.createElement("label");k.className="case-swatch",k.title=ae.colors[T],k.innerHTML='<input type="radio" name="case-color"><span aria-hidden="true"></span>';let R=k.firstChild;R.value=T,R.setAttribute("aria-label",ae.colors[T]),k.lastChild.style.setProperty("--swatch",E),R.checked=S===r,R.addEventListener("change",()=>{r=S,n(S[1]),x()}),m.append(k)}Pt(m);let y=We.querySelector("#case-shape");y.addEventListener("click",()=>{g=h[(h.indexOf(g)+1)%h.length],x()});function x(){for(let T of m.children)T.classList.toggle("is-active",T.firstChild.value===r[0]);let S=h[(h.indexOf(g)+1)%h.length];y.dataset.next=S,y.setAttribute("aria-label",p[S]),y.title=p[S],s.globals.matColor=r[1],s.globals.matClear=r[2],s.shapes=g==="full"?a:[],s.globals.bare=g==="device",t();try{localStorage.setItem(Dt,JSON.stringify({color:r[0],shape:g}))}catch{}}x(),We.hidden=!1}async function Hn(){let s=new Ee;s.t=Ye,await s.load({wasmUrl:Et("dotface.wasm"),standalone:!0}),s.setRound(!0),s.x.set_battery(75,1);let e=window.CaseSDF.normalize(et),t=1,n=new Set,a=new _e({engine:s,allowZoom:!1,showGround:!1,scene:{getScene:()=>e,getShapeVersion:()=>t,subscribe:r=>(n.add(r),()=>n.delete(r))},loadPose:async()=>{let r=await fetch(Et("case-pose.json"));return r.ok?r.json():null},onStatus({key:r}){r==="case3d.contextRestored"&&(ve.hidden=!0),(r==="case3d.contextLost"||r==="case.noWebgl")&&(ve.textContent=Ye(r),ve.hidden=!1)}});a.canvas.setAttribute("aria-describedby","case-instructions"),await a.mount(ue,ae.canvas),ve.hidden=!0,Nn(s,Fn(s)),Bn(a),Gn(e,s,()=>{t+=1;for(let r of n)r();a.aimTarget()});let o=()=>{document.documentElement.style.setProperty("--device-accent",s.color());try{localStorage.setItem("aic-device-accent",s.color())}catch{}};s.on("settings",o),o()}Hn().catch(s=>{console.warn("Companion 3D preview unavailable",s),ve.textContent=Ye("case.noWebgl")});
