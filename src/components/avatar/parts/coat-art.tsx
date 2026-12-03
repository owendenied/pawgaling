import type { Species } from "@/lib/types/common";
import { AVATAR_PATTERNS } from "@/lib/types/pet";

const P = AVATAR_PATTERNS;
const COAT_PATHS: Record<number, { body: string; head: string }> = {
  [P.patches]: {
    body: "M171 122 a15 15 0 1 0 -30 0 a15 15 0 1 0 30 0 Z M126 130 a10 10 0 1 0 -20 0 a10 10 0 1 0 20 0 Z",
    head: "M110 70 a14 14 0 1 0 -28 0 a14 14 0 1 0 28 0 Z",
  },
  [P.tabby]: {
    body: "M106 104 Q114 112 116 132 Q117 138 112 135 Q109 116 106 104 Z M129 103 Q138 116 138 132 Q137 138 133 133 Q132 116 129 103 Z M152 103 Q160 116 158 132 Q156 138 153 132 Q155 118 152 103 Z",
    head: "M58 42 Q67 44 67 59 Q64 65 61 59 Z M69 42 Q74 40 76 43 L75 58 Q72 63 69 57 Z M79 41 L87 43 L83 60 Q80 64 78 58 Z",
  },
  [P.brindle]: {
    body: "M96 103 Q104 122 98 139 Q96 148 102 154 Q92 148 95 137 Z M118 103 Q126 120 119 135 Q113 146 120 160 Q111 154 112 145 Q121 119 111 105 Z M142 104 Q148 118 141 132 Q135 146 141 162 Q131 155 134 144 Q144 120 136 105 Z M167 106 Q170 124 160 141 L157 158 Q151 143 160 131 Q165 121 162 106 Z M183 114 Q189 132 174 151 Q176 135 183 114 Z",
    head: "M40 48 Q61 55 51 70 Q52 58 39 57 Z M66 41 Q73 53 65 68 L62 65 Q67 54 60 44 Z M83 41 Q92 56 80 68 Q86 56 79 43 Z M100 47 L108 55 Q99 57 94 68 Q94 55 100 47 Z",
  },
  [P.merle]: {
    body: "M92 115 Q103 108 108 120 L117 123 Q119 131 108 134 Q102 141 96 135 L91 129 Z M131 105 Q139 104 143 110 Q154 110 151 118 Q144 125 137 119 L130 122 Q124 116 131 105 Z M162 133 Q170 130 176 136 Q190 134 186 149 Q181 154 171 150 Q160 155 158 145 Z",
    head: "M41 49 Q52 43 59 52 Q67 52 62 62 Q55 65 48 63 Q40 69 37 62 Z M87 58 Q95 52 104 61 L110 72 Q105 82 96 78 L88 82 Q80 75 87 58 Z",
  },
  [P.tuxedo]: {
    body: "M89 119 Q106 121 108 135 Q113 150 133 167 L89 171 Q76 157 77 139 Z",
    head: "M70 53 Q73 59 75 80 Q90 87 99 105 Q94 134 72 138 Q51 137 39 109 Q50 87 66 80 Z",
  },
  [P.pointed]: {
    body: "",
    head: "M70 65 C83 62 100 74 103 92 C106 110 89 125 72 126 C52 126 40 110 42 93 C44 76 57 65 70 65 Z",
  },
  [P.calico]: {
    body: "M93 106 Q112 105 122 122 Q132 140 110 142 Q92 151 80 138 Z M161 106 Q186 101 191 125 Q195 142 175 143 Q159 139 156 127 Z",
    head: "M30 54 Q46 40 66 43 Q72 50 63 66 Q57 77 43 79 Q30 84 24 68 Z",
  },
  [P.saddle]: {
    body: "M93 102 H182 Q193 121 187 139 Q168 145 151 130 Q126 139 106 124 Z",
    head: "",
  },
  [P.spotted]: { body: "", head: "" },
  [P.mask]: {
    body: "M80 114 Q110 131 131 139 Q151 150 188 143 L189 173 H82 Z",
    head: "M72 73 Q57 55 43 65 Q29 75 32 98 Q42 124 72 133 Q104 124 112 98 Q116 76 101 65 Q86 55 72 73 Z",
  },
  [P.custom]: {
    body: "M84 109 Q109 109 137 129 Q159 146 190 136 L190 147 Q157 159 128 139 Q104 124 82 123 Z",
    head: "M31 58 Q56 53 72 65 Q92 49 111 60 L118 75 Q96 64 72 77 Q50 65 28 74 Z",
  },
};

