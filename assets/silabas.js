/* Lumbra — motor del contador de sílabas métricas.
   Usa analizar() de rimas.js para encontrar vocales, diptongos y acento.
   Aquí se añade lo que pasa en un verso: cortar en sílabas, unir palabras
   (sinalefa) y aplicar la regla del acento final. */
(function (raiz) {
  'use strict';

  var Rimas = typeof module !== 'undefined' && module.exports ? require('./rimas.js') : raiz.LumbraRimas;

  // Letras de otros idiomas que se leen como su vocal (una por una, para no mover posiciones).
  var EQUIVALE = { 'à':'a','â':'a','ã':'a','ä':'a','è':'e','ê':'e','ë':'e','ì':'i','î':'i','ï':'i','ò':'o','ô':'o','õ':'o','ö':'o','ù':'u','û':'u','ç':'s' };
  var TILDES = { 'á':'a','é':'e','í':'i','ó':'o','ú':'u','ü':'u' };
  function sinTilde(s) { return s.replace(/[áéíóúü]/g, function (c) { return TILDES[c]; }); }

  function conjunto(t) { var o = Object.create(null); t.split(' ').forEach(function (w) { o[w] = true; }); return o; }

  // Palabras que se dicen sin acento propio.
  var ATONAS = conjunto('a al ante con contra de del desde en entre hacia hasta para pa por sin sobre tras y e o u ni que si como cuando donde cual porque pues aunque pero mas sino el la los las lo le les me te se nos os mi mis tu tus su sus un nuestro nuestra vuestro vuestra');
  // Monosílabos sin tilde que sí llevan acento al final.
  var TONICAS = conjunto('va da fue vi di ve no ya yo tu');
  // Siempre átonas aunque estén solas delante de otra palabra.
  var INICIO_ATONO = conjunto('a al e o u y en el un he ha has han hay os es');
  // Terminan en -ao sin venir de -ado: aquí la a y la o van separadas.
  var AO_SEPARADA = conjunto('cacao bacalao caos bilbao callao nao curasao');

  // Palabras inglesas habituales en letras en español, cortadas como se cantan.
  // La primera sílaba es la tónica; "mudas" acaban en consonante al sonar.
  var INGLES = Object.create(null);
  ('love like time life nice vibe vibes game fame fake name same home hype cake babe make made ride style stage ' +
   'dream dreams beat beats team heart please cool mood look good food boom zoom queen street deep sweet week green ' +
   'feat yeah beach jeans blue true night light alone:a-LONE online:ON-line remake:re-MAKE people:peo-ple feeling:feel-ing ' +
   'freestyle:free-style lifestyle:life-style weekend:wee-kend booty:boo-ty hoodie:hoo-die cookie:coo-kie ' +
   'facetime:face-time lovely:love-ly lonely:lone-ly sunshine:sun-shine moonlight:moon-light')
    .split(' ').forEach(function (x) {
      var p = x.split(':'), s = (p[1] || p[0]).split('-'), t = 0;
      s.forEach(function (y, i) { if (y !== y.toLowerCase()) t = i; });
      INGLES[p[0]] = { silabas: s.map(function (y) { return y.toLowerCase(); }), tonica: t };
    });

  var INSEPARABLES = conjunto('pr br tr dr cr gr fr kr pl bl cl gl fl kl tl');
  var DIGRAFOS = conjunto('ch ll rr sh');

  // ---------- Diccionario opcional, solo para poner tildes olvidadas ----------
  var conocidas = null, porBase = null;
  function usarDiccionario(texto) {
    conocidas = Object.create(null); porBase = Object.create(null);
    texto.split(/\r?\n/).forEach(function (w) {
      if (!w) return;
      conocidas[w] = true;
      var b = sinTilde(w);
      if (b !== w && !(b in porBase)) porBase[b] = w;
    });
    // Están en la lista sin tilde, pero en una letra casi siempre es un despiste.
    [['mio', 'mío'], ['mia', 'mía']].forEach(function (x) { delete conocidas[x[0]]; porBase[x[0]] = x[1]; });
  }

  // ---------- Una palabra ----------

  // Grupos de consonantes que no se parten: ch, ll, rr, qu, gu.
  function unidades(p, desde, hasta) {
    var u = [];
    for (var i = desde; i < hasta;) {
      var par = p.slice(i, i + 2);
      var n = i + 1 < hasta && (DIGRAFOS[par] || par === 'qu' || par === 'gu') ? 2 : 1;
      u.push({ ini: i, fin: i + n, txt: p.slice(i, i + n) });
      i += n;
    }
    return u;
  }

  function palabra(original) {
    var w = original.toLowerCase().replace(/[’'‘`]/g, '').replace(/./g, function (c) { return EQUIVALE[c] || c; });
    var visible = original.replace(/[’'‘`]/g, '’');
    if (!w) return null;

    if (INGLES[w]) {
      var en = INGLES[w], pos = 0;
      return { forma: w, silabas: en.silabas.map(function (s, i) {
        var t = original.substr(pos, s.length); pos += s.length;
        return { texto: t, tonica: i === en.tonica, vocales: '', hiato: false };
      }), atona: false, abre: false, cierra: false };
    }

    // Tilde olvidada: "corazon" no existe, "corazón" sí.
    var corregida = false;
    if (conocidas && !conocidas[w] && porBase[w]) {
      w = porBase[w]; corregida = true; visible = w;
      if (original[0] !== original[0].toLowerCase()) visible = w[0].toUpperCase() + w.slice(1);
    }

    // "baby", "party": la y final tras consonante suena i. La conjunción "y", también.
    var base = w === 'y' ? 'i' : w.replace(/([^aeiouáéíóúü])y$/, '$1i');
    var a = Rimas.analizar(base);
    if (!a) return { forma: w, silabas: [], muda: true, texto: visible };

    var ns = a.nucleos, tonico = a.tonico;
    if (/.{2}mente$/.test(base) && ns.length > 2) tonico = ns.length - 2; // rápidamente suena llana

    // Con apóstrofo las letras visibles no coinciden en posición: se recolocan al final.
    var cortes = [0];
    for (var k = 1; k < ns.length; k++) {
      var ini = ns[k - 1][ns[k - 1].length - 1] + 1, fin = ns[k][0];
      var u = unidades(base, ini, fin), m = u.length, c;
      if (m === 0) c = fin;
      else if (m === 1) c = u[0].ini;
      else {
        var pegadas = INSEPARABLES[u[m - 2].txt + u[m - 1].txt];
        c = pegadas ? u[m - 2].ini : u[m - 1].ini;
      }
      cortes.push(c);
    }
    cortes.push(base.length);

    var limpio = visible.replace(/’/g, ''), mapa = [], j = 0;
    for (var i = 0; i < visible.length; i++) if (visible[i] !== '’') mapa[j++] = i;
    mapa[j] = visible.length;

    var silabas = ns.map(function (n, q) {
      var d = q === 0 ? 0 : mapa[cortes[q]], h = q === ns.length - 1 ? visible.length : mapa[cortes[q + 1]];
      var hueco = q > 0 ? base.slice(ns[q - 1][ns[q - 1].length - 1] + 1, n[0]) : 'x';
      return {
        texto: visible.slice(d, h),
        tonica: q === tonico,
        vocales: sinTilde(n.map(function (z) { return base[z] === 'y' ? 'i' : base[z]; }).join('')),
        hiato: hueco === '' || hueco === 'h' // se podría unir con la anterior (sinéresis)
      };
    });

    var sinH = base.replace(/h+$/, '');
    var ult = sinH[sinH.length - 1];
    return {
      forma: w, silabas: silabas, corregida: corregida,
      atona: !!ATONAS[w],
      // ¿Empieza por vocal? "hielo", "hueso" o "huir" empiezan con sonido de consonante.
      abre: /^h?[aeiouáéíóú]/.test(base) && !/^h?[iu][aeoáéóií]/.test(base),
      // ¿Acaba en vocal? "voy", "rey": la y pasa a la palabra siguiente y no quita sílaba.
      cierra: 'aeiouáéíóú'.indexOf(ult) !== -1,
      finalTonico: /[áéíóú]$/.test(sinH) || (ns.length === 1 && !!TONICAS[w]),
      inicioTonico: tonico === 0 && !INICIO_ATONO[w] && !ATONAS[w],
      unirAo: /..ao$/.test(w) && !AO_SEPARADA[w] && silabas.length > 1
    };
  }

  // ---------- Un verso ----------

  var ABERTURA = { a: 3, e: 2, o: 2, i: 1, u: 1 };
  // En una misma sílaba la abertura sube y baja una vez: "a-o-a" no cabe, "o-a-e" sí.
  function cabeEnUnaSilaba(v) {
    var maxIzq = 0;
    for (var i = 0; i < v.length; i++) {
      var x = ABERTURA[v[i]], maxDer = 0;
      for (var j = i + 1; j < v.length; j++) maxDer = Math.max(maxDer, ABERTURA[v[j]]);
      if (maxIzq > x && maxDer > x) return false;
      maxIzq = Math.max(maxIzq, x);
    }
    return true;
  }

  var TROZOS = /[a-zà-öø-ÿ’'‘`]+|\d+|[^a-zà-öø-ÿ’'‘`\d\s]+/gi;

  /* Analiza un verso. cambios: { índice de unión: true/false } con lo que
     el usuario ha unido o separado a mano. */
  function verso(texto, cambios) {
    cambios = cambios || {};
    texto = texto.normalize('NFC');
    var sil = [], uniones = [], avisos = [], palabras = [], pausa = false, previa = null, corregidas = [];

    (texto.match(TROZOS) || []).forEach(function (t) {
      if (/^\d/.test(t)) { avisos.push('Escribe «' + t + '» con letras para contarlo.'); previa = null; return; }
      if (!/[a-zà-öø-ÿ]/i.test(t)) { if (/[.;:?!…¿¡—–/()]/.test(t)) pausa = true; return; }
      var p = palabra(t);
      if (!p) return;
      if (p.muda) { previa = null; return; }
      if (p.corregida) corregidas.push(p.forma);
      p.silabas.forEach(function (s, i) {
        if (sil.length) {
          var un = { posible: false, unida: false, entrePalabras: i === 0 };
          if (i > 0 && s.hiato) { un.posible = true; un.unida = !!p.unirAo && i === p.silabas.length - 1; }
          if (i === 0 && previa && previa.cierra && p.abre) {
            un.posible = true;
            un.unida = !pausa && !(previa.finalTonico && p.inicioTonico);
            if (previa.forma === 'y') un.antes = 'y';
          }
          uniones.push(un);
        }
        sil.push({ texto: s.texto, vocales: s.vocales, tonica: s.tonica && !p.atona, acento: s.tonica, palabra: palabras.length, inicio: i === 0, y: p.forma === 'y' });
      });
      palabras.push(p); previa = p; pausa = false;
    });

    if (!sil.length) return { vacio: true, avisos: avisos };

    // "y" entre dos vocales se va con la de después: lu-na-ya-gua.
    for (var k = 1; k < sil.length - 1; k++) {
      if (sil[k].y && uniones[k - 1].unida && uniones[k].unida) uniones[k - 1].unida = false;
    }
    // Que el grupo de vocales quepa en una sílaba.
    var grupo = sil[0].vocales;
    for (k = 0; k < uniones.length; k++) {
      var sig = sil[k + 1].vocales;
      if (uniones[k].unida && !cabeEnUnaSilaba(grupo + sig)) uniones[k].unida = false;
      grupo = uniones[k].unida ? grupo + sig : sig;
    }
    for (k = 0; k < uniones.length; k++) {
      uniones[k].propuesta = uniones[k].unida;
      if (uniones[k].posible && k in cambios) uniones[k].unida = cambios[k];
    }

    // Sílabas cantadas y posición del último acento.
    var cantadas = 1, tonicaFinal = 0, ultima = palabras.length - 1;
    for (k = 0; k < sil.length; k++) {
      if (k > 0 && !uniones[k - 1].unida) cantadas++;
      if (sil[k].palabra === ultima && sil[k].acento) tonicaFinal = cantadas;
    }
    var tras = cantadas - tonicaFinal;
    var ajuste = tras === 0 ? 1 : tras === 1 ? 0 : -1;
    var uLetra = palabras[ultima].forma;
    return {
      silabas: sil, uniones: uniones, avisos: avisos, corregidas: corregidas,
      cantadas: cantadas, ajuste: ajuste, metricas: cantadas + ajuste,
      final: tras === 0 ? 'aguda' : tras === 1 ? 'llana' : 'esdrújula',
      sinalefas: uniones.filter(function (x) { return x.unida && x.entrePalabras; }).length,
      ultima: uLetra
    };
  }

  // ---------- La letra entera ----------

  function esEtiqueta(l) { return /^\s*[\[(].*[\])]\s*$/.test(l) && (/^\s*\[/.test(l) || /^\s*\(\s*x?\s*\d+\s*x?\s*\)\s*$/i.test(l)); }

  // Medida de referencia: la que más se repite; si empatan, la que deja a los demás más cerca.
  function medida(nums) {
    if (nums.length < 2) return null;
    var mejor = null, pts = -1, dist = 0;
    nums.forEach(function (n) {
      var c = 0, d = 0;
      nums.forEach(function (m) { if (m === n) c++; d += Math.abs(m - n); });
      if (c > pts || (c === pts && d < dist)) { mejor = n; pts = c; dist = d; }
    });
    return pts > 1 ? mejor : null;
  }

  // cambios: { texto del verso: { índice: true/false } }
  function letra(texto, cambios) {
    cambios = cambios || {};
    var estrofas = [], actual = null;
    texto.split(/\r?\n/).forEach(function (l) {
      if (!l.trim()) { actual = null; return; }
      if (!actual) { actual = { etiqueta: null, versos: [] }; estrofas.push(actual); }
      if (esEtiqueta(l)) {
        if (actual.versos.length || actual.etiqueta) { actual = { etiqueta: null, versos: [] }; estrofas.push(actual); }
        actual.etiqueta = l.trim().replace(/^[\[(]\s*|\s*[\])]$/g, '');
        return;
      }
      var v = verso(l.trim(), cambios[l.trim()]);
      v.original = l.trim();
      actual.versos.push(v);
    });
    estrofas.forEach(function (e) {
      e.medida = medida(e.versos.filter(function (v) { return !v.vacio; }).map(function (v) { return v.metricas; }));
    });
    return estrofas;
  }

  var NOMBRES = { 2: 'bisílabo', 3: 'trisílabo', 4: 'tetrasílabo', 5: 'pentasílabo', 6: 'hexasílabo', 7: 'heptasílabo', 8: 'octosílabo', 9: 'eneasílabo', 10: 'decasílabo', 11: 'endecasílabo', 12: 'dodecasílabo', 13: 'tridecasílabo', 14: 'alejandrino' };

  var api = { verso: verso, letra: letra, palabra: palabra, usarDiccionario: usarDiccionario, NOMBRES: NOMBRES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.LumbraSilabas = api;
})(this);
