/**
 * Charte graphique officielle de The École — Configuration centralisée.
 * Ne pas modifier les valeurs hexadécimales institutionnelles.
 */

export const INSTITUTIONAL_COLORS = {
  RED: {
    name: 'The École Red',
    hex: '#F05662',
    rgb: '240, 86, 98',
    pantone: '1787 C',
    pastel: '#F9B8BD',
    deep: '#B83440',
  },
  ORANGE: {
    name: 'The École Orange',
    hex: '#FF7F41',
    rgb: '255, 127, 65',
    pantone: '164 C',
    pastel: '#FFC4A6',
    deep: '#C9541D',
  },
  YELLOW: {
    name: 'The École Yellow',
    hex: '#F4B233',
    rgb: '244, 178, 51',
    pantone: '143 C',
    pastel: '#FBE0A3',
    deep: '#C28613',
  },
  GREEN: {
    name: 'The École Green',
    hex: '#93C90E',
    rgb: '147, 201, 14',
    pantone: '2292 C',
    pastel: '#CEE88E',
    deep: '#689304',
  },
  TEAL: {
    name: 'The École Teal',
    hex: '#5CB8B2',
    rgb: '92, 184, 178',
    pantone: '7472 C',
    pastel: '#B3E2DF',
    deep: '#35847F',
  },
  BLUE: {
    name: 'The École Blue',
    hex: '#68A2B8',
    rgb: '104, 162, 184',
    pantone: '549 C',
    pastel: '#B9D6E2',
    deep: '#3F7286',
  },
};

export const ATMOSPHERE_COLORS = {
  midnight: '#121B33',
  midnightLight: '#1D2B4F',
  indigoDeep: '#0D1326',
  cream: '#FAF6EE',
  white: '#FFFFFF',
  silver: '#D6DFEC',
  gold: '#F4B233',
  bronze: '#C9854B',
  brown: '#5C4332',
};

export const PEDAGOGICAL_COLORS = {
  subject: INSTITUTIONAL_COLORS.BLUE.hex,
  radical: INSTITUTIONAL_COLORS.TEAL.hex,
  ending: INSTITUTIONAL_COLORS.ORANGE.hex,
  issSegment: INSTITUTIONAL_COLORS.YELLOW.hex,
  orthography: INSTITUTIONAL_COLORS.RED.hex,
  success: INSTITUTIONAL_COLORS.GREEN.hex,
  streak: INSTITUTIONAL_COLORS.ORANGE.hex,
  hint: INSTITUTIONAL_COLORS.BLUE.hex,
};

export const WORLD_THEMES = {
  tutorial: {
    skyTop: '#162447',
    skyBottom: '#29487D',
    accent: INSTITUTIONAL_COLORS.TEAL.hex,
    secondary: INSTITUTIONAL_COLORS.GREEN.hex,
    ground: '#2E4C3E',
    groundTop: '#4A8B6F',
  },
  1: {
    skyTop: '#0E2433',
    skyBottom: '#1F4B57',
    accent: INSTITUTIONAL_COLORS.TEAL.hex,
    secondary: INSTITUTIONAL_COLORS.GREEN.hex,
    ground: '#233F32',
    groundTop: '#5CB8B2',
  },
  2: {
    skyTop: '#0F172E',
    skyBottom: '#1F3A5F',
    accent: INSTITUTIONAL_COLORS.BLUE.hex,
    secondary: INSTITUTIONAL_COLORS.TEAL.hex,
    ground: '#1E2A45',
    groundTop: '#68A2B8',
  },
  3: {
    skyTop: '#24142E',
    skyBottom: '#42224A',
    accent: INSTITUTIONAL_COLORS.RED.hex,
    secondary: INSTITUTIONAL_COLORS.ORANGE.hex,
    ground: '#2D213B',
    groundTop: '#F05662',
  },
  4: {
    skyTop: '#182442',
    skyBottom: '#354D7A',
    accent: INSTITUTIONAL_COLORS.YELLOW.hex,
    secondary: INSTITUTIONAL_COLORS.BLUE.hex,
    ground: '#2E3A59',
    groundTop: '#F4B233',
  },
  5: {
    skyTop: '#11162B',
    skyBottom: '#2C2447',
    accent: INSTITUTIONAL_COLORS.YELLOW.hex,
    secondary: INSTITUTIONAL_COLORS.RED.hex,
    ground: '#26233D',
    groundTop: '#F4B233',
  },
};
