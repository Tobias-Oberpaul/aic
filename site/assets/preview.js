var St=Object.defineProperty;var Rt=(o,e)=>{for(var t in e)St(o,t,{get:e[t],enumerable:!0})};window.HW={DIAMETER:55,DEPTH:15.05,TP_DIAMETER:48.96,AA_DIAMETER:43.76,BACK_PAD_RADIUS:18,BUTTON_RADIAL_TOP:28,CLEARANCE:.3,FRONT_OPENING_RADIUS:24.85,PROFILE:[[23.732,0],[24.295,.135],[24.84,.305],[25.284,.676],[25.679,1.097],[26.044,1.545],[26.33,2.047],[26.599,2.553],[26.845,3.071],[27.066,3.602],[27.202,4.151],[27.331,4.707],[27.452,5.271],[27.492,5.847],[27.504,6.426],[27.5,7.005],[27.445,7.579],[27.354,8.145],[27.242,8.707],[27.08,9.259],[26.867,9.792],[26.625,10.313],[26.367,10.827],[26.058,11.316],[25.708,11.776],[25.315,12.199],[24.864,12.559],[24.415,12.906],[23.964,13.26],[23.482,13.581],[22.996,13.895],[22.505,14.202],[21.974,14.431],[21.435,14.642],[20.879,14.789],[20.306,14.869],[19.733,14.95],[19.157,15.008],[18.579,15.029],[18,15.05]],PORTS:{buttons:[{name:"button_long",angle:40,depth:4.9,tangential:9.081,axial:3.2,radial_top:28},{name:"button_short",angle:-39.99,depth:4.9,tangential:5.539,axial:3.2,radial_top:28}],usb:{name:"usb_c",angle:-90,depth:6.59,tangential:8.94,axial:3.26,radial_top:27.5},usb_plug_overmold:[12.35,6.5],usb_clearance:.5,mics:[{name:"mic_0",angle:117,depth:4.3,tangential:1.2,axial:1.2,radial_top:27.4},{name:"mic_1",angle:-117,depth:4.3,tangential:1.2,axial:1.2,radial_top:27.4}],mic_channel_d:2,speaker:[{name:"spk_0",angle:-9.275254961646882,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_1",angle:-4.637627480823441,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_2",angle:0,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_3",angle:4.637627480823441,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_4",angle:9.275254961646882,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34}],speaker_channel_d:2,speaker_channel_angle:35,lanyard:{name:"lanyard",angle:90,depth:6.45,tangential:6.59,axial:1.8,radial_top:27.5},lanyard_margin:.7,button_cfg:{pocket:.35,membrane:.7,ring:1.4,elevation:.6,nub_gap:.15},opening_chamfer_deg:35,lip_depth:.6,scoops:{blend:3,floor_blend:1.5,features:{button_long:[8.5,5,10],button_short:[6.5,5,10],usb:[10,7,14],lanyard:[5.5,4.5,9],mic_0:[3,3,6],mic_1:[3,3,6],speaker:[6.5,3,7.5]}},round_openings:{usb:[13.35,7.5,1],lanyard:[8,3.2,.8]}}};window.SHADER_VS=`#version 300 es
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
`;window.CaseSDF=(()=>{"use strict";let o=window.HW,e=o.DEPTH/2,t=o.DIAMETER/2,s=64,i=[[0,e],...o.PROFILE.map(([n,u])=>[n,e-u]),[0,-e]],a={kugel:{code:0,label:"Kugel",size:[["Radius",0,1,60]],def:{size:[10,10,10]}},oval:{code:1,label:"Oval",size:[["Radius X",0,1,60],["Radius Y",1,1,60],["Radius Z",2,1,60]],def:{size:[6,14,6]}},halbkugel:{code:2,label:"Halbkugel",size:[["Radius X",0,1,60],["Radius Y",1,1,60],["Tiefe",2,1,60]],def:{size:[10,10,10],round:1.5},round:!0},dreieck:{code:3,label:"Dreieck",size:[["Breite",0,2,120],["H\xF6he",1,2,120],["Tiefe",2,1,60]],def:{size:[20,16,10],round:2,taper:1,skew:0},round:!0,tri:!0},kapsel:{code:4,label:"Kapsel",size:[["Radius",0,1,40],["L\xE4nge",1,0,120]],def:{size:[5,16,5]}},box:{code:5,label:"Box",size:[["Breite",0,1,120],["H\xF6he",1,1,120],["Tiefe",2,1,120]],def:{size:[16,16,10],round:2},round:!0},scheibe:{code:6,label:"Scheibe",size:[["Radius",0,1,60],["Dicke",2,.5,60]],def:{size:[10,10,4],round:1},round:!0}},l={K:.7,blend:!0,core:!0,bezel:+(t-o.FRONT_OPENING_RADIUS).toFixed(2),device:!0,grid:!0,shellWall:1.8,shellLip:1,shellRoundFront:3,shellRoundBack:3,shellBlend:1.5,body:"hull",frontLen:99,bodyExtra:0,anchorOffset:10,ports:!0,lanyard:!0,btnHeight:1.5,btnGrooveDepth:2,backHole:!1,backHoleD:20,matColor:"#ece6dc",matClear:0,matGloss:.3},d=[["Natur","#ece6dc",0],["Wei\xDF","#f4f3ef",0],["Schwarz","#2a2b2e",0],["Grau","#9a9ca0",0],["Rot","#d8443a",0],["Orange","#ef8a2c",0],["Gelb","#f3d23a",0],["Gr\xFCn","#4fb569",0],["Blau","#3f7fd4",0],["Rosa","#f2a5c0",0],["Klar","#f2f6f7",.85],["Transp. Gelb","#e7f23a",.7],["Transp. Blau","#5aa0ee",.7],["Transp. Gr\xFCn","#6fe07a",.7],["Transp. Rot","#ee5a5a",.7]];function f(n,u){let h=a[n].def;return Object.assign({name:a[n].label,type:n,mirror:!1,op:"add",anchor:!1,pos:[0,0,0],size:h.size.slice(),rot:[0,0,0],round:h.round||0,taper:h.taper??1,skew:h.skew??0},u)}function v(n){let u={...n.globals||{}};return u.body===void 0&&n.shapes.some(h=>h.type==="halbkugel"&&h.name==="K\xF6rper")&&(u.body="off"),u.body==="behind"&&(u.body="hull",u.frontLen=99),u.body==="front"&&(u.body="hull",u.frontLen=0,u.bodyRound!=null&&(u.shellRoundFront=u.bodyRound)),delete u.bodyRound,{globals:{...l,...u},shapes:n.shapes.filter(h=>a[h.type]).slice(0,s).map(h=>f(h.type,h))}}function m(n,u,h,r){let c=Math.sqrt(Math.max(h*h-r*r,0));if(u>r)return n<=c?u-r:Math.hypot(n-c,u-r);let y=Math.hypot(n,u);return y>h?u*h/y<=r?y-h:Math.hypot(n-c,u-r):Math.max(y-h,u-r)}function x(n,u,h,r){return r<0?m(n,u,h,r):u<=0?Math.max(Math.hypot(n,u)-h,u-r):u<=r?Math.max(n-h,u-r):n<=h?u-r:Math.hypot(n-h,u-r)}function w(n,u,h,r,c,y){return y=Math.min(y,h*.45),x(n,u-r,h-y,c-y-r)-y}function D(n){let u=o.CLEARANCE,h=n.shellWall,r=e+n.shellLip,c=-e-u-h,y=Math.max(...o.PROFILE.map(z=>z[0]))+u+h,E=r-c;if(n.body==="off")return{zf:r,zb:c,rmin:y,depthMin:E,R:y,zc:c,L:E,total:E,anchor:c};let b=Math.max(0,Math.min(n.frontLen,E)),T=r-b,g=n.shellRoundFront,_=i.map(([,z])=>Math.min(u+h,n.shellLip+(e-z))),k=z=>i.every(([V,ne],j)=>w(V,ne,z,T,r,g)<=-_[j]+1e-6),q=10,B=200;for(let z=0;z<50;z++){let V=(q+B)/2;k(V)?B=V:q=V}let $=B+n.bodyExtra;return{zf:r,zb:c,rmin:y,depthMin:E,R:$,zc:T,L:b,rf:g,total:b+$,anchor:b>.5?T:r-n.anchorOffset}}function A(n,u){let h=D(n),r=e-u.depth;if(n.body==="off")return h.rmin;let c=20,y=80;for(let E=0;E<40;E++){let b=(c+y)/2;w(b,r,h.R,h.zc,h.zf,n.shellRoundFront)>0?y=b:c=b}return(c+y)/2}function F(n){let u=o.PORTS.button_cfg;return new Float32Array(o.PORTS.buttons.map(h=>Math.max(A(n,h)-n.btnGrooveDepth,h.radial_top+u.pocket+u.membrane+.3)))}function C(n){return new Float32Array(o.PORTS.buttons.map(u=>A(n,u)))}function I(n,u,h){let r=n*Math.PI/180;return[u*Math.cos(r),u*Math.sin(r),e-h]}function ee({opaqueFace:n=!1}={}){let u=o.PORTS,h=u.button_cfg,r=p=>(+p).toFixed(4),c=p=>`float(${r(p)})`,y=(p,S,R,P,H)=>{let U=R/2-.05,Ie=`{ vec3 l = rimLocal(p, ${c(p.angle)}, ${c(p.depth)}, 26.0);
    float d2 = l.z > 0.0 ? sdRRect(l.xy, vec2(${c(S/2)}, ${c(R/2)}), ${c(U)}) : 1e3;
    f = smaxPoly(f, -d2, ${c(P)}); }`;return H?`  if (${H}) ${Ie}`:`  ${Ie}`},E=p=>[p.tangential+2*h.pocket-.4,p.axial+2*h.pocket-.4],b=u.buttons.map((p,S)=>{let[R,P]=E(p);return`  d = min(d, smaxPoly(padFoot(p, ${c(p.angle)}, ${c(p.depth)}, ${c(R)}, ${c(P)}, uBtnG[${S}] - 1.0), hullD(p) - uBtnH, min(uBtnH, 1.0) * 0.8));`}).join(`
`),T=u.buttons.map((p,S)=>{let[R,P]=E(p),H=R+2*h.ring,U=P+2*h.ring;return`  c = min(c, rimPrism(p, ${c(p.angle)}, ${c(p.depth)}, ${c(H)}, ${c(U)}, uBtnG[${S}], 90.0, ${c(U/2-.05)}));`}).join(`
`),[g,_]=u.usb_plug_overmold,k=u.usb_clearance,q=u.lanyard_margin,B=u.speaker_channel_angle*Math.PI/180,$=[`  c = min(c, rimPrism(p, ${c(u.usb.angle)}, ${c(u.usb.depth)}, ${c(g+2*k)}, ${c(_+2*k)}, 26.0, 60.0, ${c((_+2*k)/2-.2)}));`,`  if (uLanyard == 1) c = min(c, rimPrism(p, ${c(u.lanyard.angle)}, ${c(u.lanyard.depth)}, ${c(u.lanyard.tangential+2*q)}, ${c(u.lanyard.axial+2*q)}, 26.0, 60.0, ${c((u.lanyard.axial+2*q)/2-.1)}));`,...u.mics.map(p=>{let S=p.angle*Math.PI/180,R=[Math.cos(S),Math.sin(S),0];return`  c = min(c, channel(p, vec3(${I(p.angle,26.6,p.depth).map(c)}), vec3(${R.map(c)}), 30.0, ${c(u.mic_channel_d/2)}));`}),...u.speaker.map(p=>{let S=p.angle*Math.PI/180,R=[Math.cos(B)*Math.cos(S),Math.cos(B)*Math.sin(S),Math.sin(B)];return`  c = min(c, channel(p, vec3(${I(p.angle,27,p.depth).map(c)}), vec3(${R.map(c)}), 45.0, ${c(u.speaker_channel_d/2)}));`}),(()=>{let p=u.speaker,S=Math.abs(p[4].angle-p[0].angle)*Math.PI/180*27.2;return`  c = min(c, rimPrism(p, ${c(p[2].angle)}, ${c(p[2].depth)}, ${c(S+2)}, 2.6, 26.4, ${c(27.5+o.CLEARANCE+.25)}, 1.2));`})(),...u.buttons.map(p=>`  c = min(c, rimPrism(p, ${c(p.angle)}, ${c(p.depth)}, ${c(p.tangential+2*h.pocket)}, ${c(p.axial+2*h.pocket)}, 26.0, ${c(p.radial_top+h.pocket)}, 1.2));`)].join(`
`),z=u.buttons.map((p,S)=>{let[R,P]=E(p),H=R+2*h.ring,U=P+2*h.ring;return`  c = min(c, rimPrism(p, ${c(p.angle)}, ${c(p.depth)}, ${c(H)}, ${c(U)}, 26.0, uBtnG[${S}] - MEMBRANE, 1.6));`}).join(`
`),V=u.buttons.map((p,S)=>{let[R,P]=E(p),H=R+2*h.ring,U=P+2*h.ring;return[`  c = min(c, max(rimPrism(p, ${c(p.angle)}, ${c(p.depth)}, ${c(H)}, ${c(U)}, uBtnG[${S}], 90.0, ${c(U/2-.05)}),`,`                -rimPrism(p, ${c(p.angle)}, ${c(p.depth)}, ${c(R)}, ${c(P)}, 26.0, 91.0, ${c(P/2-.05)})));`].join(`
`)}).join(`
`),ne=u.buttons.map((p,S)=>{let[R,P]=E(p),H=R+2*h.ring+3,U=P+2*h.ring+4;return`  { vec3 l = rimLocal(p, ${c(p.angle)}, ${c(p.depth)}, 0.0);
    if (abs(l.x) < ${c(H/2)} && abs(l.y) < ${c(U/2)} && l.z > uBtnG[${S}] - 1.5) return ${S+1}; }`}).join(`
`),j=u.buttons.map((p,S)=>`  d = min(d, rimPrism(p, ${c(p.angle)}, ${c(p.depth)}, ${c(Math.max(2.4,.6*p.tangential))}, 2.0, ${c(p.radial_top+h.nub_gap)}, uBtnG[${S}] - MEMBRANE + 0.05, 0.8));`).join(`
`),_t=`const float LIP_DEPTH = ${c(u.lip_depth)};
const float MEMBRANE = ${c(h.membrane)};
const float CHAMFER = ${c(Math.tan(u.opening_chamfer_deg*Math.PI/180))};
`,kt=`float portRound(vec3 p, float f) {
${y(u.usb,...u.round_openings.usb)}
${y(u.lanyard,...u.round_openings.lanyard,"uLanyard == 1")}
  return f;
}
float portPads(vec3 p) {
  float d = 1e5;
${b}
  return d;
}
float portClear(vec3 p) {
  float c = 1e5;
${T}
  return c;
}
float portExact(vec3 p) {
  float c = 1e5;
${$}
  return c;
}
float portNubs(vec3 p) {
  float d = 1e5;
${j}
  return d;
}
float portShafts(vec3 p) {
  float c = 1e5;
${z}
  return c;
}
float portGrooves(vec3 p) {
  float c = 1e5;
${V}
  return c;
}
int portButtonAt(vec3 p) {
${ne}
  return 0;
}
`;return window.SHADER_FS.replace("// @DEFINES@",n?"#define CASE_FACE_OPAQUE":"").replace("// @CONSTS@",_t).replace(/\/\/ @PORTS@.*\n/,kt)}function vt(n){let[u,h,r]=n.map(k=>k*Math.PI/180),c=Math.cos(u),y=Math.sin(u),E=Math.cos(h),b=Math.sin(h),T=Math.cos(r),g=Math.sin(r),_=[[T*E,T*b*y-g*c,T*b*c+g*y],[g*E,g*b*y+T*c,g*b*c-T*y],[-b,E*y,E*c]];return[0,1,2].map(k=>[_[0][k],_[1][k],_[2][k]])}let ye=(n,u)=>Math.hypot(n[0]-u[0],n[1]-u[1]);function yt(n){let u=n.size[0],h=n.size[1],r=[[n.skew*u/2,2*h/3],[-u/2,-h/3],[u/2,-h/3]],c=[ye(r[1],r[2]),ye(r[2],r[0]),ye(r[0],r[1])],y=c[0]+c[1]+c[2],E=[0,1].map(k=>(c[0]*r[0][k]+c[1]*r[1][k]+c[2]*r[2][k])/y),b=y/2,T=Math.sqrt(Math.max(b*(b-c[0])*(b-c[1])*(b-c[2]),1e-9))/b,g=Math.min(n.round,T*.9),_=1-g/T;return{v:r.map(k=>[E[0]+(k[0]-E[0])*_,E[1]+(k[1]-E[1])*_]),r:g,ymin:-h/3,ymax:2*h/3}}function bt(n){let u=D(n.globals);return n.shapes.map(h=>h.anchor?{...h,pos:[h.pos[0],h.pos[1],u.anchor+h.pos[2]]}:h)}function xt(n,u){u.fill(0);let h=bt(n);return h.forEach((r,c)=>{let y=c*32,E=a[r.type],b=r.type==="kugel"?[r.size[0],r.size[0],r.size[0]]:r.type==="scheibe"?[r.size[0],r.size[0],r.size[2]]:r.size,T=r.round;if(u.set([...r.pos,E.code,...b,0,r.taper,r.mirror?1:0,r.op==="cut"?1:0,0],y),vt(r.rot).forEach((g,_)=>u.set([...g,0],y+12+_*4)),E.tri){let g=yt(r);T=g.r,u.set([...g.v[0],...g.v[1],...g.v[2],g.ymin,g.ymax],y+24)}u[y+7]=T}),h.length}let wt=["uMarchLimits","uLightingLimits","uData","uN","uK","uBlend","uCore","uDevice","uGrid","uSel","uPick","uWin","uShell","uShellK","uBodyMode","uOuter","uClear","uPoly","uPorts","uLanyard","uBtnG","uBtnH","uBack","uBackR","uColor","uTransp","uGloss","uEmbed","uAA","uFaceOn","uBG","uKey","uFill","uGroundOn","uGround","uShadow","uPersp","uEye","uTan","uPickPx","uTarget","uDir","uRight","uUp","uHalf","uRes"];function Ne(n,u,h,r=!0){let c=n.createShader(u);if(n.shaderSource(c,h),n.compileShader(c),r&&!n.getShaderParameter(c,n.COMPILE_STATUS))throw new Error(n.getShaderInfoLog(c));return c}function ue(n,u,h,r=!0){let c=n.createProgram();for(let[y,E]of[[n.VERTEX_SHADER,u],[n.FRAGMENT_SHADER,h]]){let b=Ne(n,y,E,r);n.attachShader(c,b),n.deleteShader(b)}if(n.bindAttribLocation(c,0,"aPos"),n.linkProgram(c),r&&!n.getProgramParameter(c,n.LINK_STATUS))throw new Error(n.getProgramInfoLog(c));return c}function Oe(n){let u=n.createVertexArray();n.bindVertexArray(u);let h=n.createBuffer();return n.bindBuffer(n.ARRAY_BUFFER,h),n.bufferData(n.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),n.STATIC_DRAW),n.enableVertexAttribArray(0),n.vertexAttribPointer(0,2,n.FLOAT,!1,0,0),n.bindVertexArray(null),u}let Et=n=>{let u=/^#?([0-9a-f]{6})$/i.exec(n||"")?n.replace("#",""):"ece6dc";return[0,2,4].map(h=>parseInt(u.slice(h,h+2),16)/255)},be=n=>{let u=Math.hypot(...n)||1;return n.map(h=>h/u)};async function Tt(n,u){let h=ee(u),r=n.getExtension("KHR_parallel_shader_compile");if(!r)return xe(n,ue(n,window.SHADER_VS,h));let c=ue(n,window.SHADER_VS,h,!1);for(;!n.getProgramParameter(c,r.COMPLETION_STATUS_KHR);){if(n.isContextLost())throw new Error("WebGL context lost during shader compilation");await new Promise(y=>setTimeout(y,50))}if(!n.getProgramParameter(c,n.LINK_STATUS))throw new Error(n.getProgramInfoLog(c));return xe(n,c)}function xe(n,u=ue(n,window.SHADER_VS,ee())){n.useProgram(u);let h=Oe(n),r={};for(let b of wt)r[b]=n.getUniformLocation(u,b);n.uniform3i(r.uMarchLimits,4,300,o.PROFILE.length+2),n.uniform4i(r.uLightingLimits,5,72,80,120),n.uniform2fv(r.uPoly,new Float32Array([[-30,e],...o.PROFILE.map(([b,T])=>[b,e-T]),[-30,-e]].flat())),n.uniform1i(r.uData,0);let c=n.createTexture();n.bindTexture(n.TEXTURE_2D,c),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.NEAREST),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.NEAREST);let y=new Float32Array(8*4*s),E=0;return{U:r,prog:u,upload(b){E=xt(b,y),n.activeTexture(n.TEXTURE0),n.bindTexture(n.TEXTURE_2D,c),n.texImage2D(n.TEXTURE_2D,0,n.RGBA32F,8,s,0,n.RGBA,n.FLOAT,y)},setScene(b,T={}){let g=b.globals,_=D(g);n.useProgram(u),n.activeTexture(n.TEXTURE0),n.bindTexture(n.TEXTURE_2D,c),n.uniform1i(r.uN,E),n.uniform1f(r.uK,g.K),n.uniform1i(r.uBlend,g.blend?1:0),n.uniform1i(r.uCore,g.core?1:0),n.uniform1i(r.uDevice,g.device?1:0),n.uniform1i(r.uGrid,0),n.uniform1i(r.uSel,-1),n.uniform1i(r.uPick,0),n.uniform1i(r.uEmbed,0),n.uniform1i(r.uFaceOn,0),n.uniform1i(r.uGroundOn,0),n.uniform1i(r.uPersp,0),n.uniform1f(r.uAA,o.AA_DIAMETER/2),n.uniform1f(r.uWin,t-g.bezel),n.uniform4f(r.uShell,g.shellWall,g.shellLip,g.shellRoundFront,g.shellRoundBack),n.uniform1f(r.uShellK,g.shellBlend),n.uniform1i(r.uBodyMode,g.body==="off"?0:1),n.uniform4f(r.uOuter,_.R,_.zc,_.zf,g.shellRoundFront),n.uniform1f(r.uClear,o.CLEARANCE),n.uniform1i(r.uPorts,g.ports?1:0),n.uniform1i(r.uLanyard,g.lanyard?1:0),n.uniform1fv(r.uBtnG,F(g)),n.uniform1f(r.uBtnH,g.btnHeight),n.uniform3f(r.uColor,...Et(g.matColor)),n.uniform1f(r.uTransp,g.matClear),n.uniform1f(r.uGloss,g.matGloss),n.uniform3fv(r.uBG,T.bg||[.98,.972,.957]),n.uniform1i(r.uBack,g.backHole?1:0),n.uniform1f(r.uBackR,g.backHoleD/2)},setOrtho({target:b,dir:T,right:g,up:_,half:k,width:q,height:B}){n.uniform1i(r.uPersp,0),n.uniform3fv(r.uTarget,b),n.uniform3fv(r.uDir,T),n.uniform3fv(r.uRight,g),n.uniform3fv(r.uUp,_),n.uniform1f(r.uHalf,k),n.uniform2f(r.uRes,q,B);let $=(z,V,ne)=>be([0,1,2].map(j=>z*T[j]+V*_[j]+ne*g[j]));n.uniform3fv(r.uKey,$(-.7,.65,-.45)),n.uniform3fv(r.uFill,$(-.5,-.2,.8))},setPersp({eye:b,dir:T,right:g,up:_,tan:k,width:q,height:B,key:$,fill:z}){n.uniform1i(r.uPersp,1),n.uniform3fv(r.uEye,b),n.uniform3fv(r.uTarget,b),n.uniform3fv(r.uDir,T),n.uniform3fv(r.uRight,g),n.uniform3fv(r.uUp,_),n.uniform1f(r.uTan,k),n.uniform1f(r.uHalf,1),n.uniform2f(r.uRes,q,B),n.uniform3fv(r.uKey,be($)),n.uniform3fv(r.uFill,be(z))},draw(){n.useProgram(u),n.bindVertexArray(h),n.drawArrays(n.TRIANGLES,0,3),n.bindVertexArray(null)}}}return{HW:o,ZF:e,R_DEV:t,MAX:s,TYPES:a,GLOBAL_DEFAULTS:l,FILAMENTS:d,shape:f,normalize:v,outer2:w,bodyGeo:D,baseR:A,btnGroove:F,btnBase:C,rimPointJS:I,fragmentSource:ee,createRenderer:xe,createRendererAsync:Tt,program:ue,screenVAO:Oe,compile:Ne}})();var Be={version:1,globals:{K:.5,blend:!0,core:!0,bezel:3,device:!0,grid:!0,shellWall:2,shellLip:2,shellRoundFront:4,shellRoundBack:0,shellBlend:8,body:"hull",frontLen:8,bodyExtra:0,anchorOffset:10,ports:!0,lanyard:!0,btnHeight:3,btnGrooveDepth:2,backHole:!1,backHoleD:20,matColor:"#e7f23a",matClear:0,matGloss:.3,scoops:!0},shapes:[{name:"Ohr",type:"oval",mirror:!0,op:"add",anchor:!1,pos:[-12,16,-8],size:[12,32,12],rot:[-12,0,32],round:4,taper:.4,skew:-.25},{name:"Arm",type:"oval",mirror:!0,op:"add",anchor:!1,pos:[-20,2,-8],size:[12,24,12],rot:[0,0,-60],round:0,taper:1,skew:0},{name:"Fu\xDF",type:"halbkugel",mirror:!0,op:"add",anchor:!1,pos:[-18,-32,-16],size:[14,14,12],rot:[110,0,0],round:0,taper:1,skew:0}]};var Re={};Rt(Re,{STORE:()=>Q,TEMPLATES:()=>ke,applyTemplate:()=>qt,canRedo:()=>It,canUndo:()=>Ot,change:()=>He,commit:()=>Se,deleteDesign:()=>Kt,designId:()=>Ye,edit:()=>$e,exportScene:()=>Xe,getActiveDesign:()=>Ke,getDesigns:()=>$t,getScene:()=>Ct,getShapeVersion:()=>Ft,getVersion:()=>zt,initScene:()=>Lt,isDirty:()=>Vt,makeDefaultDesign:()=>Yt,openDesign:()=>Xt,redo:()=>Ut,refreshDesigns:()=>de,replace:()=>Gt,saveDesign:()=>Wt,subscribe:()=>Nt,undo:()=>Bt});var G=window.CaseSDF,Q="companion-form-editor-v1",Mt=200,Te=new Set,L=null,N="",W=[],se=[],Ge=0,qe=0,Dt=["matColor","matClear","matGloss"],K=()=>JSON.stringify({globals:L.globals,shapes:L.shapes}),Pt=o=>{let e={...o.globals};return Dt.forEach(t=>delete e[t]),JSON.stringify({g:e,shapes:o.shapes})},Ue="";function J(){Ge++;let o=Pt(L);o!==Ue&&(Ue=o,qe++),Te.forEach(e=>e())}var we=()=>[G.shape("dreieck",{name:"Ohr",mirror:!0,anchor:!0,pos:[-12,28,0],size:[32,24,16],rot:[0,0,20],skew:-.25,taper:.2,round:4}),G.shape("oval",{name:"Arm",mirror:!0,anchor:!0,pos:[-30,0,0],size:[8,16,8],rot:[0,0,-24]}),G.shape("halbkugel",{name:"Fu\xDF",mirror:!0,anchor:!0,pos:[-20,-38,0],size:[12,12,12],rot:[90,0,0],round:2})],Ee={shellRoundFront:0,shellRoundBack:0,shellBlend:10},ke={A:()=>({globals:{...Ee,body:"hull",frontLen:99},shapes:we()}),H:()=>({globals:{...Ee,body:"hull",frontLen:9,shellRoundFront:4},shapes:we()}),B:()=>({globals:{...Ee,body:"hull",frontLen:0,shellRoundFront:8,anchorOffset:10},shapes:we()}),N:()=>({globals:{body:"hull",frontLen:0,shellRoundFront:3,shellBlend:1.5},shapes:[]})};async function Lt(){if(L)return L;try{let o=JSON.parse(localStorage.getItem(Q));o&&Array.isArray(o.shapes)&&(L=G.normalize(o))}catch{}if(!L){let o=await fetch("/case/scene-default.json").catch(()=>null),e=o?.ok?await o.json():null;L=e?G.normalize(e):(()=>{let t=ke.A();return{globals:{...G.GLOBAL_DEFAULTS,...t.globals},shapes:t.shapes}})(),localStorage.setItem(Q,K())}return N=K(),window.addEventListener("storage",o=>{if(!(o.key!==Q||!o.newValue||o.newValue===N))try{L=G.normalize(JSON.parse(o.newValue)),N=K(),J()}catch{}}),J(),L}var Ct=()=>L,zt=()=>Ge,Ft=()=>qe;function Nt(o){return Te.add(o),()=>Te.delete(o)}function He(o){o(L),J()}function Se(){let o=K();o!==N&&(W.push(N),W.length>Mt&&W.shift(),se=[],N=o,localStorage.setItem(Q,o),J())}function $e(o){He(o),Se()}function Ve(o){L=G.normalize(JSON.parse(o)),N=o,localStorage.setItem(Q,o),J()}var Ot=()=>W.length>0,It=()=>se.length>0;function Bt(){W.length&&(se.push(N),Ve(W.pop()))}function Ut(){se.length&&(W.push(N),Ve(se.pop()))}function Gt(o){L=G.normalize(o),Se(),J()}function qt(o){let e=ke[o]();$e(t=>{t.shapes=e.shapes,t.globals={...t.globals,...e.globals}})}var Xe=()=>({version:1,...JSON.parse(K())}),_e="companion-case-design",te=[],Z=localStorage.getItem(_e)||null,Y=null,oe=(o,e)=>fetch(o,e).then(async t=>{let s=await t.json().catch(()=>({}));if(!t.ok||s.ok===!1)throw new Error(s.error||`HTTP ${t.status}`);return s}),We=(o,e,t)=>oe(o,{method:e,headers:{"Content-Type":"application/json"},body:JSON.stringify(t)}),Ht=o=>JSON.stringify({globals:o.globals,shapes:o.shapes}),$t=()=>te,Ke=()=>te.find(o=>o.id===Z)??null,Vt=()=>!!Y&&Y!==K(),Ye=o=>o.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/ß/g,"ss").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40)||"form";function he(o){Z=o,o?localStorage.setItem(_e,o):localStorage.removeItem(_e)}async function de(){if(te=await oe("/api/case-designs").catch(()=>te),Z&&!te.some(o=>o.id===Z)&&(he(null),Y=null),Z&&Y===null){let o=await oe(`/api/case-designs/${Z}`).catch(()=>null);o&&(Y=Ht(G.normalize(o)))}return J(),te}async function Xt(o){let e=await oe(`/api/case-designs/${o}`);L=G.normalize(e),N=K(),Y=N,W=[],se=[],localStorage.setItem(Q,N),he(o),J()}async function Wt(o){let e=Ke(),t=(o??e?.name??"").trim();if(!t)throw new Error("name missing");let s=o?Ye(t):e.id;return await We(`/api/case-designs/${s}`,"PUT",{name:t,scene:Xe()}),Y=K(),he(s),await de(),s}async function Kt(o){await oe(`/api/case-designs/${o}`,{method:"DELETE"}),o===Z&&(he(null),Y=null),await de()}async function Yt(o){let e=await We(`/api/case-designs/${o}`,"POST",{});return await de(),e}function Je(o){return new ImageData(new Uint8ClampedArray(o.memory.buffer,o.framebuffer(),480*480*4),480,480)}function je(o,e,t){return o.render()?(e.putImageData(t,0,0),!0):!1}function Ze(o,e,t){let s=(i,a)=>Math.min(a-1,Math.max(0,Math.round(i*a)));return{x:s(.5+o/(2*t),480),y:s(.5-e/(2*t),480),inside:Math.hypot(o,e)<=t}}var ae=window.CaseSDF,it=window.HW,me=ae.ZF,Qe=it.AA_DIAMETER/2,Jt=450,jt=160,ie=Math.tan(24/2*Math.PI/180),et=[-.45,.65,.7],tt=[.8,-.2,.5],st=[90,600],Zt=8e6,nt=[.5,.71,1,1.41,2],Qt=24,es=14,ts={front:[0,.12,1],side:[1,.1,.02],back:[0,.18,-1],iso:[.75,.35,.9]},ss=`#version 300 es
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
`,ns=(o,e)=>[o[0]-e[0],o[1]-e[1],o[2]-e[2]],Ae=(o,e,t=1)=>[o[0]+e[0]*t,o[1]+e[1]*t,o[2]+e[2]*t],os=(o,e)=>o[0]*e[0]+o[1]*e[1]+o[2]*e[2],ot=(o,e)=>[o[1]*e[2]-o[2]*e[1],o[2]*e[0]-o[0]*e[2],o[0]*e[1]-o[1]*e[0]],pe=o=>{let e=Math.hypot(...o)||1;return o.map(t=>t/e)},X=(o,e)=>o?[0,1,2].map(t=>o[0][t]*e[0]+o[1][t]*e[1]+o[2][t]*e[2]):e.slice(),is=(o,e)=>o?o.map(t=>os(t,e)):e.slice();function as(o){let e=o.map(l=>l[2]),t=-Math.atan2(e[0],e[2]),s=Math.cos(t),i=Math.sin(t);return[[s,0,i],[0,1,0],[-i,0,s]].map(l=>[0,1,2].map(d=>l[0]*o[0][d]+l[1]*o[1][d]+l[2]*o[2][d]))}var fe=class{constructor({engine:e,onStatus:t,scene:s=Re,loadPose:i,validateScene:a,allowZoom:l=!0,showGround:d=!0}){this.engine=e,this.onStatus=t,this.scene=s,this.loadPose=i,this.validateScene=a,this.allowZoom=l,this.showGround=d,this.canvas=document.createElement("canvas"),this.canvas.setAttribute("role","img"),this.canvas.tabIndex=0,this.pose={R:null,Rq:null,groundY:-40},this.posedOn=!0,this.cam={yaw:0,pitch:.12,dist:300,target:[0,0,0]},this.dirty=!0,this.moving=!1,this.running=!1,this.checking=!1,this.checkAgain=!1,this.lastKey="",this.bg=[.06,.07,.09]}status(e,t){this.onStatus?.({key:e,vars:t})}async mount(e,t){this.container=e,this.canvas.setAttribute("aria-label",t),e.append(this.canvas),this.ro||(this.canvas.addEventListener("webglcontextlost",i=>{i.preventDefault(),cancelAnimationFrame(this.raf),this.status("case3d.contextLost")}),this.canvas.addEventListener("webglcontextrestored",async()=>{this.gl=null;try{await this.initGL(),this.uploaded=-1,this.dirty=!0,this.running&&this.loop(),this.status("case3d.contextRestored")}catch{this.status("case.noWebgl")}}),this.ro=new ResizeObserver(()=>this.resize()));let s=this.mountId=Symbol();!this.gl&&(this.pendingGL??=this.initGL().finally(()=>{this.pendingGL=null}),await this.pendingGL,this.mountId!==s)||(this.ro.observe(e),this.unsub=this.scene.subscribe?.(()=>{this.dirty=!0,this.useSceneMaterial().catch(()=>this.status("case.noWebgl")),this.validateScene&&this.scene.getShapeVersion()!==this.checkedShape&&(clearTimeout(this.checkT),this.checkT=setTimeout(()=>this.check(),1500))}),this.running=!0,this.uploaded=-1,this.started||(this.started=!0,this.bindInput(),this.loadPose?.().then(i=>{i&&this.setPose(i)}).catch(()=>{}),this.setCam("front")),this.resize(),this.loop(),this.check())}unmount(){this.mountId=null,this.running=!1,cancelAnimationFrame(this.raf),this.unsub?.(),this.ro?.disconnect(),this.canvas.remove()}setBackground(e){this.bg=e,this.dirty=!0}async check(e=!1){if(!this.validateScene||!this.scene.getScene())return;let t=this.scene.getShapeVersion();if(!(!e&&t===this.checkedShape)){if(this.checking){this.checkAgain=!0;return}this.checking=!0,this.checkedShape=t,this.status("case3d.checking");try{let s=await this.validateScene();this.setPose(s.qa),this.onStatus?.({summary:s.summary})}catch(s){this.status("case3d.checkFailed",{error:s.message})}finally{this.checking=!1,this.checkAgain&&(this.checkAgain=!1,this.check())}}}setPose(e){let t=e?.stability,s=t?._R?as(t._R):null;this.pose={R:t?.stands?s:null,Rq:s,groundY:t?._ground_y??-40},this.aimTarget(),this.dirty=!0}posed(){return this.posedOn&&this.pose.R?this.pose.R:null}setPosed(e){this.posedOn=e,this.aimTarget(),this.dirty=!0}aimTarget(){let e=this.scene.getScene(),t=e?ae.bodyGeo(e.globals):{zf:me,zc:0,R:30},s=e?.globals.body==="off"?t.zb:t.zc-t.R;this.cam.target=is(this.posed(),[0,0,(t.zf+s)/2])}setCam(e){let t=pe(ts[e]);Object.assign(this.cam,{yaw:Math.atan2(t[0],t[2]),pitch:Math.asin(t[1]),dist:300}),this.aimTarget(),this.dirty=!0}async initGL(){let e=this.canvas.getContext("webgl2",{antialias:!0,alpha:!0,premultipliedAlpha:!0});if(!e)throw new Error("WebGL 2 unavailable");this.renderers=new Map;let t=this.opaqueScene();this.R=await this.rendererFor(e,t),this.gl=e;let s=ae.program(e,window.SHADER_VS,ss),i={};for(let l of["uCol","uAux","uFace","uRes","uEye","uDir","uRight","uUp","uTan","uAA","uZF","uBright"])i[l]=e.getUniformLocation(s,l);e.useProgram(s),e.uniform1i(i.uCol,1),e.uniform1i(i.uAux,2),e.uniform1i(i.uFace,3),this.comp={prog:s,U:i,vao:ae.screenVAO(e)},this.faceTex=e.createTexture(),e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,this.faceTex),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let a=e.getExtension("EXT_texture_filter_anisotropic");a&&e.texParameterf(e.TEXTURE_2D,a.TEXTURE_MAX_ANISOTROPY_EXT,e.getParameter(a.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),this.cache=null,this.pickFbo=null,this.pickTex=null}opaqueScene(){return(this.scene.getScene()?.globals.matClear??0)<=.001}rendererFor(e,t){return this.renderers.has(t)||this.renderers.set(t,ae.createRendererAsync(e,{opaqueFace:t})),this.renderers.get(t)}async useSceneMaterial(){let e=this.gl,t=this.renderers,s=this.opaqueScene();if(!e||e.isContextLost())return;let i=await this.rendererFor(e,s);t!==this.renderers||s!==this.opaqueScene()||this.R===i||(this.R=i,this.uploaded=-1,this.dirty=!0)}cacheTarget(e,t){let s=this.gl;if(this.cache&&this.cache.w===e&&this.cache.h===t)return this.cache;this.cache&&(s.deleteFramebuffer(this.cache.fbo),this.cache.tex.forEach(l=>s.deleteTexture(l)));let i=s.createFramebuffer();s.bindFramebuffer(s.FRAMEBUFFER,i);let a=[0,1].map(l=>{let d=s.createTexture();return s.activeTexture(s.TEXTURE1+l),s.bindTexture(s.TEXTURE_2D,d),s.texImage2D(s.TEXTURE_2D,0,s.RGBA8,e,t,0,s.RGBA,s.UNSIGNED_BYTE,null),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.LINEAR_MIPMAP_LINEAR),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MAG_FILTER,s.LINEAR),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE),s.framebufferTexture2D(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+l,s.TEXTURE_2D,d,0),d});return s.drawBuffers([s.COLOR_ATTACHMENT0,s.COLOR_ATTACHMENT1]),s.bindFramebuffer(s.FRAMEBUFFER,null),this.cache={fbo:i,tex:a,w:e,h:t},this.cache}resize(){let e=Math.min(devicePixelRatio||1,2),t=Math.round(this.container.clientWidth*e),s=Math.round(this.container.clientHeight*e);!t||!s||this.canvas.width===t&&this.canvas.height===s||(this.canvas.width=t,this.canvas.height=s,this.dirty=!0)}camera(){let e=this.cam,t=this.posed(),s=[Math.cos(e.pitch)*Math.sin(e.yaw),Math.sin(e.pitch),Math.cos(e.pitch)*Math.cos(e.yaw)],i=this.allowZoom?1:Math.max(1,this.canvas.height/Math.max(1,this.canvas.width)),a=Ae(e.target,s,e.dist*i),l=pe(ns(e.target,a)),d=pe(ot(l,[0,1,0])),f=ot(d,l);return{R:t,eye:X(t,a),dir:X(t,l),right:X(t,d),up:X(t,f)}}renderCase(){let e=this.gl,t=this.R,s=t.U,i=this.camera(),a=this.scene.getScene();this.uploaded!==this.scene.getShapeVersion()&&(t.upload(a),this.uploaded=this.scene.getShapeVersion());let l=this.canvas.width*this.canvas.height,d=Math.max(1,Math.min(2,Math.sqrt(Zt/Math.max(1,l)))),f=this.moving?Math.min(nt[this.moveStep??2],d):d,v=this.cacheTarget(Math.max(1,Math.round(this.canvas.width*f)),Math.max(1,Math.round(this.canvas.height*f)));e.bindFramebuffer(e.FRAMEBUFFER,v.fbo),e.viewport(0,0,v.w,v.h),t.setScene(a,{bg:this.bg}),t.setPersp({...i,tan:ie,width:v.w,height:v.h,key:X(i.R,et),fill:X(i.R,tt)}),e.uniform1i(s.uDevice,1),e.uniform1i(s.uFaceOn,1),i.R&&this.showGround&&(e.uniform1i(s.uGroundOn,1),e.uniform4f(s.uGround,...X(i.R,[0,1,0]),-this.pose.groundY),e.uniform1f(s.uShadow,.45)),t.draw(),e.bindFramebuffer(e.FRAMEBUFFER,null);for(let m=0;m<2;m++)e.activeTexture(e.TEXTURE1+m),e.bindTexture(e.TEXTURE_2D,v.tex[m]),e.generateMipmap(e.TEXTURE_2D)}composite(){let e=this.gl,{prog:t,U:s,vao:i}=this.comp,a=this.camera();e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,this.faceTex),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,this.engine.canvas),e.generateMipmap(e.TEXTURE_2D),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,this.cache.tex[0]),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,this.cache.tex[1]),e.viewport(0,0,this.canvas.width,this.canvas.height),e.useProgram(t),e.uniform2f(s.uRes,this.canvas.width,this.canvas.height),e.uniform3fv(s.uEye,a.eye),e.uniform3fv(s.uDir,a.dir),e.uniform3fv(s.uRight,a.right),e.uniform3fv(s.uUp,a.up),e.uniform1f(s.uTan,ie),e.uniform1f(s.uAA,Qe),e.uniform1f(s.uZF,me),e.uniform1f(s.uBright,this.engine.x.output_brightness()/100),e.bindVertexArray(i),e.drawArrays(e.TRIANGLES,0,3),e.bindVertexArray(null)}moved(){this.moving=!0,this.dirty=!0,clearTimeout(this.idleT),this.idleT=setTimeout(()=>{this.moving=!1,this.dirty=!0},160)}adaptMove(e){let t=this.lastFrame?e-this.lastFrame:0;if(this.lastFrame=e,!this.moving||!t||t>250){this.frameSum=0,this.frameCount=0;return}if(this.frameSum=(this.frameSum||0)+t,++this.frameCount<8)return;let s=this.frameSum/this.frameCount;this.frameSum=0,this.frameCount=0;let i=this.moveStep??2;s>Qt&&i>0?this.moveStep=i-1:s<es&&i<nt.length-1&&(this.moveStep=i+1)}loop(){this.running&&(this.raf=requestAnimationFrame(e=>this.loop(e)),this.adaptMove(performance.now()),!(!this.gl||this.gl.isContextLost()||!this.scene.getScene()||!this.engine.x)&&(this.resize(),(this.dirty||!this.cache)&&(this.dirty=!1,this.renderCase()),this.composite()))}rayAt(e){let t=this.canvas.getBoundingClientRect(),s=this.camera(),i=(e.clientX-t.left-t.width/2)/(t.height/2),a=-(e.clientY-t.top-t.height/2)/(t.height/2);return{eye:s.eye,rd:pe(Ae(Ae(s.dir,s.right,i*ie),s.up,a*ie))}}displayPx(e){let{eye:t,rd:s}=this.rayAt(e);if(t[2]<=me||s[2]>-.001)return null;let i=(me-t[2])/s[2],a=t[0]+s[0]*i,l=t[1]+s[1]*i;return Ze(a,l,Qe)}caseButton(e){let t=this.gl;if(!t||!this.scene.getScene()?.globals.ports)return null;let s=this.canvas.getBoundingClientRect(),i=(e.clientX-s.left)*this.canvas.width/s.width,a=this.canvas.height-(e.clientY-s.top)*this.canvas.height/s.height;this.pickFbo||(this.pickFbo=t.createFramebuffer(),this.pickTex=t.createTexture(),t.activeTexture(t.TEXTURE4),t.bindTexture(t.TEXTURE_2D,this.pickTex),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,1,1,0,t.RGBA,t.UNSIGNED_BYTE,null),t.bindFramebuffer(t.FRAMEBUFFER,this.pickFbo),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,this.pickTex,0));let l=this.R,d=l.U,f=this.camera(),v=this.scene.getScene();this.uploaded!==this.scene.getShapeVersion()&&(l.upload(v),this.uploaded=this.scene.getShapeVersion()),t.bindFramebuffer(t.FRAMEBUFFER,this.pickFbo),t.viewport(0,0,1,1),l.setScene(v,{bg:this.bg}),l.setPersp({...f,tan:ie,width:this.canvas.width,height:this.canvas.height,key:X(f.R,et),fill:X(f.R,tt)}),t.uniform1i(d.uDevice,1),t.uniform1i(d.uPick,2),t.uniform2f(d.uPickPx,i,a),l.draw();let m=new Uint8Array(4);t.readPixels(0,0,1,1,t.RGBA,t.UNSIGNED_BYTE,m),t.bindFramebuffer(t.FRAMEBUFFER,null);let x=it.PORTS.buttons[m[0]-1];return x?x.angle>0?"right":"left":null}zoom(e){this.cam.dist=Math.max(st[0],Math.min(st[1],this.cam.dist*e)),this.moved()}bindInput(){let e=this.canvas,t=this.engine,s=null,i=null,a=null,l=null,d=new Map,f=()=>{clearTimeout(i),clearInterval(a),i=a=null};e.addEventListener("contextmenu",m=>m.preventDefault()),e.addEventListener("pointerdown",m=>{if(m.button!==0||!this.allowZoom&&d.size>0)return;try{e.setPointerCapture(m.pointerId)}catch{}if(d.set(m.pointerId,[m.clientX,m.clientY]),d.size>1){s="pinch";return}let x=this.displayPx(m);if(x?.inside){s="touch",t.audio(),t.x.touch(0,x.x,x.y);return}let w=this.caseButton(m);if(w){s="key",t.pressButton(w),i=setTimeout(()=>{a=setInterval(()=>t.holdButton(w),jt)},Jt),this.status(w==="right"?"case3d.keyRight":"case3d.keyLeft");return}s="orbit",l=[m.clientX,m.clientY]}),e.addEventListener("pointermove",m=>{let x=d.get(m.pointerId);if(!(d.size&&!x)){if(x&&d.set(m.pointerId,[m.clientX,m.clientY]),s==="touch"){let w=this.displayPx(m);w&&t.x.touch(1,w.x,w.y)}else if(s==="orbit"&&l)this.cam.yaw-=(m.clientX-l[0])*.01,this.cam.pitch=Math.max(-1.45,Math.min(1.45,this.cam.pitch+(m.clientY-l[1])*.01)),l=[m.clientX,m.clientY],this.moved();else if(s==="pinch"&&x&&d.size===2){let[w,D]=[...d.values()],A=[...d.entries()].find(([I])=>I!==m.pointerId)[1],F=Math.hypot(x[0]-A[0],x[1]-A[1]),C=Math.hypot(w[0]-D[0],w[1]-D[1]);F>0&&C>0&&this.zoom(F/C)}else if(!s){clearTimeout(this.hoverT);let w={clientX:m.clientX,clientY:m.clientY};this.hoverT=setTimeout(()=>{e.style.cursor=this.displayPx(w)?.inside||this.caseButton(w)?"pointer":"grab"},60)}}});let v=m=>{if(d.delete(m.pointerId)){if(s==="touch"){let x=this.displayPx(m)??{x:480/2,y:480/2};t.x.touch(2,x.x,x.y)}f(),(s!=="pinch"||d.size===0)&&(s=null,l=null)}};e.addEventListener("pointerup",v),e.addEventListener("pointercancel",v),this.allowZoom&&e.addEventListener("wheel",m=>{m.preventDefault(),this.zoom(Math.exp(m.deltaY*.0012))},{passive:!1}),e.addEventListener("keydown",m=>{let x={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[m.key],w={1:"front",2:"side",3:"back",4:"iso"};x?(m.preventDefault(),m.stopPropagation(),this.cam.yaw+=x[0],this.cam.pitch=Math.max(-1.45,Math.min(1.45,this.cam.pitch+x[1])),this.moved()):this.allowZoom&&["+","=","-"].includes(m.key)?this.zoom(m.key==="-"?1.1:.9):w[m.key]&&(m.stopPropagation(),this.setCam(w[m.key]))})}};var M={TAP:1,DOUBLE:2,SLEEP:3,WAKE:4,MENU_OPEN:5,MENU_CLOSE:6,MENU_PAGE:7,MENU_TICK:8,SETTINGS:9,AGENT_REQUEST:10,AGENT_DECISION:11,SHAKE:12,NOTE:13,SONG_END:14,MOOD:15,AGENT_DONE:16,EMOTION:17},rs=["none","chirp","trill","warm","question","surprise","sad","grumble","fanfare","wobble","sigh","shy"],cs={sing:0,volume_up:1,volume_down:2,mute:3,unmute:4,mute_toggle:5,brighter:6,darker:7},at={left:0,middle:1,right:2},rt=[["kiro","$ npm install --save-exact vite",!1],["codex","EDIT src/app.ts",!1],["kiro","$ pytest -q tests/test_face.py",!1],["codex","mcp__github__create_pull_request",!1]],ct=[["kiro","$ git push origin main",!0],["codex","$ rm -rf build dist",!0],["kiro","$ sudo chown -R me /usr/local",!0]];var ls=["hue","sat","lum"];var lt=/^[a-z][a-z0-9_]{0,31}$/,Me="aic-device-nvs",De=6e3,us=[{cmd:"unmute",re:/\b(unmute|ton (wieder )?an|sound on|stumm aus)\b/i},{cmd:"mute",re:/\b(mute|stumm|ton aus|sound off|ruhe|be quiet|silence)\b/i},{cmd:"brighter",re:/\b(heller|brighter|mehr licht|more light|helligkeit (hoch|rauf|mehr)|bright(ness)? up|turn up the (brightness|light))\b/i},{cmd:"darker",re:/\b(dunkler|darker|dimmer|dim|weniger licht|less light|helligkeit (runter|weniger)|bright(ness)? down|turn down the (brightness|light))\b/i},{cmd:"volume_up",re:/\b(lauter|louder|volume up|lautstärke (hoch|rauf|mehr)|turn (it )?up)\b/i},{cmd:"volume_down",re:/\b(leiser|quieter|softer|volume down|lautstärke (runter|weniger)|turn (it )?down)\b/i},{cmd:"sing",re:/\b(sing|singen|lied|song)\b/i}],ge=(o,e=4)=>Math.round(o*10**e)/10**e,Pe=o=>"#"+(o>>>0).toString(16).padStart(6,"0").slice(-6),O=o=>[...Array(o).keys()],hs=new TextDecoder;function ds(o){let e=parseInt(o.slice(1),16),t=(e>>16&255)/255,s=(e>>8&255)/255,i=(e&255)/255,a=Math.max(t,s,i),l=Math.min(t,s,i),d=a-l,f=(a+l)/2,v=0,m=0;return d>1e-6&&(m=f>.5?d/(2-a-l):d/(a+l),v=a===t?(s-i)/d+(s<i?6:0):a===s?(i-t)/d+2:(t-s)/d+4,v*=60),[v,m*100,f*100]}var ve=class{constructor(){this.x=null,this.canvas=document.createElement("canvas"),this.canvas.width=480,this.canvas.height=480,this.canvas.className="face-screen",this.ctx=this.canvas.getContext("2d"),this.listeners=new Map,this.t=e=>e,this.baseline="",this.baseValues=null,this.motion={tx:0,ty:0,spin:0,rock:0,shake:0},this.ac=null,this.noteCursor=0,this.reqId=1,this.sampleIdx=0,this.riskyIdx=0,this.agentLines=[],this.forwardToDevice=!1,this.voiceName=localStorage.getItem("aic.voiceName")||"Dot",this.voiceLang="de-DE",this.voiceOn=!1,this.wakeUntil=0,this.listenedFromVoice=!1,this.recognizer=null,this.Recognition=window.SpeechRecognition||window.webkitSpeechRecognition,this.sym=null,this.stats={fps:0,grid:0,expr:"",mode:0}}on(e,t){return this.listeners.has(e)||this.listeners.set(e,new Set),this.listeners.get(e).add(t),()=>this.listeners.get(e).delete(t)}emit(e,t){this.listeners.get(e)?.forEach(s=>s(t))}status(e){this.lastStatus=e,this.emit("status",e)}audio(){this.ac??=new AudioContext}async load({wasmUrl:e="/dotface.wasm",standalone:t=!1}={}){let s=await fetch(e);if(!s.ok)throw new Error(`${await s.text()}
${this.t("engine.loadHint")}`);({instance:{exports:this.x}}=await WebAssembly.instantiateStreaming(s,{}));let i=this.x;if(i.init(Math.random()*2**32>>>0),this.raw={},!t)try{this.raw=await(await fetch("/api/faces")).json()}catch{}this.img=Je(i),this.baseline=JSON.stringify(this.exportJson()),this.baseValues=JSON.parse(this.baseline),this.restoreNvs(),this.bindTouch(),this.applyBrightness(),this.last=performance.now(),this.frames=0,this.statsAt=this.last,requestAnimationFrame(a=>this.frame(a)),t||(this.connectEvents(),window.companion={engine:i,parseVoice:(a,l)=>this.parseVoice(a,l),requestAgent:(...a)=>this.requestAgent(...a),runCommand:a=>this.runCommand(a),pressButton:a=>this.pressButton(a)}),this.emit("ready")}cstr(e){let t=new Uint8Array(this.x.memory.buffer,e),s=0;for(;t[s];)s++;return hs.decode(t.subarray(0,s))}params(){let e=this.x;return O(e.param_count()).map(t=>({i:t,name:this.cstr(e.param_name(t)),label:this.cstr(e.param_label(t)),min:e.param_min(t),max:e.param_max(t)}))}settings(){let e=this.x;return O(e.set_count()).map(t=>({i:t,name:this.cstr(e.set_name(t)),label:this.cstr(e.set_label(t)),min:e.set_min(t),max:e.set_max(t)}))}exprs(){return O(this.x.expr_count()).map(e=>this.cstr(this.x.expr_name(e)))}syms(){return O(this.x.sym_count()).map(e=>this.cstr(this.x.sym_name(e)))}emotions(){return O(this.x.emotion_count()).map(e=>this.cstr(this.x.emotion_name(e)))}causes(){return O(this.x.cause_count()).map(e=>this.cstr(this.x.cause_name(e)))}showEmotion(e){this.audio(),this.x.show_emotion(e,0)}cause(e){this.audio(),this.x.cause(e)}presets(){return O(this.x.preset_count()).map(e=>[this.cstr(this.x.preset_name(e)),Pe(this.x.preset_color(e))])}settingIndex(e){return this.settings().find(t=>t.name===e)?.i??-1}getSetting(e){return this.x.set_get(this.settingIndex(e))}color(){return Pe(this.x.get_color())}identities(){return O(this.x.identity_count()).map(e=>({i:e,name:this.cstr(this.x.identity_name(e)),organic:!!this.x.identity_organic(e)}))}identity(){return Math.round(this.getSetting("identity"))}exportJson(){let e=this.x,t={color:Pe(e.get_color())};for(let f of this.settings())t[f.name]=ge(e.set_get(f.i));let s={},i=this.params(),a=this.exprs();a.forEach((f,v)=>{s[f]=Object.fromEntries(i.map(m=>[m.name,ge(e.id_expr_get(0,v,m.i))]))});let l={};Object.entries(this.raw?.identities??{}).forEach(([f,v],m)=>{let{expressions:x,...w}=v,D={};m>0&&a.forEach((A,F)=>{for(let C of i){let I=s[A][C.name];v.scale?.[C.name]!==void 0&&(I*=v.scale[C.name]),v.face?.[C.name]!==void 0&&(I=v.face[C.name]),I=Math.min(C.max,Math.max(C.min,I));let ee=ge(e.id_expr_get(m,F,C.i));Math.abs(ee-ge(I))>1e-4&&((D[A]??={})[C.name]=ee)}}),l[f]={...w,expressions:D}});let d={};return this.syms().forEach((f,v)=>{d[f]=O(e.sym_h(v)).map(m=>O(e.sym_w(v)).map(x=>e.sym_get(v,x,m)?"#":".").join(""))}),{...this.raw,settings:t,expressions:s,symbols:d,identities:l}}saveNvs(){clearTimeout(this.nvsT),this.nvsT=setTimeout(()=>{let e=this.x,t={};for(let s of this.settings())t[s.name]=e.set_get(s.i);try{localStorage.setItem(Me,JSON.stringify({color:e.get_color(),settings:t}))}catch{}},250)}restoreNvs(){let e=null;try{e=JSON.parse(localStorage.getItem(Me))}catch{}if(!e?.settings)return;let t=this.x;Number.isFinite(e.color)&&t.set_color(e.color>>>0);for(let s of this.settings()){let i=e.settings[s.name];Number.isFinite(i)&&t.set_set(s.i,Math.min(s.max,Math.max(s.min,i)))}this.applyBrightness()}clearNvs(){clearTimeout(this.nvsT),localStorage.removeItem(Me)}setRound(e){this.x?.set_round(e?1:0)}isDirty(){return!!this.x&&JSON.stringify(this.exportJson())!==this.baseline}hasUnkeptEdits(){if(!this.x)return!1;let{expressions:e,symbols:t,identities:s}=this.exportJson(),i=JSON.parse(this.baseline);return JSON.stringify({expressions:e,symbols:t,identities:s})!==JSON.stringify({expressions:i.expressions,symbols:i.symbols,identities:i.identities})}updateDirty(){let e=this.isDirty();return this.emit("dirty",e),e}async save(e=this.exportJson(),t=this.t("save.saved")){try{let i=await(await fetch("/api/faces",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)})).json();if(!i.ok)throw new Error(i.error);this.raw=e,this.baseline=JSON.stringify(this.exportJson()),this.clearNvs(),this.updateDirty(),this.emit("banner",{title:this.t("save.regenerating",{message:t}),text:i.warnings?.join(`
`)??""})}catch(s){this.emit("banner",{title:this.t("save.failed"),text:s.message,error:!0}),this.updateDirty()}}volume(){return this.x.output_volume()/100}voice(){let e=this.x;return{wave:["sine","triangle","square"][e.voice_wave()]??"sine",pitch:e.voice_pitch(),tempo:e.voice_tempo()}}sweep(e,t,s,i=0){let a=this.ac;if(!a)return;let l=this.voice(),d=a.currentTime+i*l.tempo/1e3,f=s*l.tempo/1e3,v=a.createOscillator(),m=a.createGain();v.type=l.wave,v.frequency.setValueAtTime(e*l.pitch,d),v.frequency.exponentialRampToValueAtTime(t*l.pitch,d+f);let x=this.volume()*.25*(l.wave==="square"?.4:1);m.gain.setValueAtTime(0,d),m.gain.linearRampToValueAtTime(x,d+.005),m.gain.setValueAtTime(x,d+f-.008),m.gain.linearRampToValueAtTime(0,d+f),v.connect(m).connect(a.destination),v.start(d),v.stop(d+f+.02)}sound(e){let t=(...l)=>this.sweep(...l),s=()=>{t(1300,1500,60),t(1700,1900,60,90)},i=()=>t(1800,1800,18);({[M.TAP]:()=>t(900,1600,70),[M.DOUBLE]:s,[M.SLEEP]:()=>t(1100,450,260),[M.WAKE]:()=>t(500,1300,200),[M.MENU_OPEN]:()=>t(1e3,1e3,45),[M.MENU_CLOSE]:s,[M.MENU_PAGE]:i,[M.MENU_TICK]:i,[M.AGENT_REQUEST]:()=>{t(880,880,90),t(1320,1320,120,150)},[M.AGENT_DONE]:()=>{t(1568,1568,120),t(1047,1047,240,165)},yes:()=>{t(1e3,1500,60),t(1500,2e3,80,80)},no:()=>t(700,450,160),chirp:()=>t(900,1600,70),trill:()=>{t(1400,1900,50),t(1900,1500,50,65)},warm:()=>{t(660,740,140),t(880,990,180,180)},question:()=>{t(800,800,90),t(900,1350,140,120)},surprise:()=>t(500,1300,200),sad:()=>{t(620,440,190),t(500,300,260,230)},grumble:()=>{t(420,260,110),t(470,230,190,160)},fanfare:()=>{t(1568,1568,120),t(1047,1047,240,165)},wobble:()=>{t(1200,700,160),t(900,400,200,180)},sigh:()=>t(700,420,380),shy:()=>{t(1500,1200,50),t(1300,900,70,65)}})[e]?.()}singNote(e,t){let s=this.ac;if(!s)return;let i=Math.max(s.currentTime+.01,this.noteCursor);if(this.noteCursor=i+t/1e3,!e)return;let a=Math.max(.03,(t-20)/1e3),l=s.createOscillator(),d=s.createGain(),f=s.createOscillator(),v=s.createGain(),m=this.voice();e*=m.pitch,l.type=m.wave==="sine"?"triangle":m.wave,l.frequency.setValueAtTime(e*.944,i),l.frequency.linearRampToValueAtTime(e,i+.035),f.frequency.value=6,v.gain.setValueAtTime(0,i),v.gain.setValueAtTime(e*.012,i+.035),f.connect(v).connect(l.frequency);let x=this.volume()*.28*(m.wave==="square"?.4:1);d.gain.setValueAtTime(0,i),d.gain.linearRampToValueAtTime(x,i+.012),d.gain.setValueAtTime(x,i+Math.max(.013,a-.04)),d.gain.linearRampToValueAtTime(0,i+a),l.connect(d).connect(s.destination);for(let w of[l,f])w.start(i),w.stop(i+a+.02)}applyBrightness(){this.canvas.style.filter=`brightness(${this.x.output_brightness()/100})`}feedImu(){let e=this.motion,t=9.81,s=e.tx*t,i=e.ty*t,a=Math.sqrt(Math.max(0,t*t-s*s-i*i)),l=0;e.spin>0&&(l=110,e.spin--),e.rock>0&&(l=(Math.floor(e.rock/8)%2?1:-1)*260,e.rock--),e.shake>0&&(s+=(e.shake%2?1:-1)*22,e.shake--),this.x.imu(s,i,a,0,l,0)}setPaused(e){this.paused=!!e}frame(e){if(this.paused){this.last=e,requestAnimationFrame(i=>this.frame(i));return}let t=this.x,s=Math.min(100,Math.max(1,Math.round(e-this.last)));this.last=e,this.feedImu(),t.update(s),je(t,this.ctx,this.img);for(let i=t.poll_event();i;i=t.poll_event()){if(this.sound(i),i===M.SETTINGS&&(this.applyBrightness(),this.saveNvs(),t.event_value()&9&&(this.emit("settings"),this.updateDirty())),i===M.NOTE&&this.singNote(t.event_value(),t.event_id()),i===M.SONG_END&&(this.noteCursor=0,this.status("")),i===M.EMOTION){let a=rs[t.event_id()];a&&a!=="none"&&this.sound(a),this.emit("emotion",t.event_value())}if(i===M.AGENT_DECISION){let a=t.event_value()===1;this.sound(a?"yes":"no"),this.logAgent(this.t(a?"agent.allowedOnDevice":"agent.deniedOnDevice",{id:t.event_id()})),this.emit("agentDecision",a)}}this.frames++,e-this.statsAt>500&&(this.stats={fps:Math.round(this.frames*1e3/(e-this.statsAt)),grid:t.grid_w(),expr:this.exprs()[t.get_expression()],mode:t.get_mode()},this.frames=0,this.statsAt=e,this.emit("stats",this.stats)),requestAnimationFrame(i=>this.frame(i))}pointerPos(e){let t=this.canvas.getBoundingClientRect();return[Math.round(Math.min(479,Math.max(0,(e.clientX-t.left)*480/t.width))),Math.round(Math.min(479,Math.max(0,(e.clientY-t.top)*480/t.height)))]}bindTouch(){let e=this.canvas;e.addEventListener("pointerdown",t=>{this.audio(),e.setPointerCapture(t.pointerId),this.x.touch(0,...this.pointerPos(t))}),e.addEventListener("pointermove",t=>{t.buttons&&this.x.touch(1,...this.pointerPos(t))});for(let t of["pointerup","pointercancel"])e.addEventListener(t,s=>this.x.touch(2,...this.pointerPos(s)))}setMode(e){this.x.set_mode(e)}poke(){this.audio(),this.x.poke(),this.sound(M.TAP)}toggleMenu(){this.audio(),this.x.menu_is_open()?this.x.menu_close():this.x.menu_open(0)}pressButton(e){this.audio(),this.x.button(at[e])}holdButton(e){this.audio(),this.x.button_hold(at[e])}controls(){let e=this.x,t=(i,a)=>this.cstr(i(a)),s=O(e.input_count()).map(i=>t(e.input_name,i));return O(e.context_count()).map(i=>({ctx:t(e.context_name,i),cells:s.map((a,l)=>({input:a,action:t(e.action_name,e.control_action(i,l))}))}))}shake(){this.audio(),this.motion.shake=6}spin(){this.audio(),this.motion.spin=15,this.status(this.t("events.spinStatus"))}rock(){this.audio(),this.motion.rock=170,this.status(this.t("events.rockStatus"))}tilt(e,t){this.motion.tx=e,this.motion.ty=t}setAudioLevel(e){this.x.set_audio_level(e<0?-1:e)}sing(){this.audio();let e=!!this.x.sing();return this.status(e?this.t("events.singing"):this.t("events.singBlocked")),e}agentStatus(e){e===2&&this.audio(),this.x.agent_status(e),this.status(this.t(e===1?"agent.working":"agent.done")),this.logAgent(this.t(e===1?"agent.logWorking":"agent.logDone"))}runCommand(e){this.audio();let t=e==="sing"?this.sing():!!this.x.command(cs[e]);return this.forwardToDevice&&fetch("/api/device-command",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({command:e})}).then(s=>s.json()).then(s=>{s.ok||this.status(this.t("device.error",{error:s.error??this.t("device.unreachable")}))}).catch(()=>this.status(this.t("device.noBridge"))),t}logAgent(e){this.agentLines.unshift(`${new Date().toLocaleTimeString()}  ${e}`),this.agentLines.length=Math.min(this.agentLines.length,8),this.emit("agentLog",[...this.agentLines])}writeCString(e,t,s){let i=new TextEncoder().encode(s).slice(0,t-1),a=new Uint8Array(this.x.memory.buffer,e,t);a.set(i),a[i.length]=0}requestAgent(e,t,s){this.audio();let i=this.x;this.writeCString(i.agent_buffer(),16,e),this.writeCString(i.text_buffer(),i.text_buffer_len(),t);let a=this.reqId++,l=i.agent_request(a,s?1:0),d=this.t(["agent.result.full","agent.result.auto","agent.result.denied","agent.result.waiting"][l]);this.logAgent(`#${a} ${e}: ${t} \u2192 ${d}`),this.status(`${e}: ${t} \u2192 ${d}${l===3?` \xB7 ${this.t("agent.swipeHint")}`:""}`),l===1&&this.sound("yes")}sampleRequest(){this.requestAgent(...rt[this.sampleIdx++%rt.length])}riskyRequest(){this.requestAgent(...ct[this.riskyIdx++%ct.length])}queueRequests(){for(let e=0;e<3;e++)this.sampleRequest();this.status(this.t("events.queueStatus"))}setVoiceName(e){this.voiceName=e.trim()||"Dot",localStorage.setItem("aic.voiceName",this.voiceName),this.wakeUntil=0}setVoiceLang(e){this.voiceLang=e,this.voiceOn&&(this.setVoice(!1),this.setVoice(!0))}parseVoice(e,t){let s=this.voiceName.split(/\s+/).map(f=>f.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("\\s+"),i=new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:hi|hey|hallo)[\\s,]+${s}(?![\\p{L}\\p{N}])`,"iu").exec(e),a=t<this.wakeUntil;if(!i&&!a)return[!1,null];let l=i?e.slice(i.index+i[0].length):e,d=us.find(f=>f.re.test(l));return[!!i,d?d.cmd:null]}setVoice(e){let t=this.x;if(this.voiceOn=e,this.emit("voice",e),!e){this.wakeUntil=0,this.recognizer?.stop(),this.listenedFromVoice&&(t.set_mode(0),this.listenedFromVoice=!1),this.status(this.t("voice.off"));return}this.audio();let s=this.recognizer=new this.Recognition;s.lang=this.voiceLang,s.continuous=!0,s.interimResults=!1,s.onresult=i=>{let a=i.results[i.results.length-1][0].transcript.trim(),l=performance.now(),[d,f]=this.parseVoice(a,l);if(!d&&!f&&l>=this.wakeUntil){this.status(this.t("voice.ignored",{said:a,name:this.voiceName}));return}if(f){this.wakeUntil=0,this.listenedFromVoice&&(t.set_mode(0),this.listenedFromVoice=!1);let v=this.runCommand(f);this.status(this.t(v?"voice.command":"voice.commandBlocked",{said:a,cmd:f}))}else d?(this.wakeUntil=l+De,t.get_mode()===0&&(t.set_mode(1),this.listenedFromVoice=!0),this.status(this.t("voice.listening",{name:this.voiceName,seconds:De/1e3})),setTimeout(()=>{performance.now()>=this.wakeUntil&&this.listenedFromVoice&&(t.set_mode(0),this.listenedFromVoice=!1)},De+50)):this.status(this.t("voice.noCommand",{said:a}))},s.onerror=i=>{this.status(this.t("voice.error",{error:i.error})),(i.error==="not-allowed"||i.error==="service-not-allowed")&&this.setVoice(!1)},s.onend=()=>{this.voiceOn&&s.start()},s.start(),this.status(this.t("voice.hint",{name:this.voiceName}))}showExpression(e){this.x.get_mode()!==0&&this.x.set_mode(0),this.x.set_expression(e,0),this.x.activity()}setExpressionParam(e,t,s){this.x.expr_set(e,t,s),this.x.get_expression()!==e&&this.showExpression(e),this.x.activity(),this.updateDirty()}newExpression(e,t){let s=this.exprs();if(!lt.test(t)||s.includes(t))return!1;let i=this.exportJson();return i.expressions[t]={...i.expressions[s[e]]},this.save(i,this.t("expr.created",{name:t})),!0}setSetting(e,t){let s=this.x;ls.includes(e)&&s.set_set(this.settingIndex("custom_color"),1),s.set_set(this.settingIndex(e),t),e==="brightness"&&this.applyBrightness(),this.saveNvs(),this.emit("settings"),this.updateDirty()}setPresetColor(e){this.x.set_set(this.settingIndex("custom_color"),0),this.x.set_color(parseInt(e.slice(1),16)),this.saveNvs(),this.emit("settings"),this.updateDirty()}setCustomColor(e){let[t,s,i]=ds(e);this.x.set_set(this.settingIndex("hue"),t),this.x.set_set(this.settingIndex("sat"),s),this.x.set_set(this.settingIndex("lum"),i),this.x.set_set(this.settingIndex("custom_color"),1),this.saveNvs(),this.emit("settings"),this.updateDirty()}loadSymbol(e){let t=this.x,s=t.sym_max(),i={s:e,w:t.sym_w(e),h:t.sym_h(e),bits:new Uint8Array(s*s),max:s};for(let a=0;a<i.h;a++)for(let l=0;l<i.w;l++)i.bits[a*s+l]=t.sym_get(e,l,a);return i}commitSymbol(e){let t=this.x,s=t.sym_max(),i=new Uint8Array(t.memory.buffer,t.sym_buffer(),s*s);for(let a=0;a<e.h;a++)for(let l=0;l<e.w;l++)i[a*e.w+l]=e.bits[a*s+l];t.sym_commit(e.s,e.w,e.h),this.updateDirty()}showSymbol(e){this.x.spawn_symbol(e)}newSymbol(e){let t=this.syms();if(!lt.test(e)||t.includes(e))return!1;let s=this.exportJson();return s.symbols[e]=Array(8).fill("........"),this.save(s,this.t("sym.created",{name:e})),!0}connectEvents(){let e=new EventSource("/events");e.onmessage=t=>{let s=JSON.parse(t.data);s.type==="reload"?(this.updateDirty(),this.hasUnkeptEdits()?this.emit("banner",{title:this.t("reload.rebuilt"),action:{label:this.t("reload.reloadLose"),run:()=>location.reload()}}):location.reload()):s.type==="status"&&!s.ok&&this.emit("banner",{title:this.t("reload.buildError"),text:s.output,error:!0}),this.emit("server",s)}}};var ut={"app.name":"AI Companion Creator","app.short":"Creator","nav.label":"Creator view","nav.face":"Face","nav.case":"Case","header.language":"Language","header.languageSystem":"System ({lang})","header.dark":"Dark mode","header.toLight":"Switch to light mode","header.toDark":"Switch to dark mode","header.reduced":"Reduced motion","header.reducedSystem":"Reduced motion is enabled by your system","header.reducedOn":"Disable reduced motion","header.reducedOff":"Enable reduced motion","header.panel":"Inspector","header.panelShow":"Show inspector","header.panelHide":"Hide inspector","header.panelClose":"Close inspector","common.close":"Close","common.cancel":"Cancel","common.create":"Create","common.name":"Name","common.loading":"Loading\u2026","engine.loading":"Loading the face engine\u2026","engine.loadFailed":"The face engine could not be loaded","engine.loadHint":"Hint: npm run setup, then npm run preview","save.unsaved":"Unsaved","save.discard":"Discard","save.discardConfirm":"Discard all unsaved changes?","save.save":"Save to firmware","save.saved":"Saved","save.regenerating":"{message}. Regenerating firmware sources\u2026","save.failed":"Saving failed","reload.rebuilt":"The engine was rebuilt","reload.reloadLose":"Reload (unsaved changes are lost)","reload.buildError":"Build error","face.stage":"Device preview","face.screen":"Companion display. Tap, double tap, long press or swipe.","face.view":"View","face.viewDevice":"Device 2.16","face.viewCase":"In the case (3D)","face.viewCaseHint":"Face in the printed TPU case (1.75C, round display), rotatable. Shape from the Case view.","face.keys":"Hardware buttons (keys 1 / 2 / 3)","face.keyLeft":"Left button: quieter, on a request No","face.keyMiddle":"Middle button: mute on or off","face.keyRight":"Right button: louder, on a request Yes","face.modes":"Mode","face.mode.0":"Idle","face.mode.1":"Listening","face.mode.2":"Speaking","face.mode.3":"Sleeping","face.poke":"Poke","face.menu":"Menu","face.audio":"Audio level","face.audioAuto":"auto","face.stats":"{fps} fps \xB7 grid {grid}\xD7{grid} \xB7 expression: {expr} \xB7 mode: {mode}","face.gestures":"Controls","events.label":"Simulate events","events.request":"Agent asks","events.risky":"Risky request","events.queue":"3 requests","events.working":"Agent working","events.done":"Agent done","events.sing":"Sing","events.shake":"Shake","events.spin":"Turn","events.spinHint":"Turn the device away to the right (gyro about the vertical axis)","events.rock":"Rock","events.rockHint":"Rock it wildly back and forth","events.voice":"Voice command","events.voiceHint":"Browser speech recognition (in Chrome the audio goes through Google servers).","events.voiceUnsupported":"Speech recognition is not supported by this browser (use Chrome or Edge).","events.voiceName":"Name","events.voiceLang":"Recognition language","events.toDevice":"Send to device","events.toDeviceHint":"Also send commands to the real device through the bridge","events.spinStatus":"Turned away: the eyes still look at you for a moment","events.rockStatus":"Rocking: first sad, then angry","events.queueStatus":"3 requests: the number at the bottom counts down with every decision.","events.singing":"\u266A singing","emo.title":"Emotions","emo.current":"Now: {name}","emo.emotion":"Emotion","emo.show":"Show","emo.cause":"Cause","emo.trigger":"Trigger","emotion.neutral":"Neutral","emotion.content":"Content","emotion.joy":"Joy","emotion.excited":"Excited","emotion.love":"Affection","emotion.proud":"Proud","emotion.curious":"Curious","emotion.thinking":"Thinking","emotion.surprised":"Surprised","emotion.worried":"Worried","emotion.sad":"Sad","emotion.angry":"Angry","emotion.embarrassed":"Embarrassed","emotion.dizzy":"Dizzy","emotion.bored":"Bored","cause.tap":"Tap","cause.double_tap":"Double tap","cause.stroke":"Stroke","cause.shake":"Shake","cause.rock_sad":"Rocking (sad)","cause.rock_angry":"Rocking (angry)","cause.wake":"Wake up","cause.menu_close":"Menu closed","cause.agent_auto":"Agent auto-allowed","cause.agent_allow":"Agent allowed","cause.agent_deny":"Agent denied","cause.agent_working":"Agent working","cause.agent_done":"Agent done","cause.song_end":"Song finished","cause.voice_unclear":"Voice unclear","cause.idle_curious":"Idle: look around","cause.idle_content":"Idle: content","cause.idle_bored":"Idle: bored","events.singBlocked":"Singing is not possible right now (menu or agent request open).","agent.working":"Agent working","agent.done":"Agent done","agent.logWorking":"Status: working","agent.logDone":"Status: done","agent.allowedOnDevice":"#{id} allowed (on the device)","agent.deniedOnDevice":"#{id} denied (on the device)","agent.result.full":"no decision (queue full)","agent.result.auto":"allowed automatically","agent.result.denied":"denied","agent.result.waiting":"waiting for a swipe","agent.swipeHint":"right = allow, left = deny","device.error":"Device: {error} (is the bridge running?)","device.unreachable":"not reachable","device.noBridge":"Device: bridge not reachable (start the bridge)","voice.off":"Voice command off.","voice.ignored":"heard: \u201C{said}\u201D (ignored without \u201CHi {name}\u201D)","voice.command":"heard: \u201C{said}\u201D \u2192 {cmd}","voice.commandBlocked":"heard: \u201C{said}\u201D \u2192 {cmd} (not possible right now)","voice.listening":"\u201CHi {name}\u201D recognised, listening\u2026 ({seconds} s)","voice.noCommand":"heard: \u201C{said}\u201D (no command)","voice.error":"Speech recognition: {error}","voice.hint":"Say \u201CHi {name}, louder / quieter / mute / brighter / darker / sing\u201D (browser speech recognition)","tabs.label":"Face assets","tabs.expr":"Expressions","tabs.look":"Look & settings","tabs.sym":"Symbols","tabs.sim":"Simulation","expr.new":"New expression (copy)","expr.newTitle":"New expression","expr.newHint":"Copy of \u201C{from}\u201D. Name: a\u2013z, 0\u20139, _","expr.created":"Expression \u201C{name}\u201D created","expr.invalid":"Invalid or duplicate name","expr.changed":"changed","look.color":"Colour","look.colorPicker":"Free colour","look.preset":"Colour {name}","look.note":"These values become the firmware defaults. What is changed in the device menu stays stored there and takes precedence.","sym.width":"Width","sym.height":"Height","sym.clear":"Clear","sym.show":"Show on the face","sym.new":"New symbol","sym.newTitle":"New symbol","sym.newHint":"Name: a\u2013z, 0\u20139, _","sym.created":"Symbol \u201C{name}\u201D created","sym.editor":"Pixel editor","sym.dot":"Dot {x}/{y}","sim.motion":"Motion (IMU)","sim.tiltX":"Tilt left/right","sim.tiltY":"Tilt forward/back","sim.level":"Level","sim.spin":"Turn (wakes up)","sim.shake":"Shake","sim.agent":"AI agent","sim.agentName":"Agent","sim.command":"Command","sim.risky":"Risky (always ask)","sim.send":"Send request","sim.note":"On the device: swipe right = allow, swipe left = deny. Mode (ask / automatic) in the menu under AGENT or under Look & settings.","case3d.label":"TPU case in 3D. Drag next to the display to rotate, scroll to zoom. Tap and swipe on the display like on the device. Click the case buttons, hold to repeat.","case3d.views":"3D view","case3d.front":"Front","case3d.side":"Side","case3d.back":"Back","case3d.iso":"Oblique","case3d.posed":"Standing","case3d.recheck":"Check again","case3d.recheckHint":"The generator checks the print geometry and recomputes the standing pose","case3d.checking":"The generator is checking the print geometry\u2026","case3d.checkFailed":"Check not possible: {error}","case3d.checkOk":"Check passed","case3d.checkWarn":"Please check","case3d.contextLost":"Graphics context lost, restoring\u2026","case3d.contextRestored":"Graphics restored.","case3d.keyRight":"Top button: louder \xB7 on a request Yes","case3d.keyLeft":"Bottom button: quieter \xB7 on a request No","case.noWebgl":"WebGL2 is not supported by this browser.","case.stage":"3D view of the shape","case.hint":"Drag a shape to move it \xB7 drag next to it to rotate \xB7 Shift or right drag = pan \xB7 wheel = zoom \xB7 arrows move the selection (Shift = 0.1 mm)","case.views":"View","case.view.front":"Front","case.view.side":"Side","case.view.top":"Top","case.view.iso":"3D","case.undo":"Undo","case.redo":"Redo","case.template":"Template","case.templateChoose":"Choose\u2026","case.template.A":"K standing \xB7 A (full mantle + hemisphere)","case.template.H":"K standing \xB7 \xBD (half mantle in the hemisphere)","case.template.B":"K standing \xB7 B (all in the hemisphere)","case.template.N":"N (body only)","case.exportJson":"Save JSON","case.importJson":"Load JSON","case.importFailed":"The file could not be read: {error}","case.png":"PNG","case.build":"Create print file","case.buildHint":"Create and check the print file (3MF, 0.35 mm) with the generator","case.building":"Generator running (about 15 s)\u2026","case.buildPass":"Check passed","case.buildCheck":"Please check","case.buildSummary":"wall \u2265 {wall} mm \xB7 {size} mm \xB7 ~{mass} g \xB7 {stands}","case.stands":"stands","case.standsNot":"does not stand on its own","case.download3mf":"Download 3MF","case.report":"Check report","case.buildError":"Error: {error}","case.add":"Add shapes","case.scene":"Scene","case.sceneList":"Shapes in the scene","case.rule":"Rule","case.material":"Material (view)","case.shell":"Main shell","case.sketch":"Sketch underlay","case.props":"Properties","case.propsOf":"Properties \xB7 {name}","case.noSelection":"No shape selected.","case.mirrored":"\xD72","case.cut":"Hollow","shape.kugel":"Sphere","shape.oval":"Oval","shape.halbkugel":"Hemisphere","shape.dreieck":"Triangle","shape.kapsel":"Capsule","shape.box":"Box","shape.scheibe":"Disc","dim.radius":"Radius","dim.radiusX":"Radius X","dim.radiusY":"Radius Y","dim.radiusZ":"Radius Z","dim.depth":"Depth","dim.width":"Width","dim.height":"Height","dim.length":"Length","dim.thickness":"Thickness","g.K":"K (1/mm)","g.blend":"Merge (off = hard edges)","g.device":"Show device","g.grid":"Grid 10 mm","g.core":"Main shell + window","g.form":"Form","g.formHull":"Front mantle + hemisphere","g.formOff":"Mantle only (cylinder)","g.frontLen":"Front mantle","g.frontA":"Full front mantle (A)","g.frontHalf":"Half front mantle","g.frontB":"No front mantle (B)","g.wall":"Wall","g.lip":"Front rim","g.bezel":"Display rim","g.roundFront":"Front rounding","g.roundBack":"Back rounding","g.blendShell":"Transition","g.radiusPlus":"Radius +","g.anchorOffset":"Module offset","g.openings":"Openings","g.ports":"Holes + buttons (USB-C, mics, speaker, buttons)","g.btnHeight":"Button height","g.groove":"Groove depth","g.lanyard":"Eyelet on top (lanyard)","g.backHole":"Opening at the back (to push the device out)","g.backHoleD":"Back \xD8","g.hullHelp":"Front mantle = how long the cylinder in front of the hemisphere is (A = full, B = 0). The radius is computed from the real device profile so the wall holds everywhere. Modules aligned to the seam sit on the seam, for B by the offset behind the front.","g.offHelp":"Front rim = how far the shell stands in front of the glass, display rim = how far it reaches over the glass. A 0.8 mm minimum wall around the device always stays.","info.min":"Minimum shell \xD8 {d} \xD7 {depth} mm","info.offModules":"modules at the back of the mantle","info.hull":"\xD8 {d} \xB7 depth {depth} mm (mantle {len} + hemisphere r {r}) \xB7 window \xD8 {win} \xB7 {min} \xB7 modules {where}","info.onSeam":"on the seam","info.behindFront":"{mm} mm behind the front","info.back":"Back opening \xD8 {d}, {depth} mm deep to the device \xB7 ","info.buttons":"Buttons: ","info.button":"{which}: {h} mm above the base shape, groove {g} mm, plunger {p} mm","info.top":"top","info.bottom":"bottom","m.kind":"Material","m.opaque":"TPU 95A (opaque)","m.clear":"TPU transparent (milky)","m.color":"Colour","m.swatches":"Filament colours","m.clarity":"Clarity","m.gloss":"Gloss","m.note":"View only. Transparent TPU prints milky and translucent, not glass clear.","filament.Natur":"Natural","filament.Wei\xDF":"White","filament.Schwarz":"Black","filament.Grau":"Grey","filament.Rot":"Red","filament.Orange":"Orange","filament.Gelb":"Yellow","filament.Gr\xFCn":"Green","filament.Blau":"Blue","filament.Rosa":"Pink","filament.Klar":"Clear","filament.Transp. Gelb":"Transl. yellow","filament.Transp. Blau":"Transl. blue","filament.Transp. Gr\xFCn":"Transl. green","filament.Transp. Rot":"Transl. red","p.type":"Type","p.effect":"Effect","p.add":"Add","p.cut":"Hollow (subtract)","p.mirror":"Mirror (left + right)","p.anchor":"Align to the seam (Z relative)","p.position":"Position (mm)","p.positionSeam":"Position (mm) \xB7 Z = distance to the seam, + = forwards","p.size":"Size (mm)","p.rotation":"Rotation (\xB0)","p.shape":"Shape","p.hollow":"Hollow","p.round":"Rounding","p.soft":"Softness","p.skew":"Apex \u2194","p.taper":"Thin apex","p.duplicate":"Duplicate","p.delete":"Delete","sk.choose":"Choose image","sk.remove":"Remove","sk.width":"Width mm","sk.x":"Centre X","sk.y":"Centre Y","sk.opacity":"Opacity","sk.help":"Lies behind the shape and fits in every straight view. Choose the width so that the body circle measures 63 mm.","param.eye_x":"Eyes: spacing","param.eye_y":"Eyes: position Y","param.eye_w":"Eyes: width","param.eye_h":"Eyes: height","param.eye_round":"Eyes: rounding","param.eye_bend":"Eyes: bend","param.eye_ring":"Eyes: hollow (ring)","param.lid_top":"Lid top","param.lid_tilt":"Lid tilt","param.lid_bot":"Lid bottom (smile)","param.pupil":"Pupil: size","param.pupil_slit":"Pupil: slit","param.pupil_angle":"Pupil: angle","param.pupil_dot":"Pupil: highlight","param.star":"Star shape","param.mouth_y":"Mouth: position Y","param.mouth_w":"Mouth: width","param.mouth_h":"Mouth: height","param.mouth_bend":"Mouth: bend","param.mouth_ring":"Mouth: hollow","param.blink_rate":"Blinking: rate","param.energy":"Energy (glances)","param.bob":"Bobbing","set.glow":"Glow","set.streak":"Row merging","set.dot_size":"Dot size","set.bg_dots":"Unlit dots","set.hot_core":"Hot core","set.vignette":"Edge darkening","set.pitch":"Dot pitch (px)","set.custom_color":"Custom colour (HSL)","set.hue":"Hue H (\xB0)","set.sat":"Saturation S (%)","set.lum":"Lightness L (%)","set.brightness":"Display brightness","set.volume":"Volume","set.agent_auto":"Agent: confirm automatically","header.left":"Controls","header.leftShow":"Show controls","header.leftHide":"Hide controls","header.leftClose":"Close controls","sim.custom":"Own request\u2026","sim.customTitle":"Own agent request","sim.log":"Agent log","sim.voice":"Voice & sound","case.file":"File","case.addShape":"Shape","header.float":"Floating panels","header.dock":"Dock panels","expr.pick":"Expression","expr.params":"Parameters \xB7 {name}","look.dots":"Dots","look.device":"Device","sym.pick":"Symbol","sym.editTitle":"Edit \xB7 {name}","controls.intro":"Device controls, straight from the engine table. Every input does exactly one thing per situation. Voice: \u201CHi NAME\u201D, then louder, quieter, mute, sound on, brighter, darker, sing.","controls.now":"active now","controls.ctx.request":"Agent request","controls.ctx.menu_sub":"Menu, sub page (H/S/L)","controls.ctx.menu":"Menu","controls.ctx.asleep":"Asleep","controls.ctx.face":"Face","controls.in.tap":"Tap","controls.in.double_tap":"Double tap","controls.in.long_press":"Long press","controls.in.drag_v":"Drag up/down","controls.in.drag_h":"Swipe left/right","controls.in.stroke":"Stroke back and forth","controls.in.btn_left":"Left button","controls.in.btn_right":"Right button","controls.in.btn_middle":"Middle button","controls.in.btn_left_hold":"Hold left button","controls.in.btn_right_hold":"Hold right button","controls.in.shake":"Shake","controls.in.rock":"Rock hard","controls.in.move":"Move, lift","controls.act.none":"nothing","controls.act.poke":"Reaction","controls.act.wake":"Wake up","controls.act.face_double":"Top: heart, bottom: sing","controls.act.pet":"Content, then affection","controls.act.menu_open":"Open the menu","controls.act.brightness":"Brightness (up = brighter)","controls.act.volume_down":"Quieter","controls.act.volume_up":"Louder","controls.act.mute_toggle":"Mute on/off","controls.act.menu_tap":"Next option, with HSL: open H, S or L","controls.act.menu_back":"Back","controls.act.menu_close":"Close the menu","controls.act.menu_value":"Change the value","controls.act.menu_swipe":"Change the page","controls.act.request_allow":"Allow","controls.act.request_deny":"Deny","controls.act.request_swipe":"Right allows, left denies","controls.act.request_scroll":"Scroll the text","controls.act.shake_react":"Wake up, dizzy","controls.act.shake_wake":"Wake up","controls.act.rock_react":"Sad, then angry","look.identity":"Companion","look.identityNote":'Each identity has its own eyes, mimik and voice (faces.json "identities"). The Expressions tab edits the selected one.',"expr.identity":"Values of the identity {name}. For DOT these are the base values; for the others differences are saved as their own values.","set.identity":"Companion","set.rest":"Rest: display off after (min asleep)","design.label":"Form: {name}","design.forms":"Saved forms","design.none":"No form saved yet.","design.unsaved":"Unsaved form","design.default":"Default","design.save":"Save","design.saveAs":"Save as \u2026","design.saveAsHint":"The form is saved in the project (enclosure/editor/designs) and can be opened again at any time.","design.name":"Name","design.overwrite":"\u201C{name}\u201D already exists. Overwrite it?","design.saved":"\u201C{name}\u201D saved.","design.makeDefault":"Use as default","design.makeDefaultHint":"\u201C{name}\u201D becomes the form of the website preview, and the favicon, website logo and app icons are generated from it (about 20 s).","design.making":"Generating icons \u2026","design.madeDefault":"\u201C{name}\u201D is now the default. Icons and website preview are updated.","design.delete":"Delete","design.deleteConfirm":"Delete \u201C{name}\u201D?","design.discard":"Discard unsaved changes to this form?","design.discardUnsaved":"The current form is not saved. Switch anyway?","design.failed":"Error: {error}"};var mt=document.querySelector("#case-stage"),le=document.querySelector("#case-status"),Le=document.querySelector("#case-states"),Ce=document.querySelector("#case-shell"),Fe=o=>ut[o]||o,ps=new URL(import.meta.url).search,ht=o=>new URL(`./${o}${ps}`,import.meta.url),fs=0,gs=1,dt=3,ze=[["Yellow","#e7f23a",0],["Orange","#ff6a1a",0],["Pink","#ea1f7f",0],["Purple","#8424d6",0],["Blue","#1f63e6",0],["Clear","#eef3f5",.7],["Red","#d81b24",0],["Green","#46dd1f",0]],pt="aic-preview-shell";function ft(){try{return JSON.parse(localStorage.getItem(pt))||{}}catch{return{}}}function gt(o){let e=null,t=()=>{let i=[...o.children].filter(a=>!a.classList.contains("is-active"));for(let a of o.children){let l=String(i.indexOf(a)+1);a.style.getPropertyValue("--i")!==l&&a.style.setProperty("--i",l)}o.style.setProperty("--n",String(i.length))};new MutationObserver(t).observe(o,{subtree:!0,childList:!0,attributeFilter:["class"]}),t();let s=i=>o.toggleAttribute("data-open",i);o.addEventListener("pointerenter",i=>{i.pointerType==="mouse"&&s(!0)}),o.addEventListener("pointerleave",i=>{i.pointerType==="mouse"&&s(!1)}),o.addEventListener("pointerdown",i=>{e=i.pointerType}),o.addEventListener("keydown",i=>{e=null,!(i.key!=="Escape"||!o.hasAttribute("data-open"))&&(o.querySelector(":scope > .is-active input, :scope > button.is-active")?.focus(),s(!1))}),o.addEventListener("focusin",i=>{i.target.matches(":focus-visible")&&s(!0)}),o.addEventListener("focusout",i=>{i.relatedTarget&&!o.contains(i.relatedTarget)&&s(!1)}),o.addEventListener("click",i=>{let a=[...o.children].find(l=>l.contains(i.target));!a||o.hasAttribute("data-open")||!a.classList.contains("is-active")||(i.preventDefault(),i.stopPropagation(),s(!0))},!0),o.addEventListener("click",()=>{e&&s(!1)}),document.addEventListener("pointerdown",i=>{o.contains(i.target)||s(!1)})}var vs=6e3;function ys(o){let e=document.documentElement,t=()=>e.dataset.reducedMotion==="true",s=!1,i,a=()=>{clearTimeout(i),o.setPaused(!1),!(!t()||s)&&(i=setTimeout(()=>{t()&&!s&&o.setPaused(!0)},vs))};for(let l of["pointerdown","wheel","keydown"])mt.addEventListener(l,a,{passive:!0});return new MutationObserver(a).observe(e,{attributes:!0,attributeFilter:["data-reduced-motion"]}),a(),{wake:a,hold(l){s=l,a()}}}function bs(o,e){let t=[...Le.querySelectorAll("button[data-state]")],s;function i(a){clearInterval(s),clearTimeout(s),o.x.reset_agent_preview(),o.setAudioLevel(-1),o.setMode(a==="listening"?gs:fs);for(let l of t)l.setAttribute("aria-pressed",String(l.dataset.state===a)),l.classList.toggle("is-active",l.dataset.state===a);switch(e.hold(a==="listening"||a==="working"||a==="approval"),a){case"listening":{let l=performance.now(),d=()=>{let f=(performance.now()-l)/1e3;o.setAudioLevel(.18+.62*Math.abs(Math.sin(f*3.2)*Math.cos(f*7.6)))};d(),s=setInterval(d,70);break}case"working":o.x.agent_status(dt),s=setInterval(()=>o.x.agent_status(dt),3e3);break;case"done":o.agentStatus(2),s=setTimeout(()=>i("idle"),4400);break;case"approval":o.requestAgent("Codex","$ git push origin main",!0);break}}o.on("agentDecision",a=>{if(t.some(l=>l.dataset.state==="approval"&&l.getAttribute("aria-pressed")==="true")){if(!a){i("idle");return}i("working"),s=setTimeout(()=>i("done"),2600)}});for(let a of t)a.addEventListener("click",()=>i(a.dataset.state));gt(Le),Le.hidden=!1}function xs(o,e,t,s){let i=o.shapes,a=ft(),l=ze.find(([x])=>x===a.color)??ze[0],d=a.shape==="base",f=Ce.querySelector("#case-colors");for(let x of ze){let[w,D]=x,A=document.createElement("label");A.className="case-swatch",A.title=w,A.innerHTML='<input type="radio" name="case-color"><span aria-hidden="true"></span>';let F=A.firstChild;F.value=w,F.setAttribute("aria-label",w),A.lastChild.style.setProperty("--swatch",D),F.checked=x===l,F.addEventListener("change",()=>{l=x,m()}),f.append(A)}gt(f);let v=Ce.querySelector("#case-shape");v.addEventListener("click",()=>{d=!d,m()});function m(){for(let D of f.children)D.classList.toggle("is-active",D.firstChild.value===l[0]);let x=d?"Show ears and feet":"Show base shell";v.dataset.next=d?"full":"base",v.setAttribute("aria-label",x),v.title=x,o.globals.matColor=l[1],o.globals.matClear=l[2],o.shapes=d?[]:i;let w=d?t?.base:t;w&&e.setPose(w),s();try{localStorage.setItem(pt,JSON.stringify({color:l[0],shape:d?"base":"full"}))}catch{}}m(),Ce.hidden=!1}async function ws(){let o=new ve;o.t=Fe,await o.load({wasmUrl:ht("dotface.wasm"),standalone:!0}),o.setRound(!0),o.x.set_battery(75,1);let e=window.CaseSDF.normalize(Be),t=await fetch(ht("case-pose.json")).then(d=>d.ok?d.json():null).catch(()=>null),s=1,i=new Set,a=new fe({engine:o,allowZoom:!1,showGround:!1,scene:{getScene:()=>e,getShapeVersion:()=>s,subscribe:d=>(i.add(d),()=>i.delete(d))},loadPose:async()=>ft().shape==="base"?t?.base:t,onStatus({key:d}){d==="case3d.contextRestored"&&(le.hidden=!0),(d==="case3d.contextLost"||d==="case.noWebgl")&&(le.textContent=Fe(d),le.hidden=!1)}});a.canvas.setAttribute("aria-describedby","case-instructions"),await a.mount(mt,"Interactive 3D Companion. Drag outside the display or use the arrow keys to rotate. Tap or swipe the display to interact."),le.hidden=!0,bs(o,ys(o)),xs(e,a,t,()=>{s+=1;for(let d of i)d()});let l=()=>{document.documentElement.style.setProperty("--device-accent",o.color());try{localStorage.setItem("aic-device-accent",o.color())}catch{}};o.on("settings",l),l()}ws().catch(o=>{console.warn("Companion 3D preview unavailable",o),le.textContent=Fe("case.noWebgl")});