const ACCENT_PATHS: Record<number, { body: string; head: string }> = {
  [P.calico]: {
    body: "M122 166 Q119 147 136 140 Q154 133 165 151 Q174 167 165 177 Z",
    head: "M85 39 Q103 40 116 55 L119 82 Q112 92 99 82 Q81 78 81 63 Z M33 100 Q45 98 46 110 Q47 126 60 130 L35 136 Z",
  },
  [P.merle]: {
    body: "M117 115 l5 1 2 5 -5 2 -4 -4 Z M145 135 l6 1 3 5 -4 4 -6 -3 Z M158 114 l6 2 -1 5 -6 2 -2 -5 Z M108 150 l7 1 2 6 -5 4 -6 -4 Z",
    head: "M65 50 l4 -3 5 2 1 5 -5 3 Z M33 80 l5 -5 5 2 1 6 -5 4 -5 -3 Z M94 53 l5 -1 3 4 -4 4 -5 -3 Z",
  },
  [P.custom]: {
    body: "M144 137 L151 145 L144 153 L137 145 Z M171 139 L176 145 L171 151 L166 145 Z M117 124 L121 129 L117 134 L113 129 Z",
    head: "M72 54 L78 64 L72 73 L66 64 Z M51 56 L55 62 L51 67 L47 62 Z M93 56 L97 62 L93 67 L89 62 Z",
  },
};

const SPOTS = {
  body: [
    [101, 122, 4],
    [117, 112, 5],
    [126, 135, 7],
    [148, 115, 4],
    [155, 145, 5],
    [172, 128, 6],
    [181, 149, 4],
  ],
  head: [
    [45, 62, 4],
    [65, 52, 3],
    [89, 60, 5],
    [102, 74, 3],
    [40, 96, 3],
    [105, 106, 4],
  ],
};

// Cat-exclusive pattern overlays for feline-specific indices (mackerel tabby
// with forehead M, tortoiseshell, classic swirl tabby, Turkish Van cap-and-tail,
// ticked/smoke dorsal shading).
const CAT_COAT_PATHS: Partial<Record<number, { body: string; head: string }>> =
  {
    [P.tabby]: {
      body: "M106 104 Q114 112 116 132 Q117 138 112 135 Q109 116 106 104 Z M129 103 Q138 116 138 132 Q137 138 133 133 Q132 116 129 103 Z M152 103 Q160 116 158 132 Q156 138 153 132 Q155 118 152 103 Z",
      head: "M58 58 L62 45 L67 55 L72 44 L77 55 L82 45 L86 58 L81 58 L79 51 L74 60 L72 52 L70 60 L65 51 L63 58 Z M34 75 Q44 74 49 79 Q43 81 33 80 Z M110 75 Q100 74 95 79 Q101 81 111 80 Z",
    },
    // 3: Tortoiseshell (mottled dark + warm ginger patches, no white)
    [P.brindle]: {
      body: "M90 110 Q107 104 114 118 Q121 131 104 136 Q88 139 85 123 Z M142 106 Q160 103 166 118 Q170 132 152 134 Q138 130 136 117 Z M118 140 Q136 135 144 150 Q146 164 128 164 Q112 162 112 150 Z M168 134 Q185 130 190 146 Q188 161 173 159 Q161 153 163 141 Z",
      head: "M34 56 Q51 44 65 53 Q67 66 53 72 Q36 74 31 64 Z M84 44 Q102 47 110 64 Q107 79 93 78 Q81 71 80 57 Z M36 92 Q47 90 50 104 Q47 116 35 112 Z",
    },
    // 4: Classic / swirl tabby (bull's-eye flank swirl + forehead M)
    [P.merle]: {
      body: "M108 112 C126 104 154 108 166 126 C176 141 164 162 142 162 C121 162 110 146 118 132 C124 120 142 121 146 133 C149 142 139 149 131 145 C135 141 139 136 136 131 C132 126 124 130 123 137 C122 148 134 155 146 153 C160 150 165 135 157 125 C146 113 122 112 108 122 Z",
      head: "M58 58 L62 45 L67 55 L72 44 L77 55 L82 45 L86 58 L81 58 L79 51 L74 60 L72 52 L70 60 L65 51 L63 58 Z",
    },
    // Turkish Van carries its colour on the crown and tail.
    [P.saddle]: {
      body: "",
      head: "M34 58 Q50 40 72 41 Q94 40 110 58 Q96 63 83 56 Q72 64 61 56 Q48 63 34 58 Z",
    },
    // 10: Ticked / smoke (shaded spine along back + subtle forehead shading)
    [P.mask]: {
      body: "M90 105 H182 Q192 115 188 125 Q162 130 136 126 Q108 130 84 122 Z",
      head: "M39 54 Q56 41 72 42 Q88 41 105 54 Q90 62 72 60 Q54 62 39 54 Z",
    },
    [P.custom]: {
      body: "M131 125 C124 115 113 122 117 131 Q120 138 131 145 Q145 134 146 127 C147 118 137 116 131 125 Z M102 113 l2 5 5 1 -4 4 1 5 -4 -3 -5 2 1 -5 -3 -4 5 -1 Z",
      head: "M72 46 l3 7 8 1 -6 5 2 8 -7 -4 -7 4 2 -8 -6 -5 8 -1 Z M41 79 Q36 72 33 77 Q32 82 41 88 Q51 81 47 77 Q44 75 41 79 Z",
    },
  };

