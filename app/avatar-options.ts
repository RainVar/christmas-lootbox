import { readBackgroundDrawing } from "./avatar-drawing";

export const bodyTypes = {
  man: "Man",
  woman: "Woman",
} as const;

export type AvatarPaletteColor = { label: string; base: string; light: string; shade: string; fallback?: string };

export const outfitColors = {
  burgundy: { label: "Burgundy", base: "#713446", light: "#bb6579", shade: "#492536", fallback: "cranberry" },
  cranberry: { label: "Cranberry", base: "#a94856", light: "#e27a73", shade: "#72384c" },
  scarlet: { label: "Scarlet", base: "#b83e3e", light: "#f27963", shade: "#76282d" },
  brick: { label: "Brick", base: "#984d47", light: "#d88772", shade: "#643239", fallback: "scarlet" },
  salmon: { label: "Salmon", base: "#e18176", light: "#ffb3a2", shade: "#a64d54", fallback: "pink" },
  peach: { label: "Peach", base: "#edaa86", light: "#ffd6b2", shade: "#ba745f", fallback: "rust" },
  rust: { label: "Rust", base: "#b36b42", light: "#e8a36e", shade: "#79442e" },
  copper: { label: "Copper", base: "#d0804b", light: "#f4ab70", shade: "#905035", fallback: "rust" },
  mustard: { label: "Mustard", base: "#a48641", light: "#d6b75f", shade: "#72592d", fallback: "gold" },
  gold: { label: "Gold", base: "#c38c37", light: "#f3c670", shade: "#885b29" },
  lemon: { label: "Lemon", base: "#ead37a", light: "#fff2aa", shade: "#b79948", fallback: "gold" },
  cream: { label: "Cream", base: "#deceaa", light: "#fff0cc", shade: "#ab916f" },
  olive: { label: "Olive", base: "#787943", light: "#afb36c", shade: "#545432", fallback: "evergreen" },
  evergreen: { label: "Evergreen", base: "#467e48", light: "#78ac64", shade: "#2e5838" },
  forest: { label: "Forest", base: "#315c48", light: "#599271", shade: "#224235", fallback: "evergreen" },
  emerald: { label: "Emerald", base: "#278261", light: "#5dcc90", shade: "#1f594c" },
  sage: { label: "Sage", base: "#7e9d76", light: "#b7cdb0", shade: "#536e51", fallback: "mint" },
  mint: { label: "Mint", base: "#82b99a", light: "#c5ead0", shade: "#4f816d" },
  teal: { label: "Teal", base: "#378b77", light: "#69c2a1", shade: "#245f60" },
  aqua: { label: "Aqua", base: "#53afa9", light: "#8bdbcc", shade: "#317c81", fallback: "teal" },
  sky: { label: "Sky blue", base: "#78b8d7", light: "#b7e2f1", shade: "#4b82ab", fallback: "blue" },
  blue: { label: "Blue", base: "#486db5", light: "#81a2e6", shade: "#324c80" },
  cobalt: { label: "Cobalt", base: "#4f64b9", light: "#8c9fea", shade: "#353f8a", fallback: "blue" },
  navy: { label: "Navy", base: "#374b77", light: "#6b87b6", shade: "#263453" },
  plum: { label: "Plum", base: "#805099", light: "#b887d1", shade: "#553566" },
  lavender: { label: "Lavender", base: "#a18ac0", light: "#dac5f1", shade: "#6b568d" },
  orchid: { label: "Orchid", base: "#b16eaf", light: "#e4a8df", shade: "#7a477e", fallback: "lavender" },
  pink: { label: "Pink", base: "#c46897", light: "#ed9abf", shade: "#884669" },
  white: { label: "Snow", base: "#e8edf0", light: "#ffffff", shade: "#839aad" },
  slate: { label: "Slate", base: "#697685", light: "#a3afbe", shade: "#48505f", fallback: "charcoal" },
  charcoal: { label: "Charcoal", base: "#4c4859", light: "#847a95", shade: "#302d3e" },
  black: { label: "Black", base: "#292830", light: "#51515f", shade: "#171923", fallback: "charcoal" },
} as const satisfies Record<string, AvatarPaletteColor>;

