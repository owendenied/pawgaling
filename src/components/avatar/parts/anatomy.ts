import type { Species } from "@/lib/types/common";
import {
  AVATAR_COAT_TYPES,
  AVATAR_EARS,
  AVATAR_MUZZLES,
  AVATAR_TAILS,
} from "@/lib/types/pet";

export const BODY = { x: 82, y: 106, width: 108, height: 64, rx: 32 } as const;
export const HEAD = { cx: 72, cy: 86, r: 44 } as const;

const EAR_SHAPES = {
  floppy: {
    path: "M43 59 C30 55 24 75 23 94 C22 113 35 119 43 105 C51 90 54 64 43 59 Z",
    front: true,
    bandage: [109, 94, 80],
  },
  pointy: {
    path: "M41 65 Q40 57 46 24 Q47 18 51 23 L72 53 Z",
    bandage: [96, 43, 35],
  },
  button: {
    path: "M43 72 Q30 65 33 54 Q37 42 54 46 L66 56 Q54 59 50 70 Q47 76 43 72 Z",
    front: true,
    bandage: [99, 58, 35],
  },
  folded: {
    path: "M37 68 Q27 61 36 49 Q46 39 59 47 L65 56 Q52 54 46 64 Q43 70 37 68 Z",
    front: true,
    bandage: [102, 56, 24],
  },
  hound: {
    path: "M40 57 C24 55 20 76 18 97 C16 118 22 132 35 128 C45 124 46 104 48 86 C50 69 52 59 40 57 Z",
    front: true,
    bandage: [113, 105, 80],
  },
  rounded: {
    path: "M38 65 C27 58 29 38 39 32 C52 24 65 38 65 55 L60 64 Z",
    bandage: [101, 44, 20],
  },
  tufted: {
    path: "M39 66 Q39 48 42 34 L40 16 L48 26 L48 14 L55 30 L71 53 Z",
    bandage: [96, 43, 35],
  },
  earTipped: {
    path: "M40 66 Q41 49 43 31 L57 31 L72 53 Z",
    far: "M41 65 Q40 57 46 24 Q47 18 51 23 L72 53 Z",
    bandage: [96, 43, 35],
  },
} satisfies Record<
  keyof typeof AVATAR_EARS.dog,
  {
    path: string;
    far?: string;
    front?: boolean;
    bandage: [number, number, number];
  }
>;

type EarShapeSpec = {
  path: string;
  far?: string;
  front?: boolean;
  bandage: [number, number, number];
};

// Cat-exclusive ear geometry for indices 2 (curled-back), 3 (wide/Oriental)
// and 4 (fluffy feathered), replacing dog button/floppy/hound ears on cats.
const CAT_EAR_OVERRIDES: Partial<
  Record<keyof typeof EAR_SHAPES, EarShapeSpec>
> = {
  // 2: Curled-back (American Curl)
  button: {
    path: "M42 65 Q36 46 39 29 Q42 20 51 25 Q46 32 54 36 L71 54 Z",
    bandage: [96, 43, 35],
  },
  // 3: Wide / Oriental bat (Siamese / Sphynx / Devon Rex)
  floppy: {
    path: "M38 69 Q19 52 17 29 Q17 22 25 25 L68 52 Z",
    bandage: [104, 46, 45],
  },
  // 4: Fluffy feathered (Persian / Ragdoll)
  hound: {
    path: "M39 66 Q33 52 38 38 Q42 27 52 31 Q60 35 64 46 L70 55 Z",
    bandage: [98, 45, 28],
  },
};

export function earShape(species: Species, variant: number) {
  const key = Object.keys(EAR_SHAPES) as (keyof typeof EAR_SHAPES)[];
  const name =
    key.find((name) => AVATAR_EARS[species][name] === variant) ??
    (species === "dog" ? "floppy" : "pointy");
  const shape: EarShapeSpec =
    (species === "cat" ? CAT_EAR_OVERRIDES[name] : undefined) ??
    EAR_SHAPES[name];
  return {
    name,
    near: shape.path,
    far: shape.far ?? shape.path,
    front: Boolean(shape.front),
    bandage: shape.bandage,
  };
}

const TAIL_SHAPES = {
  straight: {
    path: "M176 122 Q200 108 206 82",
    pivot: [176, 122],
    width: 14,
    bandage: [199, 99, -58],
  },
  upright: {
    path: "M180 114 C204 112 212 90 204 70",
    pivot: [180, 114],
    width: 10,
    bandage: [206, 92, -75],
  },
  curled: {
    path: "M176 120 C200 114 214 94 202 80 C192 70 180 82 190 92",
    pivot: [176, 120],
    width: 14,
    bandage: [205, 97, -65],
  },
  plume: {
    path: "M177 122 Q203 115 211 90 Q215 75 206 62 Q209 88 193 99 Q182 106 177 122 Z",
    pivot: [177, 122],
    width: 8,
    filled: true,
    bandage: [202, 96, -57],
  },
  bobtail: {
    path: "M177 123 Q188 122 195 111",
    pivot: [177, 123],
    width: 13,
    bandage: [190, 116, -38],
  },
  kinked: {
    path: "M178 121 Q205 113 209 92 L198 82 Q194 79 197 73",
    pivot: [178, 121],
    width: 11,
    bandage: [204, 104, -55],
  },
  whip: {
    path: "M177 123 C199 117 213 101 222 91",
    pivot: [177, 123],
    width: 7,
    bandage: [205, 107, -43],
  },
} satisfies Record<
  keyof typeof AVATAR_TAILS.dog | "upright",
  {
    path: string;
    width: number;
    pivot: [number, number];
    filled?: boolean;
    bandage: [number, number, number];
  }
