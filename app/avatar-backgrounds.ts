import type { Block } from "./avatar-cosmetics";
import { avatarBackgroundHeight, avatarBackgroundWidth, paintBackgroundPixels } from "./avatar-drawing";
import type { AvatarLook } from "./avatar-options";

type BackgroundSelection = Pick<AvatarLook, "background" | "backgroundPixels">;
type Background = Exclude<AvatarLook["background"], "default" | "custom">;
type Layer = readonly [color: string, blocks: readonly Block[]];
type Scene = { base: string; layers: readonly Layer[] };
type EdgeStyle = "scatter" | "terrain" | "blocks";

function tile(width: number, height: number, blocks: readonly Block[]): Block[] {
  const result: Block[] = [];
  for (let y = 0; y < avatarBackgroundHeight; y += height) {
    for (let x = 0; x < avatarBackgroundWidth; x += width) {
      for (const [left, top, w, h] of blocks) result.push([x + left, y + top, w, h]);
    }
  }
  return result;
}

function sparkles(points: readonly (readonly [x: number, y: number])[]): Block[] {
  return points.flatMap(([x, y]): Block[] => [[x + 1, y, 1, 3], [x, y + 1, 3]]);
}

function diagonalStripe(offset: number, width: number): Block[] {
  const blocks: Block[] = [];
  for (let y = 0; y < 16; y++) {
    const x = (offset - y + 16) % 16;
    blocks.push([x, y, Math.min(width, 16 - x)]);
    if (x + width > 16) blocks.push([0, y, x + width - 16]);
  }
  return tile(16, 16, blocks);
}

function pines(points: readonly (readonly [x: number, y: number])[]): Block[] {
  return points.flatMap(([x, y]): Block[] => [
    [x + 3, y, 1, 2], [x + 2, y + 2, 3, 2], [x + 1, y + 4, 5, 2],
    [x, y + 6, 7, 2], [x + 3, y + 8, 1, 2],
  ]);
}