export const outfitDesigns = {
  classic: "Classic",
  stripes: "Stripes",
  cableKnit: "Cable knit",
  argyle: "Argyle",
  snowflake: "Snowflake",
  fairIsle: "Fair Isle",
  hoodie: "Hoodie",
  cardigan: "Cardigan",
} as const;

export const faceShapes = {
  classic: "Classic",
  round: "Round",
  oval: "Oval",
  square: "Square",
  heart: "Heart",
  diamond: "Diamond",
} as const;

export const skinTones = {
  ivory: { label: "Ivory", base: "#ffdec7", light: "#fff0dc", shade: "#edae95" },
  fairCool: { label: "Fair cool", base: "#f2cdc3", light: "#ffe6dc", shade: "#d29592", fallback: "ivory" },
  porcelain: { label: "Porcelain", base: "#f7d3b4", light: "#ffe5cc", shade: "#dd9d7e" },
  beige: { label: "Beige", base: "#e8c5a2", light: "#ffe0ba", shade: "#bd8b70" },
  goldenBeige: { label: "Golden beige", base: "#e7ba8b", light: "#fbd4aa", shade: "#be8c62", fallback: "beige" },
  peach: { label: "Peach", base: "#edb58c", light: "#ffd2a9", shade: "#cc8768" },
  apricot: { label: "Apricot", base: "#e5ad8a", light: "#fccaab", shade: "#af705b" },
  sand: { label: "Sand", base: "#dba47b", light: "#f6bf96", shade: "#ad6f53" },
  almond: { label: "Almond", base: "#d3a17d", light: "#efbd98", shade: "#a8775f" },
  almondCool: { label: "Cool almond", base: "#c99a83", light: "#ebba9f", shade: "#9d6b60", fallback: "almond" },
  warmTan: { label: "Warm tan", base: "#c49562", light: "#e7b77e", shade: "#916145", fallback: "honey" },
  honey: { label: "Honey", base: "#c58959", light: "#e2a671", shade: "#9a5b3e" },
  amber: { label: "Amber", base: "#bb7952", light: "#dda174", shade: "#894a34" },
  olive: { label: "Olive", base: "#ad815a", light: "#c99e71", shade: "#825b43" },
  deepOlive: { label: "Deep olive", base: "#96714e", light: "#bb9467", shade: "#6a4c38", fallback: "olive" },
  copper: { label: "Copper", base: "#a26342", light: "#c7865d", shade: "#763e32" },
  pecan: { label: "Pecan", base: "#996144", light: "#bd8260", shade: "#713f32", fallback: "copper" },
  umber: { label: "Umber", base: "#8f583c", light: "#b57a58", shade: "#633d2d" },
  cocoa: { label: "Cocoa", base: "#7e4a36", light: "#a46849", shade: "#583029" },
  mahogany: { label: "Mahogany", base: "#724338", light: "#9a6156", shade: "#49252a" },
  walnut: { label: "Walnut", base: "#684436", light: "#8b604a", shade: "#472d29", fallback: "mahogany" },
  ebony: { label: "Ebony", base: "#5d3934", light: "#865442", shade: "#3d2626" },
  richEbony: { label: "Rich ebony", base: "#55372e", light: "#79503e", shade: "#352323", fallback: "ebony" },
  deepBrown: { label: "Deep brown", base: "#4b3030", light: "#744a43", shade: "#321e23" },
  pumpkinOrange: { label: "Pumpkin Orange", base: "#eb863d", light: "#ffc075", shade: "#a84f34", fallback: "copper" },
  ogreGreen: { label: "Ogre Green", base: "#92aa48", light: "#c5d77b", shade: "#62773f", fallback: "olive" },
  alienMint: { label: "Alien Mint", base: "#68c9a5", light: "#a9f2d4", shade: "#38947c", fallback: "beige" },
  monsterBlue: { label: "Monster Blue", base: "#65a9d4", light: "#a2d7eb", shade: "#4576ad", fallback: "almond" },
  grapePurple: { label: "Grape Purple", base: "#a176ca", light: "#cca4ec", shade: "#704e96", fallback: "cocoa" },
} as const satisfies Record<string, AvatarPaletteColor>;

