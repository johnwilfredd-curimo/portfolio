/* Every scene on the page is lit the same way: a black studio with one large light above and behind,
   a long strip at the back left, and light that comes from inside the object. uDay opens the studio
   to a bright, misty sky for the light look. */

const TURN = `vec3 turn(vec4 q, vec3 v) { return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }`

const INSTANCE = `
layout(location = 0) in vec3 aDir;
layout(location = 1) in vec3 aSide;
layout(location = 2) in vec4 iPos;   // centre, corner radius
layout(location = 3) in vec4 iHalf;  // half size, own light
layout(location = 4) in vec4 iRot;
layout(location = 5) in vec4 iMat;   // tone, seed, light from inside, pattern
layout(location = 7) in vec4 iHue;   // colour, how much of it the stone takes
${TURN}
vec3 local() { float r = min(iPos.w, min(iHalf.x, min(iHalf.y, iHalf.z))); return aSide * (iHalf.xyz - r) + aDir * r; }
`

export const BLOCK_VERT = `${INSTANCE}
uniform mat4 uCam; uniform float uFlip, uGround;
out vec3 vP, vN, vL, vD; flat out vec4 vMat, vHalf, vRot, vHue;
void main() {
  vL = local(); vD = aDir; vMat = iMat; vHalf = iHalf; vRot = iRot; vHue = iHue;
  vP = iPos.xyz + turn(iRot, vL); vN = turn(iRot, aDir);
  vec3 p = vP; if (uFlip > .5) p.y = 2. * uGround - p.y;
  gl_Position = uCam * vec4(p, 1.);
}`

export const SHADOW_VERT = `${INSTANCE}
uniform mat4 uSun;
void main() { gl_Position = uSun * vec4(iPos.xyz + turn(iRot, local()), 1.); }`
export const SHADOW_FRAG = `void main() {}`

const STUDIO = `
uniform sampler2D uGrain; uniform sampler2DShadow uShade; uniform mat4 uSun; uniform vec3 uKey; uniform float uKeyPower, uShadowOn, uFill, uDay; uniform vec4 uPool;
uniform vec4 uLamp[4], uLampTint[4];
const vec3 TINT = vec3(.945, .972, 1.);
float panel(vec3 d, vec3 n, vec3 u, vec2 halfSize, float s) {
  float k = dot(d, n); if (k <= .001) return 0.;
  vec3 p = d / k, v = cross(n, u); vec2 q = abs(vec2(dot(p, u), dot(p, v))) - halfSize;
  return smoothstep(s, -s, max(q.x, q.y)) * smoothstep(0., .15, k);
}
/* what a surface sees when it looks along d; r is how rough it is */
float studio(vec3 d, float r) {
  float s = .12 + r * 1.5, gain = (1. - .4 * uDay) / (1. + r * 2.2);
  float v = .018 + .05 * smoothstep(-.3, 1., d.y) + uDay * (.3 + .55 * smoothstep(-.6, .9, d.y));
  v += 3.2 * gain * panel(d, normalize(vec3(-.18, 1., -.5)), vec3(1., 0., 0.), vec2(.95, .34), s);
  v += 2.1 * gain * panel(d, normalize(vec3(-1., .28, -.55)), vec3(0., 1., 0.), vec2(.95, .13), s);
  v += .55 * gain * panel(d, normalize(vec3(1., .5, .35)), vec3(0., 1., 0.), vec2(.7, .22), s);
  return v;
}
float shade(vec3 p, vec3 n) {
  if (uShadowOn < .5) return 1.;
  vec3 s = (uSun * vec4(p + n * .035, 1.)).xyz * .5 + .5;
  if (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1. || s.z > 1.) return 1.;
  float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.2831, v = 0.;
  for (int i = 0; i < 7; i++) {
    float r = sqrt((float(i) + .5) / 7.) * mix(.0034, .009, uDay), w = a + float(i) * 2.39996;
    v += texture(uShade, vec3(s.xy + r * vec2(cos(w), sin(w)), s.z - .0014));
  }
  return v / 7.;
}
/* the large light falls off across the subject, so its far side is the brightest */
float pool(vec3 p) { return mix(1., smoothstep(uPool.w, -uPool.w * .55, dot(p - uPool.xyz, normalize(-vec3(uKey.x, 0., uKey.z)))) * 1.25 + .08, step(.001, uPool.w) * (1. - .6 * uDay)); }
/* the open sky of the light look */
float sky(vec3 n) { return uDay * (.4 + .42 * smoothstep(-.9, .95, n.y) + .1 * max(n.z, 0.)); }
vec3 lamps(vec3 p, vec3 n) {
  vec3 sum = vec3(0.);
  for (int i = 0; i < 4; i++) {
    if (uLampTint[i].w <= 0.) continue;
    vec3 d = uLamp[i].xyz - p; float q = dot(d, d) / (uLamp[i].w * uLamp[i].w);
    sum += uLampTint[i].rgb * uLampTint[i].w * max(dot(n, normalize(d)) * .75 + .25, 0.) / (1. + q * q * .6 + q);
  }
  return sum * TINT;
}`

