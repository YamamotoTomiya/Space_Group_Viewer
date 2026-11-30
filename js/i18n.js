/* i18n.js — interface strings (English / 日本語) */
(function (global) {
  'use strict';
  var STR = {
    title: { en: 'The 230 Space Groups in 3D', ja: '230の空間群を3Dで見る' },
    subtitle: { en: 'Symmetry elements, equivalent positions and real crystal structures in the unit cell',
                ja: '単位胞の中の対称要素・等価位置・実在の結晶構造' },
    searchPh: { en: 'Search: 62, Pnma, D2h …', ja: '検索: 62, Pnma, D2h …' },
    prev: { en: 'Previous space group (←)', ja: '前の空間群（←）' },
    next: { en: 'Next space group (→)', ja: '次の空間群（→）' },
    quiz: { en: 'Quiz', ja: 'クイズ' },
    notation: { en: 'Notation', ja: '記号の規則' },
    notationTitle: { en: 'How space-group symbols are written', ja: '空間群の記号の決まり' },
    close: { en: 'Close', ja: '閉じる' },
    endQuiz: { en: 'End quiz', ja: 'クイズ終了' },
    theme: { en: 'Light / dark', ja: 'ライト / ダーク' },
    noMatch: { en: 'No space group found', ja: '該当する空間群がありません' },

    triclinic: { en: 'Triclinic', ja: '三斜晶系' },
    monoclinic: { en: 'Monoclinic', ja: '単斜晶系' },
    orthorhombic: { en: 'Orthorhombic', ja: '直方晶系' },
    tetragonal: { en: 'Tetragonal', ja: '正方晶系' },
    trigonal: { en: 'Trigonal', ja: '三方晶系' },
    hexagonal: { en: 'Hexagonal', ja: '六方晶系' },
    cubic: { en: 'Cubic', ja: '立方晶系' },
    examplesTab: { en: 'Real structures', ja: '実在の構造' },
    nStructures: { en: '{n} examples', ja: '{n} 例' },
    galMore: { en: 'Show all structures as a grid', ja: 'すべての構造を一覧で表示' },
    galLess: { en: 'Back to a single row', ja: '1行の表示に戻す' },
    home: { en: 'Back to the start page', ja: '最初の画面に戻る' },

    sym: { en: 'Symmetry', ja: '対称要素' },
    all: { en: 'All', ja: 'すべて' },
    catRot: { en: 'Rotation axes', ja: '回転軸' },
    catScrew: { en: 'Screw axes', ja: 'らせん軸' },
    catRotoinv: { en: 'Rotoinversion axes', ja: '回反軸' },
    catMirror: { en: 'Mirror planes', ja: '鏡映面' },
    catGlide: { en: 'Glide planes', ja: '映進面' },
    catInv: { en: 'Inversion centres', ja: '対称心' },
    view: { en: 'View', ja: '表示' },
    labels: { en: 'Labels', ja: 'ラベル' },
    atoms: { en: 'Atoms', ja: '原子' },
    axes: { en: 'Axes a b c', ja: '軸 a b c' },
    spin: { en: 'Spin', ja: '回転' },
    opacity: { en: 'Planes', ja: '面の濃さ' },
    std: { en: 'Default', ja: '標準' },
    stdTitle: { en: 'Standard perspective view', ja: '標準の斜め視点' },
    alongA: { en: 'View along a', ja: 'a 軸方向から見る' },
    alongB: { en: 'View along b', ja: 'b 軸方向から見る' },
    alongC: { en: 'View along c', ja: 'c 軸方向から見る' },
    hint: { en: 'Drag: rotate · Wheel: zoom · Shift+drag: pan · Click an atom: mark it · ← → change group',
            ja: 'ドラッグ: 回転 · ホイール: 拡大縮小 · Shift+ドラッグ: 移動 · 原子をクリック: マーク · ← → で空間群を切替' },
    hintT: { en: 'Swipe: rotate · Pinch: zoom · Tap an atom: mark it', ja: 'スワイプ: 回転 · ピンチ: 拡大縮小 · 原子をタップ: マーク' },
    shownOf: { en: 'Showing {a} of {b} symmetry elements', ja: '対称要素 {b} 個中 {a} 個を表示中' },
    showAll: { en: 'show all', ja: 'すべて表示' },
    noWebgl: { en: 'WebGL is not available in this browser, so the 3D view cannot be shown.',
               ja: 'このブラウザでは WebGL が利用できないため、3D表示ができません。' },

    no: { en: 'No.', ja: 'No.' },
    fullSym: { en: 'Full symbol', ja: '完全記号' },
    sch: { en: 'Schoenflies', ja: 'シェーンフリース' },
    pointGroup: { en: 'Point group', ja: '点群（晶族）' },
    system: { en: 'Crystal system', ja: '晶系' },
    bravais: { en: 'Bravais lattice', ja: 'ブラベー格子' },
    order: { en: 'General positions', ja: '一般位置の数' },
    perCell: { en: 'per cell', ja: '（単位胞あたり）' },
    hall: { en: 'Hall symbol', ja: 'Hall記号' },
    centro: { en: 'centrosymmetric', ja: '中心対称' },
    noncentro: { en: 'non-centrosymmetric', ja: '非中心対称' },
    sohncke: { en: 'Sohncke group (chiral structures possible)', ja: 'ゾーンケ群（キラルな構造が可能）' },
    polar: { en: 'polar', ja: '極性' },
    symmorphic: { en: 'symmorphic', ja: '共型' },
    nonsymmorphic: { en: 'non-symmorphic', ja: '非共型' },
    enantio: { en: 'enantiomorphic partner:', ja: '対掌体の空間群:' },
    setting: { en: 'Standard setting of ITA', ja: 'ITA 標準設定' },
    setB: { en: 'unique axis b', ja: 'b 軸が主軸' },
    setO2: { en: 'origin choice 2', ja: '原点選択 2' },
    setH: { en: 'hexagonal axes', ja: '六方軸' },

    symRead: { en: 'Reading the symbol', ja: '記号の読み方' },
    symRules: { en: 'All the rules →', ja: '規則の一覧 →' },
    symHint: { en: 'Click a direction to show only its symmetry elements in 3D, seen along it or with its planes edge-on.',
               ja: '方向をクリックすると、その方向の対称要素だけを 3D に表示し、軸に沿って（面があれば真横から）見ます。' },
    symOnly: { en: 'Only {s} · {d}', ja: '{s} · {d} の要素だけを表示中' },
    soloOnly: { en: 'Only this {s}', ja: 'この {s} だけを表示中' },
    soloNone: { en: 'Symmetry elements hidden', ja: '対称要素を非表示中' },

    learn: { en: 'Space-group basics', ja: '空間群の基本' },
    learnHide: { en: 'Hide ▴', ja: '閉じる ▴' },
    learnShow: { en: 'Show ▾', ja: '開く ▾' },
    learnSub: { en: 'A short lesson in 8 steps, shown with real crystals in the 3D view.',
                ja: '8 ステップの入門です。実在の結晶を 3D で動かしながら学べます。' },

    structure: { en: 'Structure', ja: '構造' },
    generic: { en: 'General position (test atom)', ja: '一般位置（試験原子）' },
    exampleOpt: { en: 'Example: {f} — {n}', ja: '例: {f} — {n}' },
    wyckoff: { en: 'Wyckoff position of the test atom', ja: '試験原子のワイコフ位置' },
    general: { en: 'general', ja: '一般位置' },
    siteOut: { en: 'Wyckoff position <b>{w}</b> · {m} equivalent positions per cell · site symmetry <b>{s}</b>',
               ja: 'ワイコフ位置 <b>{w}</b> · 単位胞あたり {m} 個の等価位置 · サイト対称性 <b>{s}</b>' },
    motif: { en: 'Chiral marker (shows orientation and handedness)', ja: 'キラルな目印（向きと掌性を表示）' },
    motifHelp: { en: 'Light spheres have the handedness of the original, dark spheres are mirror images. Move the sliders onto a symmetry element and the copies merge.',
                 ja: '明るい球は元と同じ掌性、暗い球は鏡像です。スライダーで対称要素の上に動かすと、複製どうしが重なって数が減ります。' },
    cellPar: { en: 'Cell', ja: '格子定数' },
    atomEl: { en: 'Atom', ja: '原子' },
    atomWy: { en: 'Wyckoff', ja: 'ワイコフ' },
    atomSym: { en: 'Site sym.', ja: 'サイト対称' },
    atomsPerCell: { en: '{n} atoms per cell', ja: '単位胞あたり {n} 原子' },

    symElems: { en: 'Symmetry elements in the cell', ja: '単位胞内の対称要素' },
    elHint: { en: '◉ looks along an axis (or edge-on at a plane); ▶ performs the operation — the structure is carried onto itself.',
              ja: '◉ は軸方向（面は真横）から見る、▶ は操作を実行します。構造がそれ自身に重なることを確認できます。' },
    none: { en: 'Only the identity — no symmetry elements besides the lattice translations.',
            ja: '恒等操作のみ — 格子並進以外の対称要素はありません。' },
    look: { en: 'Look along / edge-on', ja: '軸方向・真横から見る' },
    play: { en: 'Perform the operation', ja: '操作を実行' },
    axisN: { en: '{n}-fold rotation axis', ja: '{n}回回転軸' },
    screwN: { en: '{s} screw axis', ja: '{s} らせん軸' },
    barN: { en: '{n}-fold rotoinversion axis', ja: '{n}回回反軸' },
    mirrorPl: { en: 'mirror plane', ja: '鏡映面' },
    glideAx: { en: 'axial glide plane', ja: '軸映進面' },
    glideN: { en: 'diagonal glide plane', ja: '対角映進面' },
    glideD: { en: 'diamond glide plane', ja: 'ダイヤモンド映進面' },
    glideE: { en: 'double glide plane', ja: '二重映進面' },
    glideG: { en: 'glide plane (other vector)', ja: '映進面（その他のベクトル）' },
    invC: { en: 'inversion centre', ja: '対称心（反転中心）' },

    genPos: { en: 'General position · symmetry operations', ja: '一般位置 · 対称操作' },
    opHint: { en: 'Click an operation to perform it. Hover to see where it sends the first atom.',
              ja: '操作をクリックすると実行します。ホバーすると最初の原子の行き先を表示します。' },
    centring: { en: 'Centring', ja: '複合格子の並進' },
    opIdentity: { en: 'Identity', ja: '恒等操作' },
    opTranslation: { en: 'Translation by {v}', ja: '並進 {v}' },
    opRotation: { en: 'Rotation by {a}° about {l}', ja: '{l} のまわりに {a}° 回転' },
    opScrew: { en: 'Rotation by {a}° about {l}, with translation {v}', ja: '{l} のまわりに {a}° 回転しながら {v} 並進' },
    opInversion: { en: 'Inversion through {l}', ja: '点 {l} で反転' },
    opMirror: { en: 'Reflection in the plane {l}', ja: '面 {l} で鏡映' },
    opGlide: { en: 'Reflection in {l}, then translation {v}', ja: '面 {l} で鏡映したのち {v} 並進' },
    opRotoinv: { en: 'Rotation by {a}° about {l}, then inversion through {p}', ja: '{l} のまわりに {a}° 回転したのち点 {p} で反転' },

    diagram: { en: 'Projection', ja: '投影図' },
    diagNote: { en: 'Projection along {d}. ○ same handedness, ⊙ mirror image (comma); the label gives the height along the viewing direction. Symbols mark axes parallel to it; lines are planes seen edge-on.',
                ja: '{d} 方向への投影。○ は同じ掌性、コンマ付きは鏡像。ラベルは視線方向の高さ。記号は視線に平行な軸、線は真横から見た面を表します。' },
    diagAtoms: { en: 'Projection along {d}; labels give the height along the viewing direction.',
                 ja: '{d} 方向への投影。ラベルは視線方向の高さです。' },

    qTitle: { en: 'Which space group?', ja: 'どの空間群？' },
    qIntro: { en: 'Find the symmetry elements of this pattern: rotate it, try the views along the axes and count the equivalent positions.',
              ja: 'このパターンの対称要素を探しましょう。回して眺め、軸方向から見て、等価位置の数を数えてみてください。' },
    qShow: { en: 'Show symmetry elements (hint)', ja: '対称要素を表示（ヒント）' },
    qRight: { en: 'Correct!', ja: '正解！' },
    qWrong: { en: 'Not quite — try again.', ja: '惜しい — もう一度。' },
    qSolved: { en: 'It is No. {n}, {s}.', ja: 'No. {n}、{s} です。' },
    qNext: { en: 'Next', ja: '次の問題' },
    qReveal: { en: 'Reveal', ja: '答えを見る' },
    qScore: { en: 'Right first time: {a} / {b}', ja: '一発正解: {a} / {b}' },

    footer: { en: 'Symmetry operations: ITA standard settings (monoclinic: unique axis b; origin choice 2; rhombohedral groups on hexagonal axes), taken from the spglib Hall-symbol database and cross-checked against the Wyckoff tables of PyXtal. All symmetry elements, their screw and glide components and the site symmetries are computed in the browser from these operations. Lattice parameters of the general view are arbitrary but obey the crystal system; example structures use rounded literature values.',
              ja: '対称操作は ITA 標準設定（単斜晶系は b 軸主軸、原点選択 2、菱面体格子は六方軸）で、spglib の Hall 記号データベースから取得し、PyXtal のワイコフ位置表と照合しています。対称要素・らせん／映進成分・サイト対称性はすべてこれらの操作からブラウザ内で計算しています。一般表示の格子定数は晶系の制約を満たす任意の値、実在構造の例は文献値を丸めたものです。' },
    credit: { en: 'Inspired by “The 32 Crystal Classes in 3D” by Frank Hoffmann. 3D rendering with three.js.',
              ja: 'Frank Hoffmann 氏の “The 32 Crystal Classes in 3D” に着想を得て作成。3D描画は three.js を使用。' }
  };

  var LANGS = [['en', 'English'], ['ja', '日本語']];
  var lang = 'en';
  function T(key, vars) {
    var e = STR[key], s = e ? (e[lang] || e.en) : key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split('{' + k + '}').join(vars[k]); });
    return s;
  }
  function apply(root) {
    root = root || document;
    var q = root.querySelectorAll('[data-i18n]');
    for (var i = 0; i < q.length; i++) q[i].innerHTML = T(q[i].getAttribute('data-i18n'));
    q = root.querySelectorAll('[data-i18n-title]');
    for (i = 0; i < q.length; i++) q[i].title = T(q[i].getAttribute('data-i18n-title'));
    q = root.querySelectorAll('[data-i18n-ph]');
    for (i = 0; i < q.length; i++) q[i].placeholder = T(q[i].getAttribute('data-i18n-ph'));
    document.documentElement.lang = lang;
    document.title = T('title');
  }
  global.I18N = {
    LANGS: LANGS, T: T, apply: apply,
    get: function () { return lang; },
    set: function (l) { lang = STR.title[l] ? l : 'en'; }
  };
})(window);