export const hairStyleGroups = [
  {
    label: "Short",
    keys: [
      "crop", "lowFade", "side", "middle", "quiff", "pixie", "slickBack", "fauxHawk", "flatTop", "spiky", "sideSweep",
      "crewCut", "pompadour", "shavedSide", "caesar", "mohawk", "undercut", "ducktail",
    ],
  },
  {
    label: "Curls",
    keys: [
      "curls", "curlyFade", "messy", "afro", "puffs", "fingerCoils", "curlyBob", "highPuff", "ringlets", "curlFringe",
      "fingerWaves", "coiledFro", "sidePuff", "taperedTwists", "curlShag",
    ],
  },
  {
    label: "Bobs & long hair",
    keys: [
      "bob", "lob", "long", "waves", "curtain", "bluntBangs", "asymmetricBob", "locs", "himeCut", "wolfCut", "flippedBob",
      "aLineBob", "longSidePart", "butterflyCut", "pageboy", "jellyfish", "longFeathered",
    ],
  },
  {
    label: "Ponytails & braids",
    keys: [
      "ponytail", "bun", "braid", "twinBraids", "spaceBuns", "lowSidePonytail", "lowBun", "pigtails", "cornrows",
      "halfUp", "crownBraid", "bubblePonytail", "braidedBun", "highPigtails", "fishtail", "lowTwinBuns",
    ],
  },
  { label: "Shaved", keys: ["buzz", "bald"] },
] as const;

type Hairstyle = (typeof hairStyleGroups)[number]["keys"][number];

export const hairStyles = {
  crop: "Textured crop",
  lowFade: "Low fade",
  side: "Side part",
  middle: "Middle part",
  quiff: "Quiff",
  pixie: "Pixie cut",
  slickBack: "Slick back",
  fauxHawk: "Faux hawk",
  flatTop: "Flat top",
  spiky: "Spiky hair",
  sideSweep: "Side-swept fringe",
  crewCut: "Crew cut",
  pompadour: "Pompadour",
  shavedSide: "Side shave",
  caesar: "Caesar crop",
  mohawk: "Mohawk",
  undercut: "Disconnected undercut",
  ducktail: "Ducktail",
  curls: "Short curls",
  curlyFade: "Curly fade",
  messy: "Tousled curls",
  afro: "Afro",
  puffs: "Double puffs",
  fingerCoils: "Finger coils",
  curlyBob: "Curly bob",
  highPuff: "High puff",
  ringlets: "Long ringlets",
  curlFringe: "Curly fringe",
  fingerWaves: "Finger waves",
  coiledFro: "Coiled afro",
  sidePuff: "Side puff",
  taperedTwists: "Tapered twists",
  curlShag: "Curly shag",
  bob: "Bob",
  lob: "Long bob",
  long: "Long straight hair",
  waves: "Long waves",
  curtain: "Curtain bangs",
  bluntBangs: "Blunt bangs",
  asymmetricBob: "Asymmetric bob",
  locs: "Long locs",
  himeCut: "Hime cut",
  wolfCut: "Wolf cut",
  flippedBob: "Flipped bob",
  aLineBob: "A-line bob",
  longSidePart: "Long side part",
  butterflyCut: "Butterfly cut",
  pageboy: "Pageboy",
  jellyfish: "Jellyfish cut",
  longFeathered: "Long feathered layers",
  ponytail: "Ponytail",
  bun: "High bun",
  braid: "Side braid",
  twinBraids: "Twin braids",
  spaceBuns: "Space buns",
  lowSidePonytail: "Low side ponytail",
  lowBun: "Low bun",
  pigtails: "Pigtails",
  cornrows: "Cornrows",
  halfUp: "Half-up knot",
  crownBraid: "Crown braid",
  bubblePonytail: "Bubble ponytail",
  braidedBun: "Braided bun",
  highPigtails: "High pigtails",
  fishtail: "Fishtail braid",
  lowTwinBuns: "Low twin buns",
  buzz: "Buzz cut",
  bald: "Bald",
} satisfies Record<Hairstyle, string>;

