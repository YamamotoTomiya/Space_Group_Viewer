/* examples.js — real crystal structures shown as examples for individual space groups.
 *
 * Settings follow data/spacegroups.js (ITA standard, origin choice 2, hexagonal axes).
 * Lattice parameters (Å, °) and coordinates are rounded literature values; every
 * entry was checked against the expected bond lengths and coordination numbers.
 *
 *   sg     space-group number
 *   cell   only the free parameters of the crystal system
 *   atoms  [element, x, y, z]   one representative per Wyckoff orbit
 *   bonds  [elementA, elementB, maximum distance in Å]
 *   expand    also draw the bonded neighbours just outside the cell (complete coordination polyhedra)
 *   molecule  complete every molecule that has an atom inside the cell
 */
(function (global) {
  'use strict';

  var ELEMENTS = {
    H:  ['#f1f3f5', 0.22], Li: ['#b197fc', 0.52], B:  ['#f4a582', 0.36], C:  ['#555b66', 0.34],
    N:  ['#3b6fd4', 0.33], O:  ['#e03131', 0.33], F:  ['#7bd389', 0.33], Na: ['#9775fa', 0.56],
    Mg: ['#74b816', 0.50], Al: ['#adb5bd', 0.46], Si: ['#d9a55b', 0.42], S:  ['#f2c91f', 0.42],
    Cl: ['#37b24d', 0.46], Ca: ['#5c940d', 0.60], Ti: ['#868e96', 0.50], Cr: ['#7c93c9', 0.48],
    Fe: ['#d9772b', 0.48], Co: ['#e8739a', 0.47], Ni: ['#4fb86a', 0.46], Cu: ['#c2772b', 0.47],
    Zn: ['#7d83b8', 0.47], Ga: ['#c68a8a', 0.46], As: ['#b274d6', 0.44], Se: ['#f29f1f', 0.44],
    Sr: ['#2f9e44', 0.64], Zr: ['#74c7c7', 0.54], Nb: ['#5fb7c4', 0.52], Mo: ['#49a8a8', 0.50],
    Cd: ['#e8c468', 0.54], Sn: ['#66808c', 0.52], Sb: ['#9c63b5', 0.50], Te: ['#cf7b1a', 0.50],
    I:  ['#8a2be2', 0.52], Cs: ['#5a189a', 0.72], W:  ['#3d8bc4', 0.52], Re: ['#2b7a99', 0.50],
    Au: ['#f0c800', 0.52], Pb: ['#575961', 0.58], U:  ['#1c8fd6', 0.58]
  };

  var EXAMPLES = [
    // ------------------------------------------------------------ cubic
    { id: 'cu', sg: 225, formula: 'Cu', name: { en: 'Copper (fcc)', ja: '銅（面心立方）' }, cell: { a: 3.615 },
      atoms: [['Cu', 0, 0, 0]], bonds: [['Cu', 'Cu', 2.7]] },
    { id: 'nacl', sg: 225, formula: 'NaCl', name: { en: 'Rock salt', ja: '岩塩' }, cell: { a: 5.640 },
      atoms: [['Na', 0, 0, 0], ['Cl', 0.5, 0.5, 0.5]], bonds: [['Na', 'Cl', 3.0]] },
    { id: 'caf2', sg: 225, formula: 'CaF2', name: { en: 'Fluorite', ja: '蛍石' }, cell: { a: 5.463 },
      atoms: [['Ca', 0, 0, 0], ['F', 0.25, 0.25, 0.25]], bonds: [['Ca', 'F', 2.6]] },
    { id: 'diamond', sg: 227, formula: 'C', name: { en: 'Diamond', ja: 'ダイヤモンド' }, cell: { a: 3.567 },
      atoms: [['C', 0.125, 0.125, 0.125]], bonds: [['C', 'C', 1.7]], expand: true },
    { id: 'spinel', sg: 227, formula: 'MgAl2O4', name: { en: 'Spinel', ja: 'スピネル' }, cell: { a: 8.083 },
      atoms: [['Mg', 0.125, 0.125, 0.125], ['Al', 0.5, 0.5, 0.5], ['O', 0.2624, 0.2624, 0.2624]],
      bonds: [['Mg', 'O', 2.1], ['Al', 'O', 2.1]], expand: true },
    { id: 'mgcu2', sg: 227, formula: 'MgCu2', name: { en: 'MgCu2 (Laves phase C15)', ja: 'MgCu2（ラーベス相 C15）' }, cell: { a: 7.048 },
      atoms: [['Mg', 0.125, 0.125, 0.125], ['Cu', 0.5, 0.5, 0.5]], bonds: [['Cu', 'Cu', 2.6]] },
    { id: 'cscl', sg: 221, formula: 'CsCl', name: { en: 'Caesium chloride', ja: '塩化セシウム' }, cell: { a: 4.123 },
      atoms: [['Cs', 0, 0, 0], ['Cl', 0.5, 0.5, 0.5]], bonds: [['Cs', 'Cl', 3.7]] },
    { id: 'srtio3', sg: 221, formula: 'SrTiO3', name: { en: 'Perovskite (SrTiO3)', ja: 'ペロブスカイト（SrTiO3）' }, cell: { a: 3.905 },
      atoms: [['Sr', 0, 0, 0], ['Ti', 0.5, 0.5, 0.5], ['O', 0, 0.5, 0.5]], bonds: [['Ti', 'O', 2.1]] },
    { id: 'reo3', sg: 221, formula: 'ReO3', name: { en: 'Rhenium trioxide', ja: '三酸化レニウム' }, cell: { a: 3.748 },
      atoms: [['Re', 0, 0, 0], ['O', 0.5, 0, 0]], bonds: [['Re', 'O', 2.0]] },
    { id: 'cu3au', sg: 221, formula: 'Cu3Au', name: { en: 'Cu3Au (ordered alloy L1₂)', ja: 'Cu3Au（規則合金 L1₂）' }, cell: { a: 3.749 },
      atoms: [['Au', 0, 0, 0], ['Cu', 0, 0.5, 0.5]], bonds: [['Au', 'Cu', 2.8], ['Cu', 'Cu', 2.8]] },
    { id: 'zns', sg: 216, formula: 'ZnS', name: { en: 'Sphalerite (zinc blende)', ja: '閃亜鉛鉱' }, cell: { a: 5.409 },
      atoms: [['Zn', 0, 0, 0], ['S', 0.25, 0.25, 0.25]], bonds: [['Zn', 'S', 2.5]] },
    { id: 'fe', sg: 229, formula: 'Fe', name: { en: 'α-Iron (bcc)', ja: 'α鉄（体心立方）' }, cell: { a: 2.866 },
      atoms: [['Fe', 0, 0, 0]], bonds: [['Fe', 'Fe', 2.6]] },
    { id: 'cu2o', sg: 224, formula: 'Cu2O', name: { en: 'Cuprite', ja: '赤銅鉱' }, cell: { a: 4.2696 },
      atoms: [['O', 0.25, 0.25, 0.25], ['Cu', 0, 0, 0]], bonds: [['Cu', 'O', 2.0]] },
    { id: 'cr3si', sg: 223, formula: 'Cr3Si', name: { en: 'Cr3Si (A15 type)', ja: 'Cr3Si（A15型）' }, cell: { a: 4.556 },
      atoms: [['Si', 0, 0, 0], ['Cr', 0.25, 0, 0.5]], bonds: [['Cr', 'Cr', 2.4]] },
    { id: 'pyrite', sg: 205, formula: 'FeS2', name: { en: 'Pyrite', ja: '黄鉄鉱' }, cell: { a: 5.417 },
      atoms: [['Fe', 0, 0, 0], ['S', 0.3851, 0.3851, 0.3851]], bonds: [['Fe', 'S', 2.4], ['S', 'S', 2.3]], expand: true },
    { id: 'fesi', sg: 198, formula: 'FeSi', name: { en: 'FeSi (B20 type)', ja: 'FeSi（B20型）' }, cell: { a: 4.489 },
      atoms: [['Fe', 0.1358, 0.1358, 0.1358], ['Si', 0.844, 0.844, 0.844]], bonds: [['Fe', 'Si', 2.6]] },
    { id: 'cosb3', sg: 204, formula: 'CoSb3', name: { en: 'Skutterudite (CoSb3)', ja: 'スクッテルダイト（CoSb3）' }, cell: { a: 9.0385 },
      atoms: [['Co', 0.25, 0.25, 0.25], ['Sb', 0, 0.3351, 0.1579]], bonds: [['Co', 'Sb', 2.7], ['Sb', 'Sb', 3.05]] },
    { id: 'garnet', sg: 230, formula: 'Ca3Al2Si3O12', name: { en: 'Garnet (grossular)', ja: 'ガーネット（グロッシュラー）' }, cell: { a: 11.846 },
      atoms: [['Ca', 0.125, 0, 0.25], ['Al', 0, 0, 0], ['Si', 0.375, 0, 0.25], ['O', 0.0381, 0.0449, 0.6514]],
      bonds: [['Si', 'O', 1.8], ['Al', 'O', 2.1]], expand: true },

    // ------------------------------------------------------------ hexagonal
    { id: 'mg', sg: 194, formula: 'Mg', name: { en: 'Magnesium (hcp)', ja: 'マグネシウム（六方最密）' }, cell: { a: 3.209, c: 5.211 },
      atoms: [['Mg', 1 / 3, 2 / 3, 0.25]], bonds: [['Mg', 'Mg', 3.3]] },
    { id: 'graphite', sg: 194, formula: 'C', name: { en: 'Graphite', ja: 'グラファイト' }, cell: { a: 2.464, c: 6.711 },
      atoms: [['C', 0, 0, 0.25], ['C', 1 / 3, 2 / 3, 0.25]], bonds: [['C', 'C', 1.6]], expand: true },
    { id: 'nias', sg: 194, formula: 'NiAs', name: { en: 'Nickeline (NiAs type)', ja: '紅砒ニッケル鉱（NiAs型）' }, cell: { a: 3.619, c: 5.034 },
      atoms: [['Ni', 0, 0, 0], ['As', 1 / 3, 2 / 3, 0.25]], bonds: [['Ni', 'As', 2.6]], expand: true },
    { id: 'wurtzite', sg: 186, formula: 'ZnS', name: { en: 'Wurtzite', ja: 'ウルツ鉱' }, cell: { a: 3.823, c: 6.261 },
      atoms: [['Zn', 1 / 3, 2 / 3, 0], ['S', 1 / 3, 2 / 3, 0.3748]], bonds: [['Zn', 'S', 2.5]], expand: true },
    { id: 'alb2', sg: 191, formula: 'AlB2', name: { en: 'Aluminium diboride', ja: '二ホウ化アルミニウム' }, cell: { a: 3.009, c: 3.262 },
      atoms: [['Al', 0, 0, 0], ['B', 1 / 3, 2 / 3, 0.5]], bonds: [['B', 'B', 1.9]], expand: true },
    { id: 'wc', sg: 187, formula: 'WC', name: { en: 'Tungsten carbide', ja: '炭化タングステン' }, cell: { a: 2.906, c: 2.837 },
      atoms: [['W', 0, 0, 0], ['C', 1 / 3, 2 / 3, 0.5]], bonds: [['W', 'C', 2.3]] },
    { id: 'bquartz', sg: 180, formula: 'SiO2', name: { en: 'β-Quartz (high quartz)', ja: 'β石英（高温型）' }, cell: { a: 4.9965, c: 5.4570 },
      atoms: [['Si', 0.5, 0, 0], ['O', 0.2072, 0.4144, 0.5]], bonds: [['Si', 'O', 1.8]], expand: true },

    // ------------------------------------------------------------ trigonal
    { id: 'quartz', sg: 154, formula: 'SiO2', name: { en: 'α-Quartz', ja: 'α石英（水晶）' }, cell: { a: 4.9137, c: 5.4047 },
      atoms: [['Si', 0.4697, 0, 2 / 3], ['O', 0.4135, 0.2669, 0.7858]], bonds: [['Si', 'O', 1.8]], expand: true },
    { id: 'te', sg: 152, formula: 'Te', name: { en: 'Tellurium (helical chains)', ja: 'テルル（らせん鎖）' }, cell: { a: 4.456, c: 5.921 },
      atoms: [['Te', 0.2633, 0, 1 / 3]], bonds: [['Te', 'Te', 3.0]], expand: true },
    { id: 'cdi2', sg: 164, formula: 'CdI2', name: { en: 'Cadmium iodide', ja: 'ヨウ化カドミウム' }, cell: { a: 4.244, c: 6.859 },
      atoms: [['Cd', 0, 0, 0], ['I', 1 / 3, 2 / 3, 0.2492]], bonds: [['Cd', 'I', 3.2]], expand: true },
    { id: 'as', sg: 166, formula: 'As', name: { en: 'Grey arsenic', ja: '灰色ヒ素' }, cell: { a: 3.7598, c: 10.5475 },
      atoms: [['As', 0, 0, 0.2271]], bonds: [['As', 'As', 2.7]], expand: true },
    { id: 'calcite', sg: 167, formula: 'CaCO3', name: { en: 'Calcite', ja: '方解石' }, cell: { a: 4.990, c: 17.061 },
      atoms: [['Ca', 0, 0, 0], ['C', 0, 0, 0.25], ['O', 0.2568, 0, 0.25]], bonds: [['C', 'O', 1.5]], expand: true },
    { id: 'corundum', sg: 167, formula: 'Al2O3', name: { en: 'Corundum', ja: 'コランダム' }, cell: { a: 4.759, c: 12.991 },
      atoms: [['Al', 0, 0, 0.3522], ['O', 0.3064, 0, 0.25]], bonds: [['Al', 'O', 2.1]], expand: true },
    { id: 'linbo3', sg: 161, formula: 'LiNbO3', name: { en: 'Lithium niobate (ferroelectric)', ja: 'ニオブ酸リチウム（強誘電体）' }, cell: { a: 5.148, c: 13.863 },
      atoms: [['Nb', 0, 0, 0], ['Li', 0, 0, 0.2787], ['O', 0.0476, 0.3433, 0.0634]], bonds: [['Nb', 'O', 2.3]], expand: true },
    { id: 'ilmenite', sg: 148, formula: 'FeTiO3', name: { en: 'Ilmenite', ja: 'チタン鉄鉱（イルメナイト）' }, cell: { a: 5.0884, c: 14.0855 },
      atoms: [['Fe', 0, 0, 0.3554], ['Ti', 0, 0, 0.1464], ['O', 0.3174, 0.0234, 0.2450]], bonds: [['Ti', 'O', 2.2], ['Fe', 'O', 2.3]], expand: true },

    // ------------------------------------------------------------ tetragonal
    { id: 'rutile', sg: 136, formula: 'TiO2', name: { en: 'Rutile', ja: 'ルチル' }, cell: { a: 4.594, c: 2.959 },
      atoms: [['Ti', 0, 0, 0], ['O', 0.3053, 0.3053, 0]], bonds: [['Ti', 'O', 2.1]], expand: true },
    { id: 'anatase', sg: 141, formula: 'TiO2', name: { en: 'Anatase', ja: 'アナターゼ' }, cell: { a: 3.784, c: 9.515 },
      atoms: [['Ti', 0, 0.25, 0.375], ['O', 0, 0.25, 0.1668]], bonds: [['Ti', 'O', 2.1]], expand: true },
    { id: 'zircon', sg: 141, formula: 'ZrSiO4', name: { en: 'Zircon', ja: 'ジルコン' }, cell: { a: 6.607, c: 5.982 },
      atoms: [['Zr', 0, 0.75, 0.125], ['Si', 0, 0.25, 0.375], ['O', 0, 0.0661, 0.1953]], bonds: [['Si', 'O', 1.8], ['Zr', 'O', 2.4]], expand: true },
    { id: 'sn', sg: 141, formula: 'Sn', name: { en: 'White tin (β-Sn)', ja: '白色スズ（β-Sn）' }, cell: { a: 5.831, c: 3.181 },
      atoms: [['Sn', 0, 0.75, 0.125]], bonds: [['Sn', 'Sn', 3.1]] },
    { id: 'mosi2', sg: 139, formula: 'MoSi2', name: { en: 'Molybdenum disilicide', ja: '二ケイ化モリブデン' }, cell: { a: 3.2056, c: 7.8450 },
      atoms: [['Mo', 0, 0, 0], ['Si', 0, 0, 0.3353]], bonds: [['Mo', 'Si', 2.7], ['Si', 'Si', 2.7]] },
    { id: 'pbo', sg: 129, formula: 'PbO', name: { en: 'Litharge (α-PbO)', ja: 'リサージ（α-PbO）' }, cell: { a: 3.9744, c: 5.0220 },
      atoms: [['Pb', 0.25, 0.25, 0.2385], ['O', 0.75, 0.25, 0]], bonds: [['Pb', 'O', 2.5]], expand: true },
    { id: 'cuau', sg: 123, formula: 'CuAu', name: { en: 'CuAu (ordered alloy L1₀)', ja: 'CuAu（規則合金 L1₀）' }, cell: { a: 2.800, c: 3.670 },
      atoms: [['Cu', 0, 0, 0], ['Au', 0.5, 0.5, 0.5]], bonds: [['Cu', 'Au', 2.8]] },
    { id: 'chalcopyrite', sg: 122, formula: 'CuFeS2', name: { en: 'Chalcopyrite', ja: '黄銅鉱' }, cell: { a: 5.289, c: 10.423 },
      atoms: [['Cu', 0, 0, 0], ['Fe', 0, 0, 0.5], ['S', 0.2574, 0.25, 0.125]], bonds: [['Cu', 'S', 2.5], ['Fe', 'S', 2.5]] },
    { id: 'urea', sg: 113, formula: 'CO(NH2)2', name: { en: 'Urea (molecular crystal)', ja: '尿素（分子結晶）' }, cell: { a: 5.565, c: 4.684 },
      atoms: [['C', 0, 0.5, 0.3283], ['O', 0, 0.5, 0.5963], ['N', 0.1447, 0.6447, 0.1784], ['H', 0.2575, 0.7575, 0.2827], ['H', 0.1441, 0.6441, 0.9620]],
      bonds: [['C', 'O', 1.4], ['C', 'N', 1.5], ['N', 'H', 1.2]], molecule: true },
    { id: 'cristobalite', sg: 92, formula: 'SiO2', name: { en: 'α-Cristobalite', ja: 'α-クリストバライト' }, cell: { a: 4.9717, c: 6.9223 },
      atoms: [['Si', 0.3003, 0.3003, 0], ['O', 0.2392, 0.1044, 0.1787]], bonds: [['Si', 'O', 1.8]], expand: true },
    { id: 'scheelite', sg: 88, formula: 'CaWO4', name: { en: 'Scheelite', ja: '灰重石（シーライト）' }, cell: { a: 5.243, c: 11.376 },
      atoms: [['Ca', 0, 0.25, 0.625], ['W', 0, 0.25, 0.125], ['O', 0.1507, 0.0086, 0.2106]], bonds: [['W', 'O', 2.0]], expand: true },

    // ------------------------------------------------------------ orthorhombic
    { id: 'uranium', sg: 63, formula: 'U', name: { en: 'α-Uranium', ja: 'α-ウラン' }, cell: { a: 2.854, b: 5.870, c: 4.955 },
      atoms: [['U', 0, 0.1025, 0.25]], bonds: [['U', 'U', 2.95]] },
    { id: 'gallium', sg: 64, formula: 'Ga', name: { en: 'α-Gallium (Ga–Ga pairs)', ja: 'α-ガリウム（Ga–Ga対）' }, cell: { a: 4.5192, b: 7.6586, c: 4.5258 },
      atoms: [['Ga', 0, 0.1549, 0.0810]], bonds: [['Ga', 'Ga', 2.6]], molecule: true },
    { id: 'iodine', sg: 64, formula: 'I2', name: { en: 'Iodine (molecular crystal)', ja: 'ヨウ素（分子結晶）' }, cell: { a: 7.136, b: 4.686, c: 9.784 },
      atoms: [['I', 0, 0.15434, 0.11741]], bonds: [['I', 'I', 2.9]], molecule: true },
    { id: 'marcasite', sg: 58, formula: 'FeS2', name: { en: 'Marcasite', ja: '白鉄鉱' }, cell: { a: 4.443, b: 5.424, c: 3.386 },
      atoms: [['Fe', 0, 0, 0], ['S', 0.2001, 0.3782, 0]], bonds: [['Fe', 'S', 2.4], ['S', 'S', 2.35]], expand: true },

    // ------------------------------------------------------------ monoclinic
    { id: 'zro2', sg: 14, formula: 'ZrO2', name: { en: 'Baddeleyite', ja: 'バデレアイト（単斜ジルコニア）' }, cell: { a: 5.1505, b: 5.2116, c: 5.3173, be: 99.23 },
      atoms: [['Zr', 0.2754, 0.0395, 0.2083], ['O', 0.0700, 0.3317, 0.3447], ['O', 0.4496, 0.7569, 0.4792]], bonds: [['Zr', 'O', 2.4]], expand: true },
    { id: 'cuo', sg: 15, formula: 'CuO', name: { en: 'Tenorite', ja: '黒銅鉱（テノライト）' }, cell: { a: 4.6837, b: 3.4226, c: 5.1288, be: 99.54 },
      atoms: [['Cu', 0.25, 0.25, 0], ['O', 0, 0.4184, 0.25]], bonds: [['Cu', 'O', 2.1]], expand: true }
  ];

  global.SG_EXAMPLES = { list: EXAMPLES, elements: ELEMENTS };
})(window);