/* A net of uneven triangles. Light runs along it, outward from where the pointer has been. All of it is worked out on the screen, so the lines are equally thin on every side of a block. */
const NET = `
uniform mat4 uCam; uniform vec2 uWide; uniform vec4 uTouch[10]; uniform float uRub, uPx;
const float MESH = 8.4;
vec2 spot(vec3 p) { vec4 c = uCam * vec4(p, 1.); return c.xy / c.w * uWide; }
/* x: the bright front, y: what it has already passed, z: whether anything is near */
vec3 wave(vec2 s) {
  float line = 0., passed = 0., open = 1., some = 0.;
  for (int i = 0; i < 9; i++) {
    vec4 a = uTouch[i], b = uTouch[i + 1]; if (a.w <= 0. || b.w <= 0.) continue;
    vec2 ab = b.xy - a.xy; float h = clamp(dot(s - a.xy, ab) / max(dot(ab, ab), 1e-5), 0., 1.), age = mix(a.z, b.z, h);
    float d = distance(s, a.xy + ab * h) - .03 - .6 * (1. - exp(-age * 2.1)), left = clamp(1.2 - age, 0., 1.), inner = smoothstep(.012, -.07, d) * left;
    line = max(line, exp(-d * d * 700.) * left); passed = max(passed, inner); open *= 1. - inner; some = max(some, step(d, .15) * left);
  }
  return vec3(line * open, passed, some);
}
/* where a joint of the net sits, in sides of a triangle */
vec2 joint(vec2 c) { vec3 q = fract(c.xyx * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return vec2(c.x + c.y * .5, c.y * .8660) + (fract((q.xx + q.yz) * q.zy) - .5) * .66; }
float side(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; p -= a; return smoothstep(uPx * 1.25, uPx * .3, length(p - d * clamp(dot(p, d) / dot(d, d), 0., 1.))); }
/* f: place on a face, u and v: the ways the face runs, p: the same place in space. x: light of the lines and joints, y: passed */
vec2 weave(vec2 f, vec3 p, vec3 u, vec3 v) {
  vec2 at = spot(p); vec3 here = wave(at); if (here.z <= 0.) return vec2(0.);
  mat2 m = mat2((spot(p + u * .02) - at) / (.02 * MESH), (spot(p + v * .02) - at) / (.02 * MESH));
  /* on a face seen from its edge all lines would fall into one and flash */
  float turned = smoothstep(.07, .24, 2. * abs(determinant(m)) / (dot(m[0], m[0]) + dot(m[1], m[1])));
  if (turned <= 0.) return vec2(0., here.y);
  vec2 g = f * MESH, s = vec2(g.x - g.y * .57735, g.y * 1.1547), c = floor(s), r = s - c; bool up = r.x + r.y < 1.;
  /* the triangle this place is in, and the far corners of the three beside it */
  vec2 A = up ? c : c + 1., B = c + (up ? vec2(1., 0.) : vec2(0., 1.)), C = c + (up ? vec2(0., 1.) : vec2(1., 0.));
  vec2 k[6]; float l[6]; k[0] = A; k[1] = B; k[2] = C; k[3] = B + C - A; k[4] = C + A - B; k[5] = A + B - C;
  float lit = 0., net = 0., dots = 0.;
  for (int i = 0; i < 6; i++) {
    k[i] = at + m * (joint(k[i]) - g); l[i] = wave(k[i]).x;
    vec2 d = (at - k[i]) / uPx; float q = dot(d, d); dots = max(dots, l[i] * (smoothstep(5.5, 1.5, q) + .55 * exp(-q * .055))); net = max(net, .5 * smoothstep(3.4, .8, q));
  }
  for (int i = 0; i < 3; i++) {
    int j = (i + 1) % 3, o = 3 + (i + 2) % 3;
    float e = side(at, k[i], k[j]), a = side(at, k[i], k[o]), b = side(at, k[j], k[o]);
    lit = max(lit, max(e * sqrt(l[i] * l[j]), max(a * sqrt(l[i] * l[o]), b * sqrt(l[j] * l[o])))); net = max(net, max(e, max(a, b)));
  }
  return vec2((lit * 1.5 + dots * 1.9 + net * here.y * .2) * turned, here.y);
}
vec2 net(vec3 p, vec3 n) {
  vec3 w = abs(n); bool top = w.y > w.x && w.y > w.z, end = !top && w.x > w.z;
  return weave((top ? p.xz : end ? p.zy : p.xy) + (end ? 2.3 : top ? .7 : 0.), p, end ? vec3(0., 0., 1.) : vec3(1., 0., 0.), top ? vec3(0., 0., 1.) : vec3(0., 1., 0.));
}`

