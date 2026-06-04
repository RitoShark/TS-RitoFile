/**
 * Troybin Hash Resolver - Particle system hash resolution
 * Legacy particle-hash resolution; no pyritofile reference exists.
 * Resolves particle system property hashes to human-readable names
 *
 * Optimizations:
 * - Pre-computed hash caches for common property names
 * - Lazy initialization of name arrays
 * - Optimized hash computation with inline operations
 * - Cached fix dictionaries for reuse across multiple files
 */

import { INIBIN } from "./inibin";

// Constants
const RAND_VARS = 10;
const GPART_VARS = 50;
const ROT_VARS = 10;
const FIELD_VARS = 10;
const COMMENTS = ["", "'"];

// Global hash cache for resolved hashes (section:name -> hash)
const globalHashCache = new Map<string, number>();

// Global fix dictionary cache (weak reference to INIBIN -> fix dict)
const fixDictCache = new WeakMap<INIBIN, Map<number, [string, string]>>();

// Pre-computed name arrays (lazy initialization)
let cachedMaterialNames: string[] | null = null;
let cachedPartGroupNames: string[] | null = null;
let cachedPartFieldNames: string[] | null = null;
let cachedPartFluidNames: string[] | null = null;
let cachedSystemNames: string[] | null = null;
let cachedGroupNames: string[] | null = null;
let cachedFluidNames: string[] | null = null;
let cachedFieldNames: string[] | null = null;

/**
 * Hash function for INIBIN format (optimized)
 * Uses inline operations and avoids redundant unsigned conversions
 * @param value String value to hash
 * @param ret Initial hash value (default 0)
 * @returns 32-bit hash value
 */
export function ihash(value: string, ret: number = 0): number {
  // Check cache first for common hashes
  if (ret === 0) {
    const cached = globalHashCache.get(value);
    if (cached !== undefined) {
      return cached;
    }
  }

  // Optimized hash computation with inline lowercase conversion
  const len = value.length;
  for (let i = 0; i < len; i++) {
    const c = value.charCodeAt(i);
    // Inline lowercase: if uppercase (65-90), add 32
    const lower = c >= 65 && c <= 90 ? c + 32 : c;
    // Combine operations: multiply, add, mask in one expression
    ret = ((lower + 65599 * ret) & 0xffffffff) >>> 0;
  }

  // Cache result if no initial hash (common case)
  if (ret !== 0 && globalHashCache.size < 10000) {
    globalHashCache.set(value, ret);
  }

  return ret;
}

/**
 * Generate hash entries for section-name combinations (optimized)
 * Caches section hashes to avoid recomputation
 * @param sections Array of section names
 * @param names Array of property names
 * @returns Generator yielding [section, name, hash] tuples
 */
function* aIhash(
  sections: string[],
  names: string[],
): Generator<[string, string, number]> {
  // Cache section hashes to avoid recomputation
  const sectionHashes = new Map<string, number>();

  for (const section of sections) {
    // Get or compute section hash
    let sectionHash = sectionHashes.get(section);
    if (sectionHash === undefined) {
      sectionHash = ihash("*", ihash(section));
      sectionHashes.set(section, sectionHash);
    }

    // Generate hashes for all name variations
    const namesLen = names.length;
    for (let i = 0; i < namesLen; i++) {
      const rawName = names[i];
      // Try without comment first (most common)
      let ret = ihash(rawName, sectionHash);
      yield [section, rawName, ret];

      // Try with comment
      const commentedName = "'" + rawName;
      ret = ihash(commentedName, sectionHash);
      yield [section, commentedName, ret];
    }
  }
}

/**
 * Generate flex variations for property names
 * Creates: name, name_flex, name_flex0-3
 *
 * Example: flex('p-scale') produces:
 * - p-scale
 * - p-scale_flex
 * - p-scale_flex0, p-scale_flex1, p-scale_flex2, p-scale_flex3
 *
 * @param args Property names to generate variations for
 * @returns Array of property names with flex variations
 */
export function flex(...args: string[]): string[] {
  return [
    ...args,
    ...args.map((a) => `${a}_flex`),
    ...args.flatMap((a) =>
      Array.from({ length: 4 }, (_, x) => `${a}_flex${x}`),
    ),
  ];
}

/**
 * Generate random variations for property names
 * Creates: name, name0-9, nameXP, nameXP0-9 (for each modifier)
 *
 * Example: rand(['X', 'Y'], 'p-vel') produces:
 * - p-vel
 * - p-vel0, p-vel1, ..., p-vel9
 * - p-velXP, p-velYP
 * - p-velXP0, p-velXP1, ..., p-velXP9, p-velYP0, ..., p-velYP9
 *
 * @param mods Modifier characters (e.g., ['X', 'Y', 'Z'] for vec3)
 * @param args Property names to generate variations for
 * @returns Array of property names with random variations
 */