const scenes: Record<Background, Scene> = {
  pineCheck: {
    base: "#315f51",
    layers: [
      ["#3b6c59", tile(8, 8, [[0, 0, 4, 4], [4, 4, 4, 4]])],
      ["#50816a", tile(8, 8, [[0, 0, 3], [4, 4, 3]])],
    ],
  },
  cocoaPlaid: {
    base: "#6b4540",
    layers: [
      ["#834e43", tile(12, 12, [[0, 0, 5, 12], [0, 0, 12, 5]])],
      ["#a16a50", tile(12, 12, [[0, 0, 5, 5], [7, 0, 1, 12]])],
      ["#c29566", tile(12, 12, [[0, 7, 12], [7, 7, 1]])],
    ],
  },
  candyStripe: {
    base: "#f1ccae",
    layers: [
      ["#a63c50", diagonalStripe(15, 6)],
      ["#cc5963", diagonalStripe(0, 2)],
    ],
  },
  wrappingPaper: {
    base: "#285557",
    layers: [
      ["#33746c", tile(16, 16, [[2, 4, 6, 5], [1, 5, 8, 3], [10, 11, 4, 4]])],
      ["#e4b670", tile(16, 16, [[4, 3, 2, 7], [2, 6, 6], [11, 12, 2]])],
      ["#dc807d", tile(16, 16, [[3, 2, 2], [5, 3, 2], [12, 10, 1]])],
    ],
  },
  fallingSnow: {
    base: "#507592",
    layers: [
      ["#638da3", [[0, 12, 64, 20]]],
      ["#83a6b6", [[0, 26, 64, 6], [0, 24, 16, 2], [42, 23, 22, 3]]],
      ["#edf0dd", sparkles([[4, 6], [15, 18], [22, 4], [37, 10], [48, 3], [57, 17]])],
      ["#bad6d9", tile(16, 16, [[11, 3, 1], [4, 13, 1]])],
    ],
  },
  snowyPines: {
    base: "#7ca2ad",
    layers: [
      ["#aec7c8", [[0, 15, 64, 17], [0, 12, 15, 3], [46, 11, 18, 4]]],
      ["#3e695f", pines([[2, 16], [11, 12], [19, 19], [40, 16], [48, 12], [57, 18]])],
      ["#edf0dd", [[0, 27, 64, 5], [13, 14, 3], [50, 14, 3], [3, 20, 4], [58, 22, 4]]],
    ],
  },
  aurora: {
    base: "#202e51",
    layers: [
      ["#3f4e70", [[0, 10, 64, 3], [0, 13, 64, 19]]],
      ["#446d7c", [[0, 18, 16, 2], [16, 16, 8, 3], [24, 15, 10, 3], [34, 12, 9, 3], [43, 10, 10, 3], [53, 7, 11, 4]]],
      ["#61aa91", [[0, 16, 13, 2], [13, 14, 10, 2], [23, 12, 11, 3], [34, 10, 9, 2], [43, 8, 10, 2], [53, 5, 11, 2]]],
      ["#a1c59b", [[8, 15, 8], [23, 12, 11], [34, 10, 9], [48, 7, 7], [55, 4, 9]]],
      ["#233c52", [[0, 28, 64, 4], [0, 25, 11, 3], [47, 24, 17, 4]]],
      ["#dce9cf", [[7, 5, 1], [18, 6, 1], [39, 4, 1], [49, 16, 1]]],
    ],
  },
  starryNight: {
    base: "#282e57",
    layers: [
      ["#373f6c", [[0, 16, 64, 16]]],
      ["#e1c383", sparkles([[6, 8], [17, 15], [26, 4], [42, 7], [49, 19], [57, 9]])],
      ["#a8a3cc", tile(16, 16, [[11, 3, 1], [3, 12, 1]])],
      ["#222b4b", [[0, 27, 64, 5], [0, 24, 9, 3], [39, 25, 9, 2], [55, 23, 9, 4]]],
    ],
  },
  moonrise: {
    base: "#333552",
    layers: [
      ["#4c4767", [[0, 14, 64, 18]]],
      ["#e6d6ad", [[39, 4, 5], [37, 5, 5], [36, 6, 5, 4], [37, 10, 8, 2], [39, 12, 5]]],
      ["#ac9bc0", [[6, 5, 1], [15, 10, 1], [24, 4, 1], [50, 5, 1], [56, 16, 1]]],
      ["#424b67", [[0, 23, 64, 9], [3, 20, 17, 3], [44, 19, 20, 4]]],
      ["#303c58", [[0, 28, 64, 4], [8, 25, 14, 3], [47, 25, 17, 3]]],
    ],
  },
  sunrise: {
    base: "#bd796b",
    layers: [
      ["#e0957d", [[0, 8, 64, 24]]],
      ["#f1b98f", [[0, 16, 64, 16]]],
      ["#f8d9a2", [[37, 9, 7], [35, 10, 11, 2], [34, 12, 13, 6], [36, 18, 9, 2]]],
      ["#946c74", [[0, 23, 64, 9], [0, 20, 15, 3], [16, 21, 10, 2], [47, 20, 17, 3]]],
      ["#695773", [[0, 28, 64, 4], [11, 25, 17, 3], [53, 24, 11, 4]]],
    ],
  },
  sundown: {
    base: "#ab6382",
    layers: [
      ["#c78082", [[0, 9, 64, 23]]],
      ["#ec9b79", [[0, 17, 64, 15]]],
      ["#ffca84", [[19, 7, 8], [17, 8, 12, 3], [16, 11, 14, 7], [18, 18, 10, 2]]],
      ["#ad686a", [[0, 23, 64, 9], [5, 18, 10, 5], [7, 16, 6, 2], [42, 19, 17, 4], [45, 16, 10, 3]]],
      ["#734a5f", [[0, 29, 64, 3], [11, 27, 18, 2], [52, 26, 12, 3]]],
    ],
  },
  blueSky: {
    base: "#5d9fc0",
    layers: [
      ["#76b5ce", [[0, 17, 64, 15]]],
      ["#d6e5de", [[3, 10, 14, 3], [6, 8, 7, 2], [18, 15, 10, 3], [21, 13, 4, 2], [40, 7, 15, 3],
        [44, 5, 7, 2], [48, 21, 12, 3], [52, 19, 5, 2]]],
      ["#eff0da", [[6, 8, 7], [5, 10, 11], [21, 13, 4], [42, 7, 11], [44, 5, 7], [52, 19, 5]]],
    ],
  },
  springHills: {
    base: "#83b4ad",
    layers: [
      ["#ede7bd", [[9, 6, 12, 2], [13, 4, 6, 2], [42, 9, 12, 2], [46, 7, 5, 2]]],
      ["#719c6a", [[0, 20, 64, 12], [5, 16, 19, 4], [9, 14, 10, 2], [38, 16, 22, 4], [44, 14, 12, 2]]],
      ["#4c795a", [[0, 25, 64, 7], [0, 22, 20, 3], [23, 23, 16, 2], [48, 21, 16, 4]]],
      ["#e9cc82", [[8, 26, 2], [16, 22, 1], [22, 29, 2], [43, 27, 2], [53, 24, 1], [58, 29, 2]]],
    ],
  },
  ocean: {
    base: "#81aeb9",
    layers: [
      ["#d2d9bb", [[0, 10, 64, 2], [12, 6, 10], [46, 7, 12]]],
      ["#357b90", [[0, 13, 64, 19]]],
      ["#548e9e", [[0, 17, 64, 3], [0, 26, 64, 4]]],
      ["#afe0d2", [[1, 16, 13], [18, 17, 9], [37, 15, 12], [52, 18, 12], [5, 26, 11], [23, 28, 11], [43, 26, 13]]],
    ],
  },
  aquarium: {
    base: "#286577",
    layers: [
      ["#388d91", [[0, 0, 64, 11], [0, 11, 24, 5], [40, 11, 24, 5]]],
      ["#70b6b4", [[7, 4, 2], [9, 5, 1, 2], [4, 13, 1, 2], [19, 10, 2], [42, 6, 2], [44, 7, 1, 2], [54, 15, 2, 2]]],
      ["#edb187", [[12, 14, 5, 2], [13, 13, 3, 4], [17, 14, 2], [49, 20, 6, 2], [51, 19, 3, 4], [47, 21, 2]]],
      ["#338368", [[3, 21, 1, 11], [6, 25, 2, 7], [19, 25, 2, 7], [43, 24, 2, 8], [56, 23, 2, 9], [59, 25, 1, 7]]],
      ["#a19a80", [[0, 30, 64, 2]]],
    ],
  },
  sakura: {
    base: "#8a6f91",
    layers: [
      ["#a786a0", [[0, 16, 64, 16]]],
      ["#604653", [[0, 4, 11, 2], [8, 6, 6, 2], [13, 8, 9, 2], [43, 8, 8, 2], [50, 5, 6, 3], [56, 3, 8, 2]]],
      ["#e3a1aa", sparkles([[3, 3], [9, 6], [15, 4], [19, 8], [42, 7], [47, 5], [52, 3], [59, 5]])],
      ["#f5c1bb", [[11, 16, 2], [17, 21, 2], [24, 12, 1], [39, 18, 2], [50, 24, 2], [56, 14, 2], [3, 22, 1]]],
    ],
  },
  lavender: {
    base: "#827ba4",
    layers: [
      ["#a68cae", [[0, 12, 64, 20]]],
      ["#5f7287", [[0, 22, 64, 10], [0, 20, 20, 2], [48, 18, 16, 4]]],
      ["#626f82", tile(8, 32, [[2, 24, 1, 8], [5, 27, 1, 5]])],
      ["#bf9bd0", tile(8, 32, [[1, 23, 3, 3], [2, 22, 1], [4, 26, 3, 2]])],
      ["#dcc0e2", tile(8, 32, [[2, 23, 1], [5, 26, 1]])],
    ],
  },
  neonGrid: {
    base: "#282842",
    layers: [
      ["#4c335b", [[0, 17, 64, 15]]],
      ["#845887", [[0, 17, 64], [0, 21, 64], [0, 26, 64], [0, 31, 64], ...tile(8, 32, [[3, 18, 1, 14]])]],
      ["#e99b9b", [[33, 5, 8], [31, 6, 12, 2], [30, 8, 14, 2], [30, 11, 14, 2], [32, 14, 10]]],
      ["#9a83aa", [[8, 9, 1], [20, 5, 1], [50, 4, 1], [57, 10, 1]]],
    ],
  },
  confetti: {
    base: "#5d4260",
    layers: [
      ["#6d4e6b", [[0, 16, 64, 16]]],
      ["#e5b977", [[4, 8, 3], [18, 4, 2, 2], [28, 9, 2], [39, 3, 2], [47, 16, 2, 2], [57, 6, 2], [10, 24, 2, 2], [38, 26, 2]]],
      ["#b8a1ce", [[12, 12, 2, 2], [22, 22, 2], [34, 6, 2], [52, 10, 2, 2], [62, 22, 2], [4, 28, 2]]],
      ["#e39ba7", [[9, 3, 2], [16, 18, 2], [25, 5, 2], [44, 7, 2], [53, 25, 2, 2], [35, 19, 2]]],
      ["#9cb8a9", [[3, 17, 2, 2], [19, 11, 2], [31, 24, 2], [44, 22, 2], [60, 13, 2, 2]]],
    ],
  },
  goldSparkle: {
    base: "#70523c",
    layers: [
      ["#886345", [[0, 12, 64, 20]]],
      ["#976e4a", [[0, 23, 64, 9]]],
      ["#e4bb78", sparkles([[4, 5], [13, 20], [22, 7], [37, 4], [44, 19], [53, 9], [59, 24]])],
      ["#ba8f59", tile(16, 16, [[11, 3, 1], [3, 12, 1]])],
    ],
  },
  frostedWindow: {
    base: "#394b68",
    layers: [
      ["#4d6780", [[2, 2, 29, 27], [33, 2, 29, 27]]],
      ["#83a1b0", [[2, 5, 3, 24], [59, 3, 3, 26], [2, 26, 29, 3], [33, 26, 29, 3]]],
      ["#bdd3d3", [[3, 28, 29, 2], [33, 28, 29, 2], [6, 26, 9, 2], [47, 24, 12, 4], [0, 30, 64, 2]]],
      ["#dce9d9", sparkles([[7, 9], [20, 4], [41, 9], [51, 17]])],
    ],
  },
  gingerbread: {
    base: "#754b40",
    layers: [
      ["#b67a52", tile(20, 16, [[5, 2, 4, 4], [3, 6, 8, 2], [5, 8, 4, 3], [4, 11, 2, 2], [8, 11, 2, 2]])],
      ["#f1c89f", tile(20, 16, [[6, 3, 1], [8, 3, 1], [6, 5, 3], [7, 8, 1], [7, 10, 1], [15, 5, 2], [14, 6, 4], [15, 7, 2]])],
      ["#d67b72", tile(20, 16, [[3, 7, 1], [10, 7, 1], [15, 12, 2]])],
    ],
  },
  hollySprigs: {
    base: "#2b524a",
    layers: [
      ["#487a55", tile(16, 16, [[3, 2, 2, 5], [5, 3, 2, 5], [7, 7, 5, 2], [9, 9, 5, 2]])],
      ["#86a570", tile(16, 16, [[4, 3, 1, 4], [8, 8, 3], [10, 9, 3]])],
      ["#bd5960", tile(16, 16, [[5, 8, 3, 2], [2, 9, 3, 3], [5, 11, 3, 3]])],
      ["#e79884", tile(16, 16, [[5, 8, 2], [2, 9, 2], [5, 11, 2]])],
    ],
  },
  holidayLights: {
    base: "#343b52",
    layers: [
      ["#44556a", [[0, 13, 64, 19]]],
      ["#273c47", [[0, 3, 11], [11, 4, 8], [19, 5, 7], [26, 6, 12], [38, 5, 7], [45, 4, 8], [53, 3, 11]]],
      ["#efbc73", [[5, 4, 3, 4], [28, 7, 3, 4], [55, 4, 3, 4]]],
      ["#d87b86", [[16, 5, 3, 4], [39, 6, 3, 4]]],
      ["#92c6ab", [[22, 6, 3, 4], [48, 5, 3, 4]]],
      ["#f1e0a4", [[5, 5, 1, 2], [28, 8, 1, 2], [55, 5, 1, 2]]],
    ],
  },
  winterVillage: {
    base: "#4d587b",
    layers: [
      ["#7688a0", [[0, 16, 64, 16]]],
      ["#876b78", [[5, 19, 10, 8], [20, 21, 8, 9], [42, 17, 11, 12], [55, 22, 8, 7]]],
      ["#d2dfdc", [[0, 28, 64, 4], [7, 15, 6, 2], [5, 17, 10, 2], [21, 18, 6, 2], [19, 20, 10, 2],
        [45, 12, 5, 2], [43, 14, 9, 2], [41, 16, 13, 2], [56, 19, 6, 2], [54, 21, 10, 2]]],
      ["#f4c887", [[7, 22, 2, 2], [11, 22, 2, 2], [22, 23, 2, 2], [44, 21, 2, 2], [49, 21, 2, 2], [57, 24, 2, 2]]],
      ["#b3c7d7", [[4, 8, 1], [15, 4, 1], [27, 10, 1], [39, 7, 1], [51, 4, 1], [59, 12, 1]]],
    ],
  },
  mountainLake: {
    base: "#86afb5",
    layers: [
      ["#667e91", [[0, 16, 64, 6], [0, 12, 23, 4], [4, 8, 16, 4], [8, 4, 9, 4], [42, 10, 22, 6], [47, 6, 13, 4]]],
      ["#cfdbd4", [[8, 4, 9, 3], [6, 7, 13, 2], [46, 8, 15, 2], [47, 6, 13, 2]]],
      ["#508892", [[0, 22, 64, 10]]],
      ["#a2cbbd", [[1, 24, 10], [15, 26, 15], [37, 23, 13], [49, 28, 13], [5, 30, 12]]],
    ],
  },
  bambooGrove: {
    base: "#426953",
    layers: [
      ["#557e5d", [[0, 14, 64, 18]]],
      ["#74975b", tile(16, 32, [[2, 0, 2, 32], [12, 0, 2, 32], [4, 7, 5, 2], [9, 19, 3, 2], [4, 25, 5, 2]])],
      ["#bbc483", tile(16, 16, [[2, 4, 2], [12, 11, 2], [6, 7, 2]])],
      ["#345f50", tile(16, 32, [[1, 0, 1, 32], [13, 0, 1, 32]])],
    ],
  },
  mossyWoods: {
    base: "#35594e",
    layers: [
      ["#3b6952", [[0, 11, 64, 21]]],
      ["#4f7254", pines([[1, 8], [11, 13], [21, 9], [39, 7], [48, 13], [57, 10]])],
      ["#715a46", [[7, 0, 4, 32], [51, 0, 4, 32], [2, 6, 6, 2], [54, 9, 10, 2]]],
      ["#2f5246", [[0, 25, 64, 7], [1, 23, 15, 2], [48, 22, 16, 3]]],
      ["#8aa068", [[3, 23, 6], [9, 24, 7], [49, 22, 6], [55, 23, 7], [21, 29, 4], [41, 28, 5]]],
    ],
  },
  autumnMaples: {
    base: "#b68a68",
    layers: [
      ["#c49c6e", [[0, 12, 64, 20]]],
      ["#76524a", [[7, 7, 4, 25], [52, 6, 4, 26], [9, 13, 6, 2], [48, 13, 5, 2]]],
      ["#aa5753", [[0, 4, 14, 8], [4, 1, 14, 8], [14, 6, 7, 5], [45, 4, 19, 7], [49, 1, 12, 7]]],
      ["#dc8656", [[1, 6, 7, 3], [9, 2, 8, 3], [14, 8, 6, 2], [45, 5, 9, 3], [55, 2, 6, 3], [57, 9, 7, 2]]],
      ["#a77455", [[0, 28, 64, 4], [0, 25, 11, 3], [53, 25, 11, 3]]],
      ["#ecd091", [[17, 15, 2], [45, 16, 2], [58, 19, 2], [5, 22, 2], [48, 24, 2]]],
    ],
  },
  sunflowerField: {
    base: "#86a798",
    layers: [
      ["#75936b", [[0, 17, 64, 15], [0, 14, 13, 3], [44, 14, 20, 3]]],
      ["#4f7958", tile(16, 32, [[4, 22, 1, 10], [12, 26, 1, 6], [2, 26, 3], [12, 29, 3]])],
      ["#e1ad58", tile(16, 32, [[3, 18, 3, 7], [1, 20, 7, 3], [11, 24, 3, 5], [10, 25, 5, 3]])],
      ["#734e41", tile(16, 32, [[3, 20, 3, 3], [12, 26, 1]])],
    ],
  },
  sandDunes: {
    base: "#bf977c",
    layers: [
      ["#dfba8b", [[0, 9, 64, 23]]],
      ["#e7c99a", [[0, 15, 64, 17], [0, 12, 8, 3], [52, 13, 12, 2]]],
      ["#b17f5e", [[0, 22, 64, 10], [0, 19, 16, 3], [5, 17, 8, 2], [43, 19, 21, 3], [50, 16, 14, 3]]],
      ["#c7966a", [[0, 25, 14, 2], [14, 27, 16, 2], [40, 25, 10, 2], [50, 22, 14, 3], [0, 30, 64, 2]]],
    ],
  },
  pinkClouds: {
    base: "#8f7aa0",
    layers: [
      ["#af8da9", [[0, 12, 64, 20]]],
      ["#d39bae", [[0, 12, 15, 5], [3, 8, 8, 4], [12, 16, 10, 3], [42, 10, 15, 4], [46, 6, 8, 4], [48, 22, 16, 5], [53, 19, 7, 3]]],
      ["#edb7ba", [[4, 8, 6, 2], [0, 12, 11], [46, 6, 7, 2], [43, 10, 12], [53, 19, 7, 2], [50, 22, 12]]],
      ["#f3d1c2", [[20, 8, 4], [35, 4, 3], [15, 23, 4], [40, 24, 5]]],
    ],
  },
  thunderstorm: {
    base: "#303548",
    layers: [
      ["#48566a", [[0, 7, 64, 25], [5, 4, 18, 3], [36, 4, 21, 3]]],
      ["#3b4458", [[0, 25, 64, 7], [0, 22, 12, 3], [48, 21, 16, 4]]],
      ["#d5d4a0", [[42, 4, 5, 2], [41, 6, 4, 2], [40, 8, 7, 2], [43, 10, 3, 2], [42, 12, 3, 2], [41, 14, 2]]],
      ["#7392a4", tile(12, 12, [[3, 2, 1, 2], [2, 4, 1, 2], [8, 8, 1, 2], [7, 10, 1]])],
    ],
  },
  meteorShower: {
    base: "#273650",
    layers: [
      ["#394762", [[0, 15, 64, 17]]],
      ["#7084a4", [[14, 3, 5], [12, 4, 5], [10, 5, 5], [8, 6, 5], [6, 7, 5], [49, 9, 5], [47, 10, 5], [45, 11, 5], [43, 12, 5], [41, 13, 5]]],
      ["#d7d3ad", [[6, 7, 3], [5, 8, 2], [41, 13, 3], [40, 14, 2]]],
      ["#a4b7cf", tile(16, 16, [[6, 11, 1], [13, 4, 1]])],
    ],
  },
  galaxy: {
    base: "#382f59",
    layers: [
      ["#524173", [[0, 20, 11, 7], [9, 16, 14, 10], [21, 12, 14, 10], [34, 9, 13, 8], [45, 5, 12, 8], [55, 2, 9, 8]]],
      ["#745481", [[1, 22, 9, 3], [10, 19, 13, 4], [23, 15, 12, 3], [35, 11, 10, 4], [45, 8, 13, 4], [57, 4, 7, 3]]],
      ["#c18caf", [[7, 22, 4], [14, 20, 5], [25, 16, 6], [38, 12, 5], [50, 9, 6]]],
      ["#e6bdc6", sparkles([[9, 6], [19, 14], [39, 21], [47, 4], [55, 15]])],
      ["#a7a2c5", tile(16, 16, [[5, 12, 1], [11, 3, 1]])],
    ],
  },
  blueGingham: {
    base: "#7aabb2",
    layers: [
      ["#6796a8", tile(12, 12, [[0, 0, 6, 12], [0, 0, 12, 6]])],
      ["#4e7e99", tile(12, 12, [[0, 0, 6, 6]])],
      ["#9cbac0", tile(12, 12, [[7, 9, 4], [9, 7, 1, 4]])],
    ],
  },
  quiltedHearts: {
    base: "#81566e",
    layers: [
      ["#a47182", tile(16, 16, [[1, 0, 1, 16], [0, 1, 16], [9, 8, 1, 8], [8, 9, 8]])],
      ["#d58fa0", tile(16, 16, [[5, 4, 2], [8, 4, 2], [5, 5, 5], [6, 6, 3], [7, 7, 1], [12, 12, 2], [11, 13, 4], [12, 14, 2]])],
      ["#eab3bb", tile(16, 16, [[5, 5, 2], [11, 13, 2]])],
    ],
  },
  mosaicTiles: {
    base: "#325c67",
    layers: [
      ["#59a197", tile(16, 16, [[1, 1, 6, 6], [9, 9, 6, 6]])],
      ["#557c9c", tile(16, 16, [[9, 1, 6, 6], [1, 9, 6, 6]])],
      ["#c99368", tile(16, 16, [[3, 3, 2, 2], [11, 11, 2, 2]])],
      ["#98b8a5", tile(16, 16, [[1, 1, 5], [9, 9, 5], [9, 1, 3], [1, 9, 3]])],
    ],
  },
  pixelCircuit: {
    base: "#2d4a48",
    layers: [
      ["#538477", tile(16, 16, [[1, 1, 7], [8, 1, 1, 5], [8, 6, 8], [3, 9, 1, 7], [3, 9, 8], [11, 9, 1, 4], [11, 13, 5]])],
      ["#8ab695", tile(16, 16, [[0, 0, 3, 3], [7, 5, 3, 3], [10, 12, 3, 3]])],
      ["#e6ba74", tile(16, 16, [[1, 1, 1], [8, 6, 1], [11, 13, 1]])],
    ],
  },
  discoFloor: {
    base: "#3d345c",
    layers: [
      ["#674a76", [[0, 13, 64, 19]]],
      ["#98638c", tile(16, 8, [[0, 1, 7, 2], [8, 5, 7, 2]])],
      ["#826db0", tile(16, 8, [[8, 1, 7, 2], [0, 5, 7, 2]])],
      ["#e299ad", [[0, 22, 7, 3], [16, 26, 7, 3], [41, 22, 7, 3], [57, 26, 7, 3]]],
      ["#d5b0ca", sparkles([[9, 4], [17, 14], [45, 6], [54, 12]])],
    ],
  },
};