export const BLOCK_FRAG = `${STUDIO}
${NET}
uniform vec3 uEye, uRun; uniform vec2 uFade; uniform float uTime, uFlow, uBump, uPulse; uniform sampler2D uEtch;
in vec3 vP, vN, vL, vD; flat in vec4 vMat, vHalf, vRot, vHue; out vec4 color;
${TURN}
void main() {
  float reach = smoothstep(uFade.y, uFade.x, length(vP.xz));
  if (reach <= 0.) discard;
  vec3 own = vHue.rgb * TINT, n = normalize(vN), v = normalize(uEye - vP), a = abs(vD);
  float seed = vMat.y;
  if (vMat.w > 89.) {
    /* a track on the board: a thin line that light runs along; tone and inside hold where on the track it is */
    float s = vMat.x + vMat.z * (vL.x / vHalf.x * .5 + .5), run = 0.;
    for (int i = 0; i < 2; i++) {
      float w = fract(uTime * (.05 + .05 * fract(seed * 7.31)) + seed * 3.7 + float(i) * .47) * 30. - 4. - s;
      run += w > 0. ? exp(-w * 1.5) : exp(w * 26.);
    }
    color = vec4(mix(own * (.055 + run * 2.6 * uFlow), mix(mix(vec3(.36, .39, .45), uRun, .26), uRun, min(run * 1.4 * uFlow, 1.)), uDay), 1.) * reach; return;
  }
  bool lid = a.y > a.x && a.y > a.z, end = !lid && a.x > a.z, metal = vMat.w < -1.5;
  vec2 face = lid ? vL.xz : end ? vL.zy : vL.xy, place = vec2(seed * 3.71, seed * 1.93);
  vec4 wide = texture(uGrain, face * .16 + place);
  vec2 f = face * .55 + place.yx; float fine = texture(uGrain, f).b;
  float grit = metal ? .5 : wide.r * .55 + fine * .45;
  /* fine unevenness, as in cast stone, fading out where a face turns into an edge */
  float flatness = smoothstep(.8, .98, max(a.x, max(a.y, a.z)));
  vec2 slope = vec2(texture(uGrain, f + vec2(.006, 0.)).b, texture(uGrain, f + vec2(0., .006)).b) - fine;
  slope *= (metal ? .15 : uBump) * flatness;
  n = normalize(n - turn(vRot, lid ? vec3(slope.x, 0., slope.y) : end ? vec3(0., slope.y, slope.x) : vec3(slope, 0.)));
  float rough = metal ? .3 : mix(.62, .4, vMat.x) + (wide.g - .5) * .35;
  /* in the light look plain stone is graphite, so that it stands out from the sky; what has a colour of its own gets brighter */
  float own1 = smoothstep(.45, 1., vHue.a), tone = mix(vMat.x, mix(.035 + .17 * vMat.x, .18 + .8 * vMat.x, own1), uDay) * (.72 + .56 * grit), line = 0.;
  float outward = smoothstep(.93, .99, vD.y);
  if (vMat.w >= 0. && outward > 0.) {
    vec2 uv = clamp(vL.xz / vHalf.xz * .5 + .5, .01, .99), cell = vec2(mod(vMat.w, 4.), floor(vMat.w / 4.));
    line = texture(uEtch, (cell + uv) * .25).r * outward;
    tone *= 1. - .55 * line; rough += .1 * line;
  }
  vec3 stone = tone * mix(vec3(1.), vHue.rgb * 1.9, vHue.a) * mix(vec3(1.), vec3(.84, .95, 1.16), uDay * (1. - own1));
  float sun = shade(vP, normalize(vN)) * pool(vP), nl = max(dot(n, uKey), 0.);
  float air = .035 + .1 * smoothstep(-.4, 1., n.y) + .2 * pow(max(dot(n, normalize(vec3(-1., .28, -.55))), 0.), 1.4) + .06 * max(dot(n, normalize(vec3(1., .5, .35))), 0.) + uFill * (.35 + .65 * max(dot(n, v), 0.)) + sky(n);
  vec3 c = stone * (uKeyPower * (1. - .5 * uDay) * nl * sun + air) * TINT + stone * lamps(vP, n);
  vec3 h = normalize(uKey + v); float nh = max(dot(n, h), 0.), q = rough * rough, dq = nh * nh * (q * q - 1.) + 1.;
  float edge = pow(1. - max(dot(n, v), 0.), 5.), fres = metal ? .5 : .045 + .5 * edge * (1. - rough * .6);
  c += min(q * q / (3.1416 * dq * dq) * .25, 6.) * nl * sun * uKeyPower * (.05 + edge) * TINT;
  c += studio(reflect(-v, n), rough) * fres * mix(.35, 1., sun) * TINT;
  /* light from inside, strongest at the inner end of the block and at its edges */
  float deep = max((vL.y + vHalf.y) / max(vHalf.y * 2., .001), 0.);
  c += vMat.z * (exp(-deep * 2.6) + .1) * (1. - smoothstep(.1, .95, vD.y)) * (.55 + .6 * grit) * own;
  c += line * (vMat.w < .5 && vMat.w > -.5 ? .5 + vMat.z * .5 : vMat.z * .2) * own * (1. - .3 * uDay);
  c += vHalf.w * (.86 + .28 * grit) * (1. + uPulse * .5 * sin(uTime * 2.2 - length(vP.xz) * 2.7)) * own;
  if (uRub > 0.) {
    vec2 w = net(vP, normalize(vN));
    c = c * (1. - .34 * w.y * uRub) + w.x * uRub * mix(vec3(.94, .97, 1.), vHue.rgb, .25);
  }
  color = vec4(c, 1.) * reach;
}`