export const hairColors = {
  jetBlack: { label: "Jet black", base: "#242226", light: "#48464c", shade: "#17161c", fallback: "ink" },
  ink: { label: "Black", base: "#302a33", light: "#59505b", shade: "#211d29" },
  blueBlack: { label: "Blue-black", base: "#2b3449", light: "#4d5e7c", shade: "#1c2233", fallback: "ink" },
  espresso: { label: "Espresso", base: "#3e3030", light: "#644d40", shade: "#292126" },
  coffee: { label: "Dark brown", base: "#51382f", light: "#79523d", shade: "#37282a" },
  darkChocolate: { label: "Dark chocolate", base: "#5f3c34", light: "#8b5a49", shade: "#40262a", fallback: "coffee" },
  walnut: { label: "Walnut", base: "#6a4e3d", light: "#987253", shade: "#45352d", fallback: "coffee" },
  ashBrown: { label: "Ash brown", base: "#746055", light: "#a28c7b", shade: "#50423f" },
  chestnut: { label: "Chestnut", base: "#7e4935", light: "#aa6744", shade: "#573332" },
  caramel: { label: "Caramel", base: "#a97750", light: "#daa36f", shade: "#76513d", fallback: "chestnut" },
  auburn: { label: "Auburn", base: "#884238", light: "#c66c4e", shade: "#53282d" },
  copper: { label: "Ginger", base: "#a85639", light: "#d47d4c", shade: "#753b34" },
  strawberryBlonde: { label: "Strawberry blond", base: "#d69270", light: "#f2b99b", shade: "#985944", fallback: "copper" },
  gold: { label: "Blond", base: "#c69853", light: "#ecc778", shade: "#8d633a" },
  honeyBlonde: { label: "Honey blond", base: "#dbb368", light: "#f7d897", shade: "#a07c44", fallback: "gold" },
  ashBlonde: { label: "Ash blond", base: "#c2ad8d", light: "#e7d4b2", shade: "#8d7a68", fallback: "platinum" },
  platinum: { label: "Platinum", base: "#dbc5a6", light: "#fff0d8", shade: "#a48b7a" },
  silver: { label: "Silver", base: "#a5a8b1", light: "#d4d6df", shade: "#747581" },
  white: { label: "Snow white", base: "#e9e5e3", light: "#fffdf6", shade: "#a7a4ae", fallback: "silver" },
  burgundy: { label: "Burgundy", base: "#71364d", light: "#ad6072", shade: "#49263a" },
  crimson: { label: "Crimson", base: "#a83b57", light: "#e47687", shade: "#762744", fallback: "burgundy" },
  rose: { label: "Rose", base: "#a45373", light: "#d57b9b", shade: "#763a59" },
  bubblegum: { label: "Bubblegum", base: "#e68eaf", light: "#ffc0d3", shade: "#a65b81", fallback: "rose" },
  peach: { label: "Peach", base: "#e5a089", light: "#ffd2b5", shade: "#a96561", fallback: "rose" },
  lilac: { label: "Lilac", base: "#b99bd7", light: "#dec5f0", shade: "#8566ab", fallback: "violet" },
  violet: { label: "Violet", base: "#7453a4", light: "#b488d8", shade: "#48366c" },
  cobalt: { label: "Cobalt", base: "#4f72be", light: "#81a8e8", shade: "#324d88", fallback: "navy" },
  navy: { label: "Navy", base: "#344f81", light: "#7294c6", shade: "#253352" },
  aqua: { label: "Aqua", base: "#68c7bf", light: "#a6ead8", shade: "#428989", fallback: "teal" },
  teal: { label: "Teal", base: "#34847e", light: "#69b3a1", shade: "#2a5457" },
  emerald: { label: "Emerald", base: "#439c70", light: "#80d297", shade: "#286846", fallback: "green" },
  green: { label: "Forest", base: "#3e7452", light: "#7caa6a", shade: "#284c39" },
} as const satisfies Record<string, AvatarPaletteColor>;

