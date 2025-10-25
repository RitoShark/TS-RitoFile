/**
 * Troybin Hash Resolver - Particle system hash resolution
 * Based on lolpytools troybin_fix.py reference implementation
 * Resolves particle system property hashes to human-readable names
 */

import { INIBIN } from './inibin';

// Constants
const RAND_VARS = 10;
const GPART_VARS = 50;
const ROT_VARS = 10;
const FIELD_VARS = 10;
const COMMENTS = ['', "'"];

/**
 * Hash function for INIBIN format
 * @param value String value to hash
 * @param ret Initial hash value (default 0)
 * @returns 32-bit hash value
 */
export function ihash(value: string, ret: number = 0): number {
  for (let i = 0; i < value.length; i++) {
    const c = value.charCodeAt(i);
    const lower = c >= 65 && c <= 90 ? c + 32 : c; // Convert to lowercase
    ret = ((lower + ((65599 * ret) & 0xffffffff)) & 0xffffffff) >>> 0;
  }
  
  return ret >>> 0;
}

/**
 * Generate hash entries for section-name combinations
 * @param sections Array of section names
 * @param names Array of property names
 * @returns Generator yielding [section, name, hash] tuples
 */
function* aIhash(sections: string[], names: string[]): Generator<[string, string, number]> {
  for (const section of sections) {
    const sectionHash = ihash('*', ihash(section));
    for (const rawName of names) {
      for (const comment of COMMENTS) {
        const name = comment + rawName;
        const ret = ihash(name, sectionHash);
        yield [section, name, ret];
      }
    }
  }
}

/**
 * Generate flex variations for property names
 * Creates: name, name_flex, name_flex0-3
 * @param args Property names
 * @returns Array of property names with flex variations
 */
export function flex(...args: string[]): string[] {
  return [
    ...args,
    ...args.map(a => `${a}_flex`),
    ...args.flatMap(a => Array.from({ length: 4 }, (_, x) => `${a}_flex${x}`)),
  ];
}

/**
 * Generate random variations for property names
 * Creates: name, name0-9, nameXP, nameXP0-9 (for each modifier)
 * @param mods Modifier characters (e.g., ['X', 'Y', 'Z'])
 * @param args Property names
 * @returns Array of property names with random variations
 */
export function rand(mods: string[], ...args: string[]): string[] {
  return [
    ...args,
    ...args.flatMap(a => Array.from({ length: RAND_VARS }, (_, x) => `${a}${x}`)),
    ...args.flatMap(a => mods.map(m => `${a}${m}P`)),
    ...args.flatMap(a => 
      mods.flatMap(m => Array.from({ length: RAND_VARS }, (_, x) => `${a}${m}P${x}`))
    ),
  ];
}

/**
 * Generate flex variations (float type)
 */
function flexFloat(...args: string[]): string[] {
  return flex(...args);
}

/**
 * Generate random variations for float properties
 */
function randFloat(...args: string[]): string[] {
  return rand(['X', ''], ...args);
}

/**
 * Generate random variations for vec2 properties
 */
function randVec2(...args: string[]): string[] {
  return rand(['X', 'Y'], ...args);
}

/**
 * Generate random variations for vec3 properties
 */
function randVec3(...args: string[]): string[] {
  return rand(['X', 'Y', 'Z'], ...args);
}

/**
 * Generate random variations for color properties
 */
function randColor(...args: string[]): string[] {
  return rand(['R', 'G', 'B', 'A'], ...args);
}

/**
 * Generate flex + random variations for float properties
 */
function flexRandFloat(...args: string[]): string[] {
  return randFloat(...flex(...args));
}

/**
 * Generate flex + random variations for vec2 properties
 */
function flexRandVec2(...args: string[]): string[] {
  return randVec2(...flex(...args));
}

/**
 * Generate flex + random variations for vec3 properties
 */