/* thin lines along the edges of each block, drawn from one corner to the next */
export const EDGE_VERT = `${INSTANCE}
layout(location = 6) in vec4 aEdge; // which way it runs, its two corners, which end this is
uniform mat4 uCam; uniform float uDraw;
out float vShow;
void main() {
  float late = fract(iMat.y * 5.17 + aEdge.y * .13 + aEdge.z * .21 + aEdge.x * .31);
  float drawn = clamp(uDraw * 1.7 - late * .7, 0., 1.), t = mix(-1., 1., aEdge.w * drawn);
  vec3 c = aEdge.x < .5 ? vec3(t, aEdge.yz) : aEdge.x < 1.5 ? vec3(aEdge.y, t, aEdge.z) : vec3(aEdge.yz, t);
  vShow = step(.001, drawn);
  gl_Position = uCam * vec4(iPos.xyz + turn(iRot, c * iHalf.xyz), 1.);
}`
export const EDGE_FRAG = `uniform float uAlpha, uDay; in float vShow; out vec4 color; void main() { color = vec4(mix(vec3(.92, .96, 1.), vec3(.1, .12, .17), uDay), 1.) * uAlpha * vShow; }`

export const FLOOR_VERT = `uniform mat4 uCam; uniform float uGround, uReach; out vec3 vP;
void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vP = vec3(c.x * uReach, uGround, c.y * uReach); gl_Position = uCam * vec4(vP, 1.); }`
export const FLOOR_FRAG = `${STUDIO}
uniform vec3 uEye, uHue; uniform vec4 uFoot; uniform vec2 uFade; uniform float uSpill, uDots, uMirror; in vec3 vP; out vec4 color;
void main() {
  float r = length(vP.xz), reach = smoothstep(uFade.y, uFade.x, r); if (reach <= 0.) discard;
  vec2 q = abs(vP.xz - uFoot.xy) - uFoot.zw; float d = max(length(max(q, 0.)) + min(max(q.x, q.y), 0.), 0.);
  float grit = texture(uGrain, vP.xz * .11).r * .6 + texture(uGrain, vP.xz * .7).b * .4;
  vec3 v = normalize(uEye - vP); float graze = pow(1. - max(v.y, 0.), 3.);
  float sun = shade(vP, vec3(0., 1., 0.));
  vec3 c = .03 * (.5 + grit) * (uKeyPower * uKey.y * sun * exp(-d * .22) + .1) * TINT * (1. - uDay);
  c += .05 * (.4 + grit) * lamps(vP, vec3(0., 1., 0.)) * (1. + uDay);
  c += uSpill * (.35 + .9 * grit) * (.5 * exp(-d * 2.4) + .05 * exp(-d * .5)) * uHue * TINT * (1. - .55 * uDay);
  vec2 g = fract(vP.xz * 1.25) - .5; float w = fwidth(vP.x) * 1.25 + fwidth(vP.z) * 1.25;
  c += uDots * smoothstep(.055 + w, .055 - w * .2, length(g)) / (1. + w * 14.) * TINT * (1. + 1.5 * uDay);
  /* in the light look the floor is only there where something throws a shadow on it */
  float dim = clamp(.4 * (1. - sun) * exp(-d * .1) + .34 * exp(-d * 1.7), 0., .8);
  color = vec4(c + vec3(.11, .13, .2) * dim * uDay, mix(mix(1., 1. - .5 * graze - .12, uMirror), dim, uDay)) * reach;
}`