export function rand(mods: string[], ...args: string[]): string[] {
  return [
    ...args,
    ...args.flatMap((a) =>
      Array.from({ length: RAND_VARS }, (_, x) => `${a}${x}`),
    ),
    ...args.flatMap((a) => mods.map((m) => `${a}${m}P`)),
    ...args.flatMap((a) =>
      mods.flatMap((m) =>
        Array.from({ length: RAND_VARS }, (_, x) => `${a}${m}P${x}`),
      ),
    ),
  ];
}

/**
 * Generate flex variations (float type)
 * Alias for flex() for consistency with naming conventions
 */
function flexFloat(...args: string[]): string[] {
  return flex(...args);
}

/**
 * Generate random variations for float properties
 * Uses modifiers ['X', ''] for float randomization
 */
function randFloat(...args: string[]): string[] {
  return rand(["X", ""], ...args);
}

/**
 * Generate random variations for vec2 properties
 * Uses modifiers ['X', 'Y'] for 2D vector components
 */
function randVec2(...args: string[]): string[] {
  return rand(["X", "Y"], ...args);
}

/**
 * Generate random variations for vec3 properties
 * Uses modifiers ['X', 'Y', 'Z'] for 3D vector components
 */
function randVec3(...args: string[]): string[] {
  return rand(["X", "Y", "Z"], ...args);
}

/**
 * Generate random variations for color properties
 * Uses modifiers ['R', 'G', 'B', 'A'] for color channels
 */
function randColor(...args: string[]): string[] {
  return rand(["R", "G", "B", "A"], ...args);
}

/**
 * Generate flex + random variations for float properties
 * Combines flex variations with float randomization
 */
function flexRandFloat(...args: string[]): string[] {
  return randFloat(...flex(...args));
}

/**
 * Generate flex + random variations for vec2 properties
 * Combines flex variations with vec2 randomization
 */
function flexRandVec2(...args: string[]): string[] {
  return randVec2(...flex(...args));
}

/**
 * Generate flex + random variations for vec3 properties
 * Combines flex variations with vec3 randomization
 */
function flexRandVec3(...args: string[]): string[] {
  return randVec3(...flex(...args));
}

/**
 * Generate flex + random variations for color properties
 * Combines flex variations with color randomization
 */
function flexRandColor(...args: string[]): string[] {
  return randColor(...flex(...args));
}

/**
 * Get material override property names (lazy initialization)
 */
function getMaterialNames(): string[] {
  if (cachedMaterialNames === null) {
    cachedMaterialNames = [
      "MaterialOverrideTransMap",
      "MaterialOverrideTransSource",
      "p-trans-sample",
      ...Array.from({ length: 5 }, (_, x) => [
        `MaterialOverride${x}BlendMode`,
        `MaterialOverride${x}GlossTexture`,
        `MaterialOverride${x}EmissiveTexture`,
        `MaterialOverride${x}FixedAlphaScrolling`,
        `MaterialOverride${x}Priority`,
        `MaterialOverride${x}RenderingMode`,
        `MaterialOverride${x}SubMesh`,
        `MaterialOverride${x}Texture`,
        `MaterialOverride${x}UVScroll`,
      ]).flat(),
    ];
  }
  return cachedMaterialNames;
}

/**
 * Get particle group part names (lazy initialization)
 */
function getPartGroupNames(): string[] {
  if (cachedPartGroupNames === null) {
    cachedPartGroupNames = Array.from(
      { length: GPART_VARS },
      (_, x) => `GroupPart${x}`,
    );
  }
  return cachedPartGroupNames;
}

/**
 * Get particle field names (lazy initialization)
 */
function getPartFieldNames(): string[] {
  if (cachedPartFieldNames === null) {
    cachedPartFieldNames = [
      ...Array.from({ length: FIELD_VARS - 1 }, (_, x) => x + 1).flatMap(
        (x) => [
          `field-accel-${x}`,
          `field-attract-${x}`,
          `field-drag-${x}`,
          `field-noise-${x}`,
          `field-orbit-${x}`,
        ],
      ),
    ];
  }
  return cachedPartFieldNames;
}

/**
 * Get particle fluid names (lazy initialization)
 */
function getPartFluidNames(): string[] {
  if (cachedPartFluidNames === null) {
    cachedPartFluidNames = ["fluid-params"];
  }
  return cachedPartFluidNames;
}