function flexRandVec3(...args: string[]): string[] {
  return randVec3(...flex(...args));
}

/**
 * Generate flex + random variations for color properties
 */
function flexRandColor(...args: string[]): string[] {
  return randColor(...flex(...args));
}

/**
 * Material override property names
 */
const materialNames = [
  'MaterialOverrideTransMap',
  'MaterialOverrideTransSource',
  'p-trans-sample',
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

/**
 * Particle group part names (GroupPart0-49)
 */
const partGroupNames = Array.from({ length: GPART_VARS }, (_, x) => `GroupPart${x}`);

/**
 * Particle field names (field-accel-1 through field-orbit-9)
 */
const partFieldNames = [
  ...Array.from({ length: FIELD_VARS - 1 }, (_, x) => x + 1).flatMap(x => [
    `field-accel-${x}`,
    `field-attract-${x}`,
    `field-drag-${x}`,
    `field-noise-${x}`,
    `field-orbit-${x}`,
  ]),
];

/**
 * Particle fluid names
 */
const partFluidNames = ['fluid-params'];

/**
 * System section property names
 */
const systemNames = [
  'AudioFlexValueParameterName',
  'AudioParameterFlexID',
  'build-up-time',
  'group-vis',
  'group-scale-cap',
  ...Array.from({ length: GPART_VARS }, (_, x) => [
    `GroupPart${x}`,
    `GroupPart${x}Type`,
    `GroupPart${x}Importance`,
    `Override-Offset${x}`,
    `Override-Rotation${x}`,
    `Override-Scale${x}`,
  ]).flat(),
  'KeepOrientationAfterSpellCast',
  ...materialNames,
  'PersistThruDeath',
  'PersistThruRevive',
  'SelfIllumination',
  'SimulateEveryFrame',
  'SimulateOncePerFrame',
  'SimulateWhileOffScreen',
  'SoundEndsOnEmitterEnd',
  'SoundOnCreate',
  'SoundPersistent',
  'SoundsPlayWhileOffScreen',
  'VoiceOverOnCreate',
  'VoiceOverPersistent',
];

/**
 * Field property names
 */
const fieldNames = [
  'f-axisfrac',
  'f-localspace',
  ...randFloat('f-accel', 'f-drag', 'f-period', 'f-radius', 'f-veldelta'),
  ...randVec3('f-accel', 'f-direction', 'f-pos'),
];

/**
 * Fluid property names
 */
const fluidNames = [
  'f-accel',
  'f-buoyancy',
  'f-denseforce',
  'f-diffusion',
  'f-dissipation',
  'f-life',
  'f-initdensity',
  'f-movement-x',
  'f-movement-y',
  'f-viscosity',
  'f-startkick',
  'f-rate',
  'f-rendersize',
  ...Array.from({ length: 4 }, (_, x) => [
    `f-jetdir${x}`,
    `f-jetdirdiff${x}`,
    `f-jetpos${x}`,
    `f-jetspeed${x}`,
  ]).flat(),
];

/**
 * Group property names (comprehensive list with all variations)
 */
const groupNames = Array.from(new Set([
  'ExcludeAttachmentType',
  'KeywordsExcluded',
  'KeywordsIncluded',
  'KeywordsRequired',
  'Particle-ScaleAlongMovementVector',
  'SoundOnCreate',
  'SoundPersistent',
  'VoiceOverOnCreate',
  'VoiceOverPersistent',
  'dont-scroll-alpha-UV',
  'e-active',
  'e-alpharef',
  'e-beam-segments',
  'e-censor-policy',
  'e-disabled',
  'e-life',
  'e-life-scale',
  'e-linger',
  'e-local-orient',
  'e-period',
  'e-shape-name',
  'e-shape-scale',
  'e-shape-use-normal-for-birth',
  'e-soft-in-depth',
  'e-soft-out-depth',
  'e-soft-in-depth-delta',
  'e-soft-out-depth-delta',
  'e-timeoffset',
  'e-trail-cutoff',
  'e-uvscroll',
  'e-uvscroll-mult',
  'flag-brighter-in-fow',
  'flag-disable-z',
  'flag-force-animated-mesh-z-write',
  'flag-projected',
  ...materialNames,
  'p-alphaslicerange',
  'p-animation',
  'p-backfaceon',
  'p-beammode',
  'p-bindtoemitter',
  'p-coloroffset',
  'p-colorscale',
  'p-colortype',
  'p-distortion-mode',
  'p-distortion-power',
  'p-falloff-texture',
  'p-fixedorbit',
  'p-fixedorbittype',
  'p-flexoffset',
  'p-flexscale',
  'p-followterrain',
  'p-frameRate',
  'p-frameRate-mult',
  'p-fresnel',
  'p-life-scale',
  'p-life-scale-offset',
  'p-life-scale-symX',
  'p-life-scale-symY',
  'p-life-scale-symZ',
  'p-linger',
  'p-local-orient',
  'p-lockedtoemitter',
  'p-mesh',
  'p-meshtex',
  'p-meshtex-mult',
  'p-normal-map',
  'p-numframes',
  'p-numframes-mult',
  'p-offsetbyheight',
  'p-offsetbyradius',
  'p-orientation',
  'p-projection-fading',
  'p-projection-y-range',
  'p-randomstartframe',
  'p-randomstartframe-mult',
  'p-reflection-fresnel',
  'p-reflection-map',
  'p-reflection-opacity-direct',
  'p-reflection-opacity-glancing',
  'p-rgba',
  'p-scalebias',
  'p-scalebyheight',
  'p-scalebyradius',
  'p-scaleupfromorigin',
  'p-shadow',
  'p-simpleorient',
  'p-skeleton',
  'p-skin',
  'p-startframe',
  'p-startframe-mult',
  'p-texdiv',
  'p-texdiv-mult',
  'p-texture',
  'p-texture-mode',
  'p-texture-mult',
  'p-texture-mult-mode',
  'p-texture-pixelate',
  'p-trailmode',
  'p-type',
  'p-uvmode',
  'p-uvparallax-scale',
  'p-uvscroll-alpha-mult',
  'p-uvscroll-no-alpha',
  'p-uvscroll-rgb',
  'p-uvscroll-rgb-clamp',
  'p-uvscroll-rgb-clamp-mult',
  'p-vec-velocity-minscale',
  'p-vec-velocity-scale',
  'p-vecalign',
  'p-xquadrot-on',
  'pass',
  'rendermode',
  'single-particle',
  'submesh-list',
  'teamcolor-correction',
  'uniformscale',
  
  ...flexFloat('p-scale', 'p-scaleEmitOffset'),
  ...flexRandFloat('e-rate', 'p-life', 'p-rotvel'),
  ...flexRandVec2('e-uvoffset'),
  ...flexRandVec3('p-offset', 'p-postoffset', 'p-vel'),
  ...randColor('e-censor-modulate', 'e-rgba', 'p-fresnel-color', 'p-reflection-fresnel-color', 'p-xrgba'),
  ...randFloat(
    'e-color-modulate',
    'e-framerate',
    'p-bindtoemitter',
    'p-life',
    'p-quadrot',
    'p-rotvel',
    'p-scale',
    'p-xquadrot',
    'p-xscale',
    'e-rate'
  ),
  ...randVec2(
    'e-ratebyvel',
    'e-uvoffset',
    'e-uvoffset-mult',
    'p-uvscroll-rgb',
    'p-uvscroll-rgb-mult'
  ),
  ...randVec3(
    'Emitter-BirthRotationalAcceleration',
    'Particle-Acceleration',
    'Particle-Drag',
    'Particle-Velocity',
    'e-tilesize',
    'p-accel',
    'p-drag',
    'p-offset',
    'p-orbitvel',
    'p-postoffset',
    'p-quadrot',
    'p-rotvel',
    'p-scale',
    'p-vel',
    'p-worldaccel',
    'p-xquadrot',
    'p-xrgba-beam-bind-distance',
    'p-xscale'
  ),
  'ChildParticleName',
  'ChildSpawnAtBone',
  'ChildEmitOnDeath',
  'p-childProb',
  ...Array.from({ length: 10 }, (_, x) => [
    `ChildParticleName${x}`,
    `ChildSpawnAtBone${x}`,
    `ChildEmitOnDeath${x}`,
  ]).flat(),
  
  ...randFloat(...Array.from({ length: ROT_VARS }, (_, x) => `e-rotation${x}`)),
  ...Array.from({ length: ROT_VARS }, (_, x) => `e-rotation${x}-axis`),
  
  ...partFieldNames,
  ...partFluidNames,
]));

/**
 * Get values from INIBIN by section and property names
 * @param inibin INIBIN instance
 * @param sections Section names to search
 * @param names Property names to search
 * @returns Generator yielding found values
 */
function* getValues(
  inibin: INIBIN,
  sections: string[],
  names: string[]
): Generator<string> {
  const vals = inibin.Values;
  const unks = inibin.UNKNOWN_HASHES;
  
  for (const [section, name, h] of aIhash(sections, names)) {
    if (h in unks) {
      yield unks[h];
    } else if (section in vals && name in vals[section]) {
      yield vals[section][name];
    }
  }
}

/**
 * Build hash resolution dictionary for particle system
 * @param inibin INIBIN instance
 * @returns Map of hash to [section, name] tuple
 */
export function getFixDict(inibin: INIBIN): Map<number, [string, string]> {
  // Initialize Values and UNKNOWN_HASHES if not present
  if (!inibin.Values) {
    inibin.Values = {};
  }
  if (!inibin.UNKNOWN_HASHES) {
    inibin.UNKNOWN_HASHES = {};
  }
  
  // Extract group names from System section
  const groups = Array.from(getValues(inibin, ['System'], partGroupNames));
  
  // Extract field and fluid names from groups
  const fields = Array.from(getValues(inibin, groups, partFieldNames));
  const fluids = Array.from(getValues(inibin, groups, partFluidNames));
  
  // Build hash resolution dictionary
  const fixDict = new Map<number, [string, string]>();
  
  // Add all hash resolutions
  const resolutions: Array<[string[], string[]]> = [
    [groups, groupNames],
    [fields, fieldNames],
    [fluids, fluidNames],
    [['System'], systemNames],
  ];
  
  for (const [sections, names] of resolutions) {
    for (const [section, name, hash] of aIhash(sections, names)) {
      fixDict.set(hash, [section, name]);
    }
  }
  
  return fixDict;
}

/**
 * Resolve particle system hashes in INIBIN
 * Moves resolved hashes from UNKNOWN_HASHES to Values
 * @param inibin INIBIN instance to resolve
 * @param fixDict Optional pre-computed fix dictionary
 */
export function resolve(inibin: INIBIN, fixDict?: Map<number, [string, string]>): void {
  // Build fix dictionary if not provided
  if (!fixDict) {
    fixDict = getFixDict(inibin);
  }
  
  const vals = inibin.Values;
  const unks = inibin.UNKNOWN_HASHES;
  
  // Resolve unknown hashes
  for (const [hash, [section, name]] of fixDict.entries()) {
    const hashNum = Number(hash);
    if (hashNum in unks) {
      // Create section if it doesn't exist
      if (!(section in vals)) {
        vals[section] = {};
      }
      
      // Move value from UNKNOWN_HASHES to Values
      vals[section][name] = unks[hashNum];
      delete unks[hashNum];
    }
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
  static resolve(inibin: INIBIN, fixDict?: Map<number, [string, string]>): void {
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