>;

export function tailShape(species: Species, variant: number) {
  const variants = Object.keys(
    AVATAR_TAILS[species],
  ) as (keyof typeof AVATAR_TAILS.dog)[];
  const name =
    variants.find((name) => AVATAR_TAILS[species][name] === variant) ??
    "straight";
  const shape =
    TAIL_SHAPES[name === "straight" && species === "cat" ? "upright" : name];
  return { name, ...shape, filled: "filled" in shape };
}

export function muzzleShape(species: Species, variant?: number) {
  switch (variant) {
    case AVATAR_MUZZLES.snub:
      return {
        name: "snub",
        cx: 72,
        cy: 99,
        rx: 18,
        ry: 12,
        mouthY: -5,
      } as const;
    case AVATAR_MUZZLES.long:
      return {
        name: "long",
        cx: 62,
        cy: 106,
        rx: 27,
        ry: 15,
        mouthX: -12,
      } as const;
    case AVATAR_MUZZLES.broad:
      return {
        name: "broad",
        cx: 72,
        cy: 104,
        rx: 27,
        ry: 16,
        box: true,
      } as const;
    case AVATAR_MUZZLES.bearded:
      return {
        name: "bearded",
        cx: 72,
        cy: 105,
        rx: 25,
        ry: 16,
        beard: true,
      } as const;
    default:
      return {
        name: "standard",
        cx: 72,
        cy: species === "dog" ? 104 : 105,
        rx: species === "dog" ? 22 : 17,
        ry: species === "dog" ? 15 : 13,
      } as const;
  }
}

const FUR = {
  [AVATAR_COAT_TYPES.smooth]: { name: "smooth", head: "", body: "" },
  [AVATAR_COAT_TYPES.fluffy]: {
    name: "fluffy",
    head: "M72 42 C45 40 29 60 28 82 Q18 92 27 98 Q21 109 34 112 Q31 126 47 127 Q50 138 63 132 Q72 141 83 132 Q97 138 104 123 Q117 121 115 109 Q127 101 116 86 C115 58 96 42 72 42 Z",
    body: "M114 104 Q102 102 98 109 C83 113 77 127 82 140 Q78 153 90 158 Q95 170 108 167 Q116 176 128 170 Q139 178 151 170 Q163 174 173 164 Q188 163 189 151 Q200 141 190 131 C190 113 174 106 157 106 Q144 100 135 106 Q125 100 114 104 Z",
  },
  [AVATAR_COAT_TYPES.curly]: {
    name: "curly",
    head: "M45 48 Q53 38 64 43 Q73 34 83 43 Q96 39 101 51 Q114 50 114 65 Q123 70 117 83 Q126 93 116 103 Q117 116 104 120 Q99 133 86 129 Q77 138 66 131 Q53 137 46 126 Q33 128 30 115 Q18 110 26 98 Q17 88 26 79 Q23 66 34 61 Q33 51 45 48 Z",
    body: "M94 112 Q101 101 115 107 Q124 98 136 106 Q148 99 157 106 Q172 102 177 114 Q191 116 190 129 Q199 139 191 148 Q191 161 178 163 Q172 173 159 168 Q149 178 138 169 Q126 176 116 170 Q103 175 98 165 Q84 166 85 152 Q74 146 82 135 Q77 121 94 112 Z",
  },
  [AVATAR_COAT_TYPES.wire]: {
    name: "wire",
    head: "M72 42 Q98 39 111 66 L117 69 L114 77 L122 84 L117 91 L122 100 L112 104 L113 115 L102 115 L98 128 L87 125 L80 135 L71 129 L60 136 L54 128 L43 130 L41 120 L30 119 L33 109 L23 102 L28 93 L23 85 L29 80 Q35 42 72 42 Z",
    body: "M114 106 H153 Q178 103 187 124 L193 129 L189 137 L195 143 L188 148 L187 157 L178 158 L172 168 L161 166 L153 175 L143 169 L132 174 L122 169 L111 174 L105 168 L94 169 L91 159 L83 156 L85 149 L77 141 L83 133 Q87 107 114 106 Z",
  },
} as const;

// Plush / dense coat (British Shorthair / Russian Blue) for cat coatType=3.
const CAT_PLUSH_FUR = {
  name: "wire",
  head: "M72 40 C42 40 24 61 25 87 C26 113 44 134 72 134 C100 134 118 113 119 87 C120 61 102 40 72 40 Z",
  body: "M114 103 H158 C180 103 194 118 194 138 C194 159 179 173 158 173 H114 C93 173 78 159 78 138 C78 118 93 103 114 103 Z",
} as const;

export function furShape(
  variant: number = AVATAR_COAT_TYPES.smooth,
  species: Species = "dog",
) {
  if (species === "cat" && variant === AVATAR_COAT_TYPES.wire) {
    return CAT_PLUSH_FUR;
  }
  return FUR[variant as keyof typeof FUR] ?? FUR[AVATAR_COAT_TYPES.smooth];
}