/**
 * Get system section property names (lazy initialization)
 */
function getSystemNames(): string[] {
  if (cachedSystemNames === null) {
    cachedSystemNames = [
      "AudioFlexValueParameterName",
      "AudioParameterFlexID",
      "build-up-time",
      "group-vis",
      "group-scale-cap",
      ...Array.from({ length: GPART_VARS }, (_, x) => [
        `GroupPart${x}`,
        `GroupPart${x}Type`,
        `GroupPart${x}Importance`,
        `Override-Offset${x}`,
        `Override-Rotation${x}`,
        `Override-Scale${x}`,
      ]).flat(),
      "KeepOrientationAfterSpellCast",
      ...getMaterialNames(),
      "PersistThruDeath",
      "PersistThruRevive",
      "SelfIllumination",
      "SimulateEveryFrame",
      "SimulateOncePerFrame",
      "SimulateWhileOffScreen",
      "SoundEndsOnEmitterEnd",
      "SoundOnCreate",
      "SoundPersistent",
      "SoundsPlayWhileOffScreen",
      "VoiceOverOnCreate",
      "VoiceOverPersistent",
    ];
  }
  return cachedSystemNames;
}

/**
 * Get field property names (lazy initialization)
 */
function getFieldNames(): string[] {
  if (cachedFieldNames === null) {
    cachedFieldNames = [
      "f-axisfrac",
      "f-localspace",
      ...randFloat("f-accel", "f-drag", "f-period", "f-radius", "f-veldelta"),
      ...randVec3("f-accel", "f-direction", "f-pos"),
    ];
  }
  return cachedFieldNames;
}

/**
 * Get fluid property names (lazy initialization)
 */
function getFluidNames(): string[] {
  if (cachedFluidNames === null) {
    cachedFluidNames = [
      "f-accel",
      "f-buoyancy",
      "f-denseforce",
      "f-diffusion",
      "f-dissipation",
      "f-life",
      "f-initdensity",
      "f-movement-x",
      "f-movement-y",
      "f-viscosity",
      "f-startkick",
      "f-rate",
      "f-rendersize",
      ...Array.from({ length: 4 }, (_, x) => [
        `f-jetdir${x}`,
        `f-jetdirdiff${x}`,
        `f-jetpos${x}`,
        `f-jetspeed${x}`,
      ]).flat(),
    ];
  }
  return cachedFluidNames;
}

/**
 * Get group property names (lazy initialization)
 * Comprehensive list with all variations
 */