const CAT_ACCENT_PATHS: Partial<
  Record<number, { body: string; head: string }>
> = {
  [P.brindle]: {
    body: "M118 107 Q134 106 138 122 Q135 135 120 132 Q110 123 114 113 Z M92 142 Q107 139 112 153 Q107 165 93 161 Q84 152 88 145 Z M154 138 Q166 136 168 148 Q162 159 150 155 Z",
    head: "M64 46 Q78 44 84 56 Q80 68 68 66 Q58 58 64 46 Z M94 84 Q108 86 108 100 Q100 111 90 104 Z",
  },
  [P.merle]: {
    body: "M131 135 Q136 130 140 135 Q141 140 135 141 Q130 141 131 135 Z",
    head: "",
  },
  [P.custom]: {
    body: "M131 126 l2 4 5 1 -4 3 1 5 -4 -2 -4 2 1 -5 -4 -3 5 -1 Z",
    head: "M72 52 l2 3 3 1 -2 2 0 3 -3 -1 -3 1 1 -3 -2 -2 3 -1 Z",
  },
};

export function CoatPattern({
  part,
  pattern,
  color,
  accent,
  species = "dog",
}: {
  part: "body" | "head";
  pattern: number;
  color: string;
  accent: string;
  species?: Species;
}) {
  const path =
    (species === "cat" ? CAT_COAT_PATHS[pattern] : undefined) ??
    COAT_PATHS[pattern];
  const accentPath =
    (species === "cat" ? CAT_ACCENT_PATHS[pattern] : undefined) ??
    ACCENT_PATHS[pattern];
  if (!path) return null;
  return (
    <g data-pattern={pattern} fill={color}>
      {path[part] && <path d={path[part]} />}
      {pattern === P.spotted &&
        SPOTS[part].map(([cx, cy, r]) =>
          species === "cat" ? (
            <g
              key={cx}
              transform={`translate(${cx} ${cy}) rotate(${cx % 2 ? -18 : 14})`}
            >
              <ellipse rx={r} ry={r * 0.77} />
              <ellipse rx={r * 0.52} ry={r * 0.38} fill={accent} />
            </g>
          ) : (
            <circle key={cx} cx={cx} cy={cy} r={r} />
          ),
        )}
      {accentPath?.[part] && <path d={accentPath[part]} fill={accent} />}
    </g>
  );
}