const sprites = new Map<string, HTMLCanvasElement>();
const drawingSprites = new Map<string, HTMLCanvasElement>();

function backgroundSprite(name: Exclude<AvatarLook["background"], "default">, grayscale: boolean, pixels?: string) {
  const drawing = name === "custom";
  const artwork = drawing ? pixels : name;
  if (!artwork) return null;
  const cache = drawing ? drawingSprites : sprites;
  const key = `${grayscale ? "gray" : "color"}:${artwork}`;
  const cached = cache.get(key);
  if (cached) {
    if (drawing) {
      cache.delete(key);
      cache.set(key, cached);
    }
    return cached;
  }

  const canvas = document.createElement("canvas");
  canvas.width = avatarBackgroundWidth;
  canvas.height = avatarBackgroundHeight;
  const context = canvas.getContext("2d");
  if (!context) return null;

  if (name === "custom") {
    paintBackgroundPixels(context, artwork);
  } else {
    const { base, layers } = scenes[name];
    context.fillStyle = base;
    context.fillRect(0, 0, canvas.width, canvas.height);
    for (const [color, blocks] of layers) {
      context.fillStyle = color;
      for (const [x, y, width, height = 1] of blocks) context.fillRect(x, y, width, height);
    }
  }

  if (grayscale) {
    const image = context.getImageData(0, 0, canvas.width, canvas.height);
    const { data } = image;
    for (let index = 0; index < data.length; index += 4) {
      data[index] = data[index + 1] = data[index + 2] =
        data[index] * 0.213 + data[index + 1] * 0.715 + data[index + 2] * 0.072;
    }
    context.putImageData(image, 0, 0);
  }

  if (drawing && cache.size >= 32) {
    const oldest = cache.keys().next();
    if (!oldest.done) cache.delete(oldest.value);
  }
  cache.set(key, canvas);
  return canvas;
}