function getGroupNames(): string[] {
  if (cachedGroupNames === null) {
    cachedGroupNames = Array.from(
      new Set([
        "ExcludeAttachmentType",
        "KeywordsExcluded",
        "KeywordsIncluded",
        "KeywordsRequired",
        "Particle-ScaleAlongMovementVector",
        "SoundOnCreate",
        "SoundPersistent",
        "VoiceOverOnCreate",
        "VoiceOverPersistent",
        "dont-scroll-alpha-UV",
        "e-active",
        "e-alpharef",
        "e-beam-segments",
        "e-censor-policy",
        "e-disabled",
        "e-life",
        "e-life-scale",
        "e-linger",
        "e-local-orient",
        "e-period",
        "e-shape-name",
        "e-shape-scale",
        "e-shape-use-normal-for-birth",
        "e-soft-in-depth",
        "e-soft-out-depth",
        "e-soft-in-depth-delta",
        "e-soft-out-depth-delta",
        "e-timeoffset",
        "e-trail-cutoff",
        "e-uvscroll",
        "e-uvscroll-mult",
        "flag-brighter-in-fow",
        "flag-disable-z",
        "flag-force-animated-mesh-z-write",
        "flag-projected",
        ...getMaterialNames(),
        "p-alphaslicerange",
        "p-animation",
        "p-backfaceon",
        "p-beammode",
        "p-bindtoemitter",
        "p-coloroffset",
        "p-colorscale",
        "p-colortype",
        "p-distortion-mode",
        "p-distortion-power",
        "p-falloff-texture",
        "p-fixedorbit",
        "p-fixedorbittype",
        "p-flexoffset",
        "p-flexscale",
        "p-followterrain",
        "p-frameRate",
        "p-frameRate-mult",
        "p-fresnel",
        "p-life-scale",
        "p-life-scale-offset",
        "p-life-scale-symX",
        "p-life-scale-symY",
        "p-life-scale-symZ",
        "p-linger",
        "p-local-orient",
        "p-lockedtoemitter",
        "p-mesh",
        "p-meshtex",
        "p-meshtex-mult",
        "p-normal-map",
        "p-numframes",
        "p-numframes-mult",
        "p-offsetbyheight",
        "p-offsetbyradius",
        "p-orientation",
        "p-projection-fading",
        "p-projection-y-range",
        "p-randomstartframe",
        "p-randomstartframe-mult",
        "p-reflection-fresnel",
        "p-reflection-map",
        "p-reflection-opacity-direct",
        "p-reflection-opacity-glancing",
        "p-rgba",
        "p-scalebias",
        "p-scalebyheight",
        "p-scalebyradius",
        "p-scaleupfromorigin",
        "p-shadow",
        "p-simpleorient",
        "p-skeleton",
        "p-skin",
        "p-startframe",
        "p-startframe-mult",
        "p-texdiv",
        "p-texdiv-mult",
        "p-texture",
        "p-texture-mode",
        "p-texture-mult",
        "p-texture-mult-mode",
        "p-texture-pixelate",
        "p-trailmode",
        "p-type",
        "p-uvmode",
        "p-uvparallax-scale",
        "p-uvscroll-alpha-mult",
        "p-uvscroll-no-alpha",
        "p-uvscroll-rgb",
        "p-uvscroll-rgb-clamp",
        "p-uvscroll-rgb-clamp-mult",
        "p-vec-velocity-minscale",
        "p-vec-velocity-scale",
        "p-vecalign",
        "p-xquadrot-on",
        "pass",
        "rendermode",
        "single-particle",
        "submesh-list",
        "teamcolor-correction",
        "uniformscale",

        ...flexFloat("p-scale", "p-scaleEmitOffset"),
        ...flexRandFloat("e-rate", "p-life", "p-rotvel"),
        ...flexRandVec2("e-uvoffset"),
        ...flexRandVec3("p-offset", "p-postoffset", "p-vel"),
        ...randColor(
          "e-censor-modulate",
          "e-rgba",
          "p-fresnel-color",
          "p-reflection-fresnel-color",
          "p-xrgba",
        ),
        ...randFloat(
          "e-color-modulate",
          "e-framerate",
          "p-bindtoemitter",
          "p-life",
          "p-quadrot",
          "p-rotvel",
          "p-scale",
          "p-xquadrot",
          "p-xscale",
          "e-rate",
        ),
        ...randVec2(
          "e-ratebyvel",
          "e-uvoffset",
          "e-uvoffset-mult",
          "p-uvscroll-rgb",
          "p-uvscroll-rgb-mult",
        ),
        ...randVec3(
          "Emitter-BirthRotationalAcceleration",
          "Particle-Acceleration",
          "Particle-Drag",
          "Particle-Velocity",
          "e-tilesize",
          "p-accel",
          "p-drag",
          "p-offset",
          "p-orbitvel",
          "p-postoffset",
          "p-quadrot",
          "p-rotvel",
          "p-scale",
          "p-vel",
          "p-worldaccel",
          "p-xquadrot",
          "p-xrgba-beam-bind-distance",
          "p-xscale",
        ),
        "ChildParticleName",
        "ChildSpawnAtBone",
        "ChildEmitOnDeath",
        "p-childProb",
        ...Array.from({ length: 10 }, (_, x) => [
          `ChildParticleName${x}`,
          `ChildSpawnAtBone${x}`,
          `ChildEmitOnDeath${x}`,
        ]).flat(),

        ...randFloat(
          ...Array.from({ length: ROT_VARS }, (_, x) => `e-rotation${x}`),
        ),
        ...Array.from({ length: ROT_VARS }, (_, x) => `e-rotation${x}-axis`),

        ...getPartFieldNames(),
        ...getPartFluidNames(),
      ]),
    );
  }
  return cachedGroupNames;
}

/**
 * Get values from INIBIN by section and property names (optimized)
 * Uses direct property access instead of 'in' operator for better performance
 * @param inibin INIBIN instance
 * @param sections Section names to search
 * @param names Property names to search
 * @returns Generator yielding found values
 */
function* getValues(
  inibin: INIBIN,
  sections: string[],
  names: string[],
): Generator<string> {
  const vals = inibin.Values;
  const unks = inibin.UNKNOWN_HASHES;

  // Optimized: use direct property access and hasOwnProperty
  for (const [section, name, h] of aIhash(sections, names)) {
    // Check unknown hashes first (more common in unresolved files)
    if (unks.hasOwnProperty(h)) {
      yield unks[h];
    } else {
      // Check if section exists and has the property
      const sectionVals = vals[section];
      if (sectionVals && sectionVals.hasOwnProperty(name)) {
        yield sectionVals[name];
      }
    }
  }
}