/* A figure made of grains. Each step moves every grain: towards its place, with the wind, and away from the hand. */
export const STIR_VERT = `
layout(location = 0) in vec4 aPlace; // where it is, how hot
layout(location = 1) in vec4 aSpeed; // where it goes, its own number
layout(location = 2) in vec4 aGoal;  // where it belongs, how near the rim of the figure
uniform sampler2D uGrain; uniform float uTime, uStep, uTurn, uPull, uBurst, uHandOn; uniform vec3 uAt, uHand, uHandGo;
out vec4 vPlace, vSpeed;
/* a wind that swirls but never piles anything up */
vec3 wind(vec3 p, float t) { return vec3(sin(p.y * 2.3 + t) + cos(p.z * 1.9 - t * .7), sin(p.z * 2.1 + t * .9) + cos(p.x * 2.5 + t * .6), sin(p.x * 2.2 - t * .8) + cos(p.y * 1.8 + t * 1.1)); }
void main() {
  float own = aSpeed.w, c = cos(uTurn), s = sin(uTurn);
  vec3 goal = vec3(c * aGoal.x + s * aGoal.z, aGoal.y, c * aGoal.z - s * aGoal.x) + uAt;
  if (uStep <= 0.) { vPlace = vec4(goal, 0.); vSpeed = vec4(0., 0., 0., own); gl_Position = vec4(0.); return; }
  vec3 p = aPlace.xyz, v = aSpeed.xyz; float heat = aPlace.w;
  /* now here, now there, a part of the figure comes loose and is carried off for a while */
  float n = textureLod(uGrain, aGoal.xy * .085 + vec2(uTime * .021, uTime * -.029), 1.).r, loose = smoothstep(.61, .74, n + aGoal.w * .06 + (own - .5) * .05);
  vec3 dir = normalize(vec3(fract(own * 71.7), fract(own * 371.3), fract(own * 1753.9)) - .5);
  v += (goal - p) * mix(uPull, 4.2, loose) * uStep;
  v += (wind(p * .7, uTime * .6) * (loose * 2.4 + .22) + wind(p * 2.6, uTime * 1.1) * (loose * .9 + aGoal.w * .7 + .22)) * uStep;
  vec3 away = p - uHand; float near = exp(-dot(away, away) * 3.4) * uHandOn;
  v += (uHandGo * 11. + normalize(away + .001) * length(uHandGo) * 3.) * near * uStep;
  v += uBurst * (normalize(p - uAt + dir * .7) * (1.5 + 6.5 * fract(own * 17.3)) + wind(p * 1.6, own * 3.) * 1.6);
  v *= exp(-uStep * mix(6.2, 3.1, loose));
  p += v * uStep;
  heat = max(heat * exp(-uStep * 2.1), clamp(length(v) * .3 - .32, 0., 1.5));
  vPlace = vec4(p, heat); vSpeed = vec4(v, own); gl_Position = vec4(0.);
}`
export const STIR_FRAG = `void main() {}`
export const GRAIN_VERT = `
layout(location = 0) in vec4 aPlace; layout(location = 1) in vec4 aSpeed; layout(location = 3) in vec4 aFace;
uniform mat4 uCam; uniform float uTurn, uSize; out vec3 vP, vF; out float vHot;
void main() {
  float c = cos(uTurn), s = sin(uTurn); vP = aPlace.xyz; vHot = aPlace.w;
  vF = vec3(c * aFace.x + s * aFace.z, aFace.y, c * aFace.z - s * aFace.x) * (1. - smoothstep(.02, .4, vHot));
  gl_Position = uCam * vec4(vP, 1.); gl_PointSize = max(uSize * (.72 + .56 * fract(aSpeed.w * 9.7)) * (1. + .25 * vHot) / gl_Position.w, 1.2);
}`
export const GRAIN_FRAG = `${STUDIO}
uniform vec3 uEye; uniform vec4 uHue; in vec3 vP, vF; in float vHot; out vec4 color;
void main() {
  vec2 q = gl_PointCoord * 2. - 1.; float r = dot(q, q); if (r > 1.) discard;
  vec3 f = normalize(uEye - vP), s = normalize(cross(vec3(0., 1., 0.), f)), u = cross(f, s);
  vec3 ball = s * q.x - u * q.y + f * sqrt(1. - r), n = normalize(ball * .8 + vF * 1.1);
  float air = .045 + .2 * smoothstep(-.5, 1., n.y) + .5 * pow(max(dot(n, normalize(vec3(-1., .28, -.55))), 0.), 1.4) + uFill * max(dot(n, f), 0.) + sky(n) * .72;
  vec3 stone = mix(vec3(mix(.82, .03, uDay)), uHue.rgb * mix(1., .4, uDay), uHue.a * mix(1., uHue.a, uDay));
  vec3 c = stone * ((uKeyPower * (1. - .5 * uDay) * max(dot(n, uKey), 0.) * shade(vP, n) + air) * TINT + .7 * lamps(vP, n)) + vHot * vHot * 1.5 * mix(vec3(.72, .96, 1.), uHue.rgb, .2);
  color = vec4(c, 1.);
}`

