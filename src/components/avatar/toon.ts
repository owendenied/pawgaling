import * as THREE from "three";

import { BRAND_COLORS } from "@/lib/design/brand-colors";

import { parseHex } from "./parts/coat";

/*
 * The 3D pet's flat toon look, built in the browser (Blender's toon
 * shaders don't survive a glTF export). The review sheets from
 * `pnpm avatar:sheet` use the same recipe, so what Kierzene approves is
 * what owners see.
 */

/**
 * Three flat light bands. The key light's angle to the surface, mapped to
 * 0–1, picks a texel; the values are linear, so the shadow, middle and lit
 * bands show the colour at about 63%, 84% and 100% of its hex.
 */
export function toonRamp(): THREE.DataTexture {
  const ramp = new THREE.DataTexture(
    new Uint8Array([91, 91, 91, 255, 171, 171, 171, 255, 255, 255, 255, 255]),
    3,
    1,
    THREE.RGBAFormat,
  );
  ramp.minFilter = THREE.NearestFilter;
  ramp.magFilter = THREE.NearestFilter;
  ramp.generateMipmaps = false;
  ramp.needsUpdate = true;
  return ramp;
}

/** A flat toon material in one colour. */
export function toonMaterial(color: string, ramp: THREE.Texture) {
  return new THREE.MeshToonMaterial({ color, gradientMap: ramp });
}

export interface CoatUniforms {
  patternSet: { value: number };
  /** -1 for a solid coat. */
  patternChannel: { value: number };
  coatSecondary: { value: THREE.Color };
  coatAccent: { value: THREE.Color };
  markingColors: { value: THREE.Color[] };
  /** 1 for each marking that shows, in AVATAR_MARKINGS order. */
  markingOn: { value: THREE.Vector4 };
  blushColor: { value: THREE.Color };
  /** How strongly the cheeks blush, 0–1 (fainter on darker coats). */
  blushAmount: { value: number };
}

const COAT_VERTEX = /* glsl */ `
attribute vec4 _patterns0;
attribute vec4 _patterns1;
attribute vec4 _patterns2;
attribute vec4 _markings;
uniform int patternSet;
uniform int patternChannel;
varying float vPattern;
varying vec4 vMarkings;
varying float vBlush;
`;

const COAT_FRAGMENT = /* glsl */ `
uniform vec3 coatSecondary;
uniform vec3 coatAccent;
uniform vec3 markingColors[4];
uniform vec4 markingOn;
uniform vec3 blushColor;
uniform float blushAmount;
varying float vPattern;
varying vec4 vMarkings;
varying float vBlush;
// A threshold one screen pixel wide, so pattern edges are crisp but not
// jagged however close the camera is.
float band(float value, float edge) {
  float width = max(fwidth(value), 1e-4);
  return smoothstep(edge - width, edge + width, value);
}
`;

/**
 * The coat: the primary colour, with the chosen pattern and the markings
 * read from the model's per-vertex values (see the 3D model contract).
 * A value under 0.25 is the coat, 0.25–0.75 the second colour, above
 * 0.75 the accent; a marking shows above 0.5. The cheeks' blush blends in
 * softly on top.
 */
export function coatMaterial(ramp: THREE.Texture) {
  const material = toonMaterial("#ffffff", ramp);
  const uniforms: CoatUniforms = {
    patternSet: { value: 0 },
    patternChannel: { value: -1 },
    coatSecondary: { value: new THREE.Color() },
    coatAccent: { value: new THREE.Color() },
    markingColors: { value: [0, 1, 2, 3].map(() => new THREE.Color()) },
    markingOn: { value: new THREE.Vector4() },
    blushColor: { value: new THREE.Color() },
    blushAmount: { value: 0 },
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = (COAT_VERTEX + shader.vertexShader).replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
  vec4 patternSource = patternSet == 1 ? _patterns1 : (patternSet == 2 ? _patterns2 : _patterns0);
  vPattern = patternChannel < 0 ? 0.0 : patternSource[patternChannel];
  vMarkings = _markings;
  // The blush rides in the spare 12th pattern channel.
  vBlush = _patterns2.w;`,
    );
    shader.fragmentShader = (COAT_FRAGMENT + shader.fragmentShader).replace(
      "#include <color_fragment>",
      `#include <color_fragment>
  vec3 coat = diffuseColor.rgb;
  coat = mix(coat, coatSecondary, band(vPattern, 0.25));
  coat = mix(coat, coatAccent, band(vPattern, 0.75));
  for (int i = 0; i < 4; i++) {
    coat = mix(coat, markingColors[i], markingOn[i] * band(vMarkings[i], 0.5));
  }
  // Blended softly, never as a hard edge.
  coat = mix(coat, blushColor, blushAmount * clamp(vBlush, 0.0, 1.0));
  diffuseColor.rgb = coat;`,
    );
  };
  // Every pet's coat shares one compiled program.
  material.customProgramCacheKey = () => "pawgaling-coat";
  return { material, uniforms };
}

/**
 * The ink outline: each mesh drawn again, back faces only, pushed out
 * along its normals after skinning and shape keys (an inverted hull).
 *
 * @param width - How far out, in metres.
 */
export function outlineMaterial(color: string, width: number) {
  const material = new THREE.MeshBasicMaterial({
    color,
    side: THREE.BackSide,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.outlineWidth = { value: width };
    shader.vertexShader =
      `uniform float outlineWidth;\n${shader.vertexShader}`.replace(
        "#include <skinning_vertex>",
        `#include <skinning_vertex>
#ifdef USE_SKINNING
  transformed += normalize(objectNormal) * outlineWidth;
#else
  transformed += normalize(normal) * outlineWidth;
#endif`,
      );
  };
  material.customProgramCacheKey = () => `pawgaling-outline-${width}`;
  return material;
}

/** A soft round shadow under the pet: one textured quad, no extra pass. */
export function blobShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const context = canvas.getContext("2d");
  if (context) {
    const ink = parseHex(BRAND_COLORS.ink) ?? { r: 0, g: 0, b: 0 };
    const rgba = (alpha: number) =>
      `rgba(${ink.r}, ${ink.g}, ${ink.b}, ${alpha})`;
    const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, rgba(0.28));
    gradient.addColorStop(1, rgba(0));
    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
