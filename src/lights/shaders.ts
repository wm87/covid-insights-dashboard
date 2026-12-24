/**
 * Every light knows all of its places. The graphics card works out where it is between two forms,
 * how old it is and how bright. The processor only sends a handful of numbers per picture.
 */
export const LIGHT_VERTEX_SHADER = `#version 300 es
precision highp float;
precision highp int;

layout(location = 0) in vec2 a_place;   // longitude and latitude, -1 to 1
layout(location = 1) in vec2 a_wave;    // day and height, 0 to 1
layout(location = 2) in vec2 a_disc;    // place in the disc, -1 to 1
layout(location = 3) in vec4 a_moment;  // appearance, turning white, country, height of the wave

uniform vec2 u_stage;
uniform float u_ratio;
uniform float u_day;
uniform float u_days;
uniform float u_motion;
uniform int u_from;
uniform int u_to;
uniform float u_morph;
uniform vec4 u_frames[6];
uniform mat3 u_turn;
uniform highp sampler2D u_countries;  // disc x, disc y, radius, first case
uniform float u_selected;
uniform vec3 u_pointer;               // x, y, strength
uniform float u_size;
uniform float u_gain;
uniform float u_share;                // of the light that one picture adds, less with tails
uniform bool u_isLand;

out vec3 v_color;

const float PI = 3.14159265;
const float NEVER = 65535.0;
const float EYE = 5.0;

float hash(float n) { return fract(sin(n * 78.233 + 12.9898) * 43758.5453); }

/** Three random numbers that belong to this light for good. */
vec3 getRandom(uint seed) {
  uvec3 v = uvec3(seed, seed ^ 0x9E3779B9u, seed * 0x85EBCA6Bu) * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return vec3(v) / 4294967295.0;
}

struct Spot { vec2 position; float light; float size; };

float whiteAge() { return a_moment.y >= NEVER ? -1.0 : u_day - a_moment.y; }

vec2 toMap(vec2 place) {
  float lambda = place.x * PI;
  float phi = place.y * PI * 0.5;
  float p2 = phi * phi;
  float p4 = p2 * p2;
  return vec2(
    lambda * (0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4))),
    phi * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)))
  );
}

Spot getSpot(int form, float white, float r1, float r2, float r3) {
  vec4 frame = u_frames[form];
  float rise = white < 0.0 ? 0.0 : smoothstep(0.0, 45.0, white);

  if (form == 0) {
    float lambda = a_place.x * PI;
    float phi = a_place.y * PI * 0.5;
    vec3 point = u_turn * vec3(cos(phi) * cos(lambda), cos(phi) * sin(lambda), sin(phi));
    // White lights leave the ground and stay above it.
    point *= 1.0 + rise * (0.03 + 0.26 * r2 * r2);
    float scale = EYE / (EYE - point.z);
    vec2 flat_ = point.xy * scale;
    float edge = point.z - 1.0 / EYE;
    float isFront = smoothstep(-0.02, 0.12, edge);
    // Behind the globe only what rises above its edge can be seen.
    float isBeside = smoothstep(1.02, 1.03, length(flat_)) * 0.6;
    return Spot(frame.xy + vec2(flat_.x, -flat_.y) * frame.zw, max(isFront, isBeside), 1.0);
  }
  if (form == 1) {
    vec2 point = toMap(a_place);
    point.y += rise * (0.02 + 0.22 * r2 * r2);
    return Spot(frame.xy + vec2(point.x, -point.y) * frame.zw, 1.0, 1.0);
  }
  if (form == 2) {
    vec2 point = a_wave;
    float swell = 0.006 * sin(a_wave.x * 60.0 - u_motion * 0.9) * a_wave.y;
    point.y += swell;
    if (white >= 0.0) {
      // Above the day of the death, thinning out towards the wave and towards the top.
      vec2 sky = vec2(a_moment.y / u_days + (r3 - 0.5) * 0.05, 0.34 + 0.55 * (r1 + r2));
      point = mix(point, sky, rise);
    }
    return Spot(frame.xy + vec2(point.x, -point.y) * frame.zw, u_isLand ? 0.0 : 1.0, 1.0);
  }
  if (form == 3) {
    vec4 disc = texelFetch(u_countries, ivec2(int(a_moment.z), 0), 0);
    float turn = u_motion * 0.05 * (hash(a_moment.z) > 0.5 ? 1.0 : -1.0);
    vec2 spin = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * a_disc;
    spin = mix(spin, normalize(spin + 1e-4) * (1.05 + 0.09 * r2), rise);
    vec2 point = disc.xy + spin * disc.z;
    return Spot(frame.xy + vec2(point.x, -point.y) * frame.zw, u_isLand ? 0.0 : 1.0, 1.0);
  }
  if (form == 4) {
    if (white >= 0.0) {
      float height = 0.04 + 0.96 * r2;
      vec2 sky = vec2((r1 - 0.5) * frame.z * 1.04, -height * frame.y * 0.97);
      sky.y += (1.0 - rise) * height * frame.y;
      return Spot(frame.xy + sky, 0.5 + 0.5 * height, 0.8 + 0.5 * height);
    }
    // Rows of waves, closer together towards the horizon.
    float near = pow(r1, 2.3) * 1.12;
    float depth = 1.0 / (near + 0.045);
    float across = (r2 - 0.5) * 1.12;
    float world = across * depth * 2.2;
    float swell =
      sin(world * 1.3 + depth * 1.1 + u_motion * 0.5) * 0.55 +
      sin(world * 0.55 - depth * 2.3 - u_motion * 0.42) * 0.75 +
      sin(depth * 4.1 + world * 0.35 + u_motion * 0.8) * 0.5 +
      sin(world * 3.7 - depth * 5.0 + u_motion * 1.1) * 0.16;
    float y = near * frame.w - swell * frame.w * 0.085 * (near + 0.015);
    // The crests catch the light, the valleys stay dark. Near lights are fewer and larger.
    float crest = smoothstep(-1.3, 1.7, swell);
    float shine = (0.1 + 1.9 * crest * crest * crest) * mix(0.8, 1.7, near);
    return Spot(frame.xy + vec2(across * frame.z, y), u_isLand ? 0.0 : shine, 0.75 + 1.5 * near);
  }
  vec2 star = vec2(r1 - 0.5, r2 - 0.5) * 1.1;
  float brightness = pow(r3, 6.0);
  return Spot(frame.xy + star * frame.zw, 0.3 + 3.2 * brightness, 0.8 + 0.9 * brightness);
}

/** From the blue of quiet times to the gold of the highest wave. Brightness rises all the way. */
vec3 getWaveColor(float height) {
  vec3 color = mix(vec3(0.13, 0.24, 0.78), vec3(0.42, 0.26, 0.95), smoothstep(0.02, 0.25, height));
  color = mix(color, vec3(1.05, 0.28, 0.72), smoothstep(0.22, 0.5, height));
  color = mix(color, vec3(1.5, 0.55, 0.3), smoothstep(0.48, 0.76, height));
  return mix(color, vec3(1.9, 1.2, 0.55), smoothstep(0.74, 1.0, height));
}

void main() {
  vec3 random = getRandom(uint(gl_VertexID));
  float r1 = random.x;
  float r2 = random.y;
  float r3 = random.z;
  float age = u_day - a_moment.x;
  float white = u_isLand ? -1.0 : whiteAge();

  // Each light sets out at its own time and flies in a slight curve.
  float way = clamp(u_morph * 1.55 - r3 * 0.55, 0.0, 1.0);
  way = way * way * (3.0 - 2.0 * way);
  Spot spot;
  if (u_morph >= 1.0) spot = getSpot(u_to, white, r1, r2, r3);
  else {
    Spot start = getSpot(u_from, white, r1, r2, r3);
    Spot end = getSpot(u_to, white, r1, r2, r3);
    vec2 path = end.position - start.position;
    float arc = sin(way * PI);
    vec2 bend = vec2(-path.y, path.x) * arc * (0.1 + 0.16 * r1);
    vec2 drift = vec2(sin(r2 * 40.0 + way * 5.0), cos(r1 * 40.0 + way * 4.0)) * arc * 26.0;
    spot = Spot(
      start.position + path * way + bend + drift,
      mix(start.light, end.light, way),
      mix(start.size, end.size, way)
    );
  }

  vec2 away = spot.position - u_pointer.xy;
  float touch = u_pointer.z * exp(-dot(away, away) / 2600.0);
  spot.position += normalize(away + 1e-3) * touch * (8.0 + 16.0 * r2);

  vec3 color;
  float size = u_size;
  if (u_isLand) {
    // The continents are dark until a country has its first case. Then it lights up for a while.
    color = vec3(0.17, 0.21, 0.44) * (0.55 + 0.45 * r3);
    if (age >= 0.0) {
      float isNew = exp(-age / 9.0);
      color = mix(vec3(0.4, 0.37, 0.8), vec3(2.6, 1.45, 0.62), isNew) * (0.6 + 0.5 * r3);
      size *= 1.0 + 0.5 * isNew;
    }
    size *= 1.25;
  } else if (white >= 0.0) {
    float twinkle = 0.82 + 0.18 * sin(u_motion * (0.6 + r3) + r1 * 60.0);
    float isNew = exp(-white / 12.0);
    color = vec3(1.0, 0.97, 0.94) * (1.3 + 1.8 * r3 * r3 + 4.0 * isNew) * twinkle;
    size *= 1.25 + 1.1 * r3 * r3 + isNew;
  } else {
    // Flares up, glows for about a month and then belongs to the past.
    float isNew = exp(-age / 5.0);
    float glow = exp(-age / 28.0);
    color = getWaveColor(a_moment.w / 65535.0) * (0.42 + 0.9 * glow) * (0.6 + 0.8 * r3);
    color += vec3(1.9, 1.5, 1.0) * isNew;
    size *= 1.0 + 0.8 * isNew;
  }
  if (u_selected >= 0.0) {
    if (!u_isLand && abs(a_moment.z - u_selected) < 0.5) {
      if (white < 0.0) color = vec3(1.9, 1.35, 0.5);
      size *= 1.3;
    } else color *= 0.2;
  }
  color *= 1.0 + touch * 2.0;

  size *= spot.size;

  bool isHidden = (!u_isLand && age < 0.0) || spot.light <= 0.001;
  vec2 clip = spot.position / u_stage * 2.0 - 1.0;
  gl_Position = isHidden ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(clip.x, -clip.y, 0.0, 1.0);
  float pixels = max(1.0, size * u_ratio);
  gl_PointSize = pixels;
  // The same amount of light, however many pixels it is spread over.
  float isLone = u_isLand || white >= 0.0 ? 1.0 : u_gain;
  v_color = color * spot.light * isLone * u_share * (u_ratio * u_ratio * 2.6) / (pixels * pixels);
}
`;