export const extraEyewearOptions = {
  thinRectangle: "Thin rectangle frames",
  roundedRectangle: "Rounded rectangles",
  wireOval: "Oval wire frames",
  hexagon: "Hexagon frames",
  octagon: "Octagon frames",
  halfRim: "Silver half-rims",
  rimless: "Rimless glasses",
  browline: "Browline glasses",
  catEye: "Cat-eye glasses",
  oversizedRound: "Oversized rounds",
  bookish: "Bookish frames",
  halfMoon: "Half-moon readers",
  tortoiseshell: "Tortoiseshell glasses",
  clearFrames: "Clear frames",
  navySport: "Navy sports glasses",
  amberDriving: "Amber driving glasses",
  glacier: "Glacier goggles",
  roseTint: "Rose-tinted glasses",
  rainbowVisor: "Rainbow visor",
  pixelShades: "Stair-step shades",
} as const;

export const eyewearOptions = {
  none: "None",
  round: "Round glasses",
  square: "Square glasses",
  shades: "Sunglasses",
  stars: "Star glasses",
  hearts: "Rose heart glasses",
  ski: "Frosted ski goggles",
  aviators: "Amber aviators",
  monocle: "Gold monocle",
  visor: "Neon visor",
  ...extraEyewearOptions,
} as const;

export const eyewearGroups = [
  { label: "Glasses", keys: ["none", "round", "square", "thinRectangle", "roundedRectangle", "wireOval", "hexagon",
    "octagon", "halfRim", "rimless", "browline", "catEye", "oversizedRound", "bookish", "halfMoon",
    "tortoiseshell", "clearFrames", "monocle"] },
  { label: "Tinted & sport", keys: ["shades", "aviators", "navySport", "amberDriving", "roseTint", "ski", "glacier", "visor"] },
  { label: "Novelty", keys: ["stars", "hearts", "rainbowVisor", "pixelShades"] },
] as const satisfies readonly { label: string; keys: readonly (keyof typeof eyewearOptions)[] }[];

export const headwearOptions = {
  none: "None",
  santa: "Santa hat",
  elf: "Elf hat",
  beanie: "Knit beanie",
  antlers: "Reindeer antlers",
  holly: "Holly crown",
  crown: "Gold crown",
  topHat: "Snowman top hat",
  beret: "Cranberry beret",
  baseballCap: "Navy baseball cap",
  earmuffs: "Fluffy earmuffs",
  partyHat: "Confetti party hat",
  catEars: "Cat ears",
  flowerCrown: "Daisy crown",
  bucketHat: "Bucket hat",
  cowboyHat: "Cowboy hat",
  bunnyEars: "Bunny ears",
  ushanka: "Fur trapper hat",
  wizardHat: "Wizard hat",
  knitHeadband: "Knit headband",
} as const;