export function paintAvatarBackground(
  context: CanvasRenderingContext2D, { background, backgroundPixels }: BackgroundSelection,
  x: number, y: number, width: number, height: number, grayscale = false,
) {
  if (background === "default") return;
  const sprite = backgroundSprite(background, grayscale, backgroundPixels);
  if (!sprite) return;

  const scale = Math.max(width / sprite.width, height / sprite.height);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  context.save();
  context.imageSmoothingEnabled = false;
  context.drawImage(sprite, (sprite.width - sourceWidth) / 2, (sprite.height - sourceHeight) / 2,
    sourceWidth, sourceHeight, x, y, width, height);
  context.restore();
}

const profileEdges: Record<Background, EdgeStyle> = {
  pineCheck: "blocks",
  cocoaPlaid: "blocks",
  candyStripe: "blocks",
  wrappingPaper: "blocks",
  fallingSnow: "scatter",
  snowyPines: "terrain",
  aurora: "scatter",
  starryNight: "scatter",
  moonrise: "scatter",
  sunrise: "scatter",
  sundown: "scatter",
  blueSky: "scatter",
  springHills: "terrain",
  ocean: "terrain",
  aquarium: "terrain",
  sakura: "terrain",
  lavender: "terrain",
  neonGrid: "blocks",
  confetti: "scatter",
  goldSparkle: "scatter",
  frostedWindow: "blocks",
  gingerbread: "blocks",
  hollySprigs: "blocks",
  holidayLights: "scatter",
  winterVillage: "terrain",
  mountainLake: "terrain",
  bambooGrove: "terrain",
  mossyWoods: "terrain",
  autumnMaples: "terrain",
  sunflowerField: "terrain",
  sandDunes: "terrain",
  pinkClouds: "scatter",
  thunderstorm: "scatter",
  meteorShower: "scatter",
  galaxy: "scatter",
  blueGingham: "blocks",
  quiltedHearts: "blocks",
  mosaicTiles: "blocks",
  pixelCircuit: "blocks",
  discoFloor: "blocks",
};