export const LIGHT_FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec3 v_color;
out vec4 color;
void main() {
  vec2 offset = gl_PointCoord * 2.0 - 1.0;
  float strength = max(0.0, 1.0 - dot(offset, offset));
  color = vec4(v_color * strength * strength * 2.4, 1.0);
}
`;

export const SCREEN_VERTEX_SHADER = `#version 300 es
out vec2 v_uv;
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  v_uv = corner;
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`;

/** The average of 16 pixels, so that lone lights do not flicker in the glow. */
export const SHRINK_FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_image;
uniform vec2 u_step;
out vec4 color;
void main() {
  vec4 sum = texture(u_image, v_uv + u_step) + texture(u_image, v_uv - u_step);
  sum += texture(u_image, v_uv + vec2(u_step.x, -u_step.y));
  sum += texture(u_image, v_uv + vec2(-u_step.x, u_step.y));
  color = sum * 0.25;
}
`;

/** Softens in one direction. Run on small pictures, this becomes a wide glow at little cost. */
export const BLUR_FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_image;
uniform vec2 u_step;
out vec4 color;
void main() {
  vec3 sum = texture(u_image, v_uv).rgb * 0.227;
  sum += (texture(u_image, v_uv + u_step * 1.385).rgb + texture(u_image, v_uv - u_step * 1.385).rgb) * 0.316;
  sum += (texture(u_image, v_uv + u_step * 3.231).rgb + texture(u_image, v_uv - u_step * 3.231).rgb) * 0.0705;
  color = vec4(sum, 1.0);
}
`;

/** Puts the earth, its air and the lights together. The background of the page shines through. */
export const FINAL_FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec2 v_uv;
uniform sampler2D u_lights;
uniform sampler2D u_glow;
uniform sampler2D u_haze;
uniform vec2 u_stage;
uniform vec4 u_globe;     // centre, radius, visibility
uniform float u_exposure;
out vec4 color;

float grain(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec3 light = texture(u_lights, v_uv).rgb;
  float strength = max(light.r, max(light.g, light.b));
  // Keeps a lone light in Siberia visible next to the brightness of Europe.
  float shown = 1.0 - exp(-1.25 * pow(strength * u_exposure, 0.62));
  vec3 hue = light / max(strength, 1e-5);
  vec3 result = mix(hue, vec3(1.0), smoothstep(0.72, 1.0, shown) * 0.55) * shown;
  vec3 glow = texture(u_glow, v_uv).rgb * 0.5 + texture(u_haze, v_uv).rgb * 0.42;
  result += (1.0 - exp(-glow * u_exposure)) * (1.0 - 0.6 * shown);
  float cover = 0.0;

  if (u_globe.w > 0.0) {
    vec2 point = vec2(v_uv.x, 1.0 - v_uv.y) * u_stage;
    vec2 offset = (point - u_globe.xy) / (u_globe.z * 1.0206);
    float reach = length(offset);
    float softness = 1.5 / u_globe.z;
    float inside = 1.0 - smoothstep(1.0 - softness, 1.0 + softness, reach);
    float sun = clamp(dot(vec3(offset.x, -offset.y, sqrt(max(0.0, 1.0 - reach * reach))), normalize(vec3(-0.5, 0.6, 0.62))), 0.0, 1.0);
    vec3 body = mix(vec3(0.016, 0.026, 0.07), vec3(0.055, 0.085, 0.2), sun * sun);
    float rim = pow(clamp(reach, 0.0, 1.0), 9.0) * inside;
    body += vec3(0.16, 0.24, 0.62) * rim * (0.35 + 0.65 * sun);
    float air = exp(-max(0.0, reach - 1.0) * 11.0) * (1.0 - inside);
    float side = 0.4 + 0.6 * smoothstep(-0.9, 0.8, dot(normalize(offset + 1e-4), normalize(vec2(-0.5, -0.6))));
    cover = inside * u_globe.w;
    result += (body * inside + vec3(0.22, 0.32, 0.85) * air * 0.42 * side) * u_globe.w;
  }
  // Fine noise instead of visible steps in the dark gradients.
  result += (grain(gl_FragCoord.xy) - 0.5) / 255.0;
  color = vec4(max(result, 0.0), max(cover, clamp(max(result.r, max(result.g, result.b)), 0.0, 1.0)));
}
`;