/**
 * Build hash resolution dictionary for particle system (optimized)
 * Uses caching to avoid recomputing fix dictionaries for the same INIBIN
 * @param inibin INIBIN instance
 * @returns Map of hash to [section, name] tuple
 */
export function getFixDict(inibin: INIBIN): Map<number, [string, string]> {
  // Check cache first
  const cached = fixDictCache.get(inibin);
  if (cached) {
    return cached;
  }

  // Initialize Values and UNKNOWN_HASHES if not present
  if (!inibin.Values) {
    inibin.Values = {};
  }
  if (!inibin.UNKNOWN_HASHES) {
    inibin.UNKNOWN_HASHES = {};
  }

  // Extract group names from System section (use lazy-initialized arrays)
  const partGroupNames = getPartGroupNames();
  const groups = Array.from(getValues(inibin, ["System"], partGroupNames));

  // Extract field and fluid names from groups
  const partFieldNames = getPartFieldNames();
  const partFluidNames = getPartFluidNames();
  const fields = Array.from(getValues(inibin, groups, partFieldNames));
  const fluids = Array.from(getValues(inibin, groups, partFluidNames));

  // Build hash resolution dictionary with pre-allocated size hint
  const fixDict = new Map<number, [string, string]>();

  // Get lazy-initialized name arrays
  const groupNames = getGroupNames();
  const fieldNames = getFieldNames();
  const fluidNames = getFluidNames();
  const systemNames = getSystemNames();

  // Add all hash resolutions (optimized order: most specific first)
  const resolutions: Array<[string[], string[]]> = [
    [groups, groupNames],
    [fields, fieldNames],
    [fluids, fluidNames],
    [["System"], systemNames],
  ];

  for (const [sections, names] of resolutions) {
    for (const [section, name, hash] of aIhash(sections, names)) {
      // Only set if not already present (first match wins)
      if (!fixDict.has(hash)) {
        fixDict.set(hash, [section, name]);
      }
    }
  }

  // Cache the result
  fixDictCache.set(inibin, fixDict);

  return fixDict;
}

/**
 * Resolve particle system hashes in INIBIN (optimized)
 * Moves resolved hashes from UNKNOWN_HASHES to Values
 * Uses optimized property access and batch operations
 * @param inibin INIBIN instance to resolve
 * @param fixDict Optional pre-computed fix dictionary
 */
export function resolve(
  inibin: INIBIN,
  fixDict?: Map<number, [string, string]>,
): void {
  // Build fix dictionary if not provided (will use cache if available)
  if (!fixDict) {
    fixDict = getFixDict(inibin);
  }

  const vals = inibin.Values;
  const unks = inibin.UNKNOWN_HASHES;

  // Batch section creation to avoid repeated checks
  const sectionsToCreate = new Set<string>();
  const resolutions: Array<[number, string, string, any]> = [];

  // First pass: collect resolutions and identify sections to create
  for (const [hash, [section, name]] of fixDict.entries()) {
    const hashNum = Number(hash);
    if (unks.hasOwnProperty(hashNum)) {
      const value = unks[hashNum];
      resolutions.push([hashNum, section, name, value]);

      // Mark section for creation if it doesn't exist
      if (!vals.hasOwnProperty(section)) {
        sectionsToCreate.add(section);
      }
    }
  }

  // Create all needed sections at once
  for (const section of sectionsToCreate) {
    vals[section] = {};
  }

  // Second pass: apply all resolutions
  for (const [hashNum, section, name, value] of resolutions) {
    vals[section][name] = value;
    delete unks[hashNum];
  }
}

/**
 * Troybin Hash Resolver class
 * Provides static methods for particle system hash resolution
 */
export class TroybinHashResolver {
  /**
   * Resolve particle system hashes in INIBIN
   */
  static resolve(
    inibin: INIBIN,
    fixDict?: Map<number, [string, string]>,
  ): void {
    resolve(inibin, fixDict);
  }

  /**
   * Get hash resolution dictionary
   */
  static getFixDict(inibin: INIBIN): Map<number, [string, string]> {
    return getFixDict(inibin);
  }

  /**
   * Compute hash for value with optional initial hash
   */
  static ihash(value: string, ret: number = 0): number {
    return ihash(value, ret);
  }

  /**
   * Generate flex variations
   */
  static flex(...args: string[]): string[] {
    return flex(...args);
  }

  /**
   * Generate random variations
   */
  static rand(mods: string[], ...args: string[]): string[] {
    return rand(mods, ...args);
  }
}