const dither = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
const terrainTop = [4, 3, 2, 1, 2, 1, 3, 4];
const terrainSides = [2, 3, 1, 2, 0, 1, 2, 3];
const profileMasks = new Map<EdgeStyle, HTMLCanvasElement>();

function edgeOpacity(style: EdgeStyle, x: number, y: number) {
  const side = Math.min(x, avatarBackgroundWidth - 1 - x);
  switch (style) {
    case "scatter": {
      const corner = Math.max(0, 5 - y, y - (avatarBackgroundHeight - 5));
      const depth = Math.min(y, side - corner);
      return (depth * 3 + 4 - dither[y % 4][x % 4]) / 4;
    }
    case "blocks": {
      const column = Math.floor(x / 2);
      const row = Math.floor(y / 2);
      const corner = Math.max(0, 2 - row, row - (avatarBackgroundHeight / 2 - 2));
      const depth = Math.min(row, Math.floor(side / 2) - corner);
      return (depth * 6 + 3 - dither[row % 4][column % 4]) / 4;
    }
    case "terrain": {
      const corner = Math.max(0, 4 - y, y - (avatarBackgroundHeight - 5));
      const depth = Math.min(y - terrainTop[Math.floor(x / 8)], side - terrainSides[Math.floor(y / 4)] - corner);
      return (depth + 1) / 3;
    }
  }
}

