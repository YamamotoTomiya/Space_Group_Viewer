/* learn.js — the lesson on the start page: the basics of space groups and their symbols in eight short
   steps, each shown in the 3D view with a real crystal structure (English / 日本語) */
(function (global) {
  'use strict';
  function L(en, ja) { return I18N.get() === 'ja' ? ja : en; }
  function hm(s) { return '<span class="hm">' + SG.hmHTML(s) + '</span>'; }
  function it(s) { return '<i>' + s + '</i>'; }
  function P(h) { return '<p>' + h + '</p>'; }
  function UL(items, cls) { return '<ul' + (cls ? ' class="' + cls + '"' : '') + '>' + items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; }
  function grp(n) { return global.SG_DATA.groups[n - 1]; }
  function exById(id) { var l = global.SG_EXAMPLES.list; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function exName(e) { return e.name[I18N.get()].replace(/\s*[(（].*$/, ''); }
  function formula(f) { return f.replace(/(\d+)/g, '<sub>$1</sub>'); }
  function merge(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in b || {}) o[k] = b[k]; return o; }
  var a = it('a'), b = it('b'), c = it('c');

  var RANGES = [[1, 2], [3, 15], [16, 74], [75, 142], [143, 167], [168, 194], [195, 230]];
  function sysShort(i) {
    return [L('Triclinic', '三斜'), L('Monoclinic', '単斜'), L('Orthorhombic', '直方'), L('Tetragonal', '正方'),
            L('Trigonal', '三方'), L('Hexagonal', '六方'), L('Cubic', '立方')][i];
  }

  // ---------------------------------------------------------------- state and the buttons that drive the 3D view
  var st = { step: 0, q: null, right: 0, total: 0 };
  var acts = [];             // the 3D actions of the rendered step; their buttons carry the index
  /**
   * A button for an action in the 3D view: { ex: example id | n: group, k: part of the symbol to show alone,
   * play: element symbol to animate (dir: its direction; cen: add that centring vector, e.g. the other glide of
   * an e plane), only: show that element alone (no element: none), shift: translation to animate, look: 'a' | 'b' | 'c' }
   */
  function ACT(act, html, cls) {
    acts.push(act);
    return '<button type="button" class="' + (cls || 'lx') + '" data-a="' + (acts.length - 1) + '">' + html + '</button>';
  }
  function PLAY(act, html) { return ACT(act, '<span class="pl" aria-hidden="true">▶</span><span>' + html + '</span>'); }
  /** a real structure, shown in the 3D view */
  function SEE(id, extra, short) {
    var e = exById(id);
    return PLAY(merge({ ex: id }, extra), formula(e.formula) + (short ? '' : ' <span class="lxn">' + exName(e) + '</span>'));
  }
  /** a space group (general position), shown without leaving the lesson */
  function GO(n) { return '<button type="button" class="go" data-go="' + n + '">' + hm(grp(n).hm) + '</button>'; }
  function GUIDE(sec, text) { return '<button type="button" class="lnk" data-guide="' + sec + '">' + text + '</button>'; }
  function SW(cls) { return '<span class="swatch ' + cls + '"></span>'; }

  // ---------------------------------------------------------------- the steps
  function stepWhat() {
    var counts = RANGES.map(function (r) { return r[1] - r[0] + 1; });
    return P(L('A crystal is a pattern that repeats itself in three directions. A motion that brings the whole crystal into coincidence with itself — a shift, a rotation, a reflection … — is a <b>symmetry operation</b>. All the symmetry operations of a crystal together form its <b>space group</b>.',
               '結晶は、同じ並びが3つの方向にくり返された模様です。結晶全体を動かして元とぴったり重なる動かし方（平行移動・回転・鏡映など）を<b>対称操作</b>といい、ある結晶の対称操作をすべて集めたものがその結晶の<b>空間群</b>です。')) +
      '<div class="lact"><span class="lal">' + L('Try it on rock salt:', '岩塩で試す：') + '</span>' +
        PLAY({ ex: 'nacl', play: '4', dir: [0, 0, 1], only: 1 }, L('4-fold rotation', '4回回転')) +
        PLAY({ ex: 'nacl', play: 'm', dir: [0, 0, 1], only: 1 }, L('reflection', '鏡映')) +
        PLAY({ ex: 'nacl', shift: [0.5, 0.5, 0], only: 1 }, L('shift (½, ½, 0)', '並進 (½, ½, 0)')) + '</div>' +
      P(L('The moving copy lands exactly on the original crystal.', '動いたコピーが元の結晶にぴったり重なります。')) +
      P(L('Only <b>230</b> space groups are possible in three dimensions. Each has a number from 1 to 230 and a symbol — rock salt is No. 225, ' + hm('Fm-3m') + '. The numbers run through the seven crystal systems:',
          '3次元の結晶がとりうる空間群は <b>230 種類</b>だけで、それぞれ 1–230 の番号と記号を持っています。岩塩は No. 225、' + hm('Fm-3m') + ' です。番号は7つの晶系の順に並んでいます。')) +
      '<div class="lbar" aria-hidden="true">' + counts.map(function (n, i) { return '<span style="flex:' + n + ';background:var(--sys' + i + ')"></span>'; }).join('') + '</div>' +
      '<div class="lleg">' + counts.map(function (n, i) { return '<span><span class="dot" style="background:var(--sys' + i + ')"></span>' + sysShort(i) + ' ' + n + '</span>'; }).join('') + '</div>' +
      P(L('The next steps show how to read symbols such as ' + hm('Fm-3m') + '.', '次のステップから、' + hm('Fm-3m') + ' のような記号の読み方を見ていきます。'));
  }

  function stepParts() {
    var parts = [['P', L('lattice', '格子'), { ex: 'rutile', only: 1 }],
                 ['4_2/m', c, { ex: 'rutile', k: 1 }],
                 ['n', a + ', ' + b, { ex: 'rutile', k: 2 }],
                 ['m', a + ' ± ' + b, { ex: 'rutile', k: 3 }]];
    return P(L('A space-group symbol (Hermann–Mauguin symbol) is a capital letter for the <b>lattice</b>, followed by up to three entries, one for each <b>symmetry direction</b> of the crystal.',
               '空間群の記号（ヘルマン–モーガン記号）は、<b>格子</b>を表す大文字1つと、結晶の<b>対称方向</b>ごとの記号（最大3つ）でできています。')) +
      '<div class="hmparts lsym">' + parts.map(function (p) {
        return ACT(p[2], '<span class="hs">' + SG.hmHTML(p[0]) + '</span><span class="hc">' + p[1] + '</span>', 'hp act');
      }).join('') + '</div>' +
      '<p class="lcap">' + L('Rutile, TiO<sub>2</sub>. Click a part to show its symmetry elements in 3D.', 'ルチル TiO<sub>2</sub> の記号。各部分をクリックすると、その方向の対称要素を 3D で表示します。') + '</p>' +
      P(L('Each entry is about one direction: the axis <b>parallel</b> to it and the plane <b>perpendicular</b> to it. When there are both, they are written axis/plane.',
          '各記号は1つの方向について、その方向に<b>平行な軸</b>と<b>垂直な面</b>を表します。両方あるときは「軸/面」と書きます。')) +
      UL([hm('4_2/m') + L(': a ' + hm('4_2') + ' screw axis along ' + c + ', and a mirror plane perpendicular to ' + c + '.', '：' + c + ' 方向の ' + hm('4_2') + ' らせん軸と、' + c + ' に垂直な鏡映面'),
          hm('n') + L(': ' + it('n') + ' glide planes perpendicular to ' + a + ' and ' + b + '.', '：' + a + '・' + b + ' に垂直な ' + it('n') + ' 映進面'),
          hm('m') + L(': mirror planes perpendicular to the diagonals ' + a + ' ± ' + b + '.', '：対角線 ' + a + ' ± ' + b + ' に垂直な鏡映面')], 'lul') +
      P(L('Which direction each place stands for depends on the crystal system (step 4).', 'どの位置がどの方向を表すかは、晶系ごとに決まっています（ステップ 4）。'));
  }

  function latInfo(l) {     // (built on demand: the texts depend on the language)
    return {
      P: [L('Primitive', '単純格子'), L('corners only · 1 per cell', '頂点だけ · 1 胞に 1 個')],
      A: [L('A-centred', 'A 底心格子'), L('also the centres of the faces perpendicular to ' + a + ' · 2 per cell', a + ' に垂直な面の中心にも · 1 胞に 2 個')],
      C: [L('C-centred', 'C 底心格子'), L('also the centres of the faces perpendicular to ' + c + ' · 2 per cell', c + ' に垂直な面の中心にも · 1 胞に 2 個')],
      I: [L('Body-centred', '体心格子'), L('also the centre of the cell · 2 per cell', '胞の中心にも · 1 胞に 2 個')],
      F: [L('Face-centred', '面心格子'), L('also the centres of all six faces · 4 per cell', '6 つの面の中心にも · 1 胞に 4 個')],
      R: [L('Rhombohedral', '菱面体格子'), L('also at heights ⅓ and ⅔ on hexagonal axes · 3 per cell', '六方軸で高さ ⅓, ⅔ にも · 1 胞に 3 個')]
    }[l];
  }
  function stepLattice() {
    var rows = [['P', 'cscl'], ['C', 'uranium', 'c'], ['I', 'fe'], ['F', 'cu'], ['R', 'as']];
    return P(L('The first letter tells where the <b>lattice points</b> lie in the unit cell: the points whose surroundings are exactly the same, in the same orientation. Besides the corners, there can be lattice points at the centres of faces or of the cell.',
               '最初の大文字は、単位胞の中で<b>格子点</b>がどこにあるかを表します。格子点とは、まわりの様子が向きまで含めてまったく同じ点のことです。頂点のほかに、面や胞の中心にも格子点がある格子もあります。')) +
      '<div class="llat">' + rows.map(function (r) {
        var t = latInfo(r[0]);
        return '<div class="llr">' + SGN.latticeSVG(r[0], 56) + '<div><div class="llh"><span class="hm">' + it(r[0]) + '</span> ' + t[0] + '</div>' +
          '<div class="lls">' + t[1] + '</div>' + SEE(r[1], { only: 1, look: r[2] }) + '</div></div>';
      }).join('') + '</div>' +
      P(L('Caesium chloride has an atom at the centre of the cell too, but it is Cl, not Cs: its surroundings differ from those of the corners, so it is no lattice point and the lattice is P. In α-iron the atom at the centre is the same as those at the corners — I.',
          '塩化セシウムも胞の中心に原子がありますが、頂点の Cs とは違う Cl です。まわりの様子が頂点と違うので格子点ではなく、格子は P です。α鉄では中心の原子も頂点と同じなので I になります。')) +
      P(L('A and B are like C, with the faces perpendicular to ' + a + ' or ' + b + ' centred. R occurs only in the trigonal system — ', 'A・B は C と同じしくみで、中心にくる面が ' + a + '・' + b + ' に垂直な面になります。R は三方晶系にだけ現れます。') +
        GUIDE('g-lattice', L('why →', 'その理由 →')));
  }

  function stepDirs() {
    var no = '<span class="no">–</span>';
    var rows = [
      [0, no, no, no, GO(2)],
      [1, b + '<span class="sm">' + L(' (one entry)', '（1つだけ）') + '</span>', no, no, SEE('zro2', null, 1)],
      [2, a, b, c, SEE('uranium', null, 1)],
      [3, c, a + ', ' + b, a + ' ± ' + b, SEE('rutile', null, 1)],
      [4, c, a + ', ' + b + ', ' + a + '+' + b, a + ' − ' + b + L(' etc.', ' など'), SEE('quartz', null, 1)],
      [5, c, a + ', ' + b + ', ' + a + '+' + b, a + ' − ' + b + L(' etc.', ' など'), SEE('mg', null, 1)],
      [6, a + ', ' + b + ', ' + c, L('body diagonals', '体対角線'), L('face diagonals', '面対角線'), SEE('nacl', null, 1)]
    ];
    var tbl = '<div class="gtw"><table class="ltable"><thead><tr><th></th><th>' + L('1st', '1番目') + '</th><th>' + L('2nd', '2番目') + '</th><th>' + L('3rd', '3番目') + '</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr style="--sys:var(--sys' + r[0] + ')"><th><span class="lsn">' + sysShort(r[0]) + '</span>' + r[4] + '</th><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + r[3] + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    return P(L('Which direction each place of the symbol stands for is fixed for each of the seven crystal systems:',
               '記号の各位置がどの方向を表すかは、7つの晶系ごとに決まっています。')) + tbl +
      '<h4>' + L('Reading the crystal system off a symbol', '記号から晶系を見分ける') + '</h4>' +
      '<p class="lcap">' + L('Check from the top:', '上から順に確かめます。') + '</p>' +
      '<ol class="lol">' + [
        L('2nd place 3 or ' + hm('-3') + ' → <b>cubic</b>: ', '2番目が 3 か ' + hm('-3') + ' → <b>立方</b>：') + GO(225) + ', ' + GO(205) + ', ' + GO(213),
        L('1st place 6, ' + hm('-6') + ', ' + hm('6_3') + ' … → <b>hexagonal</b>: ', '1番目が 6・' + hm('-6') + '・' + hm('6_3') + ' など → <b>六方</b>：') + GO(194) + ', ' + GO(187),
        L('1st place 3, ' + hm('-3') + ', ' + hm('3_1') + ' … → <b>trigonal</b>: ', '1番目が 3・' + hm('-3') + '・' + hm('3_1') + ' など → <b>三方</b>：') + GO(167) + ', ' + GO(154),
        L('1st place 4, ' + hm('-4') + ', ' + hm('4_2') + ' … → <b>tetragonal</b>: ', '1番目が 4・' + hm('-4') + '・' + hm('4_2') + ' など → <b>正方</b>：') + GO(136) + ', ' + GO(122),
        L('three entries of 2, m and glide planes → <b>orthorhombic</b>: ', '2・m・映進面だけが3つ → <b>直方</b>：') + GO(62) + ', ' + GO(63),
        L('one entry → <b>monoclinic</b>: ', '1つだけ → <b>単斜</b>：') + GO(14) + ', ' + GO(15) + L('; just 1 or ' + hm('-1') + ' → <b>triclinic</b>: ', '。1 か ' + hm('-1') + ' だけなら<b>三斜</b>：') + GO(1) + ', ' + GO(2)
      ].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>' +
      P(L(hm('P4_132') + ' begins with a 4 but is cubic: the order of the checks matters. Try it in the practice (step 8).',
          hm('P4_132') + ' は 4 で始まりますが立方晶系です。確かめる順番が大切です。ステップ 8 の練習で試せます。'));
  }

  function rowsHTML(rows) {
    return '<div class="lrows">' + rows.map(function (r) {
      return '<div class="lrow"><div class="lrs">' + r[0] + '</div><div>' + r[1] + '</div></div>';
    }).join('') + '</div>';
  }
  function stepAxes() {
    return P(L('An axis is named by how far it turns: n-fold means a turn by 360°/n.', '軸の記号は回転の角度を表し、n 回軸は 360°/n 回転です。')) +
      rowsHTML([
        [hm('2') + ' ' + hm('3') + ' ' + hm('4') + ' ' + hm('6'),
         SW('sw-rot') + '<b>' + L('Rotation axis', '回転軸') + '</b> — ' + L('rotation by 360°/n.', '360°/n 回転。') + '<br>' +
         PLAY({ ex: 'srtio3', play: '4', dir: [0, 0, 1], only: 1 }, L('4 in perovskite', 'ペロブスカイトの 4'))],
        [hm('3_2') + ' ' + hm('4_2') + ' ' + hm('6_3'),
         SW('sw-screw') + '<b>' + L('Screw axis', 'らせん軸') + ' n<sub>m</sub></b> — ' +
         L('rotation by 360°/n with a shift of m/n of the period along the axis. ' + hm('3_2') + ': 120° and ⅔ of ' + c + '.',
           '360°/n 回転しながら、軸の方向に周期の m/n 進む。' + hm('3_2') + ' なら 120° 回って ' + c + ' の ⅔ 進む。') + '<br>' +
         PLAY({ ex: 'quartz', play: '3_2', only: 1 }, L(hm('3_2') + ' in quartz', '水晶の ' + hm('3_2')))],
        [hm('-1'),
         SW('sw-inv') + '<b>' + L('Centre of symmetry', '対称心') + '</b> — ' + L('inversion through a point.', '点を中心とする反転。') + '<br>' +
         PLAY({ ex: 'rutile', play: '-1', only: 1 }, L('in rutile', 'ルチルで'))],
        [hm('-3') + ' ' + hm('-4') + ' ' + hm('-6'),
         SW('sw-rotoinv') + '<b>' + L('Rotoinversion axis', '回反軸') + '</b> — ' + L('rotation by 360°/n, then inversion through a point on the axis.', '360°/n 回転してから、軸上の点で反転。') + '<br>' +
         PLAY({ ex: 'chalcopyrite', play: '-4', only: 1 }, L(hm('-4') + ' in chalcopyrite', '黄銅鉱の ' + hm('-4')))]
      ]) +
      UL([L('Only 2-, 3-, 4- and 6-fold axes occur in crystals: a pattern that repeats in space cannot have fivefold or sevenfold symmetry.',
            '結晶に現れるのは 2・3・4・6 回軸だけです。5回や7回以上の対称は、くり返し模様と両立しないからです。'),
          L(hm('3_1') + ' and ' + hm('3_2') + ' are mirror images, a right- and a left-handed screw. Quartz occurs in both forms: ' + hm('P3_121') + ' and ' + hm('P3_221') + '.',
            hm('3_1') + ' と ' + hm('3_2') + ' は互いに鏡像（右巻きと左巻き）です。水晶にも ' + hm('P3_121') + ' と ' + hm('P3_221') + ' の2種類があります。'),
          L('In the 3D view, rotation axes are solid lines and screw axes dashed.', '3D 表示では、回転軸を実線、らせん軸を破線で描いています。')], 'lul');
  }

  function stepPlanes() {
    return P(L('Planes are named by what happens after the reflection: nothing (m), or a shift parallel to the plane (a glide plane).',
               '面の記号は、鏡映のあとに何をするかを表します。何もしなければ鏡映面 m、面に平行にずらすなら映進面です。')) +
      rowsHTML([
        [hm('m'), SW('sw-mirror') + '<b>' + L('Mirror plane', '鏡映面') + '</b> — ' + L('reflection.', '鏡映。') + '<br>' +
          PLAY({ ex: 'mg', play: 'm', dir: [0, 0, 1], only: 1 }, L(hm('m') + ' in magnesium', 'マグネシウムの ' + hm('m')))],
        [hm('a') + ' ' + hm('b') + ' ' + hm('c'), SW('sw-glide') + '<b>' + L('Axial glide plane', '軸映進面') + '</b> — ' +
          L('reflection, then a shift of half a period along ' + a + ', ' + b + ' or ' + c + '.', '鏡映してから、' + a + '・' + b + '・' + c + ' 方向に半周期ずらす。') + '<br>' +
          PLAY({ ex: 'zro2', play: 'c', only: 1 }, L(hm('c') + ' in ZrO<sub>2</sub>', 'ZrO<sub>2</sub> の ' + hm('c')))],
        [hm('n'), SW('sw-glide') + '<b>' + L('Diagonal glide plane', '対角映進面') + '</b> — ' +
          L('reflection, then half a diagonal of the face.', '鏡映してから、面の対角線の半分ずらす。') + '<br>' +
          PLAY({ ex: 'rutile', play: 'n', only: 1 }, L(hm('n') + ' in rutile', 'ルチルの ' + hm('n')))],
        [hm('d'), SW('sw-glide') + '<b>' + L('Diamond glide plane', 'ダイヤモンド映進面') + '</b> — ' +
          L('reflection, then a quarter of a diagonal. Only with F and I lattices.', '鏡映してから、対角線の ¼ ずらす。F と I の格子にだけ現れる。') + '<br>' +
          PLAY({ ex: 'diamond', play: 'd', only: 1 }, L(hm('d') + ' in diamond', 'ダイヤモンドの ' + hm('d')))],
        [hm('e'), SW('sw-glide') + '<b>' + L('Double glide plane', '二重映進面') + '</b> — ' +
          L('one plane that is two axial glide planes at once.', '1枚で2種類の軸映進を兼ねる面。') + '<br>' +
          L('Iodine: ', 'ヨウ素の ' + hm('e') + '：') + PLAY({ ex: 'iodine', play: 'e', only: 1 }, L(hm('e') + ' as ' + it('a'), it('a') + ' として')) +
          PLAY({ ex: 'iodine', play: 'e', only: 1, cen: 1 }, L(hm('e') + ' as ' + it('b'), it('b') + ' として'))]
      ]) +
      UL([L('The letter of a glide plane names the direction of its shift; which way the plane faces follows from its place in the symbol. The ' + it('c') + ' of ' + hm('P2_1/c') + ' is a plane perpendicular to ' + b + ' whose shift is along ' + c + '.',
            '映進面の文字はずらす方向を表し、面の向きは記号の位置で決まります。' + hm('P2_1/c') + ' の ' + it('c') + ' は「' + b + ' に垂直で、' + c + ' 方向にずらす」映進面です。'),
          L('Screw axes and glide planes include a shift, so they show in the arrangement of the atoms but never in the outer shape of a crystal.',
            'らせん軸と映進面はずれを含むので、原子の並びには現れますが、結晶の外形には現れません。')], 'lul');
  }

  function stepShort() {
    var pairs = [[136, 'rutile'], [225, 'nacl'], [14, 'zro2']];
    var pgs = [['nacl', 225], ['diamond', 227], ['rutile', 136], ['quartz', 154], ['zro2', 14]];
    return P(L('The <b>full symbol</b> writes the axis and the plane of every direction. The <b>short symbol</b>, the one normally used, leaves out the axes that follow from the planes:',
               '各方向の軸と面をすべて書いたものが<b>完全記号</b>、面から決まる軸を省いたもの（ふつう使う記号）が<b>短縮記号</b>です。')) +
      '<div class="lpairs">' + pairs.map(function (p) { return '<div>' + hm(grp(p[0]).full) + ' → ' + GO(p[0]) + '</div>'; }).join('') + '</div>' +
      P(L('The tetragonal and hexagonal main axis (' + hm('4_2') + ' above) and the monoclinic axis are kept.', '正方・六方晶系の主軸（上の ' + hm('4_2') + '）と単斜晶系の軸は省きません。')) +
      P(L('<b>Point group</b>: drop the lattice letter, turn screw axes into rotation axes and glide planes into m.',
          '<b>点群</b>：格子の文字を取り、らせん軸を回転軸に、映進面を m に置き換えます。')) +
      '<div class="lpairs">' + pgs.map(function (p) {
        var e = exById(p[0]), g = grp(p[1]);
        return '<div><span class="lpn">' + formula(e.formula) + '</span>' + hm(g.hm) + ' → ' + hm(SGN.pgFromSymbol({ hm: g.hm, system: SG.SYSTEMS[SG.systemIndex(p[1])] })) + '</div>';
      }).join('') + '</div>' +
      P(L('The 230 space groups fall into 32 point groups (crystal classes). The point group decides the outer shape of a crystal and properties such as piezoelectricity.',
          '230 の空間群は 32 の点群（晶族）に分かれます。結晶の外形や圧電性などの性質は点群で決まります。')) +
      P(L('The <i>Reading the symbol</i> panel below works all this out for the group on display.', '下の「記号の読み方」パネルは、表示中の空間群についてこれらをすべて示します。'));
  }

  // ---------------------------------------------------------------- practice
  function newQuestion() {
    var si = Math.floor(Math.random() * 7), r = RANGES[si], n;
    do { n = r[0] + Math.floor(Math.random() * (r[1] - r[0] + 1)); } while (st.q && st.q.n === n && r[1] > r[0]);
    st.q = { n: n, sys: null, lat: null };
  }
  /** why the symbol belongs to its crystal system */
  function sysReason(n) {
    var g = grp(n), t = g.full.split(' '), si = SG.systemIndex(n), ax = (t[1] || '').split('/')[0];
    switch (si) {
      case 6: return L('The 2nd place is ' + hm(t[2]) + ': cubic.', '2番目が ' + hm(t[2]) + ' なので立方晶系。');
      case 5: return L('The 1st place is ' + hm(ax) + ', a kind of 6: hexagonal.', '1番目が 6 の仲間の ' + hm(ax) + ' なので六方晶系。');
      case 4: return L('The 1st place is ' + hm(ax) + ', a kind of 3 (and the 2nd is not 3): trigonal.', '1番目が 3 の仲間の ' + hm(ax) + '（2番目は 3 ではない）なので三方晶系。');
      case 3: return L('The 1st place is ' + hm(ax) + ', a kind of 4 (and the 2nd is not 3): tetragonal.', '1番目が 4 の仲間の ' + hm(ax) + '（2番目は 3 ではない）なので正方晶系。');
      case 2: return L('Three entries with only 2, m and glide planes: orthorhombic.', '2・m・映進面だけが3つ並ぶので直方晶系。');
      case 1: return L('A single entry: monoclinic. The full symbol ' + hm(g.full) + ' shows that it is about ' + b + '.', '記号が1つだけなので単斜晶系。完全記号 ' + hm(g.full) + ' を見ると ' + b + ' 方向の記号だとわかる。');
      default: return L('Only ' + hm(t[1]) + ': triclinic.', hm(t[1]) + ' だけなので三斜晶系。');
    }
  }
  function stepPractice() {
    if (!st.q) newQuestion();
    var q = st.q, g = grp(q.n), si = SG.systemIndex(q.n), letter = g.hm.charAt(0);
    var h = P(L('Which crystal system and which lattice does this symbol belong to?', 'この記号の晶系と格子は？')) +
      '<div class="lqs">' + hm(g.hm) + '</div>' +
      '<div class="lql">' + L('Crystal system', '晶系') + '</div><div class="lqo lqsys">' +
      [0, 1, 2, 3, 4, 5, 6].map(function (i) {
        var cls = q.sys === null ? '' : i === si ? ' right' : i === q.sys ? ' wrong' : '';
        return '<button type="button" class="qopt' + cls + '" data-qs="' + i + '"' + (q.sys !== null ? ' disabled' : '') + '>' + sysShort(i) + '</button>';
      }).join('') + '</div>' +
      '<div class="lql">' + L('Lattice', '格子') + '</div><div class="lqo lqlat">' +
      ['P', 'A', 'C', 'I', 'F', 'R'].map(function (l) {
        var cls = q.lat === null ? '' : l === letter ? ' right' : l === q.lat ? ' wrong' : '';
        return '<button type="button" class="qopt' + cls + '" data-ql="' + l + '"' + (q.lat !== null ? ' disabled' : '') + '><span class="hm">' + it(l) + '</span></button>';
      }).join('') + '</div>';
    var notes = [];
    if (q.sys !== null) notes.push((q.sys === si ? '<b class="ok">' + L('Right.', '正解。') + '</b> ' : '<b class="ng">' + L('Not quite.', '残念。') + '</b> ') + sysReason(q.n));
    if (q.lat !== null) {
      var t = latInfo(letter);
      notes.push((q.lat === letter ? '<b class="ok">' + L('Right.', '正解。') + '</b> ' : '<b class="ng">' + L('Not quite.', '残念。') + '</b> ') +
        hm(letter) + L(': ', '：') + t[0] + L(' — ', '。') + t[1] + L('.', '。'));
    }
    if (q.sys !== null && q.lat !== null) {
      var exs = global.SG_EXAMPLES.list.filter(function (e) { return e.sg === q.n; });
      var pg = SGN.pgFromSymbol({ hm: g.hm, system: SG.SYSTEMS[si] });
      notes.push(L('No. ' + q.n + ', point group ', 'No. ' + q.n + '、点群 ') + hm(pg) + (pg !== g.pg ? ' = ' + hm(g.pg) : '') + L('.', '。') + ' ' +
        (exs.length ? exs.slice(0, 2).map(function (e) { return SEE(e.id); }).join('') : PLAY({ n: q.n }, L('Show in 3D', '3D で見る'))));
    }
    if (notes.length) h += UL(notes, 'lqa');
    h += '<div class="lqf"><span class="score">' + (st.total ? L('Score', '正解') + ' ' + st.right + ' / ' + st.total : '') + '</span>' +
      '<button type="button" class="btn' + (q.sys !== null && q.lat !== null ? ' on' : '') + '" data-qnext="1">' + L('Next symbol', '次の問題') + ' →</button></div>';
    return h + P(L('Schoenflies symbols, which element a symbol names when a direction has several, and more are in the full list of rules. ',
                   'シェーンフリース記号や、1つの方向に何種類も要素があるときにどれを書くかなどは、規則の一覧にまとめてあります。') +
      GUIDE('', L('All the rules →', '規則の一覧 →')));
  }

  var STEPS = [
    { t: ['What is a space group?', '空間群とは'], f: stepWhat },
    { t: ['How a symbol is built', '記号のしくみ'], f: stepParts },
    { t: ['The lattice letter', '格子の文字'], f: stepLattice },
    { t: ['Crystal systems and directions', '晶系と3つの方向'], f: stepDirs },
    { t: ['Axes', '軸の記号'], f: stepAxes },
    { t: ['Planes', '面の記号'], f: stepPlanes },
    { t: ['Full and short symbols, point group', '短縮記号と点群'], f: stepShort },
    { t: ['Practice: read a symbol', '練習：記号を読む'], f: stepPractice }
  ];

  // ---------------------------------------------------------------- rendering
  /** api: { show(action), go(n), guide(sectionId) } — supplied by app.js */
  function render(box, api) {
    acts = [];
    var s = STEPS[st.step], last = STEPS.length - 1;
    var h = '<div class="lsteps" role="tablist" aria-label="' + L('Steps', 'ステップ') + '">' + STEPS.map(function (x, i) {
      return '<button type="button" role="tab" class="ls' + (i === st.step ? ' on' : '') + '" data-step="' + i + '" title="' + L(x.t[0], x.t[1]) +
        '" aria-selected="' + (i === st.step) + '">' + (i + 1) + '</button>';
    }).join('') + '</div>' +
      '<h3 class="ltitle">' + L(s.t[0], s.t[1]) + '</h3>' +
      '<div class="lbody">' + s.f() + '</div>' +
      '<div class="lnav">' + (st.step > 0 ? '<button type="button" class="btn" data-step="' + (st.step - 1) + '">‹ ' + L('Back', '前へ') + '</button>' : '<span></span>') +
      '<span class="lcount">' + (st.step + 1) + ' / ' + STEPS.length + '</span>' +
      (st.step < last ? '<button type="button" class="btn on" data-step="' + (st.step + 1) + '">' + L('Next', '次へ') + ' ›</button>' : '<span></span>') + '</div>';
    box.innerHTML = h;

    function each(sel, fn) { var q = box.querySelectorAll(sel); for (var i = 0; i < q.length; i++) fn(q[i]); }
    each('[data-step]', function (e) {
      e.onclick = function () {
        st.step = +e.getAttribute('data-step'); render(box, api);
        var top = box.parentNode.getBoundingClientRect().top;        // keep the start of the step in sight
        if (top < 0 && box.parentNode.scrollIntoView) box.parentNode.scrollIntoView({ block: 'start' });
      };
    });
    each('[data-a]', function (e) { e.onclick = function () { api.show(acts[+e.getAttribute('data-a')]); }; });
    each('[data-go]', function (e) { e.onclick = function () { api.go(+e.getAttribute('data-go')); }; });
    each('[data-guide]', function (e) { e.onclick = function () { api.guide(e.getAttribute('data-guide')); }; });
    each('[data-qs]', function (e) {
      e.onclick = function () { answer('sys', +e.getAttribute('data-qs'), SG.systemIndex(st.q.n)); render(box, api); };
    });
    each('[data-ql]', function (e) {
      e.onclick = function () { answer('lat', e.getAttribute('data-ql'), grp(st.q.n).hm.charAt(0)); render(box, api); };
    });
    each('[data-qnext]', function (e) { e.onclick = function () { newQuestion(); render(box, api); }; });
  }
  function answer(key, v, right) {
    if (st.q[key] !== null) return;
    st.q[key] = v; st.total++;
    if (v === right) st.right++;
  }

  global.SGL = { render: render, steps: STEPS.length };
})(window);