export const accessoryOptions = {
  none: "None",
  hoops: "Gold hoops",
  candy: "Candy cane earrings",
  scarf: "Striped scarf",
  bowTie: "Bow tie",
  headphones: "Headphones",
  giftPin: "Gift pin",
  pearls: "Pearl earrings",
  snowflakePin: "Snowflake pin",
  camera: "Camera necklace",
  bell: "Jingle bell pendant",
  mask: "Mint face mask",
  earbuds: "Wireless earbuds",
  starEarrings: "Star earrings",
  hairBow: "Peach hair bow",
  starClip: "Star hair clip",
  flowerClip: "Flower hair clip",
  bandana: "Blue bandana",
  leafEarrings: "Leaf earrings",
  moonPendant: "Moon pendant",
  plaidScarf: "Plaid scarf",
  necktie: "Red necktie",
  heartPin: "Heart pin",
  butterflyClip: "Butterfly clip",
  doubleBarrettes: "Mint barrettes",
  pearlHairpins: "Pearl hairpins",
  cherryEarrings: "Cherry earrings",
  sapphireEarrings: "Sapphire earrings",
  crescentEarrings: "Crescent earrings",
  gingerbreadPin: "Gingerbread pin",
  musicPin: "Music note pin",
  shamrockPin: "Shamrock pin",
  locket: "Gold locket",
  beadedNecklace: "Rainbow beads",
  choker: "Velvet choker",
  lei: "Flower lei",
  neckerchief: "Neckerchief",
  laceCollar: "Lace collar",
  suspenders: "Gold suspenders",
  crossbodyBag: "Crossbody bag",
  headsetMic: "Headset mic",
  eyePatch: "Eye patch",
  furStole: "Faux fur stole",
  silverStuds: "Silver stud earrings",
  bellEarrings: "Bell earrings",
  starPendant: "Star pendant",
  ruffleCollar: "Ruffle collar",
  festiveRibbon: "Festive ribbon",
  sprigClip: "Evergreen hair clip",
} as const;

export const extraFaceDetails = {
  noseFreckles: "Nose freckles",
  heavyFreckles: "Heavy freckles",
  peachBlush: "Peach blush",
  underEyeBlush: "Under-eye blush",
  sunKissed: "Sun-kissed cheeks",
  cheekDimples: "Dimples",
  doubleMoles: "Double beauty marks",
  pinkLipTint: "Pink lip tint",
  berryLipstick: "Berry lipstick",
  wingedLiner: "Winged eyeliner",
  silverEyeshadow: "Silver eyeshadow",
  goldEyeshadow: "Gold eyeshadow",
  faceGlitter: "Face glitter",
  starSticker: "Star cheek sticker",
  heartSticker: "Heart cheek sticker",
  snowflakeSticker: "Snowflake cheek sticker",
  cheekBandage: "Cheek bandage",
  smallScar: "Small cheek scar",
  stubble: "Stubble",
  chinstrap: "Chinstrap beard",
  handlebar: "Handlebar mustache",
  pencilMustache: "Pencil mustache",
  sideburns: "Sideburns",
  soulPatch: "Soul patch",
  septumRing: "Septum ring",
  lipRing: "Lip ring",
  eyebrowStud: "Eyebrow stud",
  browNotch: "Eyebrow notch",
} as const;

export const faceDetails = {
  none: "None",
  freckles: "Freckles",
  blush: "Rosy cheeks",
  mustache: "Mustache",
  beard: "Beard",
  bandage: "Nose bandage",
  mole: "Beauty mark",
  stud: "Nose stud",
  goatee: "Goatee",
  ...extraFaceDetails,
} as const;

export const faceDetailGroups = [
  { label: "Cheeks & marks", keys: ["none", "freckles", "noseFreckles", "heavyFreckles", "blush", "peachBlush", "underEyeBlush",
    "sunKissed", "cheekDimples", "mole", "doubleMoles", "browNotch", "smallScar", "bandage", "cheekBandage"] },
  { label: "Makeup & stickers", keys: ["pinkLipTint", "berryLipstick", "wingedLiner", "silverEyeshadow", "goldEyeshadow", "faceGlitter",
    "starSticker", "heartSticker", "snowflakeSticker"] },
  { label: "Piercings", keys: ["stud", "septumRing", "lipRing", "eyebrowStud"] },
  { label: "Facial hair", keys: ["mustache", "pencilMustache", "handlebar", "beard", "stubble", "chinstrap", "goatee", "sideburns", "soulPatch"] },
] as const satisfies readonly { label: string; keys: readonly (keyof typeof faceDetails)[] }[];