/* a round wall behind the figure: words out of focus that go round, and a grid of faint dots */
export const WALL_VERT = `uniform mat4 uCam; uniform vec4 uWall; out vec2 vUv;
void main() { vUv = vec2(float(gl_VertexID >> 1) / 72., float(gl_VertexID & 1)); float w = vUv.x * 6.2831853; gl_Position = uCam * vec4(sin(w) * uWall.x, mix(uWall.y, uWall.z, vUv.y), -cos(w) * uWall.x, 1.); }`
export const WALL_FRAG = `uniform sampler2D uWords; uniform vec4 uWall; uniform float uAlpha, uDay; in vec2 vUv; out vec4 color;
void main() {
  float rows = 5., row = floor(vUv.y * rows), w = 0.; vec2 uv = vec2(vUv.x * 2. + uWall.w * (mod(row, 2.) < .5 ? 1. : -.7) + row * .37, (.5 - fract(vUv.y * rows)) * 1.25 + .5);
  if (uv.y > .02 && uv.y < .98) w = textureLod(uWords, uv, 2.6).r * (.4 + .6 * fract(row * .618 + .2));
  float high = (uWall.z - uWall.y) / (uWall.x * 6.2831853); vec2 g = fract(vec2(vUv.x, vUv.y * high) * 150. + vec2(uWall.w * 9., 0.)) - .5;
  float dot1 = smoothstep(.1, .03, length(g)) * .3, light = (w * .62 + dot1) * uAlpha * smoothstep(0., .2, vUv.y) * smoothstep(1., .75, vUv.y);
  color = vec4(mix(vec3(.9, .95, 1.), vec3(.1, .2, .42), uDay) * light, light * uDay);
}`

/* Block of ice around a figure: bends what is behind it, whitens towards its edges, with a few hairline cracks */
export const ICE_FRAG = `${STUDIO}
${NET}
uniform vec3 uEye, uHue; uniform vec2 uView; uniform sampler2D uBehind; uniform float uFrost, uFringe, uBack;
in vec3 vP, vN, vL, vD; flat in vec4 vMat, vHalf, vRot, vHue; out vec4 color;
${TURN}
float skin(vec2 p) { return texture(uGrain, p * .1).r * .75 + texture(uGrain, p * .34 + .37).g * .25; }
void main() {
  vec3 flatN = normalize(vN), v = normalize(uEye - vP), a = abs(vD), lim = vHalf.xyz - abs(vL), tint = mix(TINT, uHue, .3);
  bool lid = a.y > a.x && a.y > a.z, end = !lid && a.x > a.z;
  vec2 face = (lid ? vL.xz : end ? vL.zy : vL.xy) + (lid ? 3.1 : end ? 7.7 : .4);
  /* never below 0: on a face seen from its edge the place is guessed a little outside, and exp() below would flash */
  float rim = max(end ? min(lim.y, lim.z) : lid ? min(lim.x, lim.z) : min(lim.x, lim.y), 0.);
  float h = skin(face), e = .03; vec2 slope = vec2(skin(face + vec2(e, 0.)), skin(face + vec2(0., e))) - h;
  vec3 n = normalize(flatN - turn(vRot, lid ? vec3(slope.x, 0., slope.y) : end ? vec3(0., slope.y, slope.x) : vec3(slope, 0.)) * 1.7);
  float edge = pow(max(1. - abs(dot(n, v)), 0.), 3.), soft = texture(uGrain, face * .23).b;
  float ice = clamp(exp(-rim * 5.5) * (.35 + .9 * soft) + smoothstep(.6, .95, texture(uGrain, face * .07 + .6).g) * .3, 0., 1.) * uFrost;
  float crack = pow(1. - abs(texture(uGrain, face * .13 + .11).r * 2. - 1.), 60.) * smoothstep(.45, .7, texture(uGrain, face * .05 + .2).g) * uFrost;
  if (uBack > .5) { color = vec4(tint * (min(studio(reflect(-v, -n), .3), 1.4) * mix(.1, .04, uDay) + ice * .035 + crack * .12 + .22 * exp(-rim * 30.) * uFrost), 0.); return; }
  vec3 right = normalize(cross(vec3(0., 1., 0.), v)), up = cross(v, right);
  vec2 tilt = vec2(dot(n, right), dot(n, up)) - vec2(dot(flatN, right), dot(flatN, up)) * .8;
  vec2 uv = gl_FragCoord.xy / uView, bend = tilt * vec2(uView.y / uView.x, 1.) * .055;
  float blur = clamp(ice * 5. - .4, 0., 4.5);
  vec4 r = textureLod(uBehind, uv - bend * (1. - uFringe), blur), g = textureLod(uBehind, uv - bend, blur), b = textureLod(uBehind, uv - bend * (1. + uFringe), blur);
  vec3 c = vec3(r.r, g.g, b.b) * (1. - .3 * ice) * 1.05;
  c += tint * (min(studio(reflect(-v, n), .1 + ice * .3), 1.4) * (.05 + .8 * edge) + ice * (.06 + .1 * max(n.y, 0.)) + crack * .4 + .4 * exp(-rim * 30.) * uFrost);
  c += tint * (.014 + .05 * soft * soft) * uFrost * (1. - uDay);
  /* in the light look it is smoked glass with a little of the figure's colour, so that the figure, the cracks and the white edges stand out */
  float body = uDay * uFrost * (.62 + .16 * (1. - max(n.y, 0.)) + .14 * soft), alpha = max(g.a, max(.2 * uFrost, body));
  c = c * mix(1., .9, uDay) + mix(vec3(.045, .062, .1), uHue * .13, .3) * body * (1. - g.a);
  if (uRub > 0.) {
    vec2 w = net(vP, flatN) * uFrost;
    c = c * (1. - .22 * w.y * uRub) + w.x * uRub * .8 * vec3(.94, .97, 1.);
  }
  color = vec4(c, alpha);
}`

