var Nt=Object.defineProperty;var Ot=(s,e)=>{for(var t in e)Nt(s,t,{get:e[t],enumerable:!0})};window.HW={DIAMETER:55,DEPTH:15.05,TP_DIAMETER:48.96,AA_DIAMETER:43.76,BACK_PAD_RADIUS:18,BUTTON_RADIAL_TOP:28,CLEARANCE:.3,FRONT_OPENING_RADIUS:24.85,PROFILE:[[23.732,0],[24.295,.135],[24.84,.305],[25.284,.676],[25.679,1.097],[26.044,1.545],[26.33,2.047],[26.599,2.553],[26.845,3.071],[27.066,3.602],[27.202,4.151],[27.331,4.707],[27.452,5.271],[27.492,5.847],[27.504,6.426],[27.5,7.005],[27.445,7.579],[27.354,8.145],[27.242,8.707],[27.08,9.259],[26.867,9.792],[26.625,10.313],[26.367,10.827],[26.058,11.316],[25.708,11.776],[25.315,12.199],[24.864,12.559],[24.415,12.906],[23.964,13.26],[23.482,13.581],[22.996,13.895],[22.505,14.202],[21.974,14.431],[21.435,14.642],[20.879,14.789],[20.306,14.869],[19.733,14.95],[19.157,15.008],[18.579,15.029],[18,15.05]],PORTS:{buttons:[{name:"button_long",angle:40,depth:4.9,tangential:9.081,axial:3.2,radial_top:28},{name:"button_short",angle:-39.99,depth:4.9,tangential:5.539,axial:3.2,radial_top:28}],usb:{name:"usb_c",angle:-90,depth:6.59,tangential:8.94,axial:3.26,radial_top:27.5},usb_plug_overmold:[12.35,6.5],usb_clearance:.5,mics:[{name:"mic_0",angle:117,depth:4.3,tangential:1.2,axial:1.2,radial_top:27.4},{name:"mic_1",angle:-117,depth:4.3,tangential:1.2,axial:1.2,radial_top:27.4}],mic_channel_d:2,speaker:[{name:"spk_0",angle:-9.275254961646882,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_1",angle:-4.637627480823441,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_2",angle:0,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_3",angle:4.637627480823441,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34},{name:"spk_4",angle:9.275254961646882,depth:4.22,tangential:1.2,axial:1.2,radial_top:27.34}],speaker_channel_d:2,speaker_channel_angle:35,lanyard:{name:"lanyard",angle:90,depth:6.45,tangential:6.59,axial:1.8,radial_top:27.5},lanyard_margin:.7,button_cfg:{pocket:.35,membrane:.7,ring:1.4,elevation:.6,nub_gap:.15},opening_chamfer_deg:35,lip_depth:.6,scoops:{blend:3,floor_blend:1.5,features:{button_long:[8.5,5,10],button_short:[6.5,5,10],usb:[10,7,14],lanyard:[5.5,4.5,9],mic_0:[3,3,6],mic_1:[3,3,6],speaker:[6.5,3,7.5]}},round_openings:{usb:[13.35,7.5,1],lanyard:[8,3.2,.8]}}};window.SHADER_VS=`#version 300 es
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
// bare device (product photos): bead-blasted aluminium with soft studio reflections, a black
// glass edge, matte grey rubber over the USB port and dark holes
vec3 shadeBare(vec3 p, vec3 n, vec3 rd) {
  if (p.z - ZF > -0.45 && length(p.xy) < 25.0) {
    vec3 h = normalize(keyL() - rd);
    return vec3(0.015) + vec3(0.45) * pow(max(dot(n, h), 0.0), 80.0);
  }
  int part = barePart(p);
  if (part == 3) return vec3(0.03);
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
`;window.CaseSDF=(()=>{"use strict";let s=window.HW,e=s.DEPTH/2,t=s.DIAMETER/2,n=64,i=[[0,e],...s.PROFILE.map(([a,u])=>[a,e-u]),[0,-e]],o={kugel:{code:0,label:"Kugel",size:[["Radius",0,1,60]],def:{size:[10,10,10]}},oval:{code:1,label:"Oval",size:[["Radius X",0,1,60],["Radius Y",1,1,60],["Radius Z",2,1,60]],def:{size:[6,14,6]}},halbkugel:{code:2,label:"Halbkugel",size:[["Radius X",0,1,60],["Radius Y",1,1,60],["Tiefe",2,1,60]],def:{size:[10,10,10],round:1.5},round:!0},dreieck:{code:3,label:"Dreieck",size:[["Breite",0,2,120],["H\xF6he",1,2,120],["Tiefe",2,1,60]],def:{size:[20,16,10],round:2,taper:1,skew:0},round:!0,tri:!0},kapsel:{code:4,label:"Kapsel",size:[["Radius",0,1,40],["L\xE4nge",1,0,120]],def:{size:[5,16,5]}},box:{code:5,label:"Box",size:[["Breite",0,1,120],["H\xF6he",1,1,120],["Tiefe",2,1,120]],def:{size:[16,16,10],round:2},round:!0},scheibe:{code:6,label:"Scheibe",size:[["Radius",0,1,60],["Dicke",2,.5,60]],def:{size:[10,10,4],round:1},round:!0}},c={K:.7,blend:!0,core:!0,bezel:+(t-s.FRONT_OPENING_RADIUS).toFixed(2),device:!0,grid:!0,shellWall:1.8,shellLip:1,shellRoundFront:3,shellRoundBack:3,shellBlend:1.5,body:"hull",frontLen:99,bodyExtra:0,anchorOffset:10,ports:!0,lanyard:!0,btnHeight:1.5,btnGrooveDepth:2,backHole:!1,backHoleD:20,matColor:"#ece6dc",matClear:0,matGloss:.3},d=[["Natur","#ece6dc",0],["Wei\xDF","#f4f3ef",0],["Schwarz","#2a2b2e",0],["Grau","#9a9ca0",0],["Rot","#d8443a",0],["Orange","#ef8a2c",0],["Gelb","#f3d23a",0],["Gr\xFCn","#4fb569",0],["Blau","#3f7fd4",0],["Rosa","#f2a5c0",0],["Klar","#f2f6f7",.85],["Transp. Gelb","#e7f23a",.7],["Transp. Blau","#5aa0ee",.7],["Transp. Gr\xFCn","#6fe07a",.7],["Transp. Rot","#ee5a5a",.7]];function v(a,u){let h=o[a].def;return Object.assign({name:o[a].label,type:a,mirror:!1,op:"add",anchor:!1,pos:[0,0,0],size:h.size.slice(),rot:[0,0,0],round:h.round||0,taper:h.taper??1,skew:h.skew??0},u)}function g(a){let u={...a.globals||{}};return u.body===void 0&&a.shapes.some(h=>h.type==="halbkugel"&&h.name==="K\xF6rper")&&(u.body="off"),u.body==="behind"&&(u.body="hull",u.frontLen=99),u.body==="front"&&(u.body="hull",u.frontLen=0,u.bodyRound!=null&&(u.shellRoundFront=u.bodyRound)),delete u.bodyRound,{globals:{...c,...u},shapes:a.shapes.filter(h=>o[h.type]).slice(0,n).map(h=>v(h.type,h))}}function m(a,u,h,l){let r=Math.sqrt(Math.max(h*h-l*l,0));if(u>l)return a<=r?u-l:Math.hypot(a-r,u-l);let b=Math.hypot(a,u);return b>h?u*h/b<=l?b-h:Math.hypot(a-r,u-l):Math.max(b-h,u-l)}function w(a,u,h,l){return l<0?m(a,u,h,l):u<=0?Math.max(Math.hypot(a,u)-h,u-l):u<=l?Math.max(a-h,u-l):a<=h?u-l:Math.hypot(a-h,u-l)}function k(a,u,h,l,r,b){return b=Math.min(b,h*.45),w(a,u-l,h-b,r-b-l)-b}function T(a){let u=s.CLEARANCE,h=a.shellWall,l=e+a.shellLip,r=-e-u-h,b=Math.max(...s.PROFILE.map(F=>F[0]))+u+h,x=l-r;if(a.body==="off")return{zf:l,zb:r,rmin:b,depthMin:x,R:b,zc:r,L:x,total:x,anchor:r};let y=Math.max(0,Math.min(a.frontLen,x)),_=l-y,f=a.shellRoundFront,A=i.map(([,F])=>Math.min(u+h,a.shellLip+(e-F))),R=F=>i.every(([V,ae],J)=>k(V,ae,F,_,l,f)<=-A[J]+1e-6),U=10,G=200;for(let F=0;F<50;F++){let V=(U+G)/2;R(V)?G=V:U=V}let q=G+a.bodyExtra;return{zf:l,zb:r,rmin:b,depthMin:x,R:q,zc:_,L:y,rf:f,total:y+q,anchor:y>.5?_:l-a.anchorOffset}}function M(a,u){let h=T(a),l=e-u.depth;if(a.body==="off")return h.rmin;let r=20,b=80;for(let x=0;x<40;x++){let y=(r+b)/2;k(y,l,h.R,h.zc,h.zf,a.shellRoundFront)>0?b=y:r=y}return(r+b)/2}function O(a){let u=s.PORTS.button_cfg;return new Float32Array(s.PORTS.buttons.map(h=>Math.max(M(a,h)-a.btnGrooveDepth,h.radial_top+u.pocket+u.membrane+.3)))}function E(a){return new Float32Array(s.PORTS.buttons.map(u=>M(a,u)))}function L(a,u,h){let l=a*Math.PI/180;return[u*Math.cos(l),u*Math.sin(l),e-h]}function ee({opaqueFace:a=!1}={}){let u=s.PORTS,h=u.button_cfg,l=p=>(+p).toFixed(4),r=p=>`float(${l(p)})`,b=(p,S,D,z,$)=>{let H=D/2-.05,$e=`{ vec3 l = rimLocal(p, ${r(p.angle)}, ${r(p.depth)}, 26.0);
    float d2 = l.z > 0.0 ? sdRRect(l.xy, vec2(${r(S/2)}, ${r(D/2)}), ${r(H)}) : 1e3;
    f = smaxPoly(f, -d2, ${r(z)}); }`;return $?`  if (${$}) ${$e}`:`  ${$e}`},x=p=>[p.tangential+2*h.pocket-.4,p.axial+2*h.pocket-.4],y=u.buttons.map((p,S)=>{let[D,z]=x(p);return`  d = min(d, smaxPoly(padFoot(p, ${r(p.angle)}, ${r(p.depth)}, ${r(D)}, ${r(z)}, uBtnG[${S}] - 1.0), hullD(p) - uBtnH, min(uBtnH, 1.0) * 0.8));`}).join(`
`),_=u.buttons.map((p,S)=>{let[D,z]=x(p),$=D+2*h.ring,H=z+2*h.ring;return`  c = min(c, rimPrism(p, ${r(p.angle)}, ${r(p.depth)}, ${r($)}, ${r(H)}, uBtnG[${S}], 90.0, ${r(H/2-.05)}));`}).join(`
`),[f,A]=u.usb_plug_overmold,R=u.usb_clearance,U=u.lanyard_margin,G=u.speaker_channel_angle*Math.PI/180,q=[`  c = min(c, rimPrism(p, ${r(u.usb.angle)}, ${r(u.usb.depth)}, ${r(f+2*R)}, ${r(A+2*R)}, 26.0, 60.0, ${r((A+2*R)/2-.2)}));`,`  if (uLanyard == 1) c = min(c, rimPrism(p, ${r(u.lanyard.angle)}, ${r(u.lanyard.depth)}, ${r(u.lanyard.tangential+2*U)}, ${r(u.lanyard.axial+2*U)}, 26.0, 60.0, ${r((u.lanyard.axial+2*U)/2-.1)}));`,...u.mics.map(p=>{let S=p.angle*Math.PI/180,D=[Math.cos(S),Math.sin(S),0];return`  c = min(c, channel(p, vec3(${L(p.angle,26.6,p.depth).map(r)}), vec3(${D.map(r)}), 30.0, ${r(u.mic_channel_d/2)}));`}),...u.speaker.map(p=>{let S=p.angle*Math.PI/180,D=[Math.cos(G)*Math.cos(S),Math.cos(G)*Math.sin(S),Math.sin(G)];return`  c = min(c, channel(p, vec3(${L(p.angle,27,p.depth).map(r)}), vec3(${D.map(r)}), 45.0, ${r(u.speaker_channel_d/2)}));`}),(()=>{let p=u.speaker,S=Math.abs(p[4].angle-p[0].angle)*Math.PI/180*27.2;return`  c = min(c, rimPrism(p, ${r(p[2].angle)}, ${r(p[2].depth)}, ${r(S+2)}, 2.6, 26.4, ${r(27.5+s.CLEARANCE+.25)}, 1.2));`})(),...u.buttons.map(p=>`  c = min(c, rimPrism(p, ${r(p.angle)}, ${r(p.depth)}, ${r(p.tangential+2*h.pocket)}, ${r(p.axial+2*h.pocket)}, 26.0, ${r(p.radial_top+h.pocket)}, 1.2));`)].join(`
`),F=u.buttons.map((p,S)=>{let[D,z]=x(p),$=D+2*h.ring,H=z+2*h.ring;return`  c = min(c, rimPrism(p, ${r(p.angle)}, ${r(p.depth)}, ${r($)}, ${r(H)}, 26.0, uBtnG[${S}] - MEMBRANE, 1.6));`}).join(`
`),V=u.buttons.map((p,S)=>{let[D,z]=x(p),$=D+2*h.ring,H=z+2*h.ring;return[`  c = min(c, max(rimPrism(p, ${r(p.angle)}, ${r(p.depth)}, ${r($)}, ${r(H)}, uBtnG[${S}], 90.0, ${r(H/2-.05)}),`,`                -rimPrism(p, ${r(p.angle)}, ${r(p.depth)}, ${r(D)}, ${r(z)}, 26.0, 91.0, ${r(z/2-.05)})));`].join(`
`)}).join(`
`),ae=u.buttons.map((p,S)=>{let[D,z]=x(p),$=D+2*h.ring+3,H=z+2*h.ring+4;return`  { vec3 l = rimLocal(p, ${r(p.angle)}, ${r(p.depth)}, 0.0);
    if (abs(l.x) < ${r($/2)} && abs(l.y) < ${r(H/2)} && l.z > uBtnG[${S}] - 1.5) return ${S+1}; }`}).join(`
`),J=u.buttons.map((p,S)=>`  d = min(d, rimPrism(p, ${r(p.angle)}, ${r(p.depth)}, ${r(Math.max(2.4,.6*p.tangential))}, 2.0, ${r(p.radial_top+h.nub_gap)}, uBtnG[${S}] - MEMBRANE + 0.05, 0.8));`).join(`
`),Dt=[...u.mics,...u.speaker].map(p=>`  { vec3 l = rimLocal(p, ${r(p.angle)}, ${r(p.depth)}, 0.0); hm = min(hm, max(length(l.xy) - 0.55, 25.0 - l.z)); }`).join(`
`),Ie=u.lanyard,Lt=`  { vec3 l = rimLocal(p, ${r(Ie.angle)}, ${r(Ie.depth)}, 0.0); hm = min(hm, max(sdRRect(l.xy, vec2(1.7, 0.6), 0.55), 25.0 - l.z)); }`,Ue=`vec3 l = rimLocal(p, ${r(u.usb.angle)}, ${r(u.usb.depth)}, 0.0); float fl = sdRRect(l.xy, vec2(${r(u.usb_plug_overmold[0]/2+.4)}, 2.9), 2.7);`,Pt=u.buttons.map(p=>`  { vec3 l = rimLocal(p, ${r(p.angle)}, ${r(p.depth)}, 0.0);
    float k = max(max(sdRRect(l.xy, vec2(${r(p.tangential/2-.25)}, ${r(p.axial/2-.25)}), ${r(p.axial/2-.3)}), l.z - ${r(p.radial_top-.25)}), 26.0 - l.z) - 0.25;
    bt = min(bt, k); }`).join(`
`),zt=u.buttons.map((p,S)=>`  { vec3 l = rimLocal(p, ${r(p.angle)}, ${r(p.depth)}, 0.0);
    if (abs(l.x) < ${r(p.tangential/2+2.5)} && abs(l.y) < ${r(p.axial/2+2.5)} && l.z > 26.0) return ${S+1}; }`).join(`
`),Ct=`float bareHoles(vec3 p) {
  float hm = 1e5;
${Dt}
${Lt}
  return hm;
}
float bareButtons(vec3 p) {
  float bt = 1e5;
${Pt}
  return bt;
}
float bareD(vec3 p) {
  float d0 = devD(p);
  if (d0 > 1.5) return d0;
  float d = d0;
  // seam to the back cover: a thin groove that follows the surface
  d = max(d, -max(abs(p.z - ZF + BARE_SEAM) - 0.09, -d0 - 0.2));
  { ${Ue} d = max(d, -max(abs(fl) - 0.11, -d0 - 0.22)); }
  d = max(d, -bareHoles(p));
  return min(d, bareButtons(p));
}
// surface part of the bare device for shading: 0 housing, 1 button, 2 USB cover, 3 hole
int barePart(vec3 p) {
  if (bareButtons(p) < 0.04) return 1;
  if (bareHoles(p) < 0.03) return 3;
  { ${Ue} if (fl < -0.1) return 2; }
  return 0;
}
int bareButtonAt(vec3 p) {
${zt}
  return 0;
}
`,Ft=`const float BARE_SEAM = 11.9;
const float LIP_DEPTH = ${r(u.lip_depth)};
const float MEMBRANE = ${r(h.membrane)};
const float CHAMFER = ${r(Math.tan(u.opening_chamfer_deg*Math.PI/180))};
`,Bt=`float portRound(vec3 p, float f) {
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
${F}
  return c;
}
float portGrooves(vec3 p) {
  float c = 1e5;
${V}
  return c;
}
int portButtonAt(vec3 p) {
${ae}
  return 0;
}
${Ct}`;return window.SHADER_FS.replace("// @DEFINES@",a?"#define CASE_FACE_OPAQUE":"").replace("// @CONSTS@",Ft).replace(/\/\/ @PORTS@.*\n/,Bt)}function _t(a){let[u,h,l]=a.map(R=>R*Math.PI/180),r=Math.cos(u),b=Math.sin(u),x=Math.cos(h),y=Math.sin(h),_=Math.cos(l),f=Math.sin(l),A=[[_*x,_*y*b-f*r,_*y*r+f*b],[f*x,f*y*b+_*r,f*y*r-_*b],[-y,x*b,x*r]];return[0,1,2].map(R=>[A[0][R],A[1][R],A[2][R]])}let ye=(a,u)=>Math.hypot(a[0]-u[0],a[1]-u[1]);function St(a){let u=a.size[0],h=a.size[1],l=[[a.skew*u/2,2*h/3],[-u/2,-h/3],[u/2,-h/3]],r=[ye(l[1],l[2]),ye(l[2],l[0]),ye(l[0],l[1])],b=r[0]+r[1]+r[2],x=[0,1].map(R=>(r[0]*l[0][R]+r[1]*l[1][R]+r[2]*l[2][R])/b),y=b/2,_=Math.sqrt(Math.max(y*(y-r[0])*(y-r[1])*(y-r[2]),1e-9))/y,f=Math.min(a.round,_*.9),A=1-f/_;return{v:l.map(R=>[x[0]+(R[0]-x[0])*A,x[1]+(R[1]-x[1])*A]),r:f,ymin:-h/3,ymax:2*h/3}}function Tt(a){let u=T(a.globals);return a.shapes.map(h=>h.anchor?{...h,pos:[h.pos[0],h.pos[1],u.anchor+h.pos[2]]}:h)}function Et(a,u){u.fill(0);let h=Tt(a);return h.forEach((l,r)=>{let b=r*32,x=o[l.type],y=l.type==="kugel"?[l.size[0],l.size[0],l.size[0]]:l.type==="scheibe"?[l.size[0],l.size[0],l.size[2]]:l.size,_=l.round;if(u.set([...l.pos,x.code,...y,0,l.taper,l.mirror?1:0,l.op==="cut"?1:0,0],b),_t(l.rot).forEach((f,A)=>u.set([...f,0],b+12+A*4)),x.tri){let f=St(l);_=f.r,u.set([...f.v[0],...f.v[1],...f.v[2],f.ymin,f.ymax],b+24)}u[b+7]=_}),h.length}let At=["uMarchLimits","uLightingLimits","uData","uN","uK","uBlend","uCore","uDevice","uBare","uGrid","uSel","uPick","uWin","uShell","uShellK","uBodyMode","uOuter","uClear","uPoly","uPorts","uLanyard","uBtnG","uBtnH","uBack","uBackR","uColor","uTransp","uGloss","uEmbed","uAA","uFaceOn","uBG","uKey","uFill","uGroundOn","uGround","uShadow","uPersp","uEye","uTan","uPickPx","uTarget","uDir","uRight","uUp","uHalf","uRes"];function Ge(a,u,h,l=!0){let r=a.createShader(u);if(a.shaderSource(r,h),a.compileShader(r),l&&!a.getShaderParameter(r,a.COMPILE_STATUS))throw new Error(a.getShaderInfoLog(r));return r}function he(a,u,h,l=!0){let r=a.createProgram();for(let[b,x]of[[a.VERTEX_SHADER,u],[a.FRAGMENT_SHADER,h]]){let y=Ge(a,b,x,l);a.attachShader(r,y),a.deleteShader(y)}if(a.bindAttribLocation(r,0,"aPos"),a.linkProgram(r),l&&!a.getProgramParameter(r,a.LINK_STATUS))throw new Error(a.getProgramInfoLog(r));return r}function He(a){let u=a.createVertexArray();a.bindVertexArray(u);let h=a.createBuffer();return a.bindBuffer(a.ARRAY_BUFFER,h),a.bufferData(a.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0),a.bindVertexArray(null),u}let Rt=a=>{let u=/^#?([0-9a-f]{6})$/i.exec(a||"")?a.replace("#",""):"ece6dc";return[0,2,4].map(h=>parseInt(u.slice(h,h+2),16)/255)},we=a=>{let u=Math.hypot(...a)||1;return a.map(h=>h/u)};async function Mt(a,u){let h=ee(u),l=a.getExtension("KHR_parallel_shader_compile");if(!l)return xe(a,he(a,window.SHADER_VS,h));let r=he(a,window.SHADER_VS,h,!1);for(;!a.getProgramParameter(r,l.COMPLETION_STATUS_KHR);){if(a.isContextLost())throw new Error("WebGL context lost during shader compilation");await new Promise(b=>setTimeout(b,50))}if(!a.getProgramParameter(r,a.LINK_STATUS))throw new Error(a.getProgramInfoLog(r));return xe(a,r)}function xe(a,u=he(a,window.SHADER_VS,ee())){a.useProgram(u);let h=He(a),l={};for(let y of At)l[y]=a.getUniformLocation(u,y);a.uniform3i(l.uMarchLimits,4,300,s.PROFILE.length+2),a.uniform4i(l.uLightingLimits,5,72,80,120),a.uniform2fv(l.uPoly,new Float32Array([[-30,e],...s.PROFILE.map(([y,_])=>[y,e-_]),[-30,-e]].flat())),a.uniform1i(l.uData,0);let r=a.createTexture();a.bindTexture(a.TEXTURE_2D,r),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MIN_FILTER,a.NEAREST),a.texParameteri(a.TEXTURE_2D,a.TEXTURE_MAG_FILTER,a.NEAREST);let b=new Float32Array(8*4*n),x=0;return{U:l,prog:u,upload(y){x=Et(y,b),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,r),a.texImage2D(a.TEXTURE_2D,0,a.RGBA32F,8,n,0,a.RGBA,a.FLOAT,b)},setScene(y,_={}){let f=y.globals,A=T(f);a.useProgram(u),a.activeTexture(a.TEXTURE0),a.bindTexture(a.TEXTURE_2D,r),a.uniform1i(l.uN,x),a.uniform1f(l.uK,f.K),a.uniform1i(l.uBlend,f.blend?1:0),a.uniform1i(l.uCore,f.core?1:0),a.uniform1i(l.uDevice,f.device?1:0),a.uniform1i(l.uBare,f.bare?1:0),a.uniform1i(l.uGrid,0),a.uniform1i(l.uSel,-1),a.uniform1i(l.uPick,0),a.uniform1i(l.uEmbed,0),a.uniform1i(l.uFaceOn,0),a.uniform1i(l.uGroundOn,0),a.uniform1i(l.uPersp,0),a.uniform1f(l.uAA,s.AA_DIAMETER/2),a.uniform1f(l.uWin,t-f.bezel),a.uniform4f(l.uShell,f.shellWall,f.shellLip,f.shellRoundFront,f.shellRoundBack),a.uniform1f(l.uShellK,f.shellBlend),a.uniform1i(l.uBodyMode,f.body==="off"?0:1),a.uniform4f(l.uOuter,A.R,A.zc,A.zf,f.shellRoundFront),a.uniform1f(l.uClear,s.CLEARANCE),a.uniform1i(l.uPorts,f.ports?1:0),a.uniform1i(l.uLanyard,f.lanyard?1:0),a.uniform1fv(l.uBtnG,O(f)),a.uniform1f(l.uBtnH,f.btnHeight),a.uniform3f(l.uColor,...Rt(f.matColor)),a.uniform1f(l.uTransp,f.matClear),a.uniform1f(l.uGloss,f.matGloss),a.uniform3fv(l.uBG,_.bg||[.98,.972,.957]),a.uniform1i(l.uBack,f.backHole?1:0),a.uniform1f(l.uBackR,f.backHoleD/2)},setOrtho({target:y,dir:_,right:f,up:A,half:R,width:U,height:G}){a.uniform1i(l.uPersp,0),a.uniform3fv(l.uTarget,y),a.uniform3fv(l.uDir,_),a.uniform3fv(l.uRight,f),a.uniform3fv(l.uUp,A),a.uniform1f(l.uHalf,R),a.uniform2f(l.uRes,U,G);let q=(F,V,ae)=>we([0,1,2].map(J=>F*_[J]+V*A[J]+ae*f[J]));a.uniform3fv(l.uKey,q(-.7,.65,-.45)),a.uniform3fv(l.uFill,q(-.5,-.2,.8))},setPersp({eye:y,dir:_,right:f,up:A,tan:R,width:U,height:G,key:q,fill:F}){a.uniform1i(l.uPersp,1),a.uniform3fv(l.uEye,y),a.uniform3fv(l.uTarget,y),a.uniform3fv(l.uDir,_),a.uniform3fv(l.uRight,f),a.uniform3fv(l.uUp,A),a.uniform1f(l.uTan,R),a.uniform1f(l.uHalf,1),a.uniform2f(l.uRes,U,G),a.uniform3fv(l.uKey,we(q)),a.uniform3fv(l.uFill,we(F))},draw(){a.useProgram(u),a.bindVertexArray(h),a.drawArrays(a.TRIANGLES,0,3),a.bindVertexArray(null)}}}return{HW:s,ZF:e,R_DEV:t,MAX:n,TYPES:o,GLOBAL_DEFAULTS:c,FILAMENTS:d,shape:v,normalize:g,outer2:k,bodyGeo:T,baseR:M,btnGroove:O,btnBase:E,rimPointJS:L,fragmentSource:ee,createRenderer:xe,createRendererAsync:Mt,program:he,screenVAO:He,compile:Ge}})();var qe={version:1,globals:{K:.5,blend:!0,core:!0,bezel:3,device:!0,grid:!0,shellWall:2,shellLip:2,shellRoundFront:4,shellRoundBack:0,shellBlend:8,body:"hull",frontLen:8,bodyExtra:0,anchorOffset:10,ports:!0,lanyard:!0,btnHeight:3,btnGrooveDepth:2,backHole:!1,backHoleD:20,matColor:"#e7f23a",matClear:0,matGloss:.3,scoops:!0},shapes:[{name:"Ohr",type:"oval",mirror:!0,op:"add",anchor:!1,pos:[-12,16,-8],size:[12,32,12],rot:[-12,0,32],round:4,taper:.4,skew:-.25},{name:"Arm",type:"oval",mirror:!0,op:"add",anchor:!1,pos:[-20,2,-8],size:[12,24,12],rot:[0,0,-60],round:0,taper:1,skew:0},{name:"Fu\xDF",type:"halbkugel",mirror:!0,op:"add",anchor:!1,pos:[-18,-32,-16],size:[14,14,12],rot:[110,0,0],round:0,taper:1,skew:0}]};var Re={};Ot(Re,{STORE:()=>Q,TEMPLATES:()=>Ee,applyTemplate:()=>Qt,canRedo:()=>Yt,canUndo:()=>Kt,change:()=>Ke,commit:()=>Ae,deleteDesign:()=>on,designId:()=>et,edit:()=>Ye,exportScene:()=>Je,getActiveDesign:()=>Qe,getDesigns:()=>tn,getScene:()=>qt,getShapeVersion:()=>Wt,getVersion:()=>Vt,initScene:()=>$t,isDirty:()=>nn,makeDefaultDesign:()=>rn,openDesign:()=>sn,redo:()=>Jt,refreshDesigns:()=>me,replace:()=>jt,saveDesign:()=>an,subscribe:()=>Xt,undo:()=>Zt});var I=window.CaseSDF,Q="companion-form-editor-v1",Ht=200,Se=new Set,C=null,B="",X=[],ne=[],We=0,Xe=0,It=["matColor","matClear","matGloss"],K=()=>JSON.stringify({globals:C.globals,shapes:C.shapes}),Ut=s=>{let e={...s.globals};return It.forEach(t=>delete e[t]),JSON.stringify({g:e,shapes:s.shapes})},Ve="";function Z(){We++;let s=Ut(C);s!==Ve&&(Ve=s,Xe++),Se.forEach(e=>e())}var ke=()=>[I.shape("dreieck",{name:"Ohr",mirror:!0,anchor:!0,pos:[-12,28,0],size:[32,24,16],rot:[0,0,20],skew:-.25,taper:.2,round:4}),I.shape("oval",{name:"Arm",mirror:!0,anchor:!0,pos:[-30,0,0],size:[8,16,8],rot:[0,0,-24]}),I.shape("halbkugel",{name:"Fu\xDF",mirror:!0,anchor:!0,pos:[-20,-38,0],size:[12,12,12],rot:[90,0,0],round:2})],_e={shellRoundFront:0,shellRoundBack:0,shellBlend:10},Ee={A:()=>({globals:{..._e,body:"hull",frontLen:99},shapes:ke()}),H:()=>({globals:{..._e,body:"hull",frontLen:9,shellRoundFront:4},shapes:ke()}),B:()=>({globals:{..._e,body:"hull",frontLen:0,shellRoundFront:8,anchorOffset:10},shapes:ke()}),N:()=>({globals:{body:"hull",frontLen:0,shellRoundFront:3,shellBlend:1.5},shapes:[]})};async function $t(){if(C)return C;try{let s=JSON.parse(localStorage.getItem(Q));s&&Array.isArray(s.shapes)&&(C=I.normalize(s))}catch{}if(!C){let s=await fetch("/case/scene-default.json").catch(()=>null),e=s?.ok?await s.json():null;C=e?I.normalize(e):(()=>{let t=Ee.A();return{globals:{...I.GLOBAL_DEFAULTS,...t.globals},shapes:t.shapes}})(),localStorage.setItem(Q,K())}return B=K(),window.addEventListener("storage",s=>{if(!(s.key!==Q||!s.newValue||s.newValue===B))try{C=I.normalize(JSON.parse(s.newValue)),B=K(),Z()}catch{}}),Z(),C}var qt=()=>C,Vt=()=>We,Wt=()=>Xe;function Xt(s){return Se.add(s),()=>Se.delete(s)}function Ke(s){s(C),Z()}function Ae(){let s=K();s!==B&&(X.push(B),X.length>Ht&&X.shift(),ne=[],B=s,localStorage.setItem(Q,s),Z())}function Ye(s){Ke(s),Ae()}function Ze(s){C=I.normalize(JSON.parse(s)),B=s,localStorage.setItem(Q,s),Z()}var Kt=()=>X.length>0,Yt=()=>ne.length>0;function Zt(){X.length&&(ne.push(B),Ze(X.pop()))}function Jt(){ne.length&&(X.push(B),Ze(ne.pop()))}function jt(s){C=I.normalize(s),Ae(),Z()}function Qt(s){let e=Ee[s]();Ye(t=>{t.shapes=e.shapes,t.globals={...t.globals,...e.globals}})}var Je=()=>({version:1,...JSON.parse(K())}),Te="companion-case-design",te=[],j=localStorage.getItem(Te)||null,Y=null,ie=(s,e)=>fetch(s,e).then(async t=>{let n=await t.json().catch(()=>({}));if(!t.ok||n.ok===!1)throw new Error(n.error||`HTTP ${t.status}`);return n}),je=(s,e,t)=>ie(s,{method:e,headers:{"Content-Type":"application/json"},body:JSON.stringify(t)}),en=s=>JSON.stringify({globals:s.globals,shapes:s.shapes}),tn=()=>te,Qe=()=>te.find(s=>s.id===j)??null,nn=()=>!!Y&&Y!==K(),et=s=>s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/ß/g,"ss").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40)||"form";function de(s){j=s,s?localStorage.setItem(Te,s):localStorage.removeItem(Te)}async function me(){if(te=await ie("/api/case-designs").catch(()=>te),j&&!te.some(s=>s.id===j)&&(de(null),Y=null),j&&Y===null){let s=await ie(`/api/case-designs/${j}`).catch(()=>null);s&&(Y=en(I.normalize(s)))}return Z(),te}async function sn(s){let e=await ie(`/api/case-designs/${s}`);C=I.normalize(e),B=K(),Y=B,X=[],ne=[],localStorage.setItem(Q,B),de(s),Z()}async function an(s){let e=Qe(),t=(s??e?.name??"").trim();if(!t)throw new Error("name missing");let n=s?et(t):e.id;return await je(`/api/case-designs/${n}`,"PUT",{name:t,scene:Je()}),Y=K(),de(n),await me(),n}async function on(s){await ie(`/api/case-designs/${s}`,{method:"DELETE"}),s===j&&(de(null),Y=null),await me()}async function rn(s){let e=await je(`/api/case-designs/${s}`,"POST",{});return await me(),e}function tt(s){return new ImageData(new Uint8ClampedArray(s.memory.buffer,s.framebuffer(),480*480*4),480,480)}function nt(s,e,t){return s.render()?(e.putImageData(t,0,0),!0):!1}function st(s,e,t){let n=(i,o)=>Math.min(o-1,Math.max(0,Math.round(i*o)));return{x:n(.5+s/(2*t),480),y:n(.5-e/(2*t),480),inside:Math.hypot(s,e)<=t}}var re=window.CaseSDF,ut=window.HW,pe=re.ZF,at=ut.AA_DIAMETER/2,cn=450,ln=160,oe=Math.tan(24/2*Math.PI/180),it=[-.45,.65,.7],ot=[.8,-.2,.5],rt=[90,600],un=8e6,ct=[.5,.71,1,1.41,2],hn=24,dn=14,mn={front:[0,.12,1],side:[1,.1,.02],back:[0,.18,-1],iso:[.75,.35,.9]},pn=`#version 300 es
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
`,fn=(s,e)=>[s[0]-e[0],s[1]-e[1],s[2]-e[2]],Me=(s,e,t=1)=>[s[0]+e[0]*t,s[1]+e[1]*t,s[2]+e[2]*t],gn=(s,e)=>s[0]*e[0]+s[1]*e[1]+s[2]*e[2],lt=(s,e)=>[s[1]*e[2]-s[2]*e[1],s[2]*e[0]-s[0]*e[2],s[0]*e[1]-s[1]*e[0]],fe=s=>{let e=Math.hypot(...s)||1;return s.map(t=>t/e)},W=(s,e)=>s?[0,1,2].map(t=>s[0][t]*e[0]+s[1][t]*e[1]+s[2][t]*e[2]):e.slice(),vn=(s,e)=>s?s.map(t=>gn(t,e)):e.slice();function bn(s){let e=s.map(c=>c[2]),t=-Math.atan2(e[0],e[2]),n=Math.cos(t),i=Math.sin(t);return[[n,0,i],[0,1,0],[-i,0,n]].map(c=>[0,1,2].map(d=>c[0]*s[0][d]+c[1]*s[1][d]+c[2]*s[2][d]))}var ge=class{constructor({engine:e,onStatus:t,scene:n=Re,loadPose:i,validateScene:o,allowZoom:c=!0,showGround:d=!0}){this.engine=e,this.onStatus=t,this.scene=n,this.loadPose=i,this.validateScene=o,this.allowZoom=c,this.showGround=d,this.canvas=document.createElement("canvas"),this.canvas.setAttribute("role","img"),this.canvas.tabIndex=0,this.pose={R:null,Rq:null,groundY:-40},this.posedOn=!0,this.cam={yaw:0,pitch:.12,dist:300,target:[0,0,0]},this.dirty=!0,this.moving=!1,this.running=!1,this.checking=!1,this.checkAgain=!1,this.lastKey="",this.bg=[.06,.07,.09]}status(e,t){this.onStatus?.({key:e,vars:t})}async mount(e,t){this.container=e,this.canvas.setAttribute("aria-label",t),e.append(this.canvas),this.ro||(this.canvas.addEventListener("webglcontextlost",i=>{i.preventDefault(),cancelAnimationFrame(this.raf),this.status("case3d.contextLost")}),this.canvas.addEventListener("webglcontextrestored",async()=>{this.gl=null;try{await this.initGL(),this.uploaded=-1,this.dirty=!0,this.running&&this.loop(),this.status("case3d.contextRestored")}catch{this.status("case.noWebgl")}}),this.ro=new ResizeObserver(()=>this.resize()));let n=this.mountId=Symbol();!this.gl&&(this.pendingGL??=this.initGL().finally(()=>{this.pendingGL=null}),await this.pendingGL,this.mountId!==n)||(this.ro.observe(e),this.unsub=this.scene.subscribe?.(()=>{this.dirty=!0,this.useSceneMaterial().catch(()=>this.status("case.noWebgl")),this.validateScene&&this.scene.getShapeVersion()!==this.checkedShape&&(clearTimeout(this.checkT),this.checkT=setTimeout(()=>this.check(),1500))}),this.running=!0,this.uploaded=-1,this.started||(this.started=!0,this.bindInput(),this.loadPose?.().then(i=>{i&&this.setPose(i)}).catch(()=>{}),this.setCam("front")),this.resize(),this.loop(),this.check())}unmount(){this.mountId=null,this.running=!1,cancelAnimationFrame(this.raf),this.unsub?.(),this.ro?.disconnect(),this.canvas.remove()}setBackground(e){this.bg=e,this.dirty=!0}async check(e=!1){if(!this.validateScene||!this.scene.getScene())return;let t=this.scene.getShapeVersion();if(!(!e&&t===this.checkedShape)){if(this.checking){this.checkAgain=!0;return}this.checking=!0,this.checkedShape=t,this.status("case3d.checking");try{let n=await this.validateScene();this.setPose(n.qa),this.onStatus?.({summary:n.summary})}catch(n){this.status("case3d.checkFailed",{error:n.message})}finally{this.checking=!1,this.checkAgain&&(this.checkAgain=!1,this.check())}}}setPose(e){let t=e?.stability,n=t?._R?bn(t._R):null;this.pose={R:t?.stands?n:null,Rq:n,groundY:t?._ground_y??-40},this.aimTarget(),this.dirty=!0}posed(){return this.posedOn&&this.pose.R?this.pose.R:null}setPosed(e){this.posedOn=e,this.aimTarget(),this.dirty=!0}aimTarget(){let e=this.scene.getScene(),t=e?re.bodyGeo(e.globals):{zf:pe,zc:0,R:30},n=e?.globals.body==="off"?t.zb:t.zc-t.R;this.cam.target=vn(this.posed(),[0,0,(t.zf+n)/2])}setCam(e){let t=fe(mn[e]);Object.assign(this.cam,{yaw:Math.atan2(t[0],t[2]),pitch:Math.asin(t[1]),dist:300}),this.aimTarget(),this.dirty=!0}async initGL(){let e=this.canvas.getContext("webgl2",{antialias:!0,alpha:!0,premultipliedAlpha:!0});if(!e)throw new Error("WebGL 2 unavailable");this.renderers=new Map;let t=this.opaqueScene();this.R=await this.rendererFor(e,t),this.gl=e;let n=re.program(e,window.SHADER_VS,pn),i={};for(let c of["uCol","uAux","uFace","uRes","uEye","uDir","uRight","uUp","uTan","uAA","uZF","uBright"])i[c]=e.getUniformLocation(n,c);e.useProgram(n),e.uniform1i(i.uCol,1),e.uniform1i(i.uAux,2),e.uniform1i(i.uFace,3),this.comp={prog:n,U:i,vao:re.screenVAO(e)},this.faceTex=e.createTexture(),e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,this.faceTex),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR_MIPMAP_LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let o=e.getExtension("EXT_texture_filter_anisotropic");o&&e.texParameterf(e.TEXTURE_2D,o.TEXTURE_MAX_ANISOTROPY_EXT,e.getParameter(o.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),this.cache=null,this.pickFbo=null,this.pickTex=null}opaqueScene(){return(this.scene.getScene()?.globals.matClear??0)<=.001}rendererFor(e,t){return this.renderers.has(t)||this.renderers.set(t,re.createRendererAsync(e,{opaqueFace:t})),this.renderers.get(t)}async useSceneMaterial(){let e=this.gl,t=this.renderers,n=this.opaqueScene();if(!e||e.isContextLost())return;let i=await this.rendererFor(e,n);t!==this.renderers||n!==this.opaqueScene()||this.R===i||(this.R=i,this.uploaded=-1,this.dirty=!0)}cacheTarget(e,t){let n=this.gl;if(this.cache&&this.cache.w===e&&this.cache.h===t)return this.cache;this.cache&&(n.deleteFramebuffer(this.cache.fbo),this.cache.tex.forEach(c=>n.deleteTexture(c)));let i=n.createFramebuffer();n.bindFramebuffer(n.FRAMEBUFFER,i);let o=[0,1].map(c=>{let d=n.createTexture();return n.activeTexture(n.TEXTURE1+c),n.bindTexture(n.TEXTURE_2D,d),n.texImage2D(n.TEXTURE_2D,0,n.RGBA8,e,t,0,n.RGBA,n.UNSIGNED_BYTE,null),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MIN_FILTER,n.LINEAR_MIPMAP_LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_MAG_FILTER,n.LINEAR),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_S,n.CLAMP_TO_EDGE),n.texParameteri(n.TEXTURE_2D,n.TEXTURE_WRAP_T,n.CLAMP_TO_EDGE),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0+c,n.TEXTURE_2D,d,0),d});return n.drawBuffers([n.COLOR_ATTACHMENT0,n.COLOR_ATTACHMENT1]),n.bindFramebuffer(n.FRAMEBUFFER,null),this.cache={fbo:i,tex:o,w:e,h:t},this.cache}resize(){let e=Math.min(devicePixelRatio||1,2),t=Math.round(this.container.clientWidth*e),n=Math.round(this.container.clientHeight*e);!t||!n||this.canvas.width===t&&this.canvas.height===n||(this.canvas.width=t,this.canvas.height=n,this.dirty=!0)}camera(){let e=this.cam,t=this.posed(),n=[Math.cos(e.pitch)*Math.sin(e.yaw),Math.sin(e.pitch),Math.cos(e.pitch)*Math.cos(e.yaw)],i=this.allowZoom?1:Math.max(1,this.canvas.height/Math.max(1,this.canvas.width)),o=Me(e.target,n,e.dist*i),c=fe(fn(e.target,o)),d=fe(lt(c,[0,1,0])),v=lt(d,c);return{R:t,eye:W(t,o),dir:W(t,c),right:W(t,d),up:W(t,v)}}renderCase(){let e=this.gl,t=this.R,n=t.U,i=this.camera(),o=this.scene.getScene();this.uploaded!==this.scene.getShapeVersion()&&(t.upload(o),this.uploaded=this.scene.getShapeVersion());let c=this.canvas.width*this.canvas.height,d=Math.max(1,Math.min(2,Math.sqrt(un/Math.max(1,c)))),v=this.moving?Math.min(ct[this.moveStep??2],d):d,g=this.cacheTarget(Math.max(1,Math.round(this.canvas.width*v)),Math.max(1,Math.round(this.canvas.height*v)));e.bindFramebuffer(e.FRAMEBUFFER,g.fbo),e.viewport(0,0,g.w,g.h),t.setScene(o,{bg:this.bg}),t.setPersp({...i,tan:oe,width:g.w,height:g.h,key:W(i.R,it),fill:W(i.R,ot)}),e.uniform1i(n.uDevice,1),e.uniform1i(n.uFaceOn,1),i.R&&this.showGround&&(e.uniform1i(n.uGroundOn,1),e.uniform4f(n.uGround,...W(i.R,[0,1,0]),-this.pose.groundY),e.uniform1f(n.uShadow,.45)),t.draw(),e.bindFramebuffer(e.FRAMEBUFFER,null);for(let m=0;m<2;m++)e.activeTexture(e.TEXTURE1+m),e.bindTexture(e.TEXTURE_2D,g.tex[m]),e.generateMipmap(e.TEXTURE_2D)}composite(){let e=this.gl,{prog:t,U:n,vao:i}=this.comp,o=this.camera();e.activeTexture(e.TEXTURE3),e.bindTexture(e.TEXTURE_2D,this.faceTex),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,this.engine.canvas),e.generateMipmap(e.TEXTURE_2D),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,this.cache.tex[0]),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_2D,this.cache.tex[1]),e.viewport(0,0,this.canvas.width,this.canvas.height),e.useProgram(t),e.uniform2f(n.uRes,this.canvas.width,this.canvas.height),e.uniform3fv(n.uEye,o.eye),e.uniform3fv(n.uDir,o.dir),e.uniform3fv(n.uRight,o.right),e.uniform3fv(n.uUp,o.up),e.uniform1f(n.uTan,oe),e.uniform1f(n.uAA,at),e.uniform1f(n.uZF,pe),e.uniform1f(n.uBright,this.engine.x.output_brightness()/100),e.bindVertexArray(i),e.drawArrays(e.TRIANGLES,0,3),e.bindVertexArray(null)}moved(){this.moving=!0,this.dirty=!0,clearTimeout(this.idleT),this.idleT=setTimeout(()=>{this.moving=!1,this.dirty=!0},160)}adaptMove(e){let t=this.lastFrame?e-this.lastFrame:0;if(this.lastFrame=e,!this.moving||!t||t>250){this.frameSum=0,this.frameCount=0;return}if(this.frameSum=(this.frameSum||0)+t,++this.frameCount<8)return;let n=this.frameSum/this.frameCount;this.frameSum=0,this.frameCount=0;let i=this.moveStep??2;n>hn&&i>0?this.moveStep=i-1:n<dn&&i<ct.length-1&&(this.moveStep=i+1)}loop(){this.running&&(this.raf=requestAnimationFrame(e=>this.loop(e)),this.adaptMove(performance.now()),!(!this.gl||this.gl.isContextLost()||!this.scene.getScene()||!this.engine.x)&&(this.resize(),(this.dirty||!this.cache)&&(this.dirty=!1,this.renderCase()),this.composite()))}rayAt(e){let t=this.canvas.getBoundingClientRect(),n=this.camera(),i=(e.clientX-t.left-t.width/2)/(t.height/2),o=-(e.clientY-t.top-t.height/2)/(t.height/2);return{eye:n.eye,rd:fe(Me(Me(n.dir,n.right,i*oe),n.up,o*oe))}}displayPx(e){let{eye:t,rd:n}=this.rayAt(e);if(t[2]<=pe||n[2]>-.001)return null;let i=(pe-t[2])/n[2],o=t[0]+n[0]*i,c=t[1]+n[1]*i;return st(o,c,at)}caseButton(e){let t=this.gl;if(!t||!this.scene.getScene()?.globals.ports)return null;let n=this.canvas.getBoundingClientRect(),i=(e.clientX-n.left)*this.canvas.width/n.width,o=this.canvas.height-(e.clientY-n.top)*this.canvas.height/n.height;this.pickFbo||(this.pickFbo=t.createFramebuffer(),this.pickTex=t.createTexture(),t.activeTexture(t.TEXTURE4),t.bindTexture(t.TEXTURE_2D,this.pickTex),t.texImage2D(t.TEXTURE_2D,0,t.RGBA8,1,1,0,t.RGBA,t.UNSIGNED_BYTE,null),t.bindFramebuffer(t.FRAMEBUFFER,this.pickFbo),t.framebufferTexture2D(t.FRAMEBUFFER,t.COLOR_ATTACHMENT0,t.TEXTURE_2D,this.pickTex,0));let c=this.R,d=c.U,v=this.camera(),g=this.scene.getScene();this.uploaded!==this.scene.getShapeVersion()&&(c.upload(g),this.uploaded=this.scene.getShapeVersion()),t.bindFramebuffer(t.FRAMEBUFFER,this.pickFbo),t.viewport(0,0,1,1),c.setScene(g,{bg:this.bg}),c.setPersp({...v,tan:oe,width:this.canvas.width,height:this.canvas.height,key:W(v.R,it),fill:W(v.R,ot)}),t.uniform1i(d.uDevice,1),t.uniform1i(d.uPick,2),t.uniform2f(d.uPickPx,i,o),c.draw();let m=new Uint8Array(4);t.readPixels(0,0,1,1,t.RGBA,t.UNSIGNED_BYTE,m),t.bindFramebuffer(t.FRAMEBUFFER,null);let w=ut.PORTS.buttons[m[0]-1];return w?w.angle>0?"right":"left":null}zoom(e){this.cam.dist=Math.max(rt[0],Math.min(rt[1],this.cam.dist*e)),this.moved()}bindInput(){let e=this.canvas,t=this.engine,n=null,i=null,o=null,c=null,d=new Map,v=()=>{clearTimeout(i),clearInterval(o),i=o=null};e.addEventListener("contextmenu",m=>m.preventDefault()),e.addEventListener("pointerdown",m=>{if(m.button!==0||!this.allowZoom&&d.size>0)return;try{e.setPointerCapture(m.pointerId)}catch{}if(d.set(m.pointerId,[m.clientX,m.clientY]),d.size>1){n="pinch";return}let w=this.displayPx(m);if(w?.inside){n="touch",t.audio(),t.x.touch(0,w.x,w.y);return}let k=this.caseButton(m);if(k){n="key",t.pressButton(k),i=setTimeout(()=>{o=setInterval(()=>t.holdButton(k),ln)},cn),this.status(k==="right"?"case3d.keyRight":"case3d.keyLeft");return}n="orbit",c=[m.clientX,m.clientY]}),e.addEventListener("pointermove",m=>{let w=d.get(m.pointerId);if(!(d.size&&!w)){if(w&&d.set(m.pointerId,[m.clientX,m.clientY]),n==="touch"){let k=this.displayPx(m);k&&t.x.touch(1,k.x,k.y)}else if(n==="orbit"&&c)this.cam.yaw-=(m.clientX-c[0])*.01,this.cam.pitch=Math.max(-1.45,Math.min(1.45,this.cam.pitch+(m.clientY-c[1])*.01)),c=[m.clientX,m.clientY],this.moved();else if(n==="pinch"&&w&&d.size===2){let[k,T]=[...d.values()],M=[...d.entries()].find(([L])=>L!==m.pointerId)[1],O=Math.hypot(w[0]-M[0],w[1]-M[1]),E=Math.hypot(k[0]-T[0],k[1]-T[1]);O>0&&E>0&&this.zoom(O/E)}else if(!n){clearTimeout(this.hoverT);let k={clientX:m.clientX,clientY:m.clientY};this.hoverT=setTimeout(()=>{e.style.cursor=this.displayPx(k)?.inside||this.caseButton(k)?"pointer":"grab"},60)}}});let g=m=>{if(d.delete(m.pointerId)){if(n==="touch"){let w=this.displayPx(m)??{x:480/2,y:480/2};t.x.touch(2,w.x,w.y)}v(),(n!=="pinch"||d.size===0)&&(n=null,c=null)}};e.addEventListener("pointerup",g),e.addEventListener("pointercancel",g),this.allowZoom&&e.addEventListener("wheel",m=>{m.preventDefault(),this.zoom(Math.exp(m.deltaY*.0012))},{passive:!1}),e.addEventListener("keydown",m=>{let w={ArrowLeft:[.12,0],ArrowRight:[-.12,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[m.key],k={1:"front",2:"side",3:"back",4:"iso"};w?(m.preventDefault(),m.stopPropagation(),this.cam.yaw+=w[0],this.cam.pitch=Math.max(-1.45,Math.min(1.45,this.cam.pitch+w[1])),this.moved()):this.allowZoom&&["+","=","-"].includes(m.key)?this.zoom(m.key==="-"?1.1:.9):k[m.key]&&(m.stopPropagation(),this.setCam(k[m.key]))})}};var P={TAP:1,DOUBLE:2,SLEEP:3,WAKE:4,MENU_OPEN:5,MENU_CLOSE:6,MENU_PAGE:7,MENU_TICK:8,SETTINGS:9,AGENT_REQUEST:10,AGENT_DECISION:11,SHAKE:12,NOTE:13,SONG_END:14,MOOD:15,AGENT_DONE:16,EMOTION:17},yn=["none","chirp","trill","warm","question","surprise","sad","grumble","fanfare","wobble","sigh","shy"],wn={sing:0,volume_up:1,volume_down:2,mute:3,unmute:4,mute_toggle:5,brighter:6,darker:7},ht={left:0,middle:1,right:2},dt=[["kiro","$ npm install --save-exact vite",!1],["codex","EDIT src/app.ts",!1],["kiro","$ pytest -q tests/test_face.py",!1],["codex","mcp__github__create_pull_request",!1]],mt=[["kiro","$ git push origin main",!0],["codex","$ rm -rf build dist",!0],["kiro","$ sudo chown -R me /usr/local",!0]];var xn=["hue","sat","lum"];var pt=/^[a-z][a-z0-9_]{0,31}$/,De="aic-device-nvs",Le=6e3,kn=[{cmd:"unmute",re:/\b(unmute|ton (wieder )?an|sound on|stumm aus)\b/i},{cmd:"mute",re:/\b(mute|stumm|ton aus|sound off|ruhe|be quiet|silence)\b/i},{cmd:"brighter",re:/\b(heller|brighter|mehr licht|more light|helligkeit (hoch|rauf|mehr)|bright(ness)? up|turn up the (brightness|light))\b/i},{cmd:"darker",re:/\b(dunkler|darker|dimmer|dim|weniger licht|less light|helligkeit (runter|weniger)|bright(ness)? down|turn down the (brightness|light))\b/i},{cmd:"volume_up",re:/\b(lauter|louder|volume up|lautstärke (hoch|rauf|mehr)|turn (it )?up)\b/i},{cmd:"volume_down",re:/\b(leiser|quieter|softer|volume down|lautstärke (runter|weniger)|turn (it )?down)\b/i},{cmd:"sing",re:/\b(sing|singen|lied|song)\b/i}],ve=(s,e=4)=>Math.round(s*10**e)/10**e,Pe=s=>"#"+(s>>>0).toString(16).padStart(6,"0").slice(-6),N=s=>[...Array(s).keys()],_n=new TextDecoder;function ze(s){let e=parseInt(s.slice(1),16),t=(e>>16&255)/255,n=(e>>8&255)/255,i=(e&255)/255,o=Math.max(t,n,i),c=Math.min(t,n,i),d=o-c,v=(o+c)/2,g=0,m=0;return d>1e-6&&(m=v>.5?d/(2-o-c):d/(o+c),g=o===t?(n-i)/d+(n<i?6:0):o===n?(i-t)/d+2:(t-n)/d+4,g*=60),[g,m*100,v*100]}var be=class{constructor(){this.x=null,this.canvas=document.createElement("canvas"),this.canvas.width=480,this.canvas.height=480,this.canvas.className="face-screen",this.ctx=this.canvas.getContext("2d"),this.listeners=new Map,this.t=e=>e,this.baseline="",this.baseValues=null,this.motion={tx:0,ty:0,spin:0,rock:0,shake:0},this.ac=null,this.noteCursor=0,this.reqId=1,this.sampleIdx=0,this.riskyIdx=0,this.agentLines=[],this.forwardToDevice=!1,this.voiceName=localStorage.getItem("aic.voiceName")||"Dot",this.voiceLang="de-DE",this.voiceOn=!1,this.wakeUntil=0,this.listenedFromVoice=!1,this.recognizer=null,this.Recognition=window.SpeechRecognition||window.webkitSpeechRecognition,this.sym=null,this.stats={fps:0,grid:0,expr:"",mode:0}}on(e,t){return this.listeners.has(e)||this.listeners.set(e,new Set),this.listeners.get(e).add(t),()=>this.listeners.get(e).delete(t)}emit(e,t){this.listeners.get(e)?.forEach(n=>n(t))}status(e){this.lastStatus=e,this.emit("status",e)}audio(){this.ac??=new AudioContext}async load({wasmUrl:e="/dotface.wasm",standalone:t=!1}={}){let n=await fetch(e);if(!n.ok)throw new Error(`${await n.text()}
${this.t("engine.loadHint")}`);({instance:{exports:this.x}}=await WebAssembly.instantiateStreaming(n,{}));let i=this.x;if(i.init(Math.random()*2**32>>>0),this.raw={},!t)try{this.raw=await(await fetch("/api/faces")).json()}catch{}this.img=tt(i),this.baseline=JSON.stringify(this.exportJson()),this.baseValues=JSON.parse(this.baseline),this.restoreNvs(),this.bindTouch(),this.applyBrightness(),this.last=performance.now(),this.frames=0,this.statsAt=this.last,requestAnimationFrame(o=>this.frame(o)),t||(this.connectEvents(),window.companion={engine:i,parseVoice:(o,c)=>this.parseVoice(o,c),requestAgent:(...o)=>this.requestAgent(...o),runCommand:o=>this.runCommand(o),pressButton:o=>this.pressButton(o)}),this.emit("ready")}cstr(e){let t=new Uint8Array(this.x.memory.buffer,e),n=0;for(;t[n];)n++;return _n.decode(t.subarray(0,n))}params(){let e=this.x;return N(e.param_count()).map(t=>({i:t,name:this.cstr(e.param_name(t)),label:this.cstr(e.param_label(t)),min:e.param_min(t),max:e.param_max(t)}))}settings(){let e=this.x;return N(e.set_count()).map(t=>({i:t,name:this.cstr(e.set_name(t)),label:this.cstr(e.set_label(t)),min:e.set_min(t),max:e.set_max(t)}))}exprs(){return N(this.x.expr_count()).map(e=>this.cstr(this.x.expr_name(e)))}syms(){return N(this.x.sym_count()).map(e=>this.cstr(this.x.sym_name(e)))}emotions(){return N(this.x.emotion_count()).map(e=>this.cstr(this.x.emotion_name(e)))}causes(){return N(this.x.cause_count()).map(e=>this.cstr(this.x.cause_name(e)))}showEmotion(e){this.audio(),this.x.show_emotion(e,0)}cause(e){this.audio(),this.x.cause(e)}presets(){return N(this.x.preset_count()).map(e=>[this.cstr(this.x.preset_name(e)),Pe(this.x.preset_color(e))])}settingIndex(e){return this.settings().find(t=>t.name===e)?.i??-1}getSetting(e){return this.x.set_get(this.settingIndex(e))}color(){return Pe(this.x.get_color())}identities(){return N(this.x.identity_count()).map(e=>({i:e,name:this.cstr(this.x.identity_name(e)),organic:!!this.x.identity_organic(e)}))}identity(){return Math.round(this.getSetting("identity"))}exportJson(){let e=this.x,t={color:Pe(e.get_color())};for(let v of this.settings())t[v.name]=ve(e.set_get(v.i));let n={},i=this.params(),o=this.exprs();o.forEach((v,g)=>{n[v]=Object.fromEntries(i.map(m=>[m.name,ve(e.id_expr_get(0,g,m.i))]))});let c={};Object.entries(this.raw?.identities??{}).forEach(([v,g],m)=>{let{expressions:w,...k}=g,T={};m>0&&o.forEach((M,O)=>{for(let E of i){let L=n[M][E.name];g.scale?.[E.name]!==void 0&&(L*=g.scale[E.name]),g.face?.[E.name]!==void 0&&(L=g.face[E.name]),L=Math.min(E.max,Math.max(E.min,L));let ee=ve(e.id_expr_get(m,O,E.i));Math.abs(ee-ve(L))>1e-4&&((T[M]??={})[E.name]=ee)}}),c[v]={...k,expressions:T}});let d={};return this.syms().forEach((v,g)=>{d[v]=N(e.sym_h(g)).map(m=>N(e.sym_w(g)).map(w=>e.sym_get(g,w,m)?"#":".").join(""))}),{...this.raw,settings:t,expressions:n,symbols:d,identities:c}}saveNvs(){clearTimeout(this.nvsT),this.nvsT=setTimeout(()=>{let e=this.x,t={};for(let n of this.settings())t[n.name]=e.set_get(n.i);try{localStorage.setItem(De,JSON.stringify({color:e.get_color(),settings:t}))}catch{}},250)}restoreNvs(){let e=null;try{e=JSON.parse(localStorage.getItem(De))}catch{}if(!e?.settings)return;let t=this.x;Number.isFinite(e.color)&&t.set_color(e.color>>>0);for(let n of this.settings()){let i=e.settings[n.name];Number.isFinite(i)&&t.set_set(n.i,Math.min(n.max,Math.max(n.min,i)))}this.applyBrightness()}clearNvs(){clearTimeout(this.nvsT),localStorage.removeItem(De)}setRound(e){this.x?.set_round(e?1:0)}isDirty(){return!!this.x&&JSON.stringify(this.exportJson())!==this.baseline}hasUnkeptEdits(){if(!this.x)return!1;let{expressions:e,symbols:t,identities:n}=this.exportJson(),i=JSON.parse(this.baseline);return JSON.stringify({expressions:e,symbols:t,identities:n})!==JSON.stringify({expressions:i.expressions,symbols:i.symbols,identities:i.identities})}updateDirty(){let e=this.isDirty();return this.emit("dirty",e),e}async save(e=this.exportJson(),t=this.t("save.saved")){try{let i=await(await fetch("/api/faces",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(e)})).json();if(!i.ok)throw new Error(i.error);this.raw=e,this.baseline=JSON.stringify(this.exportJson()),this.clearNvs(),this.updateDirty(),this.emit("banner",{title:this.t("save.regenerating",{message:t}),text:i.warnings?.join(`
`)??""})}catch(n){this.emit("banner",{title:this.t("save.failed"),text:n.message,error:!0}),this.updateDirty()}}volume(){return this.x.output_volume()/100}voice(){let e=this.x;return{wave:["sine","triangle","square"][e.voice_wave()]??"sine",pitch:e.voice_pitch(),tempo:e.voice_tempo()}}sweep(e,t,n,i=0){let o=this.ac;if(!o)return;let c=this.voice(),d=o.currentTime+i*c.tempo/1e3,v=n*c.tempo/1e3,g=o.createOscillator(),m=o.createGain();g.type=c.wave,g.frequency.setValueAtTime(e*c.pitch,d),g.frequency.exponentialRampToValueAtTime(t*c.pitch,d+v);let w=this.volume()*.25*(c.wave==="square"?.4:1);m.gain.setValueAtTime(0,d),m.gain.linearRampToValueAtTime(w,d+.005),m.gain.setValueAtTime(w,d+v-.008),m.gain.linearRampToValueAtTime(0,d+v),g.connect(m).connect(o.destination),g.start(d),g.stop(d+v+.02)}sound(e){let t=(...c)=>this.sweep(...c),n=()=>{t(1300,1500,60),t(1700,1900,60,90)},i=()=>t(1800,1800,18);({[P.TAP]:()=>t(900,1600,70),[P.DOUBLE]:n,[P.SLEEP]:()=>t(1100,450,260),[P.WAKE]:()=>t(500,1300,200),[P.MENU_OPEN]:()=>t(1e3,1e3,45),[P.MENU_CLOSE]:n,[P.MENU_PAGE]:i,[P.MENU_TICK]:i,[P.AGENT_REQUEST]:()=>{t(880,880,90),t(1320,1320,120,150)},[P.AGENT_DONE]:()=>{t(1568,1568,120),t(1047,1047,240,165)},yes:()=>{t(1e3,1500,60),t(1500,2e3,80,80)},no:()=>t(700,450,160),chirp:()=>t(900,1600,70),trill:()=>{t(1400,1900,50),t(1900,1500,50,65)},warm:()=>{t(660,740,140),t(880,990,180,180)},question:()=>{t(800,800,90),t(900,1350,140,120)},surprise:()=>t(500,1300,200),sad:()=>{t(620,440,190),t(500,300,260,230)},grumble:()=>{t(420,260,110),t(470,230,190,160)},fanfare:()=>{t(1568,1568,120),t(1047,1047,240,165)},wobble:()=>{t(1200,700,160),t(900,400,200,180)},sigh:()=>t(700,420,380),shy:()=>{t(1500,1200,50),t(1300,900,70,65)}})[e]?.()}singNote(e,t){let n=this.ac;if(!n)return;let i=Math.max(n.currentTime+.01,this.noteCursor);if(this.noteCursor=i+t/1e3,!e)return;let o=Math.max(.03,(t-20)/1e3),c=n.createOscillator(),d=n.createGain(),v=n.createOscillator(),g=n.createGain(),m=this.voice();e*=m.pitch,c.type=m.wave==="sine"?"triangle":m.wave,c.frequency.setValueAtTime(e*.944,i),c.frequency.linearRampToValueAtTime(e,i+.035),v.frequency.value=6,g.gain.setValueAtTime(0,i),g.gain.setValueAtTime(e*.012,i+.035),v.connect(g).connect(c.frequency);let w=this.volume()*.28*(m.wave==="square"?.4:1);d.gain.setValueAtTime(0,i),d.gain.linearRampToValueAtTime(w,i+.012),d.gain.setValueAtTime(w,i+Math.max(.013,o-.04)),d.gain.linearRampToValueAtTime(0,i+o),c.connect(d).connect(n.destination);for(let k of[c,v])k.start(i),k.stop(i+o+.02)}applyBrightness(){this.canvas.style.filter=`brightness(${this.x.output_brightness()/100})`}feedImu(){let e=this.motion,t=9.81,n=e.tx*t,i=e.ty*t,o=Math.sqrt(Math.max(0,t*t-n*n-i*i)),c=0;e.spin>0&&(c=110,e.spin--),e.rock>0&&(c=(Math.floor(e.rock/8)%2?1:-1)*260,e.rock--),e.shake>0&&(n+=(e.shake%2?1:-1)*22,e.shake--),this.x.imu(n,i,o,0,c,0)}setPaused(e){this.paused=!!e}frame(e){if(this.paused){this.last=e,requestAnimationFrame(i=>this.frame(i));return}let t=this.x,n=Math.min(100,Math.max(1,Math.round(e-this.last)));this.last=e,this.feedImu(),t.update(n),nt(t,this.ctx,this.img);for(let i=t.poll_event();i;i=t.poll_event()){if(this.sound(i),i===P.SETTINGS&&(this.applyBrightness(),this.saveNvs(),t.event_value()&9&&(this.emit("settings"),this.updateDirty())),i===P.NOTE&&this.singNote(t.event_value(),t.event_id()),i===P.SONG_END&&(this.noteCursor=0,this.status("")),i===P.EMOTION){let o=yn[t.event_id()];o&&o!=="none"&&this.sound(o),this.emit("emotion",t.event_value())}if(i===P.AGENT_DECISION){let o=t.event_value()===1;this.sound(o?"yes":"no"),this.logAgent(this.t(o?"agent.allowedOnDevice":"agent.deniedOnDevice",{id:t.event_id()})),this.emit("agentDecision",o)}}this.frames++,e-this.statsAt>500&&(this.stats={fps:Math.round(this.frames*1e3/(e-this.statsAt)),grid:t.grid_w(),expr:this.exprs()[t.get_expression()],mode:t.get_mode()},this.frames=0,this.statsAt=e,this.emit("stats",this.stats)),requestAnimationFrame(i=>this.frame(i))}pointerPos(e){let t=this.canvas.getBoundingClientRect();return[Math.round(Math.min(479,Math.max(0,(e.clientX-t.left)*480/t.width))),Math.round(Math.min(479,Math.max(0,(e.clientY-t.top)*480/t.height)))]}bindTouch(){let e=this.canvas;e.addEventListener("pointerdown",t=>{this.audio(),e.setPointerCapture(t.pointerId),this.x.touch(0,...this.pointerPos(t))}),e.addEventListener("pointermove",t=>{t.buttons&&this.x.touch(1,...this.pointerPos(t))});for(let t of["pointerup","pointercancel"])e.addEventListener(t,n=>this.x.touch(2,...this.pointerPos(n)))}setMode(e){this.x.set_mode(e)}poke(){this.audio(),this.x.poke(),this.sound(P.TAP)}toggleMenu(){this.audio(),this.x.menu_is_open()?this.x.menu_close():this.x.menu_open(0)}pressButton(e){this.audio(),this.x.button(ht[e])}holdButton(e){this.audio(),this.x.button_hold(ht[e])}controls(){let e=this.x,t=(i,o)=>this.cstr(i(o)),n=N(e.input_count()).map(i=>t(e.input_name,i));return N(e.context_count()).map(i=>({ctx:t(e.context_name,i),cells:n.map((o,c)=>({input:o,action:t(e.action_name,e.control_action(i,c))}))}))}shake(){this.audio(),this.motion.shake=6}spin(){this.audio(),this.motion.spin=15,this.status(this.t("events.spinStatus"))}rock(){this.audio(),this.motion.rock=170,this.status(this.t("events.rockStatus"))}tilt(e,t){this.motion.tx=e,this.motion.ty=t}setAudioLevel(e){this.x.set_audio_level(e<0?-1:e)}sing(){this.audio();let e=!!this.x.sing();return this.status(e?this.t("events.singing"):this.t("events.singBlocked")),e}agentStatus(e){e===2&&this.audio(),this.x.agent_status(e),this.status(this.t(e===1?"agent.working":"agent.done")),this.logAgent(this.t(e===1?"agent.logWorking":"agent.logDone"))}runCommand(e){this.audio();let t=e==="sing"?this.sing():!!this.x.command(wn[e]);return this.forwardToDevice&&fetch("/api/device-command",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({command:e})}).then(n=>n.json()).then(n=>{n.ok||this.status(this.t("device.error",{error:n.error??this.t("device.unreachable")}))}).catch(()=>this.status(this.t("device.noBridge"))),t}logAgent(e){this.agentLines.unshift(`${new Date().toLocaleTimeString()}  ${e}`),this.agentLines.length=Math.min(this.agentLines.length,8),this.emit("agentLog",[...this.agentLines])}writeCString(e,t,n){let i=new TextEncoder().encode(n).slice(0,t-1),o=new Uint8Array(this.x.memory.buffer,e,t);o.set(i),o[i.length]=0}requestAgent(e,t,n){this.audio();let i=this.x;this.writeCString(i.agent_buffer(),16,e),this.writeCString(i.text_buffer(),i.text_buffer_len(),t);let o=this.reqId++,c=i.agent_request(o,n?1:0),d=this.t(["agent.result.full","agent.result.auto","agent.result.denied","agent.result.waiting"][c]);this.logAgent(`#${o} ${e}: ${t} \u2192 ${d}`),this.status(`${e}: ${t} \u2192 ${d}${c===3?` \xB7 ${this.t("agent.swipeHint")}`:""}`),c===1&&this.sound("yes")}sampleRequest(){this.requestAgent(...dt[this.sampleIdx++%dt.length])}riskyRequest(){this.requestAgent(...mt[this.riskyIdx++%mt.length])}queueRequests(){for(let e=0;e<3;e++)this.sampleRequest();this.status(this.t("events.queueStatus"))}setVoiceName(e){this.voiceName=e.trim()||"Dot",localStorage.setItem("aic.voiceName",this.voiceName),this.wakeUntil=0}setVoiceLang(e){this.voiceLang=e,this.voiceOn&&(this.setVoice(!1),this.setVoice(!0))}parseVoice(e,t){let n=this.voiceName.split(/\s+/).map(v=>v.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("\\s+"),i=new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:hi|hey|hallo)[\\s,]+${n}(?![\\p{L}\\p{N}])`,"iu").exec(e),o=t<this.wakeUntil;if(!i&&!o)return[!1,null];let c=i?e.slice(i.index+i[0].length):e,d=kn.find(v=>v.re.test(c));return[!!i,d?d.cmd:null]}setVoice(e){let t=this.x;if(this.voiceOn=e,this.emit("voice",e),!e){this.wakeUntil=0,this.recognizer?.stop(),this.listenedFromVoice&&(t.set_mode(0),this.listenedFromVoice=!1),this.status(this.t("voice.off"));return}this.audio();let n=this.recognizer=new this.Recognition;n.lang=this.voiceLang,n.continuous=!0,n.interimResults=!1,n.onresult=i=>{let o=i.results[i.results.length-1][0].transcript.trim(),c=performance.now(),[d,v]=this.parseVoice(o,c);if(!d&&!v&&c>=this.wakeUntil){this.status(this.t("voice.ignored",{said:o,name:this.voiceName}));return}if(v){this.wakeUntil=0,this.listenedFromVoice&&(t.set_mode(0),this.listenedFromVoice=!1);let g=this.runCommand(v);this.status(this.t(g?"voice.command":"voice.commandBlocked",{said:o,cmd:v}))}else d?(this.wakeUntil=c+Le,t.get_mode()===0&&(t.set_mode(1),this.listenedFromVoice=!0),this.status(this.t("voice.listening",{name:this.voiceName,seconds:Le/1e3})),setTimeout(()=>{performance.now()>=this.wakeUntil&&this.listenedFromVoice&&(t.set_mode(0),this.listenedFromVoice=!1)},Le+50)):this.status(this.t("voice.noCommand",{said:o}))},n.onerror=i=>{this.status(this.t("voice.error",{error:i.error})),(i.error==="not-allowed"||i.error==="service-not-allowed")&&this.setVoice(!1)},n.onend=()=>{this.voiceOn&&n.start()},n.start(),this.status(this.t("voice.hint",{name:this.voiceName}))}showExpression(e){this.x.get_mode()!==0&&this.x.set_mode(0),this.x.set_expression(e,0),this.x.activity()}setExpressionParam(e,t,n){this.x.expr_set(e,t,n),this.x.get_expression()!==e&&this.showExpression(e),this.x.activity(),this.updateDirty()}newExpression(e,t){let n=this.exprs();if(!pt.test(t)||n.includes(t))return!1;let i=this.exportJson();return i.expressions[t]={...i.expressions[n[e]]},this.save(i,this.t("expr.created",{name:t})),!0}setSetting(e,t){let n=this.x;xn.includes(e)&&n.set_set(this.settingIndex("custom_color"),1),n.set_set(this.settingIndex(e),t),e==="brightness"&&this.applyBrightness(),this.saveNvs(),this.emit("settings"),this.updateDirty()}setPresetColor(e){this.x.set_set(this.settingIndex("custom_color"),0),this.x.set_color(parseInt(e.slice(1),16)),this.saveNvs(),this.emit("settings"),this.updateDirty()}setCustomColor(e){let[t,n,i]=ze(e);this.x.set_set(this.settingIndex("hue"),t),this.x.set_set(this.settingIndex("sat"),n),this.x.set_set(this.settingIndex("lum"),i),this.x.set_set(this.settingIndex("custom_color"),1),this.saveNvs(),this.emit("settings"),this.updateDirty()}loadSymbol(e){let t=this.x,n=t.sym_max(),i={s:e,w:t.sym_w(e),h:t.sym_h(e),bits:new Uint8Array(n*n),max:n};for(let o=0;o<i.h;o++)for(let c=0;c<i.w;c++)i.bits[o*n+c]=t.sym_get(e,c,o);return i}commitSymbol(e){let t=this.x,n=t.sym_max(),i=new Uint8Array(t.memory.buffer,t.sym_buffer(),n*n);for(let o=0;o<e.h;o++)for(let c=0;c<e.w;c++)i[o*e.w+c]=e.bits[o*n+c];t.sym_commit(e.s,e.w,e.h),this.updateDirty()}showSymbol(e){this.x.spawn_symbol(e)}newSymbol(e){let t=this.syms();if(!pt.test(e)||t.includes(e))return!1;let n=this.exportJson();return n.symbols[e]=Array(8).fill("........"),this.save(n,this.t("sym.created",{name:e})),!0}connectEvents(){let e=new EventSource("/events");e.onmessage=t=>{let n=JSON.parse(t.data);n.type==="reload"?(this.updateDirty(),this.hasUnkeptEdits()?this.emit("banner",{title:this.t("reload.rebuilt"),action:{label:this.t("reload.reloadLose"),run:()=>location.reload()}}):location.reload()):n.type==="status"&&!n.ok&&this.emit("banner",{title:this.t("reload.buildError"),text:n.output,error:!0}),this.emit("server",n)}}};var ft={"app.name":"AI Companion Creator","app.short":"Creator","nav.label":"Creator view","nav.face":"Face","nav.case":"Case","header.language":"Language","header.languageSystem":"System ({lang})","header.dark":"Dark mode","header.toLight":"Switch to light mode","header.toDark":"Switch to dark mode","header.reduced":"Reduced motion","header.reducedSystem":"Reduced motion is enabled by your system","header.reducedOn":"Disable reduced motion","header.reducedOff":"Enable reduced motion","header.panel":"Inspector","header.panelShow":"Show inspector","header.panelHide":"Hide inspector","header.panelClose":"Close inspector","common.close":"Close","common.cancel":"Cancel","common.create":"Create","common.name":"Name","common.loading":"Loading\u2026","engine.loading":"Loading the face engine\u2026","engine.loadFailed":"The face engine could not be loaded","engine.loadHint":"Hint: npm run setup, then npm run preview","save.unsaved":"Unsaved","save.discard":"Discard","save.discardConfirm":"Discard all unsaved changes?","save.save":"Save to firmware","save.saved":"Saved","save.regenerating":"{message}. Regenerating firmware sources\u2026","save.failed":"Saving failed","reload.rebuilt":"The engine was rebuilt","reload.reloadLose":"Reload (unsaved changes are lost)","reload.buildError":"Build error","face.stage":"Device preview","face.screen":"Companion display. Tap, double tap, long press or swipe.","face.view":"View","face.viewDevice":"Device 2.16","face.viewCase":"In the case (3D)","face.viewCaseHint":"Face in the printed TPU case (1.75C, round display), rotatable. Shape from the Case view.","face.keys":"Hardware buttons (keys 1 / 2 / 3)","face.keyLeft":"Left button: quieter, on a request No","face.keyMiddle":"Middle button: mute on or off","face.keyRight":"Right button: louder, on a request Yes","face.modes":"Mode","face.mode.0":"Idle","face.mode.1":"Listening","face.mode.2":"Speaking","face.mode.3":"Sleeping","face.poke":"Poke","face.menu":"Menu","face.audio":"Audio level","face.audioAuto":"auto","face.stats":"{fps} fps \xB7 grid {grid}\xD7{grid} \xB7 expression: {expr} \xB7 mode: {mode}","face.gestures":"Controls","events.label":"Simulate events","events.request":"Agent asks","events.risky":"Risky request","events.queue":"3 requests","events.working":"Agent working","events.done":"Agent done","events.sing":"Sing","events.shake":"Shake","events.spin":"Turn","events.spinHint":"Turn the device away to the right (gyro about the vertical axis)","events.rock":"Rock","events.rockHint":"Rock it wildly back and forth","events.voice":"Voice command","events.voiceHint":"Browser speech recognition (in Chrome the audio goes through Google servers).","events.voiceUnsupported":"Speech recognition is not supported by this browser (use Chrome or Edge).","events.voiceName":"Name","events.voiceLang":"Recognition language","events.toDevice":"Send to device","events.toDeviceHint":"Also send commands to the real device through the bridge","events.spinStatus":"Turned away: the eyes still look at you for a moment","events.rockStatus":"Rocking: first sad, then angry","events.queueStatus":"3 requests: the number at the bottom counts down with every decision.","events.singing":"\u266A singing","emo.title":"Emotions","emo.current":"Now: {name}","emo.emotion":"Emotion","emo.show":"Show","emo.cause":"Cause","emo.trigger":"Trigger","emotion.neutral":"Neutral","emotion.content":"Content","emotion.joy":"Joy","emotion.excited":"Excited","emotion.love":"Affection","emotion.proud":"Proud","emotion.curious":"Curious","emotion.thinking":"Thinking","emotion.surprised":"Surprised","emotion.worried":"Worried","emotion.sad":"Sad","emotion.angry":"Angry","emotion.embarrassed":"Embarrassed","emotion.dizzy":"Dizzy","emotion.bored":"Bored","cause.tap":"Tap","cause.double_tap":"Double tap","cause.stroke":"Stroke","cause.shake":"Shake","cause.rock_sad":"Rocking (sad)","cause.rock_angry":"Rocking (angry)","cause.wake":"Wake up","cause.menu_close":"Menu closed","cause.agent_auto":"Agent auto-allowed","cause.agent_allow":"Agent allowed","cause.agent_deny":"Agent denied","cause.agent_working":"Agent working","cause.agent_done":"Agent done","cause.song_end":"Song finished","cause.voice_unclear":"Voice unclear","cause.idle_curious":"Idle: look around","cause.idle_content":"Idle: content","cause.idle_bored":"Idle: bored","events.singBlocked":"Singing is not possible right now (menu or agent request open).","agent.working":"Agent working","agent.done":"Agent done","agent.logWorking":"Status: working","agent.logDone":"Status: done","agent.allowedOnDevice":"#{id} allowed (on the device)","agent.deniedOnDevice":"#{id} denied (on the device)","agent.result.full":"no decision (queue full)","agent.result.auto":"allowed automatically","agent.result.denied":"denied","agent.result.waiting":"waiting for a swipe","agent.swipeHint":"right = allow, left = deny","device.error":"Device: {error} (is the bridge running?)","device.unreachable":"not reachable","device.noBridge":"Device: bridge not reachable (start the bridge)","voice.off":"Voice command off.","voice.ignored":"heard: \u201C{said}\u201D (ignored without \u201CHi {name}\u201D)","voice.command":"heard: \u201C{said}\u201D \u2192 {cmd}","voice.commandBlocked":"heard: \u201C{said}\u201D \u2192 {cmd} (not possible right now)","voice.listening":"\u201CHi {name}\u201D recognised, listening\u2026 ({seconds} s)","voice.noCommand":"heard: \u201C{said}\u201D (no command)","voice.error":"Speech recognition: {error}","voice.hint":"Say \u201CHi {name}, louder / quieter / mute / brighter / darker / sing\u201D (browser speech recognition)","tabs.label":"Face assets","tabs.expr":"Expressions","tabs.look":"Look & settings","tabs.sym":"Symbols","tabs.sim":"Simulation","expr.new":"New expression (copy)","expr.newTitle":"New expression","expr.newHint":"Copy of \u201C{from}\u201D. Name: a\u2013z, 0\u20139, _","expr.created":"Expression \u201C{name}\u201D created","expr.invalid":"Invalid or duplicate name","expr.changed":"changed","look.color":"Colour","look.colorPicker":"Free colour","look.preset":"Colour {name}","look.note":"These values become the firmware defaults. What is changed in the device menu stays stored there and takes precedence.","sym.width":"Width","sym.height":"Height","sym.clear":"Clear","sym.show":"Show on the face","sym.new":"New symbol","sym.newTitle":"New symbol","sym.newHint":"Name: a\u2013z, 0\u20139, _","sym.created":"Symbol \u201C{name}\u201D created","sym.editor":"Pixel editor","sym.dot":"Dot {x}/{y}","sim.motion":"Motion (IMU)","sim.tiltX":"Tilt left/right","sim.tiltY":"Tilt forward/back","sim.level":"Level","sim.spin":"Turn (wakes up)","sim.shake":"Shake","sim.agent":"AI agent","sim.agentName":"Agent","sim.command":"Command","sim.risky":"Risky (always ask)","sim.send":"Send request","sim.note":"On the device: swipe right = allow, swipe left = deny. Mode (ask / automatic) in the menu under AGENT or under Look & settings.","case3d.label":"TPU case in 3D. Drag next to the display to rotate, scroll to zoom. Tap and swipe on the display like on the device. Click the case buttons, hold to repeat.","case3d.views":"3D view","case3d.front":"Front","case3d.side":"Side","case3d.back":"Back","case3d.iso":"Oblique","case3d.posed":"Standing","case3d.recheck":"Check again","case3d.recheckHint":"The generator checks the print geometry and recomputes the standing pose","case3d.checking":"The generator is checking the print geometry\u2026","case3d.checkFailed":"Check not possible: {error}","case3d.checkOk":"Check passed","case3d.checkWarn":"Please check","case3d.contextLost":"Graphics context lost, restoring\u2026","case3d.contextRestored":"Graphics restored.","case3d.keyRight":"Top button: louder \xB7 on a request Yes","case3d.keyLeft":"Bottom button: quieter \xB7 on a request No","case.noWebgl":"WebGL2 is not supported by this browser.","case.stage":"3D view of the shape","case.hint":"Drag a shape to move it \xB7 drag next to it to rotate \xB7 Shift or right drag = pan \xB7 wheel = zoom \xB7 arrows move the selection (Shift = 0.1 mm)","case.views":"View","case.view.front":"Front","case.view.side":"Side","case.view.top":"Top","case.view.iso":"3D","case.undo":"Undo","case.redo":"Redo","case.template":"Template","case.templateChoose":"Choose\u2026","case.template.A":"K standing \xB7 A (full mantle + hemisphere)","case.template.H":"K standing \xB7 \xBD (half mantle in the hemisphere)","case.template.B":"K standing \xB7 B (all in the hemisphere)","case.template.N":"N (body only)","case.exportJson":"Save JSON","case.importJson":"Load JSON","case.importFailed":"The file could not be read: {error}","case.png":"PNG","case.build":"Create print file","case.buildHint":"Create and check the print file (3MF, 0.35 mm) with the generator","case.building":"Generator running (about 15 s)\u2026","case.buildPass":"Check passed","case.buildCheck":"Please check","case.buildSummary":"wall \u2265 {wall} mm \xB7 {size} mm \xB7 ~{mass} g \xB7 {stands}","case.stands":"stands","case.standsNot":"does not stand on its own","case.download3mf":"Download 3MF","case.report":"Check report","case.buildError":"Error: {error}","case.add":"Add shapes","case.scene":"Scene","case.sceneList":"Shapes in the scene","case.rule":"Rule","case.material":"Material (view)","case.shell":"Main shell","case.sketch":"Sketch underlay","case.props":"Properties","case.propsOf":"Properties \xB7 {name}","case.noSelection":"No shape selected.","case.mirrored":"\xD72","case.cut":"Hollow","shape.kugel":"Sphere","shape.oval":"Oval","shape.halbkugel":"Hemisphere","shape.dreieck":"Triangle","shape.kapsel":"Capsule","shape.box":"Box","shape.scheibe":"Disc","dim.radius":"Radius","dim.radiusX":"Radius X","dim.radiusY":"Radius Y","dim.radiusZ":"Radius Z","dim.depth":"Depth","dim.width":"Width","dim.height":"Height","dim.length":"Length","dim.thickness":"Thickness","g.K":"K (1/mm)","g.blend":"Merge (off = hard edges)","g.device":"Show device","g.grid":"Grid 10 mm","g.core":"Main shell + window","g.form":"Form","g.formHull":"Front mantle + hemisphere","g.formOff":"Mantle only (cylinder)","g.frontLen":"Front mantle","g.frontA":"Full front mantle (A)","g.frontHalf":"Half front mantle","g.frontB":"No front mantle (B)","g.wall":"Wall","g.lip":"Front rim","g.bezel":"Display rim","g.roundFront":"Front rounding","g.roundBack":"Back rounding","g.blendShell":"Transition","g.radiusPlus":"Radius +","g.anchorOffset":"Module offset","g.openings":"Openings","g.ports":"Holes + buttons (USB-C, mics, speaker, buttons)","g.btnHeight":"Button height","g.groove":"Groove depth","g.lanyard":"Eyelet on top (lanyard)","g.backHole":"Opening at the back (to push the device out)","g.backHoleD":"Back \xD8","g.hullHelp":"Front mantle = how long the cylinder in front of the hemisphere is (A = full, B = 0). The radius is computed from the real device profile so the wall holds everywhere. Modules aligned to the seam sit on the seam, for B by the offset behind the front.","g.offHelp":"Front rim = how far the shell stands in front of the glass, display rim = how far it reaches over the glass. A 0.8 mm minimum wall around the device always stays.","info.min":"Minimum shell \xD8 {d} \xD7 {depth} mm","info.offModules":"modules at the back of the mantle","info.hull":"\xD8 {d} \xB7 depth {depth} mm (mantle {len} + hemisphere r {r}) \xB7 window \xD8 {win} \xB7 {min} \xB7 modules {where}","info.onSeam":"on the seam","info.behindFront":"{mm} mm behind the front","info.back":"Back opening \xD8 {d}, {depth} mm deep to the device \xB7 ","info.buttons":"Buttons: ","info.button":"{which}: {h} mm above the base shape, groove {g} mm, plunger {p} mm","info.top":"top","info.bottom":"bottom","m.kind":"Material","m.opaque":"TPU 95A (opaque)","m.clear":"TPU transparent (milky)","m.color":"Colour","m.swatches":"Filament colours","m.clarity":"Clarity","m.gloss":"Gloss","m.note":"View only. Transparent TPU prints milky and translucent, not glass clear.","filament.Natur":"Natural","filament.Wei\xDF":"White","filament.Schwarz":"Black","filament.Grau":"Grey","filament.Rot":"Red","filament.Orange":"Orange","filament.Gelb":"Yellow","filament.Gr\xFCn":"Green","filament.Blau":"Blue","filament.Rosa":"Pink","filament.Klar":"Clear","filament.Transp. Gelb":"Transl. yellow","filament.Transp. Blau":"Transl. blue","filament.Transp. Gr\xFCn":"Transl. green","filament.Transp. Rot":"Transl. red","p.type":"Type","p.effect":"Effect","p.add":"Add","p.cut":"Hollow (subtract)","p.mirror":"Mirror (left + right)","p.anchor":"Align to the seam (Z relative)","p.position":"Position (mm)","p.positionSeam":"Position (mm) \xB7 Z = distance to the seam, + = forwards","p.size":"Size (mm)","p.rotation":"Rotation (\xB0)","p.shape":"Shape","p.hollow":"Hollow","p.round":"Rounding","p.soft":"Softness","p.skew":"Apex \u2194","p.taper":"Thin apex","p.duplicate":"Duplicate","p.delete":"Delete","sk.choose":"Choose image","sk.remove":"Remove","sk.width":"Width mm","sk.x":"Centre X","sk.y":"Centre Y","sk.opacity":"Opacity","sk.help":"Lies behind the shape and fits in every straight view. Choose the width so that the body circle measures 63 mm.","param.eye_x":"Eyes: spacing","param.eye_y":"Eyes: position Y","param.eye_w":"Eyes: width","param.eye_h":"Eyes: height","param.eye_round":"Eyes: rounding","param.eye_bend":"Eyes: bend","param.eye_ring":"Eyes: hollow (ring)","param.lid_top":"Lid top","param.lid_tilt":"Lid tilt","param.lid_bot":"Lid bottom (smile)","param.pupil":"Pupil: size","param.pupil_slit":"Pupil: slit","param.pupil_angle":"Pupil: angle","param.pupil_dot":"Pupil: highlight","param.star":"Star shape","param.mouth_y":"Mouth: position Y","param.mouth_w":"Mouth: width","param.mouth_h":"Mouth: height","param.mouth_bend":"Mouth: bend","param.mouth_ring":"Mouth: hollow","param.blink_rate":"Blinking: rate","param.energy":"Energy (glances)","param.bob":"Bobbing","set.glow":"Glow","set.streak":"Row merging","set.dot_size":"Dot size","set.bg_dots":"Unlit dots","set.hot_core":"Hot core","set.vignette":"Edge darkening","set.pitch":"Dot pitch (px)","set.custom_color":"Custom colour (HSL)","set.hue":"Hue H (\xB0)","set.sat":"Saturation S (%)","set.lum":"Lightness L (%)","set.brightness":"Display brightness","set.volume":"Volume","set.agent_auto":"Agent: confirm automatically","header.left":"Controls","header.leftShow":"Show controls","header.leftHide":"Hide controls","header.leftClose":"Close controls","sim.custom":"Own request\u2026","sim.customTitle":"Own agent request","sim.log":"Agent log","sim.voice":"Voice & sound","case.file":"File","case.addShape":"Shape","header.float":"Floating panels","header.dock":"Dock panels","expr.pick":"Expression","expr.params":"Parameters \xB7 {name}","look.dots":"Dots","look.device":"Device","sym.pick":"Symbol","sym.editTitle":"Edit \xB7 {name}","controls.intro":"Device controls, straight from the engine table. Every input does exactly one thing per situation. Voice: \u201CHi NAME\u201D, then louder, quieter, mute, sound on, brighter, darker, sing.","controls.now":"active now","controls.ctx.request":"Agent request","controls.ctx.menu_sub":"Menu, sub page (H/S/L)","controls.ctx.menu":"Menu","controls.ctx.asleep":"Asleep","controls.ctx.face":"Face","controls.in.tap":"Tap","controls.in.double_tap":"Double tap","controls.in.long_press":"Long press","controls.in.drag_v":"Drag up/down","controls.in.drag_h":"Swipe left/right","controls.in.stroke":"Stroke back and forth","controls.in.btn_left":"Left button","controls.in.btn_right":"Right button","controls.in.btn_middle":"Middle button","controls.in.btn_left_hold":"Hold left button","controls.in.btn_right_hold":"Hold right button","controls.in.shake":"Shake","controls.in.rock":"Rock hard","controls.in.move":"Move, lift","controls.act.none":"nothing","controls.act.poke":"Reaction","controls.act.wake":"Wake up","controls.act.face_double":"Top: heart, bottom: sing","controls.act.pet":"Content, then affection","controls.act.menu_open":"Open the menu","controls.act.brightness":"Brightness (up = brighter)","controls.act.volume_down":"Quieter","controls.act.volume_up":"Louder","controls.act.mute_toggle":"Mute on/off","controls.act.menu_tap":"Next option, with HSL: open H, S or L","controls.act.menu_back":"Back","controls.act.menu_close":"Close the menu","controls.act.menu_value":"Change the value","controls.act.menu_swipe":"Change the page","controls.act.request_allow":"Allow","controls.act.request_deny":"Deny","controls.act.request_swipe":"Right allows, left denies","controls.act.request_scroll":"Scroll the text","controls.act.shake_react":"Wake up, dizzy","controls.act.shake_wake":"Wake up","controls.act.rock_react":"Sad, then angry","look.identity":"Companion","look.identityNote":'Each identity has its own eyes, mimik and voice (faces.json "identities"). The Expressions tab edits the selected one.',"expr.identity":"Values of the identity {name}. For DOT these are the base values; for the others differences are saved as their own values.","set.identity":"Companion","set.rest":"Rest: display off after (min asleep)","design.label":"Form: {name}","design.forms":"Saved forms","design.none":"No form saved yet.","design.unsaved":"Unsaved form","design.default":"Default","design.save":"Save","design.saveAs":"Save as \u2026","design.saveAsHint":"The form is saved in the project (enclosure/editor/designs) and can be opened again at any time.","design.name":"Name","design.overwrite":"\u201C{name}\u201D already exists. Overwrite it?","design.saved":"\u201C{name}\u201D saved.","design.makeDefault":"Use as default","design.makeDefaultHint":"\u201C{name}\u201D becomes the form of the website preview, and the favicon, website logo and app icons are generated from it (about 20 s).","design.making":"Generating icons \u2026","design.madeDefault":"\u201C{name}\u201D is now the default. Icons and website preview are updated.","design.delete":"Delete","design.deleteConfirm":"Delete \u201C{name}\u201D?","design.discard":"Discard unsaved changes to this form?","design.discardUnsaved":"The current form is not saved. Switch anyway?","design.failed":"Error: {error}"};var gt={"app.name":"AI Companion Creator","app.short":"Creator","nav.label":"Creator-Ansicht","nav.face":"Gesicht","nav.case":"Geh\xE4use","header.language":"Sprache","header.languageSystem":"System ({lang})","header.dark":"Dunkelmodus","header.toLight":"Zum hellen Modus wechseln","header.toDark":"Zum dunklen Modus wechseln","header.reduced":"Reduzierte Bewegung","header.reducedSystem":"Reduzierte Bewegung ist im System eingeschaltet","header.reducedOn":"Reduzierte Bewegung ausschalten","header.reducedOff":"Reduzierte Bewegung einschalten","header.panel":"Inspektor","header.panelShow":"Inspektor zeigen","header.panelHide":"Inspektor ausblenden","header.panelClose":"Inspektor schlie\xDFen","common.close":"Schlie\xDFen","common.cancel":"Abbrechen","common.create":"Anlegen","common.name":"Name","common.loading":"L\xE4dt \u2026","engine.loading":"Gesichts-Engine wird geladen \u2026","engine.loadFailed":"Die Gesichts-Engine konnte nicht geladen werden","engine.loadHint":"Tipp: npm run setup, dann npm run preview","save.unsaved":"Ungespeichert","save.discard":"Verwerfen","save.discardConfirm":"Alle ungespeicherten \xC4nderungen verwerfen?","save.save":"In Firmware speichern","save.saved":"Gespeichert","save.regenerating":"{message}. Firmware-Quellen werden neu erzeugt \u2026","save.failed":"Speichern fehlgeschlagen","reload.rebuilt":"Die Engine wurde neu gebaut","reload.reloadLose":"Neu laden (ungespeicherte \xC4nderungen gehen verloren)","reload.buildError":"Build-Fehler","face.stage":"Ger\xE4te-Vorschau","face.screen":"Companion-Display. Tippen, doppeltippen, lange dr\xFCcken oder wischen.","face.view":"Ansicht","face.viewDevice":"Ger\xE4t 2.16","face.viewCase":"Im Geh\xE4use (3D)","face.viewCaseHint":"Gesicht im gedruckten TPU-Geh\xE4use (1.75C, rundes Display), drehbar. Form aus der Ansicht Geh\xE4use.","face.keys":"Hardware-Tasten (Tastatur 1 / 2 / 3)","face.keyLeft":"Taste links: leiser, bei Anfrage Nein","face.keyMiddle":"Taste Mitte: stumm an oder aus","face.keyRight":"Taste rechts: lauter, bei Anfrage Ja","face.modes":"Modus","face.mode.0":"Idle","face.mode.1":"Zuh\xF6ren","face.mode.2":"Sprechen","face.mode.3":"Schlafen","face.poke":"Anstupsen","face.menu":"Men\xFC","face.audio":"Audio-Pegel","face.audioAuto":"auto","face.stats":"{fps} fps \xB7 Raster {grid}\xD7{grid} \xB7 Ausdruck: {expr} \xB7 Modus: {mode}","face.gestures":"Steuerung","events.label":"Events simulieren","events.request":"Agent fragt","events.risky":"Riskante Anfrage","events.queue":"3 Anfragen","events.working":"Agent arbeitet","events.done":"Agent fertig","events.sing":"Singen","events.shake":"Sch\xFCtteln","events.spin":"Drehen","events.spinHint":"Ger\xE4t nach rechts wegdrehen (Gyro um die Hochachse)","events.rock":"Schaukeln","events.rockHint":"Wild hin und her schaukeln","events.voice":"Sprachbefehl","events.voiceHint":"Spracherkennung des Browsers (in Chrome laufen die Audiodaten \xFCber Google-Server).","events.voiceUnsupported":"Spracherkennung wird von diesem Browser nicht unterst\xFCtzt (Chrome oder Edge nutzen).","events.voiceName":"Name","events.voiceLang":"Sprache der Erkennung","events.toDevice":"Ans Ger\xE4t senden","events.toDeviceHint":"Befehle zus\xE4tzlich \xFCber die Bridge ans echte Ger\xE4t senden","events.spinStatus":"Weggedreht: die Augen schauen dich noch kurz an","events.rockStatus":"Schaukeln: erst traurig, dann sauer","events.queueStatus":"3 Anfragen: die Zahl unten z\xE4hlt mit jeder Entscheidung runter.","events.singing":"\u266A singt","events.singBlocked":"Singen geht gerade nicht (Men\xFC oder Agent-Anfrage offen).","emo.title":"Emotionen","emo.current":"Gerade: {name}","emo.emotion":"Emotion","emo.show":"Zeigen","emo.cause":"Ausl\xF6ser","emo.trigger":"Ausl\xF6sen","emotion.neutral":"Neutral","emotion.content":"Zufrieden","emotion.joy":"Freude","emotion.excited":"Begeistert","emotion.love":"Zuneigung","emotion.proud":"Stolz","emotion.curious":"Neugierig","emotion.thinking":"Nachdenklich","emotion.surprised":"\xDCberrascht","emotion.worried":"Besorgt","emotion.sad":"Traurig","emotion.angry":"Sauer","emotion.embarrassed":"Verlegen","emotion.dizzy":"Schwindelig","emotion.bored":"Gelangweilt","cause.tap":"Antippen","cause.double_tap":"Doppeltippen","cause.stroke":"Streicheln","cause.shake":"Sch\xFCtteln","cause.rock_sad":"Schaukeln (traurig)","cause.rock_angry":"Schaukeln (sauer)","cause.wake":"Aufwachen","cause.menu_close":"Men\xFC geschlossen","cause.agent_auto":"Agent automatisch erlaubt","cause.agent_allow":"Agent erlaubt","cause.agent_deny":"Agent abgelehnt","cause.agent_working":"Agent arbeitet","cause.agent_done":"Agent fertig","cause.song_end":"Lied zu Ende","cause.voice_unclear":"Sprache unklar","cause.idle_curious":"Leerlauf: umherschauen","cause.idle_content":"Leerlauf: zufrieden","cause.idle_bored":"Leerlauf: gelangweilt","agent.working":"Agent arbeitet","agent.done":"Agent fertig","agent.logWorking":"Status: arbeitet","agent.logDone":"Status: fertig","agent.allowedOnDevice":"#{id} erlaubt (auf dem Ger\xE4t)","agent.deniedOnDevice":"#{id} abgelehnt (auf dem Ger\xE4t)","agent.result.full":"keine Entscheidung (Warteschlange voll)","agent.result.auto":"automatisch erlaubt","agent.result.denied":"abgelehnt","agent.result.waiting":"wartet auf Wischen","agent.swipeHint":"rechts = erlauben, links = ablehnen","device.error":"Ger\xE4t: {error} (l\xE4uft die Bridge?)","device.unreachable":"nicht erreichbar","device.noBridge":"Ger\xE4t: Bridge nicht erreichbar (Bridge starten)","voice.off":"Sprachbefehl aus.","voice.ignored":"geh\xF6rt: \u201E{said}\u201C (ohne \u201EHi {name}\u201C ignoriert)","voice.command":"geh\xF6rt: \u201E{said}\u201C \u2192 {cmd}","voice.commandBlocked":"geh\xF6rt: \u201E{said}\u201C \u2192 {cmd} (geht gerade nicht)","voice.listening":"\u201EHi {name}\u201C erkannt, ich h\xF6re \u2026 ({seconds} s)","voice.noCommand":"geh\xF6rt: \u201E{said}\u201C (kein Befehl)","voice.error":"Spracherkennung: {error}","voice.hint":"Sag \u201EHi {name}, lauter / leiser / stumm / heller / dunkler / sing\u201C (Browser-Spracherkennung)","tabs.label":"Gesichts-Daten","tabs.expr":"Ausdr\xFCcke","tabs.look":"Look & Settings","tabs.sym":"Symbole","tabs.sim":"Simulation","expr.new":"Neuer Ausdruck (Kopie)","expr.newTitle":"Neuer Ausdruck","expr.newHint":"Kopie von \u201E{from}\u201C. Name: a\u2013z, 0\u20139, _","expr.created":"Ausdruck \u201E{name}\u201C angelegt","expr.invalid":"Ung\xFCltiger oder doppelter Name","expr.changed":"ge\xE4ndert","look.color":"Farbe","look.colorPicker":"Freie Farbe","look.preset":"Farbe {name}","look.note":"Diese Werte werden als Standard in die Firmware \xFCbernommen. Was am Ger\xE4t im Men\xFC ge\xE4ndert wird, bleibt dort gespeichert und hat Vorrang.","sym.width":"Breite","sym.height":"H\xF6he","sym.clear":"Leeren","sym.show":"Auf Gesicht zeigen","sym.new":"Neues Symbol","sym.newTitle":"Neues Symbol","sym.newHint":"Name: a\u2013z, 0\u20139, _","sym.created":"Symbol \u201E{name}\u201C angelegt","sym.editor":"Pixel-Editor","sym.dot":"Punkt {x}/{y}","sim.motion":"Bewegung (IMU)","sim.tiltX":"Neigung links/rechts","sim.tiltY":"Neigung vor/zur\xFCck","sim.level":"Gerade","sim.spin":"Drehen (weckt auf)","sim.shake":"Sch\xFCtteln","sim.agent":"AI-Agent","sim.agentName":"Agent","sim.command":"Befehl","sim.risky":"Riskant (immer fragen)","sim.send":"Anfrage senden","sim.note":"Auf dem Ger\xE4t: nach rechts wischen = erlauben, nach links = ablehnen. Modus (fragen/automatisch) im Men\xFC unter AGENT oder unter Look & Settings.","case3d.label":"TPU-Geh\xE4use in 3D. Ziehen neben dem Display dreht, Mausrad zoomt. Auf dem Display wie am Ger\xE4t tippen und wischen. Tasten am Geh\xE4use anklicken, halten wiederholt.","case3d.views":"3D-Ansicht","case3d.front":"Vorne","case3d.side":"Seite","case3d.back":"Hinten","case3d.iso":"Schr\xE4g","case3d.posed":"Aufgestellt","case3d.recheck":"Neu pr\xFCfen","case3d.recheckHint":"Generator pr\xFCft die Druckgeometrie und berechnet die Standlage neu","case3d.checking":"Generator pr\xFCft die Druckgeometrie \u2026","case3d.checkFailed":"Pr\xFCfung nicht m\xF6glich: {error}","case3d.checkOk":"Pr\xFCfung ok","case3d.checkWarn":"Bitte pr\xFCfen","case3d.contextLost":"Grafikkontext verloren, wird wiederhergestellt \u2026","case3d.contextRestored":"Grafik wiederhergestellt.","case3d.keyRight":"Obere Taste: lauter \xB7 bei Anfrage Ja","case3d.keyLeft":"Untere Taste: leiser \xB7 bei Anfrage Nein","case.noWebgl":"WebGL2 wird von diesem Browser nicht unterst\xFCtzt.","case.stage":"3D-Ansicht der Form","case.hint":"Form ziehen = verschieben \xB7 daneben ziehen = drehen \xB7 Shift oder Rechtsklick ziehen = Ansicht verschieben \xB7 Rad = Zoom \xB7 Pfeiltasten bewegen die Auswahl (Shift = 0,1 mm)","case.views":"Ansicht","case.view.front":"Vorne","case.view.side":"Seite","case.view.top":"Oben","case.view.iso":"3D","case.undo":"R\xFCckg\xE4ngig","case.redo":"Wiederholen","case.template":"Vorlage","case.templateChoose":"w\xE4hlen \u2026","case.template.A":"K stehend \xB7 A (Mantel ganz + Halbkugel)","case.template.H":"K stehend \xB7 \xBD (Mantel halb in der Halbkugel)","case.template.B":"K stehend \xB7 B (alles in der Halbkugel)","case.template.N":"N (nur K\xF6rper)","case.exportJson":"JSON speichern","case.importJson":"JSON laden","case.importFailed":"Datei konnte nicht gelesen werden: {error}","case.png":"PNG","case.build":"Druckdatei erstellen","case.buildHint":"Druckdatei (3MF, 0,35 mm) mit dem Generator erstellen und pr\xFCfen","case.building":"Generator l\xE4uft (ca. 15 s) \u2026","case.buildPass":"Pr\xFCfung bestanden","case.buildCheck":"Bitte pr\xFCfen","case.buildSummary":"Wand \u2265 {wall} mm \xB7 {size} mm \xB7 ~{mass} g \xB7 {stands}","case.stands":"steht","case.standsNot":"steht nicht allein","case.download3mf":"3MF laden","case.report":"Pr\xFCfbericht","case.buildError":"Fehler: {error}","case.add":"Formen hinzuf\xFCgen","case.scene":"Szene","case.sceneList":"Formen in der Szene","case.rule":"Regel","case.material":"Material (Ansicht)","case.shell":"Haupth\xFClle","case.sketch":"Skizze unterlegen","case.props":"Eigenschaften","case.propsOf":"Eigenschaften \xB7 {name}","case.noSelection":"Keine Form gew\xE4hlt.","case.mirrored":"\xD72","case.cut":"Mulde","shape.kugel":"Kugel","shape.oval":"Oval","shape.halbkugel":"Halbkugel","shape.dreieck":"Dreieck","shape.kapsel":"Kapsel","shape.box":"Box","shape.scheibe":"Scheibe","dim.radius":"Radius","dim.radiusX":"Radius X","dim.radiusY":"Radius Y","dim.radiusZ":"Radius Z","dim.depth":"Tiefe","dim.width":"Breite","dim.height":"H\xF6he","dim.length":"L\xE4nge","dim.thickness":"Dicke","g.K":"K (1/mm)","g.blend":"Verschmelzen (aus = harte Kanten)","g.device":"Ger\xE4t zeigen","g.grid":"Raster 10 mm","g.core":"Haupth\xFClle + Fenster","g.form":"Form","g.formHull":"Mantel vorne + Halbkugel","g.formOff":"nur Mantel (Zylinder)","g.frontLen":"Mantel vorne","g.frontA":"Mantel vorne ganz (A)","g.frontHalf":"Mantel vorne halb","g.frontB":"Mantel vorne null (B)","g.wall":"Wand","g.lip":"Rand vorne","g.bezel":"Display-Rand","g.roundFront":"Rundung vorne","g.roundBack":"Rundung hinten","g.blendShell":"\xDCbergang","g.radiusPlus":"Radius +","g.anchorOffset":"Modul-Versatz","g.openings":"\xD6ffnungen","g.ports":"L\xF6cher + Tasten (USB-C, Mikros, Lautsprecher, Tasten)","g.btnHeight":"Tasten-H\xF6he","g.groove":"Rille tief","g.lanyard":"\xD6se oben (Band)","g.backHole":"\xD6ffnung hinten (zum Herausdr\xFCcken)","g.backHoleD":"\xD8 hinten","g.hullHelp":"Mantel vorne = wie lang der Zylinder vor der Halbkugel ist (A = ganz, B = 0). Der Radius wird aus dem echten Ger\xE4teprofil berechnet, damit die Wand \xFCberall h\xE4lt. Module mit Naht-Ausrichtung sitzen auf der Naht, bei B um den Versatz hinter der Front.","g.offHelp":"Rand vorne = wie weit die H\xFClle vor dem Glas steht, Display-Rand = wie weit sie \xFCber das Glas greift. 0,8 mm Mindestwand ums Ger\xE4t bleibt immer stehen.","info.min":"Mindesth\xFClle \xD8 {d} \xD7 {depth} mm","info.offModules":"Module an der Mantel-R\xFCckseite","info.hull":"\xD8 {d} \xB7 Tiefe {depth} mm (Mantel {len} + Halbkugel r {r}) \xB7 Fenster \xD8 {win} \xB7 {min} \xB7 Module {where}","info.onSeam":"auf der Naht","info.behindFront":"{mm} mm hinter der Front","info.back":"\xD6ffnung hinten \xD8 {d}, {depth} mm tief bis zum Ger\xE4t \xB7 ","info.buttons":"Tasten: ","info.button":"{which}: {h} mm \xFCber der Grundform, Rille {g} mm, St\xF6\xDFel {p} mm","info.top":"oben","info.bottom":"unten","m.kind":"Material","m.opaque":"TPU 95A (blickdicht)","m.clear":"TPU transparent (milchig)","m.color":"Farbe","m.swatches":"Filament-Farben","m.clarity":"Klarheit","m.gloss":"Glanz","m.note":"Nur Ansicht. Transparentes TPU wird gedruckt milchig-durchscheinend, nicht glasklar.","filament.Natur":"Natur","filament.Wei\xDF":"Wei\xDF","filament.Schwarz":"Schwarz","filament.Grau":"Grau","filament.Rot":"Rot","filament.Orange":"Orange","filament.Gelb":"Gelb","filament.Gr\xFCn":"Gr\xFCn","filament.Blau":"Blau","filament.Rosa":"Rosa","filament.Klar":"Klar","filament.Transp. Gelb":"Transp. Gelb","filament.Transp. Blau":"Transp. Blau","filament.Transp. Gr\xFCn":"Transp. Gr\xFCn","filament.Transp. Rot":"Transp. Rot","p.type":"Typ","p.effect":"Wirkung","p.add":"Hinzuf\xFCgen","p.cut":"Mulde (abziehen)","p.mirror":"Spiegeln (links + rechts)","p.anchor":"An der Naht ausrichten (Z relativ)","p.position":"Position (mm)","p.positionSeam":"Position (mm) \xB7 Z = Abstand zur Naht, + = nach vorne","p.size":"Gr\xF6\xDFe (mm)","p.rotation":"Drehung (\xB0)","p.shape":"Form","p.hollow":"Mulde","p.round":"Rundung","p.soft":"Weichheit","p.skew":"Spitze \u2194","p.taper":"Spitze d\xFCnn","p.duplicate":"Duplizieren","p.delete":"L\xF6schen","sk.choose":"Bild w\xE4hlen","sk.remove":"Entfernen","sk.width":"Breite mm","sk.x":"Mitte X","sk.y":"Mitte Y","sk.opacity":"Deckkraft","sk.help":"Liegt hinter der Form, passt in jeder geraden Ansicht. Breite so w\xE4hlen, dass der K\xF6rperkreis 63 mm misst.","param.eye_x":"Augen: Abstand","param.eye_y":"Augen: Position Y","param.eye_w":"Augen: Breite","param.eye_h":"Augen: H\xF6he","param.eye_round":"Augen: Rundung","param.eye_bend":"Augen: Biegung","param.eye_ring":"Augen: Hohl (Ring)","param.lid_top":"Lid oben","param.lid_tilt":"Lid Neigung","param.lid_bot":"Lid unten (L\xE4cheln)","param.pupil":"Pupille: Gr\xF6\xDFe","param.pupil_slit":"Pupille: Schlitz","param.pupil_angle":"Pupille: Winkel","param.pupil_dot":"Pupille: Glanzlicht","param.star":"Stern-Form","param.mouth_y":"Mund: Position Y","param.mouth_w":"Mund: Breite","param.mouth_h":"Mund: H\xF6he","param.mouth_bend":"Mund: Biegung","param.mouth_ring":"Mund: Hohl","param.blink_rate":"Blinzeln: H\xE4ufigkeit","param.energy":"Energie (Blicke)","param.bob":"H\xFCpfen","set.glow":"Glow","set.streak":"Zeilen-Verschmelzung","set.dot_size":"Punktgr\xF6\xDFe","set.bg_dots":"Unbeleuchtete Punkte","set.hot_core":"Heller Kern","set.vignette":"Rand-Abdunklung","set.pitch":"Punktabstand (px)","set.custom_color":"Eigene Farbe (HSL)","set.hue":"Farbton H (\xB0)","set.sat":"S\xE4ttigung S (%)","set.lum":"Helligkeit L (%)","set.brightness":"Display-Helligkeit","set.volume":"Lautst\xE4rke","set.agent_auto":"Agent: automatisch best\xE4tigen","header.left":"Steuerung","header.leftShow":"Steuerung zeigen","header.leftHide":"Steuerung ausblenden","header.leftClose":"Steuerung schlie\xDFen","sim.custom":"Eigene Anfrage \u2026","sim.customTitle":"Eigene Agent-Anfrage","sim.log":"Agent-Protokoll","sim.voice":"Sprache & Ton","case.file":"Datei","case.addShape":"Form","header.float":"Panels schwebend","header.dock":"Panels andocken","expr.pick":"Ausdruck","expr.params":"Parameter \xB7 {name}","look.dots":"Punkte","look.device":"Ger\xE4t","sym.pick":"Symbol","sym.editTitle":"Bearbeiten \xB7 {name}","controls.intro":"Steuerung des Ger\xE4ts, direkt aus der Tabelle der Engine. Jede Eingabe hat pro Situation genau eine Wirkung. Sprache: \u201EHi NAME\u201C, dann lauter, leiser, stumm, Ton an, heller, dunkler, sing.","controls.now":"gerade aktiv","controls.ctx.request":"Agent-Anfrage","controls.ctx.menu_sub":"Men\xFC, Unterseite (H/S/L)","controls.ctx.menu":"Men\xFC","controls.ctx.asleep":"Schl\xE4ft","controls.ctx.face":"Gesicht","controls.in.tap":"Tippen","controls.in.double_tap":"Doppeltippen","controls.in.long_press":"Lang dr\xFCcken","controls.in.drag_v":"Hoch/runter ziehen","controls.in.drag_h":"Links/rechts wischen","controls.in.stroke":"Hin und her streichen","controls.in.btn_left":"Taste links","controls.in.btn_right":"Taste rechts","controls.in.btn_middle":"Taste Mitte","controls.in.btn_left_hold":"Taste links halten","controls.in.btn_right_hold":"Taste rechts halten","controls.in.shake":"Sch\xFCtteln","controls.in.rock":"Wild schaukeln","controls.in.move":"Bewegen, anheben","controls.act.none":"nichts","controls.act.poke":"Reaktion","controls.act.wake":"Aufwecken","controls.act.face_double":"Oben: Herz, unten: singen","controls.act.pet":"Zufrieden, bei mehr Zuneigung","controls.act.menu_open":"Men\xFC \xF6ffnen","controls.act.brightness":"Helligkeit (hoch = heller)","controls.act.volume_down":"Leiser","controls.act.volume_up":"Lauter","controls.act.mute_toggle":"Stumm an/aus","controls.act.menu_tap":"N\xE4chste Option, bei HSL: H, S oder L \xF6ffnen","controls.act.menu_back":"Zur\xFCck","controls.act.menu_close":"Men\xFC schlie\xDFen","controls.act.menu_value":"Wert \xE4ndern","controls.act.menu_swipe":"Seite wechseln","controls.act.request_allow":"Erlauben","controls.act.request_deny":"Ablehnen","controls.act.request_swipe":"Rechts erlauben, links ablehnen","controls.act.request_scroll":"Text scrollen","controls.act.shake_react":"Aufwecken, schwindelig","controls.act.shake_wake":"Aufwecken","controls.act.rock_react":"Traurig, dann sauer","look.identity":"Companion","look.identityNote":"Jede Identit\xE4t bringt eigene Augen, Mimik und Stimme mit (faces.json \u201Eidentities\u201C). Der Ausdr\xFCcke-Tab bearbeitet die gew\xE4hlte.","expr.identity":"Werte der Identit\xE4t {name}. Bei DOT sind es die Basiswerte, bei den anderen werden Abweichungen als eigene Werte gespeichert.","set.identity":"Companion","set.rest":"Ruhe: Display aus nach (Min. Schlaf)","design.label":"Form: {name}","design.forms":"Gespeicherte Formen","design.none":"Noch keine Form gespeichert.","design.unsaved":"Ungespeicherte Form","design.default":"Standard","design.save":"Speichern","design.saveAs":"Speichern unter \u2026","design.saveAsHint":"Die Form wird im Projekt gespeichert (enclosure/editor/designs) und l\xE4sst sich jederzeit wieder \xF6ffnen.","design.name":"Name","design.overwrite":"\u201E{name}\u201C gibt es schon. \xDCberschreiben?","design.saved":"\u201E{name}\u201C gespeichert.","design.makeDefault":"Als Standard verwenden","design.makeDefaultHint":"\u201E{name}\u201C wird zur Form der Website-Vorschau, und Favicon, Website-Logo und App-Icons werden daraus neu erzeugt (ca. 20 s).","design.making":"Icons werden erzeugt \u2026","design.madeDefault":"\u201E{name}\u201C ist jetzt der Standard. Icons und Website-Vorschau sind aktualisiert.","design.delete":"L\xF6schen","design.deleteConfirm":"\u201E{name}\u201C l\xF6schen?","design.discard":"Ungespeicherte \xC4nderungen an dieser Form verwerfen?","design.discardUnsaved":"Die aktuelle Form ist nicht gespeichert. Trotzdem wechseln?","design.failed":"Fehler: {error}"};var yt=document.querySelector("#case-stage"),ue=document.querySelector("#case-status"),Ce=document.querySelector("#case-states"),Fe=document.querySelector("#case-shell"),wt=document.documentElement.lang==="de"?"de":"en",En=wt==="de"?gt:ft,Oe=s=>En[s]||s,se={en:{colors:{Yellow:"Yellow",Orange:"Orange",Pink:"Pink",Purple:"Purple",Blue:"Blue",Clear:"Clear",Red:"Red",Green:"Green"},showFull:"Show ears and feet",showBase:"Show base shell",showDevice:"Show the device without a case",canvas:"Interactive 3D Companion. Drag outside the display or use the arrow keys to rotate. Tap or swipe the display to interact."},de:{colors:{Yellow:"Gelb",Orange:"Orange",Pink:"Pink",Purple:"Lila",Blue:"Blau",Clear:"Klar",Red:"Rot",Green:"Gr\xFCn"},showFull:"Ohren und F\xFC\xDFe zeigen",showBase:"Basish\xFClle zeigen",showDevice:"Ger\xE4t ohne H\xFClle zeigen",canvas:"Interaktiver 3D-Companion. Ziehen neben dem Display oder die Pfeiltasten drehen ihn. Auf dem Display tippen oder wischen."}}[wt],An=new URL(import.meta.url).search,vt=s=>new URL(`./${s}${An}`,import.meta.url),Rn=0,Mn=1,bt=3,Be=[["Yellow","#e7f23a",0],["Orange","#ff6a1a",0],["Pink","#ea1f7f",0],["Purple","#8424d6",0],["Blue","#1f63e6",0],["Clear","#eef3f5",.7],["Red","#d81b24",0],["Green","#46dd1f",0]],xt="aic-preview-shell";function Dn(){try{return JSON.parse(localStorage.getItem(xt))||{}}catch{return{}}}function kt(s){let e=null,t=()=>{let i=[...s.children].filter(o=>!o.classList.contains("is-active"));for(let o of s.children){let c=String(i.indexOf(o)+1);o.style.getPropertyValue("--i")!==c&&o.style.setProperty("--i",c)}s.style.setProperty("--n",String(i.length))};new MutationObserver(t).observe(s,{subtree:!0,childList:!0,attributeFilter:["class"]}),t();let n=i=>s.toggleAttribute("data-open",i);s.addEventListener("pointerenter",i=>{i.pointerType==="mouse"&&n(!0)}),s.addEventListener("pointerleave",i=>{i.pointerType==="mouse"&&n(!1)}),s.addEventListener("pointerdown",i=>{e=i.pointerType}),s.addEventListener("keydown",i=>{e=null,!(i.key!=="Escape"||!s.hasAttribute("data-open"))&&(s.querySelector(":scope > .is-active input, :scope > button.is-active")?.focus(),n(!1))}),s.addEventListener("focusin",i=>{i.target.matches(":focus-visible")&&n(!0)}),s.addEventListener("focusout",i=>{i.relatedTarget&&!s.contains(i.relatedTarget)&&n(!1)}),s.addEventListener("click",i=>{let o=[...s.children].find(c=>c.contains(i.target));!o||s.hasAttribute("data-open")||!o.classList.contains("is-active")||(i.preventDefault(),i.stopPropagation(),n(!0))},!0),s.addEventListener("click",()=>{e&&n(!1)}),document.addEventListener("pointerdown",i=>{s.contains(i.target)||n(!1)})}var Ln=6e3;function Pn(s){let e=document.documentElement,t=()=>e.dataset.reducedMotion==="true",n=!1,i,o=()=>{clearTimeout(i),s.setPaused(!1),!(!t()||n)&&(i=setTimeout(()=>{t()&&!n&&s.setPaused(!0)},Ln))};for(let c of["pointerdown","wheel","keydown"])yt.addEventListener(c,o,{passive:!0});return new MutationObserver(o).observe(e,{attributes:!0,attributeFilter:["data-reduced-motion"]}),o(),{wake:o,hold(c){n=c,o()}}}function zn(s,e){let t=[...Ce.querySelectorAll("button[data-state]")],n;function i(o){clearInterval(n),clearTimeout(n),s.x.reset_agent_preview(),s.setAudioLevel(-1),s.setMode(o==="listening"?Mn:Rn);for(let c of t)c.setAttribute("aria-pressed",String(c.dataset.state===o)),c.classList.toggle("is-active",c.dataset.state===o);switch(e.hold(o==="listening"||o==="working"||o==="approval"),o){case"listening":{let c=performance.now(),d=()=>{let v=(performance.now()-c)/1e3;s.setAudioLevel(.18+.62*Math.abs(Math.sin(v*3.2)*Math.cos(v*7.6)))};d(),n=setInterval(d,70);break}case"working":s.x.agent_status(bt),n=setInterval(()=>s.x.agent_status(bt),3e3);break;case"done":s.agentStatus(2),n=setTimeout(()=>i("idle"),4400);break;case"approval":s.requestAgent("Codex","$ git push origin main",!0);break}}s.on("agentDecision",o=>{if(t.some(c=>c.dataset.state==="approval"&&c.getAttribute("aria-pressed")==="true")){if(!o){i("idle");return}i("working"),n=setTimeout(()=>i("done"),2600)}});for(let o of t)o.addEventListener("click",()=>i(o.dataset.state));kt(Ce),Ce.hidden=!1}var Cn=50,Ne=s=>Math.round(s/5)*5;function Fn(s,e,t){let n=T=>{let[M,O,E]=ze(T);e.setSetting("hue",Ne(M)%360),e.setSetting("sat",Ne(O)),e.setSetting("lum",Math.min(90,Math.max(Cn,Ne(E))))},i=s.shapes,o=Dn(),c=Be.find(([T])=>T===o.color)??Be[0],d=["full","base","device"],v={full:se.showFull,base:se.showBase,device:se.showDevice},g=d.includes(o.shape)?o.shape:"full",m=Fe.querySelector("#case-colors");for(let T of Be){let[M,O]=T,E=document.createElement("label");E.className="case-swatch",E.title=se.colors[M],E.innerHTML='<input type="radio" name="case-color"><span aria-hidden="true"></span>';let L=E.firstChild;L.value=M,L.setAttribute("aria-label",se.colors[M]),E.lastChild.style.setProperty("--swatch",O),L.checked=T===c,L.addEventListener("change",()=>{c=T,n(T[1]),k()}),m.append(E)}kt(m);let w=Fe.querySelector("#case-shape");w.addEventListener("click",()=>{g=d[(d.indexOf(g)+1)%d.length],k()});function k(){for(let M of m.children)M.classList.toggle("is-active",M.firstChild.value===c[0]);let T=d[(d.indexOf(g)+1)%d.length];w.dataset.next=T,w.setAttribute("aria-label",v[T]),w.title=v[T],s.globals.matColor=c[1],s.globals.matClear=c[2],s.shapes=g==="full"?i:[],s.globals.bare=g==="device",t();try{localStorage.setItem(xt,JSON.stringify({color:c[0],shape:g}))}catch{}}k(),Fe.hidden=!1}async function Bn(){let s=new be;s.t=Oe,await s.load({wasmUrl:vt("dotface.wasm"),standalone:!0}),s.setRound(!0),s.x.set_battery(75,1);let e=window.CaseSDF.normalize(qe),t=1,n=new Set,i=new ge({engine:s,allowZoom:!1,showGround:!1,scene:{getScene:()=>e,getShapeVersion:()=>t,subscribe:c=>(n.add(c),()=>n.delete(c))},loadPose:async()=>{let c=await fetch(vt("case-pose.json"));return c.ok?c.json():null},onStatus({key:c}){c==="case3d.contextRestored"&&(ue.hidden=!0),(c==="case3d.contextLost"||c==="case.noWebgl")&&(ue.textContent=Oe(c),ue.hidden=!1)}});i.canvas.setAttribute("aria-describedby","case-instructions"),await i.mount(yt,se.canvas),ue.hidden=!0,zn(s,Pn(s)),Fn(e,s,()=>{t+=1;for(let c of n)c()});let o=()=>{document.documentElement.style.setProperty("--device-accent",s.color());try{localStorage.setItem("aic-device-accent",s.color())}catch{}};s.on("settings",o),o()}Bn().catch(s=>{console.warn("Companion 3D preview unavailable",s),ue.textContent=Oe("case.noWebgl")});
