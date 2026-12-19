var Rt=Object.defineProperty;var Mt=(i,e)=>{for(var t in e)Rt(i,t,{get:e[t],enumerable:!0})};window.HW={DIAMETER:55,DEPTH:15.05,TP_DIAMETER:48.96,AA_DIAMETER:43.76,BACK_PAD_RADIUS:18,BUTTON_RADIAL_TOP:28,CLEARANCE:.3,FRONT_OPENING_RADIUS:24.85,PROFILE:[[23.732,0],[24.295,.135],[24.84,.305],[25.284,.676],[25.679,1.097],[26.044,1.545],[26.33,2.047],[26.599,2.553],[26.845,3.071],[27.066,3.602],[27.202,4.151],[27.331,4.707],[27.452,5.271],[27.492,5.847],[27.504,6.426],[27.5,7.005],[27.445,7.579],[27.354,8.145],[27.242,8.707],[27.08,9.259],[26.867,9.792],[26.625,10.313],[26.367,10.827],[26.058,11.316],[25.708,11.776],[25.315,12.199],[24.864,12.559],[24.415,12.906],[23.964,13.26],[23.482,13.581],[22.996,13.895],[22.505,14.202],[21.974,14.431],[21.435,14.642],[20.879,14.789],[20.306,14.869],[19.733,14.95],[19.157,15.008],[18.579,15.029],[18,15.05]],PORTS:{buttons:[{name:"button_long",angle:40,depth:4.9,tangential:9.081,axial:3.2,radial_top:28},{name:"button_short",angle:-39.99,depth:4.9,tangential:5.539,axial:3.2,radial_top:28}],usb:{name:"usb_c",angle:-90,depth:6.59,tangential:8.94,axial:3.26,radial_top:27.5},usb_plug_overmold:[12.35,6.5],usb_clearance:.5,mics:[{name:"mic_0",angle:117,depth:4.3,tangential:1.2,axial:1.2,radial_top:27.4},{name:"mic_1",angle:-117,depth:4.3,tangential:1.2,axial:1.2,radial_top:27.4}],mic_channel_d:2,speaker:[{name:"spk_0",angle:-9.275254961646882,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_1",angle:-4.637627480823441,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_2",angle:0,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_3",angle:4.637627480823441,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_4",angle:9.275254961646882,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34}],speaker_channel_d:2,speaker_channel_angle:35,lanyard:{name:"lanyard",angle:90,depth:6.45,tangential:6.59,axial:1.8,radial_top:27.5},lanyard_margin:.7,button_cfg:{pocket:.35,membrane:.7,ring:1.4,elevation:.6,nub_gap:.15},opening_chamfer_deg:35,lip_depth:.6,scoops:{blend:3,floor_blend:1.5,features:{button_long:[8.5,5,10],button_short:[6.5,5,10],usb:[10,7,14],lanyard:[5.5,4.5,9],mic_0:[3,3,6],mic_1:[3,3,6],speaker:[6.5,3,7.5]}},round_openings:{usb:[13.35,7.5,1],lanyard:[8,3.2,.8]}}};window.SHADER_VS=`#version 300 es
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
`;window.CaseSDF=(()=>{"use strict";let i=window.HW,e=i.DEPTH/2,t=i.DIAMETER/2,n=64,a=[[0,e],...i.PROFILE.map(([s,u])=>[s,e-u]),[0,-e]],o={kugel:{code:0,label:"Kugel",size:[["Radius",0,1,60]],def:{size:[10,10,10]}},oval:{code:1,label:"Oval",size:[["Radius X",0,1,60],["Radius Y",1,1,60],["Radius Z",2,1,60]],def:{size:[6,14,6]}},halbkugel:{code:2,label:"Halbkugel",size:[["Radius X",0,1,60],["Radius Y",1,1,60],["Tiefe",2,1,60]],def:{size:[10,10,10],round:1.5},round:!0},dreieck:{code:3,label:"Dreieck",size:[["Breite",0,2,120],["H\xF6he",1,2,120],["Tiefe",2,1,60]],def:{size:[20,16,10],round:2,taper:1,skew:0},round:!0,tri:!0},kapsel:{code:4,label:"Kapsel",size:[["Radius",0,1,40],["L\xE4nge",1,0,120]],def:{size:[5,16,5]}},box:{code:5,label:"Box",size:[["Breite",0,1,120],["H\xF6he",1,1,120],["Tiefe",2,1,120]],def:{size:[16,16,10],round:2},round:!0},scheibe:{code:6,label:"Scheibe",size:[["Radius",0,1,60],["Dicke",2,.5,60]],def:{size:[10,10,4],round:1},round:!0}},c={K:.7,blend:!0,core:!0,bezel:+(t-i.FRONT_OPENING_RADIUS).toFixed(2),device:!0,grid:!0,shellWall:1.8,shellLip:1,shellRoundFront:3,shellRoundBack:3,shellBlend:1.5,body:"hull",frontLen:99,bodyExtra:0,anchorOffset:10,ports:!0,lanyard:!0,btnHeight:1.5,btnGrooveDepth:2,backHole:!1,backHoleD:20,matColor:"#ece6dc",matClear:0,matGloss:.3},m=[["Natur","#ece6dc",0],["Wei\xDF","#f4f3ef",0],["Schwarz","#2a2b2e",0],["Grau","#9a9ca0",0],["Rot","#d8443a",0],["Orange","#ef8a2c",0],["Gelb","#f3d23a",0],["Gr\xFCn","#4fb569",0],["Blau","#3f7fd4",0],["Rosa","#f2a5c0",0],["Klar","#f2f6f7",.85],["Transp. Gelb","#e7f23a",.7],["Transp. Blau","#5aa0ee",.7],["Transp. Gr\xFCn","#6fe07a",.7],["Transp. Rot","#ee5a5a",.7]];function g(s,u){let h=o[s].def;return Object.assign({name:o[s].label,type:s,mirror:!1,op:"add",anchor:!1,pos:[0,0,0],size:h.size.slice(),rot:[0,0,0],round:h.round||0,taper:h.taper??1,skew:h.skew??0},u)}function f(s){let u={...s.globals||{}};return u.body===void 0&&s.shapes.some(h=>h.type==="halbkugel"&&h.name==="K\xF6rper")&&(u.body="off"),u.body==="behind"&&(u.body="hull",u.frontLen=99),u.body==="front"&&(u.body="hull",u.frontLen=0,u.bodyRound!=null&&(u.shellRoundFront=u.bodyRound)),delete u.bodyRound,{globals:{...c,...u},shapes:s.shapes.filter(h=>o[h.type]).slice(0,n).map(h=>g(h.type,h))}}function d(s,u,h,r){let l=Math.sqrt(Math.max(h*h-r*r,0));if(u>r)return s<=l?u-r:Math.hypot(s-l,u-r);let b=Math.hypot(s,u);return b>h?u*h/b<=r?b-h:Math.hypot(s-l,u-r):Math.max(b-h,u-r)}function x(s,u,h,r){return r<0?d(s,u,h,r):u<=0?Math.max(Math.hypot(s,u)-h,u-r):u<=r?Math.max(s-h,u-r):s<=h?u-r:Math.hypot(s-h,u-r)}function w(s,u,h,r,l,b){return b=Math.min(b,h*.45),x(s,u-r,h-b,l-b-r)-b}function M(s){let u=i.CLEARANCE,h=s.shellWall,r=e+s.shellLip,l=-e-u-h,b=Math.max(...i.PROFILE.map(z=>z[0]))+u+h,k=r-l;if(s.body==="off")return{zf:r,zb:l,rmin:b,depthMin:k,R:b,zc:l,L:k,total:k,anchor:l};let y=Math.max(0,Math.min(s.frontLen,k)),_=r-y,v=s.shellRoundFront,T=a.map(([,z])=>Math.min(u+h,s.shellLip+(e-z))),S=z=>a.every(([$,se],J)=>w($,se,z,_,r,v)<=-T[J]+1e-6),H=10,B=200;for(let z=0;z<50;z++){let $=(H+B)/2;S($)?B=$:H=$}let q=B+s.bodyExtra;return{zf:r,zb:l,rmin:b,depthMin:k,R:q,zc:_,L:y,rf:v,total:y+q,anchor:y>.5?_:r-s.anchorOffset}}function U(s,u){let h=M(s),r=e-u.depth;if(s.body==="off")return h.rmin;let l=20,b=80;for(let k=0;k<40;k++){let y=(l+b)/2;w(y,r,h.R,h.zc,h.zf,s.shellRoundFront)>0?b=y:l=y}return(l+b)/2}function Z(s){let u=i.PORTS.button_cfg;return new Float32Array(i.PORTS.buttons.map(h=>Math.max(U(s,h)-s.btnGrooveDepth,h.radial_top+u.pocket+u.membrane+.3)))}function L(s){return new Float32Array(i.PORTS.buttons.map(u=>U(s,u)))}function N(s,u,h){let r=s*Math.PI/180;return[u*Math.cos(r),u*Math.sin(r),e-h]}function ee({opaqueFace:s=!1}={}){let u=i.PORTS,h=u.button_cfg,r=p=>(+p).toFixed(4),l=p=>`float(${r(p)})`,b=(p,E,A,D,I)=>{let O=A/2-.05,Ge=`{ vec3 l = rimLocal(p, ${l(p.angle)}, ${l(p.depth)}, 26.0);
    float d2 = l.z > 0.0 ? sdRRect(l.xy, vec2(${l(E/2)}, ${l(A/2)}), ${l(O)}) : 1e3;
    f = smaxPoly(f, -d2, ${l(D)}); }`;return I?`  if (${I}) ${Ge}`:`  ${Ge}`},k=p=>[p.tangential+2*h.pocket-.4,p.axial+2*h.pocket-.4],y=u.buttons.map((p,E)=>{let[A,D]=k(p);return`  d = min(d, smaxPoly(padFoot(p, ${l(p.angle)}, ${l(p.depth)}, ${l(A)}, ${l(D)}, uBtnG[${E}] - 1.0), hullD(p) - uBtnH, min(uBtnH, 1.0) * 0.8));`}).join(`
`),_=u.buttons.map((p,E)=>{let[A,D]=k(p),I=A+2*h.ring,O=D+2*h.ring;return`  c = min(c, rimPrism(p, ${l(p.angle)}, ${l(p.depth)}, ${l(I)}, ${l(O)}, uBtnG[${E}], 90.0, ${l(O/2-.05)}));`}).join(`
`),[v,T]=u.usb_plug_overmold,S=u.usb_clearance,H=u.lanyard_margin,B=u.speaker_channel_angle*Math.PI/180,q=[`  c = min(c, rimPrism(p, ${l(u.usb.angle)}, ${l(u.usb.depth)}, ${l(v+2*S)}, ${l(T+2*S)}, 26.0, 60.0, ${l((T+2*S)/2-.2)}));`,`  if (uLanyard == 1) c = min(c, rimPrism(p, ${l(u.lanyard.angle)}, ${l(u.lanyard.depth)}, ${l(u.lanyard.tangential+2*H)}, ${l(u.lanyard.axial+2*H)}, 26.0, 60.0, ${l((u.lanyard.axial+2*H)/2-.1)}));`,...u.mics.map(p=>{let E=p.angle*Math.PI/180,A=[Math.cos(E),Math.sin(E),0];return`  c = min(c, channel(p, vec3(${N(p.angle,26.6,p.depth).map(l)}), vec3(${A.map(l)}), 30.0, ${l(u.mic_channel_d/2)}));`}),...u.speaker.map(p=>{let E=p.angle*Math.PI/180,A=[Math.cos(B)*Math.cos(E),Math.cos(B)*Math.sin(E),Math.sin(B)];return`  c = min(c, channel(p, vec3(${N(p.angle,27,p.depth).map(l)}), vec3(${A.map(l)}), 45.0, ${l(u.speaker_channel_d/2)}));`}),(()=>{let p=u.speaker,E=Math.abs(p[4].angle-p[0].angle)*Math.PI/180*27.2;return`  c = min(c, rimPrism(p, ${l(p[2].angle)}, ${l(p[2].depth)}, ${l(E+2)}, 2.6, 26.4, ${l(27.5+i.CLEARANCE+.25)}, 1.2));`})(),...u.buttons.map(p=>`  c = min(c, rimPrism(p, ${l(p.angle)}, ${l(p.depth)}, ${l(p.tangential+2*h.pocket)}, ${l(p.axial+2*h.pocket)}, 26.0, ${l(p.radial_top+h.pocket)}, 1.2));`)].join(`
`),z=u.buttons.map((p,E)=>{let[A,D]=k(p),I=A+2*h.ring,O=D+2*h.ring;return`  c = min(c, rimPrism(p, ${l(p.angle)}, ${l(p.depth)}, ${l(I)}, ${l(O)}, 26.0, uBtnG[${E}] - MEMBRANE, 1.6));`}).join(`
`),$=u.buttons.map((p,E)=>{let[A,D]=k(p),I=A+2*h.ring,O=D+2*h.ring;return[`  c = min(c, max(rimPrism(p, ${l(p.angle)}, ${l(p.depth)}, ${l(I)}, ${l(O)}, uBtnG[${E}], 90.0, ${l(O/2-.05)}),`,`                -rimPrism(p, ${l(p.angle)}, ${l(p.depth)}, ${l(A)}, ${l(D)}, 26.0, 91.0, ${l(D/2-.05)})));`].join(`
`)}).join(`
`),se=u.buttons.map((p,E)=>{let[A,D]=k(p),I=A+2*h.ring+3,O=D+2*h.ring+4;return`  { vec3 l = rimLocal(p, ${l(p.angle)}, ${l(p.depth)}, 0.0);
    if (abs(l.x) < ${l(I/2)} && abs(l.y) < ${l(O/2)} && l.z > uBtnG[${E}] - 1.5) return ${E+1}; }`}).join(`
`),J=u.buttons.map((p,E)=>`  d = min(d, rimPrism(p, ${l(p.angle)}, ${l(p.depth)}, ${l(Math.max(2.4,.6*p.tangential))}, 2.0, ${l(p.radial_top+h.nub_gap)}, uBtnG[${E}] - MEMBRANE + 0.05, 0.8));`).join(`
`),Et=`const float LIP_DEPTH = ${l(u.lip_depth)};
const float MEMBRANE = ${l(h.membrane)};
const float CHAMFER = ${l(Math.tan(u.opening_chamfer_deg*Math.PI/180))};
`,At=`float portRound(vec3 p, float f) {
${b(u.usb,...u.round_openings.usb)}
${b(u.lanyard,...u.round_openings.lanyard,"uLanyard == 1")}
  return f;
}
float portPads(vec3 p) {
  float d = 1e5;
${y}
  return d;
}
float portClear(vec3 p) {
  float c = 1e5;
${_}
  return c;
}
float portExact(vec3 p) {
  float c = 1e5;
${q}
  return c;
}
float portNubs(vec3 p) {
  float d = 1e5;
${J}
  return d;
}
float portShafts(vec3 p) {
  float c = 1e5;
${z}
  return c;
}
float portGrooves(vec3 p) {
  float c = 1e5;
${$}
  return c;
}
int portButtonAt(vec3 p) {
${se}
  return 0;
}
`;return window.SHADER_FS.replace("// @DEFINES@",s?"#define CASE_FACE_OPAQUE":"").replace("// @CONSTS@",Et).replace(/\/\/ @PORTS@.*\n/,At)}function yt(s){let[u,h,r]=s.map(S=>S*Math.PI/180),l=Math.cos(u),b=Math.sin(u),k=Math.cos(h),y=Math.sin(h),_=Math.cos(r),v=Math.sin(r),T=[[_*k,_*y*b-v*l,_*y*l+v*b],[v*k,v*y*b+_*l,v*y*l-_*b],[-y,k*b,k*l]];return[0,1,2].map(S=>[T[0][S],T[1][S],T[2][S]])}let ye=(s,u)=>Math.hypot(s[0]-u[0],s[1]-u[1]);function wt(s){let u=s.size[0],h=s.size[1],r=[[s.skew*u/2,2*h/3],[-u/2,-h/3],[u/2,-h/3]],l=[ye(r[1],r[2]),ye(r[2],r[0]),ye(r[0],r[1])],b=l[0]+l[1]+l[2],k=[0,1].map(S=>(l[0]*r[0][S]+l[1]*r[1][S]+l[2]*r[2][S])/b),y=b/2,_=Math.sqrt(Math.max(y*(y-l[0])*(y-l[1])*(y-l[2]),1e-9))/y,v=Math.min(s.round,_*.9),T=1-v/_;return{v:r.map(S=>[k[0]+(S[0]-k[0])*T,k[1]+(S[1]-k[1])*T]),r:v,ymin:-h/3,ymax:2*h/3}}function xt(s){let u=M(s.globals);return s.shapes.map(h=>h.anchor?{...h,pos:[h.pos[0],h.pos[1],u.anchor+h.pos[2]]}:h)}function kt(s,u){u.fill(0);let h=xt(s);return h.forEach((r,l)=>{let b=l*32,k=o[r.type],y=r.type==="kugel"?[r.size[0],r.size[0],r.size[0]]:r.type==="scheibe"?[r.size[0],r.size[0],r.size[2]]:r.size,_=r.round;if(u.set([...r.pos,k.code,...y,0,r.taper,r.mirror?1:0,r.op==="cut"?1:0,0],b),yt(r.rot).forEach((v,T)=>u.set([...v,0],b+12+T*4)),k.tri){let v=wt(r);_=v.r,u.set([...v.v[0],...v.v[1],...v.v[2],v.ymin,v.ymax],b+24)}u[b+7]=_}),h.length}let _t=["uMarchLimits","uLightingLimits","uData","uN","uK","uBlend","uCore","uDevice","uGrid","uSel","uPick","uWin","uShell","uShellK","uBodyMode","uOuter","uClear","uPoly","uPorts","uLanyard","uBtnG","uBtnH","uBack","uBackR","uColor","uTransp","uGloss","uEmbed","uAA","uFaceOn","uBG","uKey","uFill","uGroundOn","uGround","uShadow","uPersp","uEye","uTan","uPickPx","uTarget","uDir","uRight","uUp","uHalf","uRes"];function Be(s,u,h,r=!0){let l=s.createShader(u);if(s.shaderSource(l,h),s.compileShader(l),r&&!s.getShaderParameter(l,s.COMPILE_STATUS))throw new Error(s.getShaderInfoLog(l));return l}function he(s,u,h,r=!0){let l=s.createProgram();for(let[b,k]of[[s.VERTEX_SHADER,u],[s.FRAGMENT_SHADER,h]]){let y=Be(s,b,k,r);s.attachShader(l,y),s.deleteShader(y)}if(s.bindAttribLocation(l,0,"aPos"),s.linkProgram(l),r&&!s.getProgramParameter(l,s.LINK_STATUS))throw new Error(s.getProgramInfoLog(l));return l}function Oe(s){let u=s.createVertexArray();s.bindVertexArray(u);let h=s.createBuffer();return s.bindBuffer(s.ARRAY_BUFFER,h),s.bufferData(s.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),s.STATIC_DRAW),s.enableVertexAttribArray(0),s.vertexAttribPointer(0,2,s.FLOAT,!1,0,0),s.bindVertexArray(null),u}let Tt=s=>{let u=/^#?([0-9a-f]{6})$/i.exec(s||"")?s.replace("#",""):"ece6dc";return[0,2,4].map(h=>parseInt(u.slice(h,h+2),16)/255)},we=s=>{let u=Math.hypot(...s)||1;return s.map(h=>h/u)};async function St(s,u){let h=ee(u),r=s.getExtension("KHR_parallel_shader_compile");if(!r)return xe(s,he(s,window.SHADER_VS,h));let l=he(s,window.SHADER_VS,h,!1);for(;!s.getProgramParameter(l,r.COMPLETION_STATUS_KHR);){if(s.isContextLost())throw new Error("WebGL context lost during shader compilation");await new Promise(b=>setTimeout(b,50))}if(!s.getProgramParameter(l,s.LINK_STATUS))throw new Error(s.getProgramInfoLog(l));return xe(s,l)}function xe(s,u=he(s,window.SHADER_VS,ee())){s.useProgram(u);let h=Oe(s),r={};for(let y of _t)r[y]=s.getUniformLocation(u,y);s.uniform3i(r.uMarchLimits,4,300,i.PROFILE.length+2),s.uniform4i(r.uLightingLimits,5,72,80,120),s.uniform2fv(r.uPoly,new Float32Array([[-30,e],...i.PROFILE.map(([y,_])=>[y,e-_]),[-30,-e]].flat())),s.uniform1i(r.uData,0);let l=s.createTexture();s.bindTexture(s.TEXTURE_2D,l),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.NEAREST),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MAG_FILTER,s.NEAREST);let b=new Float32Array(8*4*n),k=0;return{U:r,prog:u,upload(y){k=kt(y,b),s.activeTexture(s.TEXTURE0),s.bindTexture(s.TEXTURE_2D,l),s.texImage2D(s.TEXTURE_2D,0,s.RGBA32F,8,n,0,s.RGBA,s.FLOAT,b)},setScene(y,_={}){let v=y.globals,T=M(v);s.useProgram(u),s.activeTexture(s.TEXTURE0),s.bindTexture(s.TEXTURE_2D,l),s.uniform1i(r.uN,k),s.uniform1f(r.uK,v.K),s.uniform1i(r.uBlend,v.blend?1:0),s.uniform1i(r.uCore,v.core?1:0),s.uniform1i(r.uDevice,v.device?1:0),s.uniform1i(r.uGrid,0),s.uniform1i(r.uSel,-1),s.uniform1i(r.uPick,0),s.uniform1i(r.uEmbed,0),s.uniform1i(r.uFaceOn,0),s.uniform1i(r.uGroundOn,0),s.uniform1i(r.uPersp,0),s.uniform1f(r.uAA,i.AA_DIAMETER/2),s.uniform1f(r.uWin,t-v.bezel),s.uniform4f(r.uShell,v.shellWall,v.shellLip,v.shellRoundFront,v.shellRoundBack),s.uniform1f(r.uShellK,v.shellBlend),s.uniform1i(r.uBodyMode,v.body==="off"?0:1),s.uniform4f(r.uOuter,T.R,T.zc,T.zf,v.shellRoundFront),s.uniform1f(r.uClear,i.CLEARANCE),s.uniform1i(r.uPorts,v.ports?1:0),s.uniform1i(r.uLanyard,v.lanyard?1:0),s.uniform1fv(r.uBtnG,Z(v)),s.uniform1f(r.uBtnH,v.btnHeight),s.uniform3f(r.uColor,...Tt(v.matColor)),s.uniform1f(r.uTransp,v.matClear),s.uniform1f(r.uGloss,v.matGloss),s.uniform3fv(r.uBG,_.bg||[.98,.972,.957]),s.uniform1i(r.uBack,v.backHole?1:0),s.uniform1f(r.uBackR,v.backHoleD/2)},setOrtho({target:y,dir:_,right:v,up:T,half:S,width:H,height:B}){s.uniform1i(r.uPersp,0),s.uniform3fv(r.uTarget,y),s.uniform3fv(r.uDir,_),s.uniform3fv(r.uRight,v),s.uniform3fv(r.uUp,T),s.uniform1f(r.uHalf,S),s.uniform2f(r.uRes,H,B);let q=(z,$,se)=>we([0,1,2].map(J=>z*_[J]+$*T[J]+se*v[J]));s.uniform3fv(r.uKey,q(-.7,.65,-.45)),s.uniform3fv(r.uFill,q(-.5,-.2,.8))},setPersp({eye:y,dir:_,right:v,up:T,tan:S,width:H,height:B,key:q,fill:z}){s.uniform1i(r.uPersp,1),s.uniform3fv(r.uEye,y),s.uniform3fv(r.uTarget,y),s.uniform3fv(r.uDir,_),s.uniform3fv(r.uRight,v),s.uniform3fv(r.uUp,T),s.uniform1f(r.uTan,S),s.uniform1f(r.uHalf,1),s.uniform2f(r.uRes,H,B),s.uniform3fv(r.uKey,we(q)),s.uniform3fv(r.uFill,we(z))},draw(){s.useProgram(u),s.bindVertexArray(h),s.drawArrays(s.TRIANGLES,0,3),s.bindVertexArray(null)}}}return{HW:i,ZF:e,R_DEV:t,MAX:n,TYPES:o,GLOBAL_DEFAULTS:c,FILAMENTS:m,shape:g,normalize:f,outer2:w,bodyGeo:M,baseR:U,btnGroove:Z,btnBase:L,rimPointJS:N,fragmentSource:ee,createRenderer:xe,createRendererAsync:St,program:he,screenVAO:Oe,compile:Be}})();var He={version:1,globals:{K:.5,blend:!0,core:!0,bezel:3,device:!0,grid:!0,shellWall:2,shellLip:2,shellRoundFront:4,shellRoundBack:0,shellBlend:8,body:"hull",frontLen:8,bodyExtra:0,anchorOffset:10,ports:!0,lanyard:!0,btnHeight:3,btnGrooveDepth:2,backHole:!1,backHoleD:20,matColor:"#e7f23a",matClear:0,matGloss:.3,scoops:!0},shapes:[{name:"Ohr",type:"oval",mirror:!0,op:"add",anchor:!1,pos:[-12,16,-8],size:[12,32,12],rot:[-12,0,32],round:4,taper:.4,skew:-.25},{name:"Arm",type:"oval",mirror:!0,op:"add",anchor:!1,pos:[-20,2,-8],size:[12,24,12],rot:[0,0,-60],round:0,taper:1,skew:0},{name:"Fu\xDF",type:"halbkugel",mirror:!0,op:"add",anchor:!1,pos:[-18,-32,-16],size:[14,14,12],rot:[110,0,0],round:0,taper:1,skew:0}]};var Re={};Mt(Re,{STORE:()=>Q,TEMPLATES:()=>Ee,applyTemplate:()=>$t,canRedo:()=>Ht,canUndo:()=>Gt,change:()=>$e,commit:()=>Ae,deleteDesign:()=>Zt,designId:()=>Ze,edit:()=>Ve,exportScene:()=>Xe,getActiveDesign:()=>Ye,getDesigns:()=>Wt,getScene:()=>Ft,getShapeVersion:()=>Bt,getVersion:()=>Nt,initScene:()=>Ct,isDirty:()=>Xt,makeDefaultDesign:()=>Jt,openDesign:()=>Kt,redo:()=>Ut,refreshDesigns:()=>me,replace:()=>qt,saveDesign:()=>Yt,subscribe:()=>Ot,undo:()=>It});var G=window.CaseSDF,Q="companion-form-editor-v1",Pt=200,Te=new Set,P=null,C="",W=[],ne=[],Ue=0,qe=0,Lt=["matColor","matClear","matGloss"],X=()=>JSON.stringify({globals:P.globals,shapes:P.shapes}),zt=i=>{let e={...i.globals};return Lt.forEach(t=>delete e[t]),JSON.stringify({g:e,shapes:i.shapes})},Ie="";function Y(){Ue++;let i=zt(P);i!==Ie&&(Ie=i,qe++),Te.forEach(e=>e())}var ke=()=>[G.shape("dreieck",{name:"Ohr",mirror:!0,anchor:!0,pos:[-12,28,0],size:[32,24,16],rot:[0,0,20],skew:-.25,taper:.2,round:4}),G.shape("oval",{name:"Arm",mirror:!0,anchor:!0,pos:[-30,0,0],size:[8,16,8],rot:[0,0,-24]}),G.shape("halbkugel",{name:"Fu\xDF",mirror:!0,anchor:!0,pos:[-20,-38,0],size:[12,12,12],rot:[90,0,0],round:2})],_e={shellRoundFront:0,shellRoundBack:0,shellBlend:10},Ee={A:()=>({globals:{..._e,body:"hull",frontLen:99},shapes:ke()}),H:()=>({globals:{..._e,body:"hull",frontLen:9,shellRoundFront:4},shapes:ke()}),B:()=>({globals:{..._e,body:"hull",frontLen:0,shellRoundFront:8,anchorOffset:10},shapes:ke()}),N:()=>({globals:{body:"hull",frontLen:0,shellRoundFront:3,shellBlend:1.5},shapes:[]})};async function Ct(){if(P)return P;try{let i=JSON.parse(localStorage.getItem(Q));i&&Array.isArray(i.shapes)&&(P=G.normalize(i))}catch{}if(!P){let i=await fetch("/case/scene-default.json").catch(()=>null),e=i?.ok?await i.json():null;P=e?G.normalize(e):(()=>{let t=Ee.A();return{globals:{...G.GLOBAL_DEFAULTS,...t.globals},shapes:t.shapes}})(),localStorage.setItem(Q,X())}return C=X(),window.addEventListener("storage",i=>{if(!(i.key!==Q||!i.newValue||i.newValue===C))try{P=G.normalize(JSON.parse(i.newValue)),C=X(),Y()}catch{}}),Y(),P}var Ft=()=>P,Nt=()=>Ue,Bt=()=>qe;function Ot(i){return Te.add(i),()=>Te.delete(i)}function $e(i){i(P),Y()}function Ae(){let i=X();i!==C&&(W.push(C),W.length>Pt&&W.shift(),ne=[],C=i,localStorage.setItem(Q,i),Y())}function Ve(i){$e(i),Ae()}function We(i){P=G.normalize(JSON.parse(i)),C=i,localStorage.setItem(Q,i),Y()}var Gt=()=>W.length>0,Ht=()=>ne.length>0;function It(){W.length&&(ne.push(C),We(W.pop()))}function Ut(){ne.length&&(W.push(C),We(ne.pop()))}function qt(i){P=G.normalize(i),Ae(),Y()}function $t(i){let e=Ee[i]();Ve(t=>{t.shapes=e.shapes,t.globals={...t.globals,...e.globals}})}var Xe=()=>({version:1,...JSON.parse(X())}),Se="companion-case-design",te=[],j=localStorage.getItem(Se)||null,K=null,ie=(i,e)=>fetch(i,e).then(async t=>{let n=await t.json().catch(()=>({}));if(!t.ok||n.ok===!1)throw new Error(n.error||`HTTP ${t.status}`);return n}),Ke=(i,e,t)=>ie(i,{method:e,headers:{"Content-Type":"application/json"},body:JSON.stringify(t)}),Vt=i=>JSON.stringify({globals:i.globals,shapes:i.shapes}),Wt=()=>te,Ye=()=>te.find(i=>i.id===j)??null,Xt=()=>!!K&&K!==X(),Ze=i=>i.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/ß/g,"ss").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40)||"form";function de(i){j=i,i?localStorage.setItem(Se,i):localStorage.removeItem(Se)}async function me(){if(te=await ie("/api/case-designs").catch(()=>te),j&&!te.some(i=>i.id===j)&&(de(null),K=null),j&&K===null){let i=await ie(`/api/case-designs/${j}`).catch(()=>null);i&&(K=Vt(G.normalize(i)))}return Y(),te}async function Kt(i){let e=await ie(`/api/case-designs/${i}`);P=G.normalize(e),C=X(),K=C,W=[],ne=[],localStorage.setItem(Q,C),de(i),Y()}async function Yt(i){let e=Ye(),t=(i??e?.name??"").trim();if(!t)throw new Error("name missing");let n=i?Ze(t):e.id;return await Ke(`/api/case-designs/${n}`,"PUT",{name:t,scene:Xe()}),K=X(),de(n),await me(),n}async function Zt(i){await ie(`/api/case-designs/${i}`,{method:"DELETE"}),i===j&&(de(null),K=null),await me()}async function Jt(i){let e=await Ke(`/api/case-designs/${i}`,"POST",{});return await me(),e}function Je(i){return new ImageData(new Uint8ClampedArray(i.memory.buffer,i.framebuffer(),480*480*4),480,480)}function je(i,e,t){return i.render()?(e.putImageData(t,0,0),!0):!1}function Qe(i,e,t){let n=(a,o)=>Math.min(o-1,Math.max(0,Math.round(a*o)));return{x:n(.5+i/(2*t),480),y:n(.5-e/(2*t),480),inside:Math.hypot(i,e)<=t}}var oe=window.CaseSDF,ot=window.HW,pe=oe.ZF,et=ot.AA_DIAMETER/2,jt=450,Qt=160,ae=Math.tan(24/2*Math.PI/180),tt=[-.45,.65,.7],nt=[.8,-.2,.5],st=[90,600],en=8e6,it=[.5,.71,1,1.41,2],tn=24,nn=14,sn={front:[0,.12,1],side:[1,.1,.02],back:[0,.18,-1],iso:[.75,.35,.9]},an=`#version 300 es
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
`,on=(i,e)=>[i[0]-e[0],i[1]-e[1],i[2]-e[2]],Me=(i,e,t=1)=>[i[0]+e[0]*t,i[1]+e[1]*t,i[2]+e[2]*t],rn=(i,e)=>i[0]*e[0]+i[1]*e[1]+i[2]*e[2],at=(i,e)=>[i[1]*e[2]-i[2]*e[1],i[2]*e[0]-i[0]*e[2],i[0]*e[1]-i[1]*e[0]],fe=i=>{let e=Math.hypot(...i)||1;return i.map(t=>t/e)},V=(i,e)=>i?[0,1,2].map(t=>i[0][t]*e[0]+i[1][t]*e[1]+i[2][t]*e[2]):e.slice(),cn=(i,e)=>i?i.map(t=>rn(t,e)):e.slice();function ln(i){let e=i.map(c=>c[2]),t=-Math.atan2(e[0],e[2]),n=Math.cos(t),a=Math.sin(t);return[[n,0,a],[0,1,0],[-a,0,n]].map(c=>[0,1,2].map(m=>c[0]*i[0][m]+c[1]*i[1][m]+c[2]*i[2][m]))}var ge=class{constructor({engine:e,onStatus:t,scene:n=Re,loadPose:a,validateScene:o,allowZoom:c=!0,showGround:m=!0}){this.engine=e,this.onStatus=t,this.scene=n,this.loadPose=a,this.validateScene=o,this.allowZoom=c,this.showGround=m,this.canvas=document.createElement("canvas"),this.canvas.setAttribute("role","img"),this.canvas.tabIndex=0,this.pose={R:null,Rq:null,groundY:-40},this.posedOn=!0,this.cam={yaw:0,pitch:.12,dist:300,target:[0,0,0]},this.dirty=!0,this.moving=!1,this.running=!1,this.checking=!1,this.checkAgain=!1,this.lastKey="",this.bg=[.06,.07,.09]}status(e,t){this.onStatus?.({key:e,vars:t})}async mount(e,t){this.container=e,this.canvas.setAttribute("aria-label",t),e.append(this.canvas),this.ro||(this.canvas.addEventListener("webglcontextlost",a=>{a.preventDefault(),cancelAnimationFrame(this.raf),this.status("case3d.contextLost")}),this.canvas.addEventListener("webglcontextrestored",async()=>{this.gl=null;try{await this.initGL(),this.uploaded=-1,this.dirty=!0,this.running&&this.loop(),this.status("case3d.contextRestored")}catch{this.status("case.noWebgl")}}),this.ro=new ResizeObserver(()=>this.resize()));let n=this.mountId=Symbol();!this.gl&&(this.pendingGL??=this.initGL().finally(()=>{this.pendingGL=null}),await this.pendingGL,this.mountId!==n)||(this.ro.observe(e),this.unsub=this.scene.subscribe?.(()=>{this.dirty=!0,this.useSceneMaterial().catch(()=>this.status("case.noWebgl")),this.validateScene&&this.scene.getShapeVersion()!==this.checkedShape&&(clearTimeout(this.checkT),this.checkT=setTimeout(()=>this.check(),1500))}),this.running=!0,this.uploaded=-1,this.started||(this.started=!0,this.bindInput(),this.loadPose?.().then(a=>{a&&this.setPose(a)}).catch(()=>{}),this.setCam("front")),this.resize(),this.loop(),this.check())}unmount(){this.mountId=null,this.running=!1,cancelAnimationFrame(this.raf),this.unsub?.(),this.ro?.disconnect(),this.canvas.remove()}setBackground(e){this.bg=e,this.dirty=!0}async check(e=!1){if(!this.validateScene||!this.scene.getScene())return;let t=this.scene.getShapeVersion();if(!(!e&&t===this.checkedShape)){if(this.checking){this.checkAgain=!0;return}this.checking=!0,this.checkedShape=t,this.status("case3d.checking");try{let n=await this.validateScene();this.setPose(n.qa),this.onStatus?.({summary:n.summary})}catch(n){this.status("case3d.checkFailed",{error:n.message})}finally{this.checking=!1,this.checkAgain&&(this.checkAgain=!1,this.check())}}}setPose(e){let t=e?.stability,n=t?._R?ln(t._R):null;this.pose={R:t?.stands?n:null,Rq:n,groundY:t?._ground_y??-40},this.aimTarget(),this.dirty=!0}posed(){return this.posedOn&&this.pose.R?this.pose.R:null}setPosed(e){this.posedOn=e,this.aimTarget(),this.dirty=!0}aimTarget(){let e=this.scene.getScene(),t=e?oe.bodyGeo(e.globals):{zf:pe,zc:0,R:30},n=e?.globals.body==="off"?t.zb:t.zc-t.R;this.cam.target=cn(this.posed(),[0,0,(t.zf+n)/2])}setCam(e){let t=fe(sn[e]);Object.assign(this.cam,{yaw:Math.atan2(t[0],t[2]),pitch:Math.asin(t[1]),dist:300}),this.aimTarget(),this.dirty=!0}async initGL(){let e=this.canvas.getContext("webgl2",{antialias:!0,alpha:!0,premultipliedAlpha:!0});if(!e)throw new Error("WebGL 2 unavailable");this.renderers=new Map;let t=this.opaqueScene();this.R=await this.rendererFor(e,t),this.gl=e;let n=oe.program(e,window.SHADER_VS,an),a={};for(let c of["uCol","uAux","uFace","uRes","uEye","uDir","uRight","uUp","uTan","uAA","uZF","uBright"])a[c]=e.getUniformLocation(n,c);e.useProgram(n),e.uniform1i(a.uCol,1),e.uniform1i(a.uAux,2),e.uniform1i(a.uFace,3),this.comp={prog:n,U:a,vao:oe.screenVAO(e)},this.faceTex=e.createTexture(),e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,this.faceTex),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let o=e.getExtension("EXT_texture_filter_anisotropic");o&&e.texParameterf(e.TEXTURE_2D,o.TEXTURE_MAX_ANISOTROPY_EXT,e.getParameter(o.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),this.cache=null,this.pickFbo=null,this.pickTex=null}opaqueScene(){return(this.scene.getScene()?.globals.matClear??0)<=.001}rendererFor(e,t){return this.renderers.has(t)||this.renderers.set(t,oe.createRendererAsync(e,{opaqueFace:t})),this.renderers.get(t)}async useSceneMaterial(){let e=this.gl,t=this.renderers,n=this.opaqueScene();if(!e||e.isContextLost())return;let a=await this.rendererFor(e,n);t!==this.renderers||n!==this.opaqueScene()||this.R===a||(this.R=a,this.uploaded=-1,this.dirty=!0)}cacheTarget(e,t){let n=this.gl;if(this.cache&&this.cache.w===e&&this.cache.h===t)return this.cache;this.cache&&(n.deleteFramebuffer(this.cache.fbo),this.cache.tex.forEach(c=>n.deleteTexture(c)));let a=n.createFramebuffer();n.bindFramebuffer(n.FRAMEBUFFER,a);let o=[0,1].map(c=>{let m=n.createTexture();return n.activeTexture(n.TEXTURE1+c),n.bindTexture(n.TEXTURE_2D,m),n.texImage2D(n.TEXTURE_2D,0,n.RGBA8,e,t,0,n.RGBA,n.UNSIGNED_BYTE,null),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR_MIPMAP_LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+c,n.TEXTURE_2D,m,0),m});return n.drawBuffers([n.COLOR_ATTACHMENT0,n.COLOR_ATTACHMENT1]),n.bindFramebuffer(n.FRAMEBUFFER,null),this.cache={fbo:a,tex:o,w:e,h:t},this.cache}resize(){let e=Math.min(devicePixelRatio||1,2),t=Math.round(this.container.clientWidth*e),n=Math.round(this.container.clientHeight*e);!t||!n||this.canvas.width===t&&this.canvas.height===n||(this.canvas.width=t,this.canvas.height=n,this.dirty=!0)}camera(){let e=this.cam,t=this.posed(),n=[Math.cos(e.pitch)*Math.sin(e.yaw),Math.sin(e.pitch),Math.cos(e.pitch)*Math.cos(e.yaw)],a=this.allowZoom?1:Math.max(1,this.canvas.height/Math.max(1,this.canvas.width)),o=Me(e.target,n,e.dist*a),c=fe(on(e.target,o)),m=fe(at(c,[0,1,0])),g=at(m,c);return{R:t,eye:V(t,o),dir:V(t,c),right:V(t,m),up:V(t,g)}}renderCase(){let e=this.gl,t=this.R,n=t.U,a=this.camera(),o=this.scene.getScene();this.uploaded!==this.scene.getShapeVersion()&&(t.upload(o),this.uploaded=this.scene.getShapeVersion());let c=this.canvas.width*this.canvas.height,m=Math.max(1,Math.min(2,Math.sqrt(en/Math.max(1,c)))),g=this.moving?Math.min(it[this.moveStep??2],m):m,f=this.cacheTarget(Math.max(1,Math.round(this.canvas.width*g)),Math.max(1,Math.round(this.canvas.height*g)));e.bindFramebuffer(e.FRAMEBUFFER,f.fbo),e.viewport(0,0,f.w,f.h),t.setScene(o,{bg:this.bg}),t.setPersp({...a,tan:ae,width:f.w,height:f.h,key:V(a.R,tt),fill:V(a.R,nt)}),e.uniform1i(n.uDevice,1),e.uniform1i(n.uFaceOn,1),a.R&&this.showGround&&(e.uniform1i(n.uGroundOn,1),e.uniform4f(n.uGround,...V(a.R,[0,1,0]),-this.pose.groundY),e.uniform1f(n.uShadow,.45)),t.draw(),e.bindFramebuffer(e.FRAMEBUFFER,null);for(let d=0;d<2;d++)e.activeTexture(e.TEXTURE1+d),e.bindTexture(e.TEXTURE_2D,f.tex[d]),e.generateMipmap(e.TEXTURE_2D)}composite(){let e=this.gl,{prog:t,U:n,vao:a}=this.comp,o=this.camera();e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,this.faceTex),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,this.engine.canvas),e.generateMipmap(e.TEXTURE_2D),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,this.cache.tex[0]),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,this.cache.tex[1]),e.viewport(0,0,this.canvas.width,this.canvas.height),e.useProgram(t),e.uniform2f(n.uRes,this.canvas.width,this.canvas.height),e.uniform3fv(n.uEye,o.eye),e.uniform3fv(n.uDir,o.dir),e.uniform3fv(n.uRight,o.right),e.uniform3fv(n.uUp,o.up),e.uniform1f(n.uTan,ae),e.uniform1f(n.uAA,et),e.uniform1f(n.uZF,pe),e.uniform1f(n.uBright,this.engine.x.output_brightness()/100),e.bindVertexArray(a),e.drawArrays(e.TRIANGLES,0,3),e.bindVertexArray(null)}moved(){this.moving=!0,this.dirty=!0,clearTimeout(this.idleT),this.idleT=setTimeout(()=>{this.moving=!1,this.dirty=!0},160)}adaptMove(e){let t=this.lastFrame?e-this.lastFrame:0;if(this.lastFrame=e,!this.moving||!t||t>250){this.frameSum=0,this.frameCount=0;return}if(this.frameSum=(this.frameSum||0)+t,++this.frameCount<8)return;let n=this.frameSum/this.frameCount;this.frameSum=0,this.frameCount=0;let a=this.moveStep??2;n>tn&&a>0?this.moveStep=a-1:n<nn&&a<it.length-1&&(this.moveStep=a+1)}loop(){this.running&&(this.raf=requestAnimationFrame(e=>this.loop(e)),this.adaptMove(performance.now()),!(!this.gl||this.gl.isContextLost()||!this.scene.getScene()||!this.engine.x)&&(this.resize(),(this.dirty||!this.cache)&&(this.dirty=!1,this.renderCase()),this.composite()))}rayAt(e){let t=this.canvas.getBoundingClientRect(),n=this.camera(),a=(e.clientX-t.left-t.width/2)/(t.height/2),o=-(e.clientY-t.top-t.height/2)/(t.height/2);return{eye:n.eye,rd:fe(Me(Me(n.dir,n.right,a*ae),n.up,o*ae))}}displayPx(e){let{eye:t,rd:n}=this.rayAt(e);if(t[2]<=pe||n[2]>-.001)return null;let a=(pe-t[2])/n[2],o=t[0]+n[0]*a,c=t[1]+n[1]*a;return Qe(o,c,et)}caseButton(e){let t=this.gl;if(!t||!this.scene.getScene()?.globals.ports)return null;let n=this.canvas.getBoundingClientRect(),a=(e.clientX-n.left)*this.canvas.width/n.width,o=this.canvas.height-(e.clientY-n.top)*this.canvas.height/n.height;this.pickFbo||(this.pickFbo=t.createFramebuffer(),this.pickTex=t.createTexture(),t.activeTexture(t.TEXTURE4),t.bindTexture(t.TEXTURE_2D,this.pickTex),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,1,1,0,t.RGBA,t.UNSIGNED_BYTE,null),t.bindFramebuffer(t.FRAMEBUFFER,this.pickFbo),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,this.pickTex,0));let c=this.R,m=c.U,g=this.camera(),f=this.scene.getScene();this.uploaded!==this.scene.getShapeVersion()&&(c.upload(f),this.uploaded=this.scene.getShapeVersion()),t.bindFramebuffer(t.FRAMEBUFFER,this.pickFbo),t.viewport(0,0,1,1),c.setScene(f,{bg:this.bg}),c.setPersp({...g,tan:ae,width:this.canvas.width,height:this.canvas.height,key:V(g.R,tt),fill:V(g.R,nt)}),t.uniform1i(m.uDevice,1),t.uniform1i(m.uPick,2),t.uniform2f(m.uPickPx,a,o),c.draw();let d=new Uint8Array(4);t.readPixels(0,0,1,1,t.RGBA,t.UNSIGNED_BYTE,d),t.bindFramebuffer(t.FRAMEBUFFER,null);let x=ot.PORTS.buttons[d[0]-1];return x?x.angle>0?"right":"left":null}zoom(e){this.cam.dist=Math.max(st[0],Math.min(st[1],this.cam.dist*e)),this.moved()}bindInput(){let e=this.canvas,t=this.engine,n=null,a=null,o=null,c=null,m=new Map,g=()=>{clearTimeout(a),clearInterval(o),a=o=null};e.addEventListener("contextmenu",d=>d.preventDefault()),e.addEventListener("pointerdown",d=>{if(d.button!==0||!this.allowZoom&&m.size>0)return;try{e.setPointerCapture(d.pointerId)}catch{}if(m.set(d.pointerId,[d.clientX,d.clientY]),m.size>1){n="pinch";return}let x=this.displayPx(d);if(x?.inside){n="touch",t.audio(),t.x.touch(0,x.x,x.y);return}let w=this.caseButton(d);if(w){n="key",t.pressButton(w),a=setTimeout(()=>{o=setInterval(()=>t.holdButton(w),Qt)},jt),this.status(w==="right"?"case3d.keyRight":"case3d.keyLeft");return}n="orbit",c=[d.clientX,d.clientY]}),e.addEventListener("pointermove",d=>{let x=m.get(d.pointerId);if(!(m.size&&!x)){if(x&&m.set(d.pointerId,[d.clientX,d.clientY]),n==="touch"){let w=this.displayPx(d);w&&t.x.touch(1,w.x,w.y)}else if(n==="orbit"&&c)this.cam.yaw-=(d.clientX-c[0])*.01,this.cam.pitch=Math.max(-1.45,Math.min(1.45,this.cam.pitch+(d.clientY-c[1])*.01)),c=[d.clientX,d.clientY],this.moved();else if(n==="pinch"&&x&&m.size===2){let[w,M]=[...m.values()],U=[...m.entries()].find(([N])=>N!==d.pointerId)[1],Z=Math.hypot(x[0]-U[0],x[1]-U[1]),L=Math.hypot(w[0]-M[0],w[1]-M[1]);Z>0&&L>0&&this.zoom(Z/L)}else if(!n){clearTimeout(this.hoverT);let w={clientX:d.clientX,clientY:d.clientY};this.hoverT=setTimeout(()=>{e.style.cursor=this.displayPx(w)?.inside||this.caseButton(w)?"pointer":"grab"},60)}}});let f=d=>{if(m.delete(d.pointerId)){if(n==="touch"){let x=this.displayPx(d)??{x:480/2,y:480/2};t.x.touch(2,x.x,x.y)}g(),(n!=="pinch"||m.size===0)&&(n=null,c=null)}};e.addEventListener("pointerup",f),e.addEventListener("pointercancel",f),this.allowZoom&&e.addEventListener("wheel",d=>{d.preventDefault(),this.zoom(Math.exp(d.deltaY*.0012))},{passive:!1}),e.addEventListener("keydown",d=>{let x={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[d.key],w={1:"front",2:"side",3:"back",4:"iso"};x?(d.preventDefault(),d.stopPropagation(),this.cam.yaw+=x[0],this.cam.pitch=Math.max(-1.45,Math.min(1.45,this.cam.pitch+x[1])),this.moved()):this.allowZoom&&["+","=","-"].includes(d.key)?this.zoom(d.key==="-"?1.1:.9):w[d.key]&&(d.stopPropagation(),this.setCam(w[d.key]))})}};var R={TAP:1,DOUBLE:2,SLEEP:3,WAKE:4,MENU_OPEN:5,MENU_CLOSE:6,MENU_PAGE:7,MENU_TICK:8,SETTINGS:9,AGENT_REQUEST:10,AGENT_DECISION:11,SHAKE:12,NOTE:13,SONG_END:14,MOOD:15,AGENT_DONE:16,EMOTION:17},un=["none","chirp","trill","warm","question","surprise","sad","grumble","fanfare","wobble","sigh","shy"],hn={sing:0,volume_up:1,volume_down:2,mute:3,unmute:4,mute_toggle:5,brighter:6,darker:7},rt={left:0,middle:1,right:2},ct=[["kiro","$ npm install --save-exact vite",!1],["codex","EDIT src/app.ts",!1],["kiro","$ pytest -q tests/test_face.py",!1],["codex","mcp__github__create_pull_request",!1]],lt=[["kiro","$ git push origin main",!0],["codex","$ rm -rf build dist",!0],["kiro","$ sudo chown -R me /usr/local",!0]];var dn=["hue","sat","lum"];var ut=/^[a-z][a-z0-9_]{0,31}$/,De="aic-device-nvs",Pe=6e3,mn=[{cmd:"unmute",re:/\b(unmute|ton (wieder )?an|sound on|stumm aus)\b/i},{cmd:"mute",re:/\b(mute|stumm|ton aus|sound off|ruhe|be quiet|silence)\b/i},{cmd:"brighter",re:/\b(heller|brighter|mehr licht|more light|helligkeit (hoch|rauf|mehr)|bright(ness)? up|turn up the (brightness|light))\b/i},{cmd:"darker",re:/\b(dunkler|darker|dimmer|dim|weniger licht|less light|helligkeit (runter|weniger)|bright(ness)? down|turn down the (brightness|light))\b/i},{cmd:"volume_up",re:/\b(lauter|louder|volume up|lautstärke (hoch|rauf|mehr)|turn (it )?up)\b/i},{cmd:"volume_down",re:/\b(leiser|quieter|softer|volume down|lautstärke (runter|weniger)|turn (it )?down)\b/i},{cmd:"sing",re:/\b(sing|singen|lied|song)\b/i}],ve=(i,e=4)=>Math.round(i*10**e)/10**e,Le=i=>"#"+(i>>>0).toString(16).padStart(6,"0").slice(-6),F=i=>[...Array(i).keys()],pn=new TextDecoder;function fn(i){let e=parseInt(i.slice(1),16),t=(e>>16&255)/255,n=(e>>8&255)/255,a=(e&255)/255,o=Math.max(t,n,a),c=Math.min(t,n,a),m=o-c,g=(o+c)/2,f=0,d=0;return m>1e-6&&(d=g>.5?m/(2-o-c):m/(o+c),f=o===t?(n-a)/m+(n<a?6:0):o===n?(a-t)/m+2:(t-n)/m+4,f*=60),[f,d*100,g*100]}var be=class{constructor(){this.x=null,this.canvas=document.createElement("canvas"),this.canvas.width=480,this.canvas.height=480,this.canvas.className="face-screen",this.ctx=this.canvas.getContext("2d"),this.listeners=new Map,this.t=e=>e,this.baseline="",this.baseValues=null,this.motion={tx:0,ty:0,spin:0,rock:0,shake:0},this.ac=null,this.noteCursor=0,this.reqId=1,this.sampleIdx=0,this.riskyIdx=0,this.agentLines=[],this.forwardToDevice=!1,this.voiceName=localStorage.getItem("aic.voiceName")||"Dot",this.voiceLang="de-DE",this.voiceOn=!1,this.wakeUntil=0,this.listenedFromVoice=!1,this.recognizer=null,this.Recognition=window.SpeechRecognition||window.webkitSpeechRecognition,this.sym=null,this.stats={fps:0,grid:0,expr:"",mode:0}}on(e,t){return this.listeners.has(e)||this.listeners.set(e,new Set),this.listeners.get(e).add(t),()=>this.listeners.get(e).delete(t)}emit(e,t){this.listeners.get(e)?.forEach(n=>n(t))}status(e){this.lastStatus=e,this.emit("status",e)}audio(){this.ac??=new AudioContext}async load({wasmUrl:e="/dotface.wasm",standalone:t=!1}={}){let n=await fetch(e);if(!n.ok)throw new Error(`${await n.text()}
${this.t("engine.loadHint")}`);({instance:{exports:this.x}}=await WebAssembly.instantiateStreaming(n,{}));let a=this.x;if(a.init(Math.random()*2**32>>>0),this.raw={},!t)try{this.raw=await(await fetch("/api/faces")).json()}catch{}this.img=Je(a),this.baseline=JSON.stringify(this.exportJson()),this.baseValues=JSON.parse(this.baseline),this.restoreNvs(),this.bindTouch(),this.applyBrightness(),this.last=performance.now(),this.frames=0,this.statsAt=this.last,requestAnimationFrame(o=>this.frame(o)),t||(this.connectEvents(),window.companion={engine:a,parseVoice:(o,c)=>this.parseVoice(o,c),requestAgent:(...o)=>this.requestAgent(...o),runCommand:o=>this.runCommand(o),pressButton:o=>this.pressButton(o)}),this.emit("ready")}cstr(e){let t=new Uint8Array(this.x.memory.buffer,e),n=0;for(;t[n];)n++;return pn.decode(t.subarray(0,n))}params(){let e=this.x;return F(e.param_count()).map(t=>({i:t,name:this.cstr(e.param_name(t)),label:this.cstr(e.param_label(t)),min:e.param_min(t),max:e.param_max(t)}))}settings(){let e=this.x;return F(e.set_count()).map(t=>({i:t,name:this.cstr(e.set_name(t)),label:this.cstr(e.set_label(t)),min:e.set_min(t),max:e.set_max(t)}))}exprs(){return F(this.x.expr_count()).map(e=>this.cstr(this.x.expr_name(e)))}syms(){return F(this.x.sym_count()).map(e=>this.cstr(this.x.sym_name(e)))}emotions(){return F(this.x.emotion_count()).map(e=>this.cstr(this.x.emotion_name(e)))}causes(){return F(this.x.cause_count()).map(e=>this.cstr(this.x.cause_name(e)))}showEmotion(e){this.audio(),this.x.show_emotion(e,0)}cause(e){this.audio(),this.x.cause(e)}presets(){return F(this.x.preset_count()).map(e=>[this.cstr(this.x.preset_name(e)),Le(this.x.preset_color(e))])}settingIndex(e){return this.settings().find(t=>t.name===e)?.i??-1}getSetting(e){return this.x.set_get(this.settingIndex(e))}color(){return Le(this.x.get_color())}identities(){return F(this.x.identity_count()).map(e=>({i:e,name:this.cstr(this.x.identity_name(e)),organic:!!this.x.identity_organic(e)}))}identity(){return Math.round(this.getSetting("identity"))}exportJson(){let e=this.x,t={color:Le(e.get_color())};for(let g of this.settings())t[g.name]=ve(e.set_get(g.i));let n={},a=this.params(),o=this.exprs();o.forEach((g,f)=>{n[g]=Object.fromEntries(a.map(d=>[d.name,ve(e.id_expr_get(0,f,d.i))]))});let c={};Object.entries(this.raw?.identities??{}).forEach(([g,f],d)=>{let{expressions:x,...w}=f,M={};d>0&&o.forEach((U,Z)=>{for(let L of a){let N=n[U][L.name];f.scale?.[L.name]!==void 0&&(N*=f.scale[L.name]),f.face?.[L.name]!==void 0&&(N=f.face[L.name]),N=Math.min(L.max,Math.max(L.min,N));let ee=ve(e.id_expr_get(d,Z,L.i));Math.abs(ee-ve(N))>1e-4&&((M[U]??={})[L.name]=ee)}}),c[g]={...w,expressions:M}});let m={};return this.syms().forEach((g,f)=>{m[g]=F(e.sym_h(f)).map(d=>F(e.sym_w(f)).map(x=>e.sym_get(f,x,d)?"#":".").join(""))}),{...this.raw,settings:t,expressions:n,symbols:m,identities:c}}saveNvs(){clearTimeout(this.nvsT),this.nvsT=setTimeout(()=>{let e=this.x,t={};for(let n of this.settings())t[n.name]=e.set_get(n.i);try{localStorage.setItem(De,JSON.stringify({color:e.get_color(),settings:t}))}catch{}},250)}restoreNvs(){let e=null;try{e=JSON.parse(localStorage.getItem(De))}catch{}if(!e?.settings)return;let t=this.x;Number.isFinite(e.color)&&t.set_color(e.color>>>0);for(let n of this.settings()){let a=e.settings[n.name];Number.isFinite(a)&&t.set_set(n.i,Math.min(n.max,Math.max(n.min,a)))}this.applyBrightness()}clearNvs(){clearTimeout(this.nvsT),localStorage.removeItem(De)}setRound(e){this.x?.set_round(e?1:0)}isDirty(){return!!this.x&&JSON.stringify(this.exportJson())!==this.baseline}hasUnkeptEdits(){if(!this.x)return!1;let{expressions:e,symbols:t,identities:n}=this.exportJson(),a=JSON.parse(this.baseline);return JSON.stringify({expressions:e,symbols:t,identities:n})!==JSON.stringify({expressions:a.expressions,symbols:a.symbols,identities:a.identities})}updateDirty(){let e=this.isDirty();return this.emit("dirty",e),e}async save(e=this.exportJson(),t=this.t("save.saved")){try{let a=await(await fetch("/api/faces",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)})).json();if(!a.ok)throw new Error(a.error);this.raw=e,this.baseline=JSON.stringify(this.exportJson()),this.clearNvs(),this.updateDirty(),this.emit("banner",{title:this.t("save.regenerating",{message:t}),text:a.warnings?.join(`
`)??""})}catch(n){this.emit("banner",{title:this.t("save.failed"),text:n.message,error:!0}),this.updateDirty()}}volume(){return this.x.output_volume()/100}voice(){let e=this.x;return{wave:["sine","triangle","square"][e.voice_wave()]??"sine",pitch:e.voice_pitch(),tempo:e.voice_tempo()}}sweep(e,t,n,a=0){let o=this.ac;if(!o)return;let c=this.voice(),m=o.currentTime+a*c.tempo/1e3,g=n*c.tempo/1e3,f=o.createOscillator(),d=o.createGain();f.type=c.wave,f.frequency.setValueAtTime(e*c.pitch,m),f.frequency.exponentialRampToValueAtTime(t*c.pitch,m+g);let x=this.volume()*.25*(c.wave==="square"?.4:1);d.gain.setValueAtTime(0,m),d.gain.linearRampToValueAtTime(x,m+.005),d.gain.setValueAtTime(x,m+g-.008),d.gain.linearRampToValueAtTime(0,m+g),f.connect(d).connect(o.destination),f.start(m),f.stop(m+g+.02)}sound(e){let t=(...c)=>this.sweep(...c),n=()=>{t(1300,1500,60),t(1700,1900,60,90)},a=()=>t(1800,1800,18);({[R.TAP]:()=>t(900,1600,70),[R.DOUBLE]:n,[R.SLEEP]:()=>t(1100,450,260),[R.WAKE]:()=>t(500,1300,200),[R.MENU_OPEN]:()=>t(1e3,1e3,45),[R.MENU_CLOSE]:n,[R.MENU_PAGE]:a,[R.MENU_TICK]:a,[R.AGENT_REQUEST]:()=>{t(880,880,90),t(1320,1320,120,150)},[R.AGENT_DONE]:()=>{t(1568,1568,120),t(1047,1047,240,165)},yes:()=>{t(1e3,1500,60),t(1500,2e3,80,80)},no:()=>t(700,450,160),chirp:()=>t(900,1600,70),trill:()=>{t(1400,1900,50),t(1900,1500,50,65)},warm:()=>{t(660,740,140),t(880,990,180,180)},question:()=>{t(800,800,90),t(900,1350,140,120)},surprise:()=>t(500,1300,200),sad:()=>{t(620,440,190),t(500,300,260,230)},grumble:()=>{t(420,260,110),t(470,230,190,160)},fanfare:()=>{t(1568,1568,120),t(1047,1047,240,165)},wobble:()=>{t(1200,700,160),t(900,400,200,180)},sigh:()=>t(700,420,380),shy:()=>{t(1500,1200,50),t(1300,900,70,65)}})[e]?.()}singNote(e,t){let n=this.ac;if(!n)return;let a=Math.max(n.currentTime+.01,this.noteCursor);if(this.noteCursor=a+t/1e3,!e)return;let o=Math.max(.03,(t-20)/1e3),c=n.createOscillator(),m=n.createGain(),g=n.createOscillator(),f=n.createGain(),d=this.voice();e*=d.pitch,c.type=d.wave==="sine"?"triangle":d.wave,c.frequency.setValueAtTime(e*.944,a),c.frequency.linearRampToValueAtTime(e,a+.035),g.frequency.value=6,f.gain.setValueAtTime(0,a),f.gain.setValueAtTime(e*.012,a+.035),g.connect(f).connect(c.frequency);let x=this.volume()*.28*(d.wave==="square"?.4:1);m.gain.setValueAtTime(0,a),m.gain.linearRampToValueAtTime(x,a+.012),m.gain.setValueAtTime(x,a+Math.max(.013,o-.04)),m.gain.linearRampToValueAtTime(0,a+o),c.connect(m).connect(n.destination);for(let w of[c,g])w.start(a),w.stop(a+o+.02)}applyBrightness(){this.canvas.style.filter=`brightness(${this.x.output_brightness()/100})`}feedImu(){let e=this.motion,t=9.81,n=e.tx*t,a=e.ty*t,o=Math.sqrt(Math.max(0,t*t-n*n-a*a)),c=0;e.spin>0&&(c=110,e.spin--),e.rock>0&&(c=(Math.floor(e.rock/8)%2?1:-1)*260,e.rock--),e.shake>0&&(n+=(e.shake%2?1:-1)*22,e.shake--),this.x.imu(n,a,o,0,c,0)}setPaused(e){this.paused=!!e}frame(e){if(this.paused){this.last=e,requestAnimationFrame(a=>this.frame(a));return}let t=this.x,n=Math.min(100,Math.max(1,Math.round(e-this.last)));this.last=e,this.feedImu(),t.update(n),je(t,this.ctx,this.img);for(let a=t.poll_event();a;a=t.poll_event()){if(this.sound(a),a===R.SETTINGS&&(this.applyBrightness(),this.saveNvs(),t.event_value()&9&&(this.emit("settings"),this.updateDirty())),a===R.NOTE&&this.singNote(t.event_value(),t.event_id()),a===R.SONG_END&&(this.noteCursor=0,this.status("")),a===R.EMOTION){let o=un[t.event_id()];o&&o!=="none"&&this.sound(o),this.emit("emotion",t.event_value())}if(a===R.AGENT_DECISION){let o=t.event_value()===1;this.sound(o?"yes":"no"),this.logAgent(this.t(o?"agent.allowedOnDevice":"agent.deniedOnDevice",{id:t.event_id()})),this.emit("agentDecision",o)}}this.frames++,e-this.statsAt>500&&(this.stats={fps:Math.round(this.frames*1e3/(e-this.statsAt)),grid:t.grid_w(),expr:this.exprs()[t.get_expression()],mode:t.get_mode()},this.frames=0,this.statsAt=e,this.emit("stats",this.stats)),requestAnimationFrame(a=>this.frame(a))}pointerPos(e){let t=this.canvas.getBoundingClientRect();return[Math.round(Math.min(479,Math.max(0,(e.clientX-t.left)*480/t.width))),Math.round(Math.min(479,Math.max(0,(e.clientY-t.top)*480/t.height)))]}bindTouch(){let e=this.canvas;e.addEventListener("pointerdown",t=>{this.audio(),e.setPointerCapture(t.pointerId),this.x.touch(0,...this.pointerPos(t))}),e.addEventListener("pointermove",t=>{t.buttons&&this.x.touch(1,...this.pointerPos(t))});for(let t of["pointerup","pointercancel"])e.addEventListener(t,n=>this.x.touch(2,...this.pointerPos(n)))}setMode(e){this.x.set_mode(e)}poke(){this.audio(),this.x.poke(),this.sound(R.TAP)}toggleMenu(){this.audio(),this.x.menu_is_open()?this.x.menu_close():this.x.menu_open(0)}pressButton(e){this.audio(),this.x.button(rt[e])}holdButton(e){this.audio(),this.x.button_hold(rt[e])}controls(){let e=this.x,t=(a,o)=>this.cstr(a(o)),n=F(e.input_count()).map(a=>t(e.input_name,a));return F(e.context_count()).map(a=>({ctx:t(e.context_name,a),cells:n.map((o,c)=>({input:o,action:t(e.action_name,e.control_action(a,c))}))}))}shake(){this.audio(),this.motion.shake=6}spin(){this.audio(),this.motion.spin=15,this.status(this.t("events.spinStatus"))}rock(){this.audio(),this.motion.rock=170,this.status(this.t("events.rockStatus"))}tilt(e,t){this.motion.tx=e,this.motion.ty=t}setAudioLevel(e){this.x.set_audio_level(e<0?-1:e)}sing(){this.audio();let e=!!this.x.sing();return this.status(e?this.t("events.singing"):this.t("events.singBlocked")),e}agentStatus(e){e===2&&this.audio(),this.x.agent_status(e),this.status(this.t(e===1?"agent.working":"agent.done")),this.logAgent(this.t(e===1?"agent.logWorking":"agent.logDone"))}runCommand(e){this.audio();let t=e==="sing"?this.sing():!!this.x.command(hn[e]);return this.forwardToDevice&&fetch("/api/device-command",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({command:e})}).then(n=>n.json()).then(n=>{n.ok||this.status(this.t("device.error",{error:n.error??this.t("device.unreachable")}))}).catch(()=>this.status(this.t("device.noBridge"))),t}logAgent(e){this.agentLines.unshift(`${new Date().toLocaleTimeString()}  ${e}`),this.agentLines.length=Math.min(this.agentLines.length,8),this.emit("agentLog",[...this.agentLines])}writeCString(e,t,n){let a=new TextEncoder().encode(n).slice(0,t-1),o=new Uint8Array(this.x.memory.buffer,e,t);o.set(a),o[a.length]=0}requestAgent(e,t,n){this.audio();let a=this.x;this.writeCString(a.agent_buffer(),16,e),this.writeCString(a.text_buffer(),a.text_buffer_len(),t);let o=this.reqId++,c=a.agent_request(o,n?1:0),m=this.t(["agent.result.full","agent.result.auto","agent.result.denied","agent.result.waiting"][c]);this.logAgent(`#${o} ${e}: ${t} \u2192 ${m}`),this.status(`${e}: ${t} \u2192 ${m}${c===3?` \xB7 ${this.t("agent.swipeHint")}`:""}`),c===1&&this.sound("yes")}sampleRequest(){this.requestAgent(...ct[this.sampleIdx++%ct.length])}riskyRequest(){this.requestAgent(...lt[this.riskyIdx++%lt.length])}queueRequests(){for(let e=0;e<3;e++)this.sampleRequest();this.status(this.t("events.queueStatus"))}setVoiceName(e){this.voiceName=e.trim()||"Dot",localStorage.setItem("aic.voiceName",this.voiceName),this.wakeUntil=0}setVoiceLang(e){this.voiceLang=e,this.voiceOn&&(this.setVoice(!1),this.setVoice(!0))}parseVoice(e,t){let n=this.voiceName.split(/\s+/).map(g=>g.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("\\s+"),a=new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:hi|hey|hallo)[\\s,]+${n}(?![\\p{L}\\p{N}])`,"iu").exec(e),o=t<this.wakeUntil;if(!a&&!o)return[!1,null];let c=a?e.slice(a.index+a[0].length):e,m=mn.find(g=>g.re.test(c));return[!!a,m?m.cmd:null]}setVoice(e){let t=this.x;if(this.voiceOn=e,this.emit("voice",e),!e){this.wakeUntil=0,this.recognizer?.stop(),this.listenedFromVoice&&(t.set_mode(0),this.listenedFromVoice=!1),this.status(this.t("voice.off"));return}this.audio();let n=this.recognizer=new this.Recognition;n.lang=this.voiceLang,n.continuous=!0,n.interimResults=!1,n.onresult=a=>{let o=a.results[a.results.length-1][0].transcript.trim(),c=performance.now(),[m,g]=this.parseVoice(o,c);if(!m&&!g&&c>=this.wakeUntil){this.status(this.t("voice.ignored",{said:o,name:this.voiceName}));return}if(g){this.wakeUntil=0,this.listenedFromVoice&&(t.set_mode(0),this.listenedFromVoice=!1);let f=this.runCommand(g);this.status(this.t(f?"voice.command":"voice.commandBlocked",{said:o,cmd:g}))}else m?(this.wakeUntil=c+Pe,t.get_mode()===0&&(t.set_mode(1),this.listenedFromVoice=!0),this.status(this.t("voice.listening",{name:this.voiceName,seconds:Pe/1e3})),setTimeout(()=>{performance.now()>=this.wakeUntil&&this.listenedFromVoice&&(t.set_mode(0),this.listenedFromVoice=!1)},Pe+50)):this.status(this.t("voice.noCommand",{said:o}))},n.onerror=a=>{this.status(this.t("voice.error",{error:a.error})),(a.error==="not-allowed"||a.error==="service-not-allowed")&&this.setVoice(!1)},n.onend=()=>{this.voiceOn&&n.start()},n.start(),this.status(this.t("voice.hint",{name:this.voiceName}))}showExpression(e){this.x.get_mode()!==0&&this.x.set_mode(0),this.x.set_expression(e,0),this.x.activity()}setExpressionParam(e,t,n){this.x.expr_set(e,t,n),this.x.get_expression()!==e&&this.showExpression(e),this.x.activity(),this.updateDirty()}newExpression(e,t){let n=this.exprs();if(!ut.test(t)||n.includes(t))return!1;let a=this.exportJson();return a.expressions[t]={...a.expressions[n[e]]},this.save(a,this.t("expr.created",{name:t})),!0}setSetting(e,t){let n=this.x;dn.includes(e)&&n.set_set(this.settingIndex("custom_color"),1),n.set_set(this.settingIndex(e),t),e==="brightness"&&this.applyBrightness(),this.saveNvs(),this.emit("settings"),this.updateDirty()}setPresetColor(e){this.x.set_set(this.settingIndex("custom_color"),0),this.x.set_color(parseInt(e.slice(1),16)),this.saveNvs(),this.emit("settings"),this.updateDirty()}setCustomColor(e){let[t,n,a]=fn(e);this.x.set_set(this.settingIndex("hue"),t),this.x.set_set(this.settingIndex("sat"),n),this.x.set_set(this.settingIndex("lum"),a),this.x.set_set(this.settingIndex("custom_color"),1),this.saveNvs(),this.emit("settings"),this.updateDirty()}loadSymbol(e){let t=this.x,n=t.sym_max(),a={s:e,w:t.sym_w(e),h:t.sym_h(e),bits:new Uint8Array(n*n),max:n};for(let o=0;o<a.h;o++)for(let c=0;c<a.w;c++)a.bits[o*n+c]=t.sym_get(e,c,o);return a}commitSymbol(e){let t=this.x,n=t.sym_max(),a=new Uint8Array(t.memory.buffer,t.sym_buffer(),n*n);for(let o=0;o<e.h;o++)for(let c=0;c<e.w;c++)a[o*e.w+c]=e.bits[o*n+c];t.sym_commit(e.s,e.w,e.h),this.updateDirty()}showSymbol(e){this.x.spawn_symbol(e)}newSymbol(e){let t=this.syms();if(!ut.test(e)||t.includes(e))return!1;let n=this.exportJson();return n.symbols[e]=Array(8).fill("........"),this.save(n,this.t("sym.created",{name:e})),!0}connectEvents(){let e=new EventSource("/events");e.onmessage=t=>{let n=JSON.parse(t.data);n.type==="reload"?(this.updateDirty(),this.hasUnkeptEdits()?this.emit("banner",{title:this.t("reload.rebuilt"),action:{label:this.t("reload.reloadLose"),run:()=>location.reload()}}):location.reload()):n.type==="status"&&!n.ok&&this.emit("banner",{title:this.t("reload.buildError"),text:n.output,error:!0}),this.emit("server",n)}}};var ht={"app.name":"AI Companion Creator","app.short":"Creator","nav.label":"Creator view","nav.face":"Face","nav.case":"Case","header.language":"Language","header.languageSystem":"System ({lang})","header.dark":"Dark mode","header.toLight":"Switch to light mode","header.toDark":"Switch to dark mode","header.reduced":"Reduced motion","header.reducedSystem":"Reduced motion is enabled by your system","header.reducedOn":"Disable reduced motion","header.reducedOff":"Enable reduced motion","header.panel":"Inspector","header.panelShow":"Show inspector","header.panelHide":"Hide inspector","header.panelClose":"Close inspector","common.close":"Close","common.cancel":"Cancel","common.create":"Create","common.name":"Name","common.loading":"Loading\u2026","engine.loading":"Loading the face engine\u2026","engine.loadFailed":"The face engine could not be loaded","engine.loadHint":"Hint: npm run setup, then npm run preview","save.unsaved":"Unsaved","save.discard":"Discard","save.discardConfirm":"Discard all unsaved changes?","save.save":"Save to firmware","save.saved":"Saved","save.regenerating":"{message}. Regenerating firmware sources\u2026","save.failed":"Saving failed","reload.rebuilt":"The engine was rebuilt","reload.reloadLose":"Reload (unsaved changes are lost)","reload.buildError":"Build error","face.stage":"Device preview","face.screen":"Companion display. Tap, double tap, long press or swipe.","face.view":"View","face.viewDevice":"Device 2.16","face.viewCase":"In the case (3D)","face.viewCaseHint":"Face in the printed TPU case (1.75C, round display), rotatable. Shape from the Case view.","face.keys":"Hardware buttons (keys 1 / 2 / 3)","face.keyLeft":"Left button: quieter, on a request No","face.keyMiddle":"Middle button: mute on or off","face.keyRight":"Right button: louder, on a request Yes","face.modes":"Mode","face.mode.0":"Idle","face.mode.1":"Listening","face.mode.2":"Speaking","face.mode.3":"Sleeping","face.poke":"Poke","face.menu":"Menu","face.audio":"Audio level","face.audioAuto":"auto","face.stats":"{fps} fps \xB7 grid {grid}\xD7{grid} \xB7 expression: {expr} \xB7 mode: {mode}","face.gestures":"Controls","events.label":"Simulate events","events.request":"Agent asks","events.risky":"Risky request","events.queue":"3 requests","events.working":"Agent working","events.done":"Agent done","events.sing":"Sing","events.shake":"Shake","events.spin":"Turn","events.spinHint":"Turn the device away to the right (gyro about the vertical axis)","events.rock":"Rock","events.rockHint":"Rock it wildly back and forth","events.voice":"Voice command","events.voiceHint":"Browser speech recognition (in Chrome the audio goes through Google servers).","events.voiceUnsupported":"Speech recognition is not supported by this browser (use Chrome or Edge).","events.voiceName":"Name","events.voiceLang":"Recognition language","events.toDevice":"Send to device","events.toDeviceHint":"Also send commands to the real device through the bridge","events.spinStatus":"Turned away: the eyes still look at you for a moment","events.rockStatus":"Rocking: first sad, then angry","events.queueStatus":"3 requests: the number at the bottom counts down with every decision.","events.singing":"\u266A singing","emo.title":"Emotions","emo.current":"Now: {name}","emo.emotion":"Emotion","emo.show":"Show","emo.cause":"Cause","emo.trigger":"Trigger","emotion.neutral":"Neutral","emotion.content":"Content","emotion.joy":"Joy","emotion.excited":"Excited","emotion.love":"Affection","emotion.proud":"Proud","emotion.curious":"Curious","emotion.thinking":"Thinking","emotion.surprised":"Surprised","emotion.worried":"Worried","emotion.sad":"Sad","emotion.angry":"Angry","emotion.embarrassed":"Embarrassed","emotion.dizzy":"Dizzy","emotion.bored":"Bored","cause.tap":"Tap","cause.double_tap":"Double tap","cause.stroke":"Stroke","cause.shake":"Shake","cause.rock_sad":"Rocking (sad)","cause.rock_angry":"Rocking (angry)","cause.wake":"Wake up","cause.menu_close":"Menu closed","cause.agent_auto":"Agent auto-allowed","cause.agent_allow":"Agent allowed","cause.agent_deny":"Agent denied","cause.agent_working":"Agent working","cause.agent_done":"Agent done","cause.song_end":"Song finished","cause.voice_unclear":"Voice unclear","cause.idle_curious":"Idle: look around","cause.idle_content":"Idle: content","cause.idle_bored":"Idle: bored","events.singBlocked":"Singing is not possible right now (menu or agent request open).","agent.working":"Agent working","agent.done":"Agent done","agent.logWorking":"Status: working","agent.logDone":"Status: done","agent.allowedOnDevice":"#{id} allowed (on the device)","agent.deniedOnDevice":"#{id} denied (on the device)","agent.result.full":"no decision (queue full)","agent.result.auto":"allowed automatically","agent.result.denied":"denied","agent.result.waiting":"waiting for a swipe","agent.swipeHint":"right = allow, left = deny","device.error":"Device: {error} (is the bridge running?)","device.unreachable":"not reachable","device.noBridge":"Device: bridge not reachable (start the bridge)","voice.off":"Voice command off.","voice.ignored":"heard: \u201C{said}\u201D (ignored without \u201CHi {name}\u201D)","voice.command":"heard: \u201C{said}\u201D \u2192 {cmd}","voice.commandBlocked":"heard: \u201C{said}\u201D \u2192 {cmd} (not possible right now)","voice.listening":"\u201CHi {name}\u201D recognised, listening\u2026 ({seconds} s)","voice.noCommand":"heard: \u201C{said}\u201D (no command)","voice.error":"Speech recognition: {error}","voice.hint":"Say \u201CHi {name}, louder / quieter / mute / brighter / darker / sing\u201D (browser speech recognition)","tabs.label":"Face assets","tabs.expr":"Expressions","tabs.look":"Look & settings","tabs.sym":"Symbols","tabs.sim":"Simulation","expr.new":"New expression (copy)","expr.newTitle":"New expression","expr.newHint":"Copy of \u201C{from}\u201D. Name: a\u2013z, 0\u20139, _","expr.created":"Expression \u201C{name}\u201D created","expr.invalid":"Invalid or duplicate name","expr.changed":"changed","look.color":"Colour","look.colorPicker":"Free colour","look.preset":"Colour {name}","look.note":"These values become the firmware defaults. What is changed in the device menu stays stored there and takes precedence.","sym.width":"Width","sym.height":"Height","sym.clear":"Clear","sym.show":"Show on the face","sym.new":"New symbol","sym.newTitle":"New symbol","sym.newHint":"Name: a\u2013z, 0\u20139, _","sym.created":"Symbol \u201C{name}\u201D created","sym.editor":"Pixel editor","sym.dot":"Dot {x}/{y}","sim.motion":"Motion (IMU)","sim.tiltX":"Tilt left/right","sim.tiltY":"Tilt forward/back","sim.level":"Level","sim.spin":"Turn (wakes up)","sim.shake":"Shake","sim.agent":"AI agent","sim.agentName":"Agent","sim.command":"Command","sim.risky":"Risky (always ask)","sim.send":"Send request","sim.note":"On the device: swipe right = allow, swipe left = deny. Mode (ask / automatic) in the menu under AGENT or under Look & settings.","case3d.label":"TPU case in 3D. Drag next to the display to rotate, scroll to zoom. Tap and swipe on the display like on the device. Click the case buttons, hold to repeat.","case3d.views":"3D view","case3d.front":"Front","case3d.side":"Side","case3d.back":"Back","case3d.iso":"Oblique","case3d.posed":"Standing","case3d.recheck":"Check again","case3d.recheckHint":"The generator checks the print geometry and recomputes the standing pose","case3d.checking":"The generator is checking the print geometry\u2026","case3d.checkFailed":"Check not possible: {error}","case3d.checkOk":"Check passed","case3d.checkWarn":"Please check","case3d.contextLost":"Graphics context lost, restoring\u2026","case3d.contextRestored":"Graphics restored.","case3d.keyRight":"Top button: louder \xB7 on a request Yes","case3d.keyLeft":"Bottom button: quieter \xB7 on a request No","case.noWebgl":"WebGL2 is not supported by this browser.","case.stage":"3D view of the shape","case.hint":"Drag a shape to move it \xB7 drag next to it to rotate \xB7 Shift or right drag = pan \xB7 wheel = zoom \xB7 arrows move the selection (Shift = 0.1 mm)","case.views":"View","case.view.front":"Front","case.view.side":"Side","case.view.top":"Top","case.view.iso":"3D","case.undo":"Undo","case.redo":"Redo","case.template":"Template","case.templateChoose":"Choose\u2026","case.template.A":"K standing \xB7 A (full mantle + hemisphere)","case.template.H":"K standing \xB7 \xBD (half mantle in the hemisphere)","case.template.B":"K standing \xB7 B (all in the hemisphere)","case.template.N":"N (body only)","case.exportJson":"Save JSON","case.importJson":"Load JSON","case.importFailed":"The file could not be read: {error}","case.png":"PNG","case.build":"Create print file","case.buildHint":"Create and check the print file (3MF, 0.35 mm) with the generator","case.building":"Generator running (about 15 s)\u2026","case.buildPass":"Check passed","case.buildCheck":"Please check","case.buildSummary":"wall \u2265 {wall} mm \xB7 {size} mm \xB7 ~{mass} g \xB7 {stands}","case.stands":"stands","case.standsNot":"does not stand on its own","case.download3mf":"Download 3MF","case.report":"Check report","case.buildError":"Error: {error}","case.add":"Add shapes","case.scene":"Scene","case.sceneList":"Shapes in the scene","case.rule":"Rule","case.material":"Material (view)","case.shell":"Main shell","case.sketch":"Sketch underlay","case.props":"Properties","case.propsOf":"Properties \xB7 {name}","case.noSelection":"No shape selected.","case.mirrored":"\xD72","case.cut":"Hollow","shape.kugel":"Sphere","shape.oval":"Oval","shape.halbkugel":"Hemisphere","shape.dreieck":"Triangle","shape.kapsel":"Capsule","shape.box":"Box","shape.scheibe":"Disc","dim.radius":"Radius","dim.radiusX":"Radius X","dim.radiusY":"Radius Y","dim.radiusZ":"Radius Z","dim.depth":"Depth","dim.width":"Width","dim.height":"Height","dim.length":"Length","dim.thickness":"Thickness","g.K":"K (1/mm)","g.blend":"Merge (off = hard edges)","g.device":"Show device","g.grid":"Grid 10 mm","g.core":"Main shell + window","g.form":"Form","g.formHull":"Front mantle + hemisphere","g.formOff":"Mantle only (cylinder)","g.frontLen":"Front mantle","g.frontA":"Full front mantle (A)","g.frontHalf":"Half front mantle","g.frontB":"No front mantle (B)","g.wall":"Wall","g.lip":"Front rim","g.bezel":"Display rim","g.roundFront":"Front rounding","g.roundBack":"Back rounding","g.blendShell":"Transition","g.radiusPlus":"Radius +","g.anchorOffset":"Module offset","g.openings":"Openings","g.ports":"Holes + buttons (USB-C, mics, speaker, buttons)","g.btnHeight":"Button height","g.groove":"Groove depth","g.lanyard":"Eyelet on top (lanyard)","g.backHole":"Opening at the back (to push the device out)","g.backHoleD":"Back \xD8","g.hullHelp":"Front mantle = how long the cylinder in front of the hemisphere is (A = full, B = 0). The radius is computed from the real device profile so the wall holds everywhere. Modules aligned to the seam sit on the seam, for B by the offset behind the front.","g.offHelp":"Front rim = how far the shell stands in front of the glass, display rim = how far it reaches over the glass. A 0.8 mm minimum wall around the device always stays.","info.min":"Minimum shell \xD8 {d} \xD7 {depth} mm","info.offModules":"modules at the back of the mantle","info.hull":"\xD8 {d} \xB7 depth {depth} mm (mantle {len} + hemisphere r {r}) \xB7 window \xD8 {win} \xB7 {min} \xB7 modules {where}","info.onSeam":"on the seam","info.behindFront":"{mm} mm behind the front","info.back":"Back opening \xD8 {d}, {depth} mm deep to the device \xB7 ","info.buttons":"Buttons: ","info.button":"{which}: {h} mm above the base shape, groove {g} mm, plunger {p} mm","info.top":"top","info.bottom":"bottom","m.kind":"Material","m.opaque":"TPU 95A (opaque)","m.clear":"TPU transparent (milky)","m.color":"Colour","m.swatches":"Filament colours","m.clarity":"Clarity","m.gloss":"Gloss","m.note":"View only. Transparent TPU prints milky and translucent, not glass clear.","filament.Natur":"Natural","filament.Wei\xDF":"White","filament.Schwarz":"Black","filament.Grau":"Grey","filament.Rot":"Red","filament.Orange":"Orange","filament.Gelb":"Yellow","filament.Gr\xFCn":"Green","filament.Blau":"Blue","filament.Rosa":"Pink","filament.Klar":"Clear","filament.Transp. Gelb":"Transl. yellow","filament.Transp. Blau":"Transl. blue","filament.Transp. Gr\xFCn":"Transl. green","filament.Transp. Rot":"Transl. red","p.type":"Type","p.effect":"Effect","p.add":"Add","p.cut":"Hollow (subtract)","p.mirror":"Mirror (left + right)","p.anchor":"Align to the seam (Z relative)","p.position":"Position (mm)","p.positionSeam":"Position (mm) \xB7 Z = distance to the seam, + = forwards","p.size":"Size (mm)","p.rotation":"Rotation (\xB0)","p.shape":"Shape","p.hollow":"Hollow","p.round":"Rounding","p.soft":"Softness","p.skew":"Apex \u2194","p.taper":"Thin apex","p.duplicate":"Duplicate","p.delete":"Delete","sk.choose":"Choose image","sk.remove":"Remove","sk.width":"Width mm","sk.x":"Centre X","sk.y":"Centre Y","sk.opacity":"Opacity","sk.help":"Lies behind the shape and fits in every straight view. Choose the width so that the body circle measures 63 mm.","param.eye_x":"Eyes: spacing","param.eye_y":"Eyes: position Y","param.eye_w":"Eyes: width","param.eye_h":"Eyes: height","param.eye_round":"Eyes: rounding","param.eye_bend":"Eyes: bend","param.eye_ring":"Eyes: hollow (ring)","param.lid_top":"Lid top","param.lid_tilt":"Lid tilt","param.lid_bot":"Lid bottom (smile)","param.pupil":"Pupil: size","param.pupil_slit":"Pupil: slit","param.pupil_angle":"Pupil: angle","param.pupil_dot":"Pupil: highlight","param.star":"Star shape","param.mouth_y":"Mouth: position Y","param.mouth_w":"Mouth: width","param.mouth_h":"Mouth: height","param.mouth_bend":"Mouth: bend","param.mouth_ring":"Mouth: hollow","param.blink_rate":"Blinking: rate","param.energy":"Energy (glances)","param.bob":"Bobbing","set.glow":"Glow","set.streak":"Row merging","set.dot_size":"Dot size","set.bg_dots":"Unlit dots","set.hot_core":"Hot core","set.vignette":"Edge darkening","set.pitch":"Dot pitch (px)","set.custom_color":"Custom colour (HSL)","set.hue":"Hue H (\xB0)","set.sat":"Saturation S (%)","set.lum":"Lightness L (%)","set.brightness":"Display brightness","set.volume":"Volume","set.agent_auto":"Agent: confirm automatically","header.left":"Controls","header.leftShow":"Show controls","header.leftHide":"Hide controls","header.leftClose":"Close controls","sim.custom":"Own request\u2026","sim.customTitle":"Own agent request","sim.log":"Agent log","sim.voice":"Voice & sound","case.file":"File","case.addShape":"Shape","header.float":"Floating panels","header.dock":"Dock panels","expr.pick":"Expression","expr.params":"Parameters \xB7 {name}","look.dots":"Dots","look.device":"Device","sym.pick":"Symbol","sym.editTitle":"Edit \xB7 {name}","controls.intro":"Device controls, straight from the engine table. Every input does exactly one thing per situation. Voice: \u201CHi NAME\u201D, then louder, quieter, mute, sound on, brighter, darker, sing.","controls.now":"active now","controls.ctx.request":"Agent request","controls.ctx.menu_sub":"Menu, sub page (H/S/L)","controls.ctx.menu":"Menu","controls.ctx.asleep":"Asleep","controls.ctx.face":"Face","controls.in.tap":"Tap","controls.in.double_tap":"Double tap","controls.in.long_press":"Long press","controls.in.drag_v":"Drag up/down","controls.in.drag_h":"Swipe left/right","controls.in.stroke":"Stroke back and forth","controls.in.btn_left":"Left button","controls.in.btn_right":"Right button","controls.in.btn_middle":"Middle button","controls.in.btn_left_hold":"Hold left button","controls.in.btn_right_hold":"Hold right button","controls.in.shake":"Shake","controls.in.rock":"Rock hard","controls.in.move":"Move, lift","controls.act.none":"nothing","controls.act.poke":"Reaction","controls.act.wake":"Wake up","controls.act.face_double":"Top: heart, bottom: sing","controls.act.pet":"Content, then affection","controls.act.menu_open":"Open the menu","controls.act.brightness":"Brightness (up = brighter)","controls.act.volume_down":"Quieter","controls.act.volume_up":"Louder","controls.act.mute_toggle":"Mute on/off","controls.act.menu_tap":"Next option, with HSL: open H, S or L","controls.act.menu_back":"Back","controls.act.menu_close":"Close the menu","controls.act.menu_value":"Change the value","controls.act.menu_swipe":"Change the page","controls.act.request_allow":"Allow","controls.act.request_deny":"Deny","controls.act.request_swipe":"Right allows, left denies","controls.act.request_scroll":"Scroll the text","controls.act.shake_react":"Wake up, dizzy","controls.act.shake_wake":"Wake up","controls.act.rock_react":"Sad, then angry","look.identity":"Companion","look.identityNote":'Each identity has its own eyes, mimik and voice (faces.json "identities"). The Expressions tab edits the selected one.',"expr.identity":"Values of the identity {name}. For DOT these are the base values; for the others differences are saved as their own values.","set.identity":"Companion","set.rest":"Rest: display off after (min asleep)","design.label":"Form: {name}","design.forms":"Saved forms","design.none":"No form saved yet.","design.unsaved":"Unsaved form","design.default":"Default","design.save":"Save","design.saveAs":"Save as \u2026","design.saveAsHint":"The form is saved in the project (enclosure/editor/designs) and can be opened again at any time.","design.name":"Name","design.overwrite":"\u201C{name}\u201D already exists. Overwrite it?","design.saved":"\u201C{name}\u201D saved.","design.makeDefault":"Use as default","design.makeDefaultHint":"\u201C{name}\u201D becomes the form of the website preview, and the favicon, website logo and app icons are generated from it (about 20 s).","design.making":"Generating icons \u2026","design.madeDefault":"\u201C{name}\u201D is now the default. Icons and website preview are updated.","design.delete":"Delete","design.deleteConfirm":"Delete \u201C{name}\u201D?","design.discard":"Discard unsaved changes to this form?","design.discardUnsaved":"The current form is not saved. Switch anyway?","design.failed":"Error: {error}"};var dt={"app.name":"AI Companion Creator","app.short":"Creator","nav.label":"Creator-Ansicht","nav.face":"Gesicht","nav.case":"Geh\xE4use","header.language":"Sprache","header.languageSystem":"System ({lang})","header.dark":"Dunkelmodus","header.toLight":"Zum hellen Modus wechseln","header.toDark":"Zum dunklen Modus wechseln","header.reduced":"Reduzierte Bewegung","header.reducedSystem":"Reduzierte Bewegung ist im System eingeschaltet","header.reducedOn":"Reduzierte Bewegung ausschalten","header.reducedOff":"Reduzierte Bewegung einschalten","header.panel":"Inspektor","header.panelShow":"Inspektor zeigen","header.panelHide":"Inspektor ausblenden","header.panelClose":"Inspektor schlie\xDFen","common.close":"Schlie\xDFen","common.cancel":"Abbrechen","common.create":"Anlegen","common.name":"Name","common.loading":"L\xE4dt \u2026","engine.loading":"Gesichts-Engine wird geladen \u2026","engine.loadFailed":"Die Gesichts-Engine konnte nicht geladen werden","engine.loadHint":"Tipp: npm run setup, dann npm run preview","save.unsaved":"Ungespeichert","save.discard":"Verwerfen","save.discardConfirm":"Alle ungespeicherten \xC4nderungen verwerfen?","save.save":"In Firmware speichern","save.saved":"Gespeichert","save.regenerating":"{message}. Firmware-Quellen werden neu erzeugt \u2026","save.failed":"Speichern fehlgeschlagen","reload.rebuilt":"Die Engine wurde neu gebaut","reload.reloadLose":"Neu laden (ungespeicherte \xC4nderungen gehen verloren)","reload.buildError":"Build-Fehler","face.stage":"Ger\xE4te-Vorschau","face.screen":"Companion-Display. Tippen, doppeltippen, lange dr\xFCcken oder wischen.","face.view":"Ansicht","face.viewDevice":"Ger\xE4t 2.16","face.viewCase":"Im Geh\xE4use (3D)","face.viewCaseHint":"Gesicht im gedruckten TPU-Geh\xE4use (1.75C, rundes Display), drehbar. Form aus der Ansicht Geh\xE4use.","face.keys":"Hardware-Tasten (Tastatur 1 / 2 / 3)","face.keyLeft":"Taste links: leiser, bei Anfrage Nein","face.keyMiddle":"Taste Mitte: stumm an oder aus","face.keyRight":"Taste rechts: lauter, bei Anfrage Ja","face.modes":"Modus","face.mode.0":"Idle","face.mode.1":"Zuh\xF6ren","face.mode.2":"Sprechen","face.mode.3":"Schlafen","face.poke":"Anstupsen","face.menu":"Men\xFC","face.audio":"Audio-Pegel","face.audioAuto":"auto","face.stats":"{fps} fps \xB7 Raster {grid}\xD7{grid} \xB7 Ausdruck: {expr} \xB7 Modus: {mode}","face.gestures":"Steuerung","events.label":"Events simulieren","events.request":"Agent fragt","events.risky":"Riskante Anfrage","events.queue":"3 Anfragen","events.working":"Agent arbeitet","events.done":"Agent fertig","events.sing":"Singen","events.shake":"Sch\xFCtteln","events.spin":"Drehen","events.spinHint":"Ger\xE4t nach rechts wegdrehen (Gyro um die Hochachse)","events.rock":"Schaukeln","events.rockHint":"Wild hin und her schaukeln","events.voice":"Sprachbefehl","events.voiceHint":"Spracherkennung des Browsers (in Chrome laufen die Audiodaten \xFCber Google-Server).","events.voiceUnsupported":"Spracherkennung wird von diesem Browser nicht unterst\xFCtzt (Chrome oder Edge nutzen).","events.voiceName":"Name","events.voiceLang":"Sprache der Erkennung","events.toDevice":"Ans Ger\xE4t senden","events.toDeviceHint":"Befehle zus\xE4tzlich \xFCber die Bridge ans echte Ger\xE4t senden","events.spinStatus":"Weggedreht: die Augen schauen dich noch kurz an","events.rockStatus":"Schaukeln: erst traurig, dann sauer","events.queueStatus":"3 Anfragen: die Zahl unten z\xE4hlt mit jeder Entscheidung runter.","events.singing":"\u266A singt","events.singBlocked":"Singen geht gerade nicht (Men\xFC oder Agent-Anfrage offen).","emo.title":"Emotionen","emo.current":"Gerade: {name}","emo.emotion":"Emotion","emo.show":"Zeigen","emo.cause":"Ausl\xF6ser","emo.trigger":"Ausl\xF6sen","emotion.neutral":"Neutral","emotion.content":"Zufrieden","emotion.joy":"Freude","emotion.excited":"Begeistert","emotion.love":"Zuneigung","emotion.proud":"Stolz","emotion.curious":"Neugierig","emotion.thinking":"Nachdenklich","emotion.surprised":"\xDCberrascht","emotion.worried":"Besorgt","emotion.sad":"Traurig","emotion.angry":"Sauer","emotion.embarrassed":"Verlegen","emotion.dizzy":"Schwindelig","emotion.bored":"Gelangweilt","cause.tap":"Antippen","cause.double_tap":"Doppeltippen","cause.stroke":"Streicheln","cause.shake":"Sch\xFCtteln","cause.rock_sad":"Schaukeln (traurig)","cause.rock_angry":"Schaukeln (sauer)","cause.wake":"Aufwachen","cause.menu_close":"Men\xFC geschlossen","cause.agent_auto":"Agent automatisch erlaubt","cause.agent_allow":"Agent erlaubt","cause.agent_deny":"Agent abgelehnt","cause.agent_working":"Agent arbeitet","cause.agent_done":"Agent fertig","cause.song_end":"Lied zu Ende","cause.voice_unclear":"Sprache unklar","cause.idle_curious":"Leerlauf: umherschauen","cause.idle_content":"Leerlauf: zufrieden","cause.idle_bored":"Leerlauf: gelangweilt","agent.working":"Agent arbeitet","agent.done":"Agent fertig","agent.logWorking":"Status: arbeitet","agent.logDone":"Status: fertig","agent.allowedOnDevice":"#{id} erlaubt (auf dem Ger\xE4t)","agent.deniedOnDevice":"#{id} abgelehnt (auf dem Ger\xE4t)","agent.result.full":"keine Entscheidung (Warteschlange voll)","agent.result.auto":"automatisch erlaubt","agent.result.denied":"abgelehnt","agent.result.waiting":"wartet auf Wischen","agent.swipeHint":"rechts = erlauben, links = ablehnen","device.error":"Ger\xE4t: {error} (l\xE4uft die Bridge?)","device.unreachable":"nicht erreichbar","device.noBridge":"Ger\xE4t: Bridge nicht erreichbar (Bridge starten)","voice.off":"Sprachbefehl aus.","voice.ignored":"geh\xF6rt: \u201E{said}\u201C (ohne \u201EHi {name}\u201C ignoriert)","voice.command":"geh\xF6rt: \u201E{said}\u201C \u2192 {cmd}","voice.commandBlocked":"geh\xF6rt: \u201E{said}\u201C \u2192 {cmd} (geht gerade nicht)","voice.listening":"\u201EHi {name}\u201C erkannt, ich h\xF6re \u2026 ({seconds} s)","voice.noCommand":"geh\xF6rt: \u201E{said}\u201C (kein Befehl)","voice.error":"Spracherkennung: {error}","voice.hint":"Sag \u201EHi {name}, lauter / leiser / stumm / heller / dunkler / sing\u201C (Browser-Spracherkennung)","tabs.label":"Gesichts-Daten","tabs.expr":"Ausdr\xFCcke","tabs.look":"Look & Settings","tabs.sym":"Symbole","tabs.sim":"Simulation","expr.new":"Neuer Ausdruck (Kopie)","expr.newTitle":"Neuer Ausdruck","expr.newHint":"Kopie von \u201E{from}\u201C. Name: a\u2013z, 0\u20139, _","expr.created":"Ausdruck \u201E{name}\u201C angelegt","expr.invalid":"Ung\xFCltiger oder doppelter Name","expr.changed":"ge\xE4ndert","look.color":"Farbe","look.colorPicker":"Freie Farbe","look.preset":"Farbe {name}","look.note":"Diese Werte werden als Standard in die Firmware \xFCbernommen. Was am Ger\xE4t im Men\xFC ge\xE4ndert wird, bleibt dort gespeichert und hat Vorrang.","sym.width":"Breite","sym.height":"H\xF6he","sym.clear":"Leeren","sym.show":"Auf Gesicht zeigen","sym.new":"Neues Symbol","sym.newTitle":"Neues Symbol","sym.newHint":"Name: a\u2013z, 0\u20139, _","sym.created":"Symbol \u201E{name}\u201C angelegt","sym.editor":"Pixel-Editor","sym.dot":"Punkt {x}/{y}","sim.motion":"Bewegung (IMU)","sim.tiltX":"Neigung links/rechts","sim.tiltY":"Neigung vor/zur\xFCck","sim.level":"Gerade","sim.spin":"Drehen (weckt auf)","sim.shake":"Sch\xFCtteln","sim.agent":"AI-Agent","sim.agentName":"Agent","sim.command":"Befehl","sim.risky":"Riskant (immer fragen)","sim.send":"Anfrage senden","sim.note":"Auf dem Ger\xE4t: nach rechts wischen = erlauben, nach links = ablehnen. Modus (fragen/automatisch) im Men\xFC unter AGENT oder unter Look & Settings.","case3d.label":"TPU-Geh\xE4use in 3D. Ziehen neben dem Display dreht, Mausrad zoomt. Auf dem Display wie am Ger\xE4t tippen und wischen. Tasten am Geh\xE4use anklicken, halten wiederholt.","case3d.views":"3D-Ansicht","case3d.front":"Vorne","case3d.side":"Seite","case3d.back":"Hinten","case3d.iso":"Schr\xE4g","case3d.posed":"Aufgestellt","case3d.recheck":"Neu pr\xFCfen","case3d.recheckHint":"Generator pr\xFCft die Druckgeometrie und berechnet die Standlage neu","case3d.checking":"Generator pr\xFCft die Druckgeometrie \u2026","case3d.checkFailed":"Pr\xFCfung nicht m\xF6glich: {error}","case3d.checkOk":"Pr\xFCfung ok","case3d.checkWarn":"Bitte pr\xFCfen","case3d.contextLost":"Grafikkontext verloren, wird wiederhergestellt \u2026","case3d.contextRestored":"Grafik wiederhergestellt.","case3d.keyRight":"Obere Taste: lauter \xB7 bei Anfrage Ja","case3d.keyLeft":"Untere Taste: leiser \xB7 bei Anfrage Nein","case.noWebgl":"WebGL2 wird von diesem Browser nicht unterst\xFCtzt.","case.stage":"3D-Ansicht der Form","case.hint":"Form ziehen = verschieben \xB7 daneben ziehen = drehen \xB7 Shift oder Rechtsklick ziehen = Ansicht verschieben \xB7 Rad = Zoom \xB7 Pfeiltasten bewegen die Auswahl (Shift = 0,1 mm)","case.views":"Ansicht","case.view.front":"Vorne","case.view.side":"Seite","case.view.top":"Oben","case.view.iso":"3D","case.undo":"R\xFCckg\xE4ngig","case.redo":"Wiederholen","case.template":"Vorlage","case.templateChoose":"w\xE4hlen \u2026","case.template.A":"K stehend \xB7 A (Mantel ganz + Halbkugel)","case.template.H":"K stehend \xB7 \xBD (Mantel halb in der Halbkugel)","case.template.B":"K stehend \xB7 B (alles in der Halbkugel)","case.template.N":"N (nur K\xF6rper)","case.exportJson":"JSON speichern","case.importJson":"JSON laden","case.importFailed":"Datei konnte nicht gelesen werden: {error}","case.png":"PNG","case.build":"Druckdatei erstellen","case.buildHint":"Druckdatei (3MF, 0,35 mm) mit dem Generator erstellen und pr\xFCfen","case.building":"Generator l\xE4uft (ca. 15 s) \u2026","case.buildPass":"Pr\xFCfung bestanden","case.buildCheck":"Bitte pr\xFCfen","case.buildSummary":"Wand \u2265 {wall} mm \xB7 {size} mm \xB7 ~{mass} g \xB7 {stands}","case.stands":"steht","case.standsNot":"steht nicht allein","case.download3mf":"3MF laden","case.report":"Pr\xFCfbericht","case.buildError":"Fehler: {error}","case.add":"Formen hinzuf\xFCgen","case.scene":"Szene","case.sceneList":"Formen in der Szene","case.rule":"Regel","case.material":"Material (Ansicht)","case.shell":"Haupth\xFClle","case.sketch":"Skizze unterlegen","case.props":"Eigenschaften","case.propsOf":"Eigenschaften \xB7 {name}","case.noSelection":"Keine Form gew\xE4hlt.","case.mirrored":"\xD72","case.cut":"Mulde","shape.kugel":"Kugel","shape.oval":"Oval","shape.halbkugel":"Halbkugel","shape.dreieck":"Dreieck","shape.kapsel":"Kapsel","shape.box":"Box","shape.scheibe":"Scheibe","dim.radius":"Radius","dim.radiusX":"Radius X","dim.radiusY":"Radius Y","dim.radiusZ":"Radius Z","dim.depth":"Tiefe","dim.width":"Breite","dim.height":"H\xF6he","dim.length":"L\xE4nge","dim.thickness":"Dicke","g.K":"K (1/mm)","g.blend":"Verschmelzen (aus = harte Kanten)","g.device":"Ger\xE4t zeigen","g.grid":"Raster 10 mm","g.core":"Haupth\xFClle + Fenster","g.form":"Form","g.formHull":"Mantel vorne + Halbkugel","g.formOff":"nur Mantel (Zylinder)","g.frontLen":"Mantel vorne","g.frontA":"Mantel vorne ganz (A)","g.frontHalf":"Mantel vorne halb","g.frontB":"Mantel vorne null (B)","g.wall":"Wand","g.lip":"Rand vorne","g.bezel":"Display-Rand","g.roundFront":"Rundung vorne","g.roundBack":"Rundung hinten","g.blendShell":"\xDCbergang","g.radiusPlus":"Radius +","g.anchorOffset":"Modul-Versatz","g.openings":"\xD6ffnungen","g.ports":"L\xF6cher + Tasten (USB-C, Mikros, Lautsprecher, Tasten)","g.btnHeight":"Tasten-H\xF6he","g.groove":"Rille tief","g.lanyard":"\xD6se oben (Band)","g.backHole":"\xD6ffnung hinten (zum Herausdr\xFCcken)","g.backHoleD":"\xD8 hinten","g.hullHelp":"Mantel vorne = wie lang der Zylinder vor der Halbkugel ist (A = ganz, B = 0). Der Radius wird aus dem echten Ger\xE4teprofil berechnet, damit die Wand \xFCberall h\xE4lt. Module mit Naht-Ausrichtung sitzen auf der Naht, bei B um den Versatz hinter der Front.","g.offHelp":"Rand vorne = wie weit die H\xFClle vor dem Glas steht, Display-Rand = wie weit sie \xFCber das Glas greift. 0,8 mm Mindestwand ums Ger\xE4t bleibt immer stehen.","info.min":"Mindesth\xFClle \xD8 {d} \xD7 {depth} mm","info.offModules":"Module an der Mantel-R\xFCckseite","info.hull":"\xD8 {d} \xB7 Tiefe {depth} mm (Mantel {len} + Halbkugel r {r}) \xB7 Fenster \xD8 {win} \xB7 {min} \xB7 Module {where}","info.onSeam":"auf der Naht","info.behindFront":"{mm} mm hinter der Front","info.back":"\xD6ffnung hinten \xD8 {d}, {depth} mm tief bis zum Ger\xE4t \xB7 ","info.buttons":"Tasten: ","info.button":"{which}: {h} mm \xFCber der Grundform, Rille {g} mm, St\xF6\xDFel {p} mm","info.top":"oben","info.bottom":"unten","m.kind":"Material","m.opaque":"TPU 95A (blickdicht)","m.clear":"TPU transparent (milchig)","m.color":"Farbe","m.swatches":"Filament-Farben","m.clarity":"Klarheit","m.gloss":"Glanz","m.note":"Nur Ansicht. Transparentes TPU wird gedruckt milchig-durchscheinend, nicht glasklar.","filament.Natur":"Natur","filament.Wei\xDF":"Wei\xDF","filament.Schwarz":"Schwarz","filament.Grau":"Grau","filament.Rot":"Rot","filament.Orange":"Orange","filament.Gelb":"Gelb","filament.Gr\xFCn":"Gr\xFCn","filament.Blau":"Blau","filament.Rosa":"Rosa","filament.Klar":"Klar","filament.Transp. Gelb":"Transp. Gelb","filament.Transp. Blau":"Transp. Blau","filament.Transp. Gr\xFCn":"Transp. Gr\xFCn","filament.Transp. Rot":"Transp. Rot","p.type":"Typ","p.effect":"Wirkung","p.add":"Hinzuf\xFCgen","p.cut":"Mulde (abziehen)","p.mirror":"Spiegeln (links + rechts)","p.anchor":"An der Naht ausrichten (Z relativ)","p.position":"Position (mm)","p.positionSeam":"Position (mm) \xB7 Z = Abstand zur Naht, + = nach vorne","p.size":"Gr\xF6\xDFe (mm)","p.rotation":"Drehung (\xB0)","p.shape":"Form","p.hollow":"Mulde","p.round":"Rundung","p.soft":"Weichheit","p.skew":"Spitze \u2194","p.taper":"Spitze d\xFCnn","p.duplicate":"Duplizieren","p.delete":"L\xF6schen","sk.choose":"Bild w\xE4hlen","sk.remove":"Entfernen","sk.width":"Breite mm","sk.x":"Mitte X","sk.y":"Mitte Y","sk.opacity":"Deckkraft","sk.help":"Liegt hinter der Form, passt in jeder geraden Ansicht. Breite so w\xE4hlen, dass der K\xF6rperkreis 63 mm misst.","param.eye_x":"Augen: Abstand","param.eye_y":"Augen: Position Y","param.eye_w":"Augen: Breite","param.eye_h":"Augen: H\xF6he","param.eye_round":"Augen: Rundung","param.eye_bend":"Augen: Biegung","param.eye_ring":"Augen: Hohl (Ring)","param.lid_top":"Lid oben","param.lid_tilt":"Lid Neigung","param.lid_bot":"Lid unten (L\xE4cheln)","param.pupil":"Pupille: Gr\xF6\xDFe","param.pupil_slit":"Pupille: Schlitz","param.pupil_angle":"Pupille: Winkel","param.pupil_dot":"Pupille: Glanzlicht","param.star":"Stern-Form","param.mouth_y":"Mund: Position Y","param.mouth_w":"Mund: Breite","param.mouth_h":"Mund: H\xF6he","param.mouth_bend":"Mund: Biegung","param.mouth_ring":"Mund: Hohl","param.blink_rate":"Blinzeln: H\xE4ufigkeit","param.energy":"Energie (Blicke)","param.bob":"H\xFCpfen","set.glow":"Glow","set.streak":"Zeilen-Verschmelzung","set.dot_size":"Punktgr\xF6\xDFe","set.bg_dots":"Unbeleuchtete Punkte","set.hot_core":"Heller Kern","set.vignette":"Rand-Abdunklung","set.pitch":"Punktabstand (px)","set.custom_color":"Eigene Farbe (HSL)","set.hue":"Farbton H (\xB0)","set.sat":"S\xE4ttigung S (%)","set.lum":"Helligkeit L (%)","set.brightness":"Display-Helligkeit","set.volume":"Lautst\xE4rke","set.agent_auto":"Agent: automatisch best\xE4tigen","header.left":"Steuerung","header.leftShow":"Steuerung zeigen","header.leftHide":"Steuerung ausblenden","header.leftClose":"Steuerung schlie\xDFen","sim.custom":"Eigene Anfrage \u2026","sim.customTitle":"Eigene Agent-Anfrage","sim.log":"Agent-Protokoll","sim.voice":"Sprache & Ton","case.file":"Datei","case.addShape":"Form","header.float":"Panels schwebend","header.dock":"Panels andocken","expr.pick":"Ausdruck","expr.params":"Parameter \xB7 {name}","look.dots":"Punkte","look.device":"Ger\xE4t","sym.pick":"Symbol","sym.editTitle":"Bearbeiten \xB7 {name}","controls.intro":"Steuerung des Ger\xE4ts, direkt aus der Tabelle der Engine. Jede Eingabe hat pro Situation genau eine Wirkung. Sprache: \u201EHi NAME\u201C, dann lauter, leiser, stumm, Ton an, heller, dunkler, sing.","controls.now":"gerade aktiv","controls.ctx.request":"Agent-Anfrage","controls.ctx.menu_sub":"Men\xFC, Unterseite (H/S/L)","controls.ctx.menu":"Men\xFC","controls.ctx.asleep":"Schl\xE4ft","controls.ctx.face":"Gesicht","controls.in.tap":"Tippen","controls.in.double_tap":"Doppeltippen","controls.in.long_press":"Lang dr\xFCcken","controls.in.drag_v":"Hoch/runter ziehen","controls.in.drag_h":"Links/rechts wischen","controls.in.stroke":"Hin und her streichen","controls.in.btn_left":"Taste links","controls.in.btn_right":"Taste rechts","controls.in.btn_middle":"Taste Mitte","controls.in.btn_left_hold":"Taste links halten","controls.in.btn_right_hold":"Taste rechts halten","controls.in.shake":"Sch\xFCtteln","controls.in.rock":"Wild schaukeln","controls.in.move":"Bewegen, anheben","controls.act.none":"nichts","controls.act.poke":"Reaktion","controls.act.wake":"Aufwecken","controls.act.face_double":"Oben: Herz, unten: singen","controls.act.pet":"Zufrieden, bei mehr Zuneigung","controls.act.menu_open":"Men\xFC \xF6ffnen","controls.act.brightness":"Helligkeit (hoch = heller)","controls.act.volume_down":"Leiser","controls.act.volume_up":"Lauter","controls.act.mute_toggle":"Stumm an/aus","controls.act.menu_tap":"N\xE4chste Option, bei HSL: H, S oder L \xF6ffnen","controls.act.menu_back":"Zur\xFCck","controls.act.menu_close":"Men\xFC schlie\xDFen","controls.act.menu_value":"Wert \xE4ndern","controls.act.menu_swipe":"Seite wechseln","controls.act.request_allow":"Erlauben","controls.act.request_deny":"Ablehnen","controls.act.request_swipe":"Rechts erlauben, links ablehnen","controls.act.request_scroll":"Text scrollen","controls.act.shake_react":"Aufwecken, schwindelig","controls.act.shake_wake":"Aufwecken","controls.act.rock_react":"Traurig, dann sauer","look.identity":"Companion","look.identityNote":"Jede Identit\xE4t bringt eigene Augen, Mimik und Stimme mit (faces.json \u201Eidentities\u201C). Der Ausdr\xFCcke-Tab bearbeitet die gew\xE4hlte.","expr.identity":"Werte der Identit\xE4t {name}. Bei DOT sind es die Basiswerte, bei den anderen werden Abweichungen als eigene Werte gespeichert.","set.identity":"Companion","set.rest":"Ruhe: Display aus nach (Min. Schlaf)","design.label":"Form: {name}","design.forms":"Gespeicherte Formen","design.none":"Noch keine Form gespeichert.","design.unsaved":"Ungespeicherte Form","design.default":"Standard","design.save":"Speichern","design.saveAs":"Speichern unter \u2026","design.saveAsHint":"Die Form wird im Projekt gespeichert (enclosure/editor/designs) und l\xE4sst sich jederzeit wieder \xF6ffnen.","design.name":"Name","design.overwrite":"\u201E{name}\u201C gibt es schon. \xDCberschreiben?","design.saved":"\u201E{name}\u201C gespeichert.","design.makeDefault":"Als Standard verwenden","design.makeDefaultHint":"\u201E{name}\u201C wird zur Form der Website-Vorschau, und Favicon, Website-Logo und App-Icons werden daraus neu erzeugt (ca. 20 s).","design.making":"Icons werden erzeugt \u2026","design.madeDefault":"\u201E{name}\u201C ist jetzt der Standard. Icons und Website-Vorschau sind aktualisiert.","design.delete":"L\xF6schen","design.deleteConfirm":"\u201E{name}\u201C l\xF6schen?","design.discard":"Ungespeicherte \xC4nderungen an dieser Form verwerfen?","design.discardUnsaved":"Die aktuelle Form ist nicht gespeichert. Trotzdem wechseln?","design.failed":"Fehler: {error}"};var ft=document.querySelector("#case-stage"),le=document.querySelector("#case-status"),ze=document.querySelector("#case-states"),Ce=document.querySelector("#case-shell"),gt=document.documentElement.lang==="de"?"de":"en",bn=gt==="de"?dt:ht,Ne=i=>bn[i]||i,ue={en:{colors:{Yellow:"Yellow",Orange:"Orange",Pink:"Pink",Purple:"Purple",Blue:"Blue",Clear:"Clear",Red:"Red",Green:"Green"},showFull:"Show ears and feet",showBase:"Show base shell",canvas:"Interactive 3D Companion. Drag outside the display or use the arrow keys to rotate. Tap or swipe the display to interact."},de:{colors:{Yellow:"Gelb",Orange:"Orange",Pink:"Pink",Purple:"Lila",Blue:"Blau",Clear:"Klar",Red:"Rot",Green:"Gr\xFCn"},showFull:"Ohren und F\xFC\xDFe zeigen",showBase:"Basish\xFClle zeigen",canvas:"Interaktiver 3D-Companion. Ziehen neben dem Display oder die Pfeiltasten drehen ihn. Auf dem Display tippen oder wischen."}}[gt],yn=new URL(import.meta.url).search,mt=i=>new URL(`./${i}${yn}`,import.meta.url),wn=0,xn=1,pt=3,Fe=[["Yellow","#e7f23a",0],["Orange","#ff6a1a",0],["Pink","#ea1f7f",0],["Purple","#8424d6",0],["Blue","#1f63e6",0],["Clear","#eef3f5",.7],["Red","#d81b24",0],["Green","#46dd1f",0]],vt="aic-preview-shell";function kn(){try{return JSON.parse(localStorage.getItem(vt))||{}}catch{return{}}}function bt(i){let e=null,t=()=>{let a=[...i.children].filter(o=>!o.classList.contains("is-active"));for(let o of i.children){let c=String(a.indexOf(o)+1);o.style.getPropertyValue("--i")!==c&&o.style.setProperty("--i",c)}i.style.setProperty("--n",String(a.length))};new MutationObserver(t).observe(i,{subtree:!0,childList:!0,attributeFilter:["class"]}),t();let n=a=>i.toggleAttribute("data-open",a);i.addEventListener("pointerenter",a=>{a.pointerType==="mouse"&&n(!0)}),i.addEventListener("pointerleave",a=>{a.pointerType==="mouse"&&n(!1)}),i.addEventListener("pointerdown",a=>{e=a.pointerType}),i.addEventListener("keydown",a=>{e=null,!(a.key!=="Escape"||!i.hasAttribute("data-open"))&&(i.querySelector(":scope > .is-active input, :scope > button.is-active")?.focus(),n(!1))}),i.addEventListener("focusin",a=>{a.target.matches(":focus-visible")&&n(!0)}),i.addEventListener("focusout",a=>{a.relatedTarget&&!i.contains(a.relatedTarget)&&n(!1)}),i.addEventListener("click",a=>{let o=[...i.children].find(c=>c.contains(a.target));!o||i.hasAttribute("data-open")||!o.classList.contains("is-active")||(a.preventDefault(),a.stopPropagation(),n(!0))},!0),i.addEventListener("click",()=>{e&&n(!1)}),document.addEventListener("pointerdown",a=>{i.contains(a.target)||n(!1)})}var _n=6e3;function Tn(i){let e=document.documentElement,t=()=>e.dataset.reducedMotion==="true",n=!1,a,o=()=>{clearTimeout(a),i.setPaused(!1),!(!t()||n)&&(a=setTimeout(()=>{t()&&!n&&i.setPaused(!0)},_n))};for(let c of["pointerdown","wheel","keydown"])ft.addEventListener(c,o,{passive:!0});return new MutationObserver(o).observe(e,{attributes:!0,attributeFilter:["data-reduced-motion"]}),o(),{wake:o,hold(c){n=c,o()}}}function Sn(i,e){let t=[...ze.querySelectorAll("button[data-state]")],n;function a(o){clearInterval(n),clearTimeout(n),i.x.reset_agent_preview(),i.setAudioLevel(-1),i.setMode(o==="listening"?xn:wn);for(let c of t)c.setAttribute("aria-pressed",String(c.dataset.state===o)),c.classList.toggle("is-active",c.dataset.state===o);switch(e.hold(o==="listening"||o==="working"||o==="approval"),o){case"listening":{let c=performance.now(),m=()=>{let g=(performance.now()-c)/1e3;i.setAudioLevel(.18+.62*Math.abs(Math.sin(g*3.2)*Math.cos(g*7.6)))};m(),n=setInterval(m,70);break}case"working":i.x.agent_status(pt),n=setInterval(()=>i.x.agent_status(pt),3e3);break;case"done":i.agentStatus(2),n=setTimeout(()=>a("idle"),4400);break;case"approval":i.requestAgent("Codex","$ git push origin main",!0);break}}i.on("agentDecision",o=>{if(t.some(c=>c.dataset.state==="approval"&&c.getAttribute("aria-pressed")==="true")){if(!o){a("idle");return}a("working"),n=setTimeout(()=>a("done"),2600)}});for(let o of t)o.addEventListener("click",()=>a(o.dataset.state));bt(ze),ze.hidden=!1}function En(i,e){let t=i.shapes,n=kn(),a=Fe.find(([f])=>f===n.color)??Fe[0],o=n.shape==="base",c=Ce.querySelector("#case-colors");for(let f of Fe){let[d,x]=f,w=document.createElement("label");w.className="case-swatch",w.title=ue.colors[d],w.innerHTML='<input type="radio" name="case-color"><span aria-hidden="true"></span>';let M=w.firstChild;M.value=d,M.setAttribute("aria-label",ue.colors[d]),w.lastChild.style.setProperty("--swatch",x),M.checked=f===a,M.addEventListener("change",()=>{a=f,g()}),c.append(w)}bt(c);let m=Ce.querySelector("#case-shape");m.addEventListener("click",()=>{o=!o,g()});function g(){for(let d of c.children)d.classList.toggle("is-active",d.firstChild.value===a[0]);let f=o?ue.showFull:ue.showBase;m.dataset.next=o?"full":"base",m.setAttribute("aria-label",f),m.title=f,i.globals.matColor=a[1],i.globals.matClear=a[2],i.shapes=o?[]:t,e();try{localStorage.setItem(vt,JSON.stringify({color:a[0],shape:o?"base":"full"}))}catch{}}g(),Ce.hidden=!1}async function An(){let i=new be;i.t=Ne,await i.load({wasmUrl:mt("dotface.wasm"),standalone:!0}),i.setRound(!0),i.x.set_battery(75,1);let e=window.CaseSDF.normalize(He),t=1,n=new Set,a=new ge({engine:i,allowZoom:!1,showGround:!1,scene:{getScene:()=>e,getShapeVersion:()=>t,subscribe:c=>(n.add(c),()=>n.delete(c))},loadPose:async()=>{let c=await fetch(mt("case-pose.json"));return c.ok?c.json():null},onStatus({key:c}){c==="case3d.contextRestored"&&(le.hidden=!0),(c==="case3d.contextLost"||c==="case.noWebgl")&&(le.textContent=Ne(c),le.hidden=!1)}});a.canvas.setAttribute("aria-describedby","case-instructions"),await a.mount(ft,ue.canvas),le.hidden=!0,Sn(i,Tn(i)),En(e,()=>{t+=1;for(let c of n)c()});let o=()=>{document.documentElement.style.setProperty("--device-accent",i.color());try{localStorage.setItem("aic-device-accent",i.color())}catch{}};i.on("settings",o),o()}An().catch(i=>{console.warn("Companion 3D preview unavailable",i),le.textContent=Ne("case.noWebgl")});