export const avatarBackgrounds = {
  default: "Default",
  custom: "My Drawing",
  pineCheck: "Pine checker",
  cocoaPlaid: "Cocoa plaid",
  candyStripe: "Candy cane",
  wrappingPaper: "Gift wrap",
  fallingSnow: "Falling snow",
  snowyPines: "Snowy pines",
  aurora: "Northern lights",
  starryNight: "Starry night",
  moonrise: "Moonrise",
  sunrise: "Sunrise",
  sundown: "Desert sundown",
  blueSky: "Blue sky",
  springHills: "Spring hills",
  ocean: "Ocean waves",
  aquarium: "Aquarium",
  sakura: "Cherry blossoms",
  lavender: "Lavender field",
  neonGrid: "Arcade grid",
  confetti: "Confetti",
  goldSparkle: "Gold sparkles",
  frostedWindow: "Frosted window",
  gingerbread: "Gingerbread",
  hollySprigs: "Holly sprigs",
  holidayLights: "Holiday lights",
  winterVillage: "Winter village",
  mountainLake: "Mountain lake",
  bambooGrove: "Bamboo grove",
  mossyWoods: "Mossy woods",
  autumnMaples: "Autumn maples",
  sunflowerField: "Sunflower field",
  sandDunes: "Sand dunes",
  pinkClouds: "Pink clouds",
  thunderstorm: "Thunderstorm",
  meteorShower: "Meteor shower",
  galaxy: "Galaxy",
  blueGingham: "Blue gingham",
  quiltedHearts: "Quilted hearts",
  mosaicTiles: "Mosaic tiles",
  pixelCircuit: "Pixel circuit",
  discoFloor: "Disco floor",
} as const;

export type AvatarLook = {
  body: keyof typeof bodyTypes;
  outfit: keyof typeof outfitColors;
  outfitDesign: keyof typeof outfitDesigns;
  skin: keyof typeof skinTones;
  faceShape: keyof typeof faceShapes;
  hair: keyof typeof hairStyles;
  color: keyof typeof hairColors;
  eyewear: keyof typeof eyewearOptions;
  headwear: keyof typeof headwearOptions;
  accessory: keyof typeof accessoryOptions;
  detail: keyof typeof faceDetails;
  background: keyof typeof avatarBackgrounds;
  backgroundPixels?: string;
};

export const defaultAvatar: AvatarLook = {
  body: "man",
  outfit: "cranberry",
  outfitDesign: "classic",
  skin: "honey",
  faceShape: "classic",
  hair: "side",
  color: "coffee",
  eyewear: "none",
  headwear: "none",
  accessory: "none",
  detail: "none",
  background: "default",
};

const defaultWomanAvatar: AvatarLook = {
  ...defaultAvatar,
  body: "woman",
  outfit: "teal",
  hair: "waves",
};

const appearanceParts = ["outfit", "skin", "faceShape", "hair", "color"] as const;
type AvatarAppearance = Pick<AvatarLook, (typeof appearanceParts)[number]>;

function avatarPresets(base: AvatarLook, variations: readonly Partial<AvatarAppearance>[]): AvatarLook[] {
  return variations.map((appearance) => ({ ...base, ...appearance }));
}

const defaultAvatarVariations = {
  man: avatarPresets(defaultAvatar, [
    {},
    { hair: "crop", faceShape: "square", outfit: "evergreen" },
    { hair: "quiff", skin: "sand", color: "chestnut", outfit: "navy" },
    { hair: "curlyFade", skin: "cocoa", color: "ink", outfit: "cranberry" },
    { hair: "middle", color: "espresso", faceShape: "oval", outfit: "teal" },
    { hair: "lowFade", skin: "olive", color: "ink", outfit: "plum" },
  ]),
  woman: avatarPresets(defaultWomanAvatar, [
    {},
    { hair: "bob", skin: "sand", color: "chestnut", outfit: "plum" },
    { hair: "twinBraids", skin: "copper", color: "espresso", outfit: "cranberry" },
    { hair: "ponytail", faceShape: "heart", color: "ink", outfit: "navy" },
    { hair: "puffs", skin: "cocoa", color: "ink", outfit: "evergreen" },
    { hair: "lob", skin: "olive", faceShape: "oval", outfit: "teal" },
  ]),
};