/* the same net on the glass in front of a small scene */
export const PANE_FRAG = `uniform sampler2D uGrain; ${NET}
uniform vec3 uMid, uRight, uUp; uniform float uPane; in vec2 vUv; out vec4 color;
void main() {
  vec2 s = vUv * 2. - 1., f = vec2(s.x * length(uRight), s.y * length(uUp));
  vec2 w = weave(f + 1.7, uMid + uRight * s.x + uUp * s.y, normalize(uRight), normalize(uUp));
  color = vec4(vec3(.94, .97, 1.) * w.x, w.x) * uPane;
}`

export const COPY_FRAG = `uniform sampler2D uFrom; in vec2 vUv; out vec4 color; void main() { color = texture(uFrom, vUv); }`

export const DOWN_FRAG = `uniform sampler2D uFrom; uniform vec2 uTexel; uniform float uCut; in vec2 vUv; out vec4 color;
/* the scene has empty smaller copies unless there is ice, so always the full one */
vec3 s(float x, float y) { return textureLod(uFrom, vUv + vec2(x, y) * uTexel, 0.).rgb; }
void main() {
  vec3 a = s(-1., -1.) + s(1., -1.) + s(-1., 1.) + s(1., 1.);
  vec3 b = s(-2., 0.) + s(2., 0.) + s(0., -2.) + s(0., 2.), d = s(-2., -2.) + s(2., -2.) + s(-2., 2.) + s(2., 2.);
  vec3 c = a * .15 + b * .06 + d * .025 + s(0., 0.) * .06;
  if (uCut > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uCut, uCut * 3., l); c = min(c, vec3(9.)); }
  color = vec4(c, 1.);
}`
export const UP_FRAG = `uniform sampler2D uFrom; uniform vec2 uTexel; uniform float uGain; in vec2 vUv; out vec4 color;
/* the scene has empty smaller copies unless there is ice, so always the full one */
vec3 s(float x, float y) { return textureLod(uFrom, vUv + vec2(x, y) * uTexel, 0.).rgb; }
void main() {
  vec3 c = s(0., 0.) * 4. + (s(-1., 0.) + s(1., 0.) + s(0., -1.) + s(0., 1.)) * 2. + s(-1., -1.) + s(1., -1.) + s(-1., 1.) + s(1., 1.);
  color = vec4(c / 16. * uGain, 1.);
}`
export const GRADE_FRAG = `uniform sampler2D uScene, uBloom, uGrain; uniform vec2 uView; uniform float uGlow, uFringe, uExposure, uDim, uTime, uSmear; uniform vec4 uEdge, uQuiet; in vec2 vUv; out vec4 color;
vec3 film(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main() {
  vec2 off = vUv - .5; vec2 uv = vUv;
  if (uSmear > 0.) { float row = floor(vUv.y * 42.); uv.x += (fract(sin(row * 91.7 + floor(uTime * 24.) * 7.3) * 4375.5) - .5) * .05 * uSmear * step(.55, fract(row * .37 + uTime * 3.1)); }
  vec2 f = off * (uFringe + uFringe * dot(off, off) * 6.);
  vec4 r = textureLod(uScene, uv + f, 0.), g = textureLod(uScene, uv, 0.), b = textureLod(uScene, uv - f, 0.);
  vec3 bloom = texture(uBloom, uv).rgb; bloom.r = mix(bloom.r, texture(uBloom, uv + f * 2.).r, .6); bloom.b = mix(bloom.b, texture(uBloom, uv - f * 2.).b, .6);
  vec3 x = (vec3(r.r, g.g, b.b) + bloom * uGlow) * uExposure, c = film(x);
  /* bright colours keep their colour instead of turning white */
  float most = max(x.r, max(x.g, x.b)); c = mix(c, x / max(most, 1e-4) * film(vec3(most)), .62);
  float dust = texture(uGrain, gl_FragCoord.xy / 256. + fract(vec2(uTime * 7.13, uTime * 3.37))).b - .5;
  c += dust * .035 * (.25 + sqrt(max(c.g, 0.)));
  c = pow(max(c, 0.), vec3(.94)) * uDim; float cover = max(g.a, max(r.a, b.a)) * uDim;
  vec4 far = smoothstep(vec4(0.), max(uEdge, 1e-4), vec4(vUv.x, 1. - vUv.x, 1. - vUv.y, vUv.y));
  /* behind words the scene steps back */
  vec2 near = max(uQuiet.xy - vUv, vUv - uQuiet.zw) * vec2(uView.x / uView.y, 1.); float calm = mix(.22, 1., smoothstep(0., .08, max(near.x, near.y)));
  color = vec4(c, max(cover, max(c.r, max(c.g, c.b)))) * far.x * far.y * far.z * far.w * calm;
}`