function profileMask(style: EdgeStyle) {
  const cached = profileMasks.get(style);
  if (cached) return cached;

  const mask = document.createElement("canvas");
  mask.width = avatarBackgroundWidth;
  mask.height = avatarBackgroundHeight;
  const context = mask.getContext("2d");
  if (!context) return null;

  for (let y = 0; y < mask.height; y++) {
    for (let x = 0; x < mask.width; x++) {
      const opacity = edgeOpacity(style, x, y);
      if (opacity <= 0) continue;
      context.globalAlpha = Math.min(1, opacity);
      context.fillRect(x, y, 1, 1);
    }
  }
  profileMasks.set(style, mask);
  return mask;
}

export function paintProfileAvatarBackground(context: CanvasRenderingContext2D, selection: BackgroundSelection) {
  context.clearRect(0, 0, avatarBackgroundWidth, avatarBackgroundHeight);
  const { background } = selection;
  if (background === "default") return;
  paintAvatarBackground(context, selection, 0, 0, avatarBackgroundWidth, avatarBackgroundHeight);
  const mask = profileMask(background === "custom" ? "blocks" : profileEdges[background]);
  if (!mask) return;
  context.save();
  context.globalCompositeOperation = "destination-in";
  context.drawImage(mask, 0, 0);
  context.restore();
}