export function getDefaultAvatar(body: AvatarLook["body"], guestId: string): AvatarLook {
  const variations = defaultAvatarVariations[body];
  let hash = 0;
  for (let index = 0; index < guestId.length; index++) {
    hash = (Math.imul(hash, 31) + guestId.charCodeAt(index)) >>> 0;
  }
  return { ...variations[hash % variations.length] };
}

export function getRandomAvatarPreset(avatar: AvatarLook): AvatarLook {
  const alternatives = defaultAvatarVariations[avatar.body].filter((preset) =>
    appearanceParts.some((part) => preset[part] !== avatar[part]),
  );
  return { ...alternatives[Math.floor(Math.random() * alternatives.length)], backgroundPixels: avatar.backgroundPixels };
}

export function changeAvatarBody(avatar: AvatarLook | null, body: AvatarLook["body"], guestId: string): AvatarLook {
  if (!avatar) return getDefaultAvatar(body, guestId);
  if (avatar.body === body) return avatar;

  const parts = Object.keys(defaultAvatar) as (keyof AvatarLook)[];
  const usesDefault = defaultAvatarVariations[avatar.body].some((preset) =>
    parts.every((part) => preset[part] === avatar[part]),
  );
  return usesDefault
    ? { ...getDefaultAvatar(body, guestId), backgroundPixels: avatar.backgroundPixels }
    : { ...avatar, body };
}

export function packAppearanceColors(avatar: AvatarLook) {
  const outfit: AvatarPaletteColor = outfitColors[avatar.outfit];
  const skin: AvatarPaletteColor = skinTones[avatar.skin];
  const hair: AvatarPaletteColor = hairColors[avatar.color];
  if (!outfit.fallback && !skin.fallback && !hair.fallback) return null;

  return {
    outfit: outfit.fallback ?? avatar.outfit,
    skin: skin.fallback ?? avatar.skin,
    color: hair.fallback ?? avatar.color,
    appearanceColors: {
      outfit: outfit.fallback ? avatar.outfit : undefined,
      skin: skin.fallback ? avatar.skin : undefined,
      color: hair.fallback ? avatar.color : undefined,
    },
  };
}

const choices = {
  body: bodyTypes,
  outfit: outfitColors,
  outfitDesign: outfitDesigns,
  skin: skinTones,
  faceShape: faceShapes,
  hair: hairStyles,
  color: hairColors,
  eyewear: eyewearOptions,
  headwear: headwearOptions,
  accessory: accessoryOptions,
  detail: faceDetails,
  background: avatarBackgrounds,
} satisfies Record<Exclude<keyof AvatarLook, "backgroundPixels">, object>;

export function parseAvatarLook(value: unknown): AvatarLook | null {
  if (typeof value !== "object" || value === null) return null;
  const { headwear, accessory, outfitDesign, faceShape, background } = defaultAvatar;
  const look: Record<string, unknown> = { headwear, accessory, outfitDesign, faceShape, background, ...value };
  if (look.outfit === undefined) look.outfit = look.body === "woman" ? defaultWomanAvatar.outfit : defaultAvatar.outfit;
  if (look.hair === "highFade") look.hair = "lowFade";

  if (look.appearanceColors !== undefined) {
    const colors = look.appearanceColors;
    if (!colors || typeof colors !== "object" || Array.isArray(colors)) return null;
    for (const part of ["outfit", "skin", "color"] as const) {
      if (Object.hasOwn(colors, part)) look[part] = (colors as Record<string, unknown>)[part];
    }
  }

  const fields = Object.entries(choices);
  const valid = fields.every(([part, options]) => {
    const selection = look[part];
    return typeof selection === "string" && Object.hasOwn(options, selection);
  });
  if (!valid) return null;

  const avatar = Object.fromEntries(fields.map(([part]) => [part, look[part]])) as AvatarLook;
  if (look.backgroundPixels !== undefined || look.backgroundPaletteMask !== undefined) {
    const pixels = readBackgroundDrawing(look.backgroundPixels, look.backgroundPaletteMask);
    if (pixels === null) return null;
    avatar.backgroundPixels = pixels;
  } else if (avatar.background === "custom") {
    return null;
  }
  return avatar;
}