/* behind the whole page: points and lines in one. A line with round ends, as wide and as soft at each end as its distance makes it. A point is a line without length */
export const STROKE_VERT = `layout(location = 0) in vec4 iEnds; layout(location = 1) in vec4 iWide; layout(location = 2) in vec4 iFrom; layout(location = 3) in vec4 iTo;
uniform vec2 uView; out vec2 vP; flat out vec4 vEnds, vWide, vFrom, vTo;
void main() {
  vec2 a = iEnds.xy, d = iEnds.zw - a; float l = length(d); vec2 u = l > 1e-3 ? d / l : vec2(1., 0.);
  float end = float(gl_VertexID & 1), side = float(gl_VertexID & 2) - 1., r = mix(iWide.x + iWide.z, iWide.y + iWide.w, end);
  vP = mix(a - u * r, iEnds.zw + u * r, end) + vec2(-u.y, u.x) * side * r;
  vEnds = iEnds; vWide = iWide; vFrom = iFrom; vTo = iTo; gl_Position = vec4(vP / uView * 2. - 1., 0., 1.);
}`
export const STROKE_FRAG = `in vec2 vP; flat in vec4 vEnds, vWide, vFrom, vTo; out vec4 color;
void main() {
  vec2 d = vEnds.zw - vEnds.xy; float t = clamp(dot(vP - vEnds.xy, d) / max(dot(d, d), 1e-4), 0., 1.);
  float r = mix(vWide.x, vWide.y, t), s = mix(vWide.z, vWide.w, t); vec4 c = mix(vFrom, vTo, t);
  /* a line is brightest at the points it joins */
  color = vec4(c.rgb, 1.) * c.a * (.5 + .5 * abs(2. * t - 1.)) * (1. - smoothstep(r - s, r + s, distance(vP, vEnds.xy + d * t)));
}`
export const FACET_VERT = `layout(location = 0) in vec2 aAt; layout(location = 1) in vec4 aTone; uniform vec2 uView; out vec4 vTone; void main() { vTone = vec4(aTone.rgb, 1.) * aTone.a; gl_Position = vec4(aAt / uView * 2. - 1., 0., 1.); }`
export const FACET_FRAG = `in vec4 vTone; out vec4 color; void main() { color = vTone; }`
/* the page itself with the net on it. In the picture it reads, alpha is how much is there and the colour is whose it is; all colours come from air.ts */
export const WEB_FRAG = `uniform sampler2D uFrom, uGrain; uniform float uTime, uDay, uWideness, uMost; uniform vec3 uLow, uHigh, uFog; in vec2 vUv; out vec4 color;
void main() {
  vec4 c = textureLod(uFrom, vUv, 0.); vec3 own = c.rgb / max(c.a, 1e-4); vec2 p = vUv * vec2(uWideness, 1.);
  /* slow clouds: a faint mist on the black page, the sky of the pale one */
  float cloud = textureLod(uGrain, p * .16 + uTime * vec2(.0021, .0009), 1.).r * .6 + textureLod(uGrain, p * .33 - uTime * vec2(.0016, .0022), 1.).g * .4;
  /* nothing behind the words gets brighter than uMost; what is faint stays as it is */
  float much = uMost * (1. - exp(-c.a / uMost));
  vec3 dark = vec3(.034, .034, .041) + uFog * smoothstep(.36, .86, cloud + (.5 - vUv.y) * .2) * .3 + mix(own, vec3(1.), smoothstep(1.3, 3., c.a) * .4) * much;
  vec3 pale = mix(mix(uLow, uHigh, smoothstep(.26, .74, cloud + (vUv.y - .5) * .26)), own, min(1. - exp(-c.a * 1.9), .9));
  color = vec4(mix(dark, pale, uDay) + (texture(uGrain, gl_FragCoord.xy / 256. + fract(uTime * vec2(5.1, 3.7))).b - .5) * .012, 1.);
}`
