/**
 * What the label reader really got from the user's iPhone photos of food labels: Tesseract's text and the table
 * rows rebuilt from its word positions, for each pass of src/nutrition/data/labelOcr.ts. Recorded by running
 * that code in the browser on the photos; kept as written, with every OCR mistake, for label.photos.test.ts.
 */

export interface PhotoFixture {
  label: 'burger' | 'pol' | 'third' | 'per100';
  about: string;
  passes: { text: string; rows: string }[];
}

export const PHOTOS: Record<string, PhotoFixture> = {
  '7': {
    "label": "burger",
    "about": "burger drobiowy, cała etykieta z daleka (zdjęcie 7.webp)",
    "passes": [
      {
        "text": "3.11 BURGER DROBIOWY Z KARMELIZGWANĄ CZERWÓN\nARZYWAMI\n\nWybór menu 5 posiłków 2500 kcaj\n\nSKŁADNIKI: burger drobiowy - [mięso mlekne z kurczaka; ceb\nnzęgolowo odłluszczone (mleko). bulka tata (pszenica); Jaja ki\nrzepakowy, Inuszterda sarepska (gorczyca), czosnek: gó, ple,\nburger (pszenica. sezam), ogórek konserwowy, pomidor, karir\ncebula » |oebula czerwona, krem z ootem ba samioznym Z moc\nslargzyny), cukier: olej rzepakowy, koncentrat pomidorowy, sól\n\nsmacznego!\n\nMożo zawiorać: skorupiaki, ryby, orzoszki ziemne sojp, orzechy, seler, r\n\nWartość onorgotyczna porcji 647 /1 kom!\n\n2715,55 k.!\nMusze 19,55 q\nw tym kwasy tłuszczowe nasycone 4629\n\nWęglowodany BA.27 9\n\nw tym cukry 15,95 g\nBiałko 34,11 9 BoD\nSt! 1,65 q\nPRZECHOWYM\nala produkcji: 25.11.2026 MypodAasą\nAy 54 A Grz\należy spożyć do: 26,11 2026 M akodych\n\nRekomendujemy spożyć. na ciepło\n",
        "rows": "3.11 BURGER DROBIOWY Z KARMELIZGWANĄ CZERWÓN\nARZYWAMI\nWybór menu 5 posiłków 2500 kcaj\nsmacznego! SKŁADNIKI: burger drobiowy - [mięso mlekne z kurczaka; ceb\nnzęgolowo odłluszczone (mleko). bulka tata (pszenica); Jaja ki\nrzepakowy, Inuszterda sarepska (gorczyca), czosnek: gó, ple,\nburger (pszenica. sezam), ogórek konserwowy, pomidor, karir\ncebula » |oebula czerwona, krem z ootem ba samioznym Z moc\nslargzyny), cukier: olej rzepakowy, koncentrat pomidorowy, sól\nMożo zawiorać: skorupiaki, ryby, orzoszki ziemne sojp, orzechy, seler, r\nWartość onorgotyczna porcji 647 /1 kom!\n2715,55 k.!\nMusze 19,55 q\nw tym kwasy tłuszczowe nasycone 4629\nWęglowodany BA.27 9\nw tym cukry 15,95 g\nBiałko 34,11 9 BoD\nSt! 1,65 q\nPRZECHOWYM\nala produkcji: 25.11.2026 MypodAasą\n54 Grz\należy spożyć Ay do: 26,11 2026 A M akodych\nRekomendujemy spożyć. na ciepło"
      },
      {
        "text": "—\n\nm +\n\n|\n\n3.11 BURGER DROBIOWY Z KARMELIZOWANĄ CZERWO\n\nARZYWAMI\n\n4\n\nWybór menu 5 posiłków 2500 kcaj\n\nSKŁADNIKI:burger drobiowy - [mięso mlebne z kurczaka; ceb\n\nozęgolowo odtluszczone (mleko). bulka taa (pszenica); jaja ku\n\nrzepakowy; muszterda sarepska (gorozyce), czosnek; sól, plef\n\nburger (pszenica, sezam), ogórek konserwowy; pomidor, karm\n\ncebula » |cebula czerwona, krem z octem ba samioznym Z moc\n\nglalczyny), cukier; olej [EAPERAIW. koncentrat pomidorowy, só\n\nMożo zawierać: skorupiaki, ryby, orzeszki ziomno «op, orzechy, seler, r\n\n647 /1 konl\n\nWartość onorgatyczna poreji\n\n2715,55 ku\n\nMuszez\n\n19,55 a\n\n1629\n\nw tym kwasy tłuszczowe nasycone\n\nWęglowodany\n\nBA.27 9\n\n15,95 y\n\nw łym oukry\n\n34,1 g\n\nBiałko\n\nPoD\n\nb!\n\n165 q\n\n\"=\n\nPRZECHOWYM\n\nWyprodukowa\n\nala produkcji: 25 11.2026\n\nul. Grzybowa\n\należy spożyć do: 26.11.2026\n\nRekomendujemy spożyć. na ciepło\n\nbokdbodychi\n\nprawa\n\n——\n\nm\n\npiks KAZ AAZ M\n",
        "rows": "—\n| m +\n3.11 BURGER DROBIOWY Z KARMELIZOWANĄ CZERWO\nARZYWAMI\n4\nWybór menu 5 posiłków 2500 kcaj\nSKŁADNIKI:burger drobiowy - [mięso mlebne z kurczaka; ceb\nozęgolowo odtluszczone (mleko). bulka taa (pszenica); jaja ku\nrzepakowy; muszterda sarepska (gorozyce), czosnek; sól, plef\nburger (pszenica, sezam), ogórek konserwowy; pomidor, karm\ncebula » |cebula czerwona, krem z octem ba samioznym Z moc\nglalczyny), cukier; olej [EAPERAIW. koncentrat pomidorowy, só\nMożo zawierać: skorupiaki, ryby, orzeszki ziomno «op, orzechy, seler, r\nWartość onorgatyczna poreji 647 /1 konl\n2715,55 ku\nMuszez 19,55 a\nw tym kwasy tłuszczowe nasycone 1629\nWęglowodany BA.27 9\nw łym oukry 15,95 y\nBiałko 34,1 g PoD\nb! 165 q\n\"= PRZECHOWYM\nala produkcji: 25 11.2026 Wyprodukowa\należy spożyć do: 26.11.2026 ul. Grzybowa\nbokdbodychi\nRekomendujemy spożyć. na ciepło\nprawa\n—— piks KAZ AAZ M\nm"
      }
    ]
  },
  '10': {
    "label": "pol",
    "about": "polędwiczka, tabela z zagiętą folią (10.webp)",
    "passes": [
      {
        "text": "DOF menu 9 DOSHKOW £JVU hva!\n\nSKŁADNIKI: sos słodko-pikantny - woda; ce bula czerwona\nbapryka żółta; koncentrat pomidorowy; cukier; sos: rybny (ry\nlemniaczana; olej rzepakowy; czosnek; sos sojowy jasny fP\nzowy; imbir mielony; chili, płatki]; ryż parabośczny, pieczon\n\nleprzowa z sosem sojowym - |wieprzowi1a. poędyjcz, s5s\n\nsoja); imbir. świeży; olej rzepakowy: czosnek. zr\n\ndoże zawierać: skorupiaki, jaja, orz e zić z 07 EE\n\nlenek siarki, mięczaki\n\n633 33 kca!\n2 638,60 k.!\n12,24 g\n3.29 g\n\n86 64 g\n\n8.63 g\ns: BoD\n\n370\n\n26\nciepło\n",
        "rows": "DOF menu 9 DOSHKOW £JVU hva!\nSKŁADNIKI: woda; ce bula czerwona\nsos słodko-pikantny -\nbapryka żółta; koncentrat pomidorowy; cukier; sos: rybny (ry\nlemniaczana; olej rzepakowy; czosnek; sos sojowy jasny fP\nzowy; imbir mielony; chili, płatki]; ryż parabośczny, pieczon\nleprzowa z sosem sojowym - |wieprzowi1a. poędyjcz, s5s\nsoja); imbir. świeży; olej rzepakowy: czosnek. zr\ndoże zawierać: skorupiaki, jaja, orz e zić z 07 EE\nlenek siarki, mięczaki\n633 33 kca!\n2 638,60 k.!\n12,24 g\n3.29 g\n86 64 g\n8.63 g\ns: BoD\n370\n26\nciepło"
      },
      {
        "text": "U\n\nDOF menu 9 DOSIKÓW £JVU hva!\n\nSKŁADNIKI: sos słodko-pikantny - [woda; cebula czerwona\n\napryka żółta; koncentrat pomidorowy; cukier; sos: rybny (ry\n\niemniaczana; olej rzepakowy; czosnek; sos sojowy jasny fp\n\n1\"\n\nżowy; imbir miebny: chili, płatki]; ryż. parabośczny. pieczon\n\nLZ\n\nleprzowa z sosem sojowym - [wieprzowi 1a. pole:\n\nsoja): imbir. świeży; olej rzepakowy, czosnek\n\noże zawierać: skorupi\n\na, orze\n\n4 Z\n\n=\n\nEź\n\ne\n\nlenek siarki\n\npe\n\n633-33 kcał\n\nariość el!\n\n2 638,60 k.\n\n1\n\n12,21 g\n\nłuszcz\n\ntym (!\n\none\n\n3.29 g\n\n86.64 g\n\n8.63 g\n\n42,25\n\nPoD\n\ni\n\n370\n\nPRZECHOWYW\n\n=\n\nWyprodukowa!\n\nul. Grzybowa 1\n\n26\n\nbokQbodychie\n\na ciepło\n\nNoa\n\nź\n",
        "rows": "U DOF menu 9 DOSIKÓW £JVU hva!\nSKŁADNIKI: sos słodko-pikantny - [woda; cebula czerwona\napryka żółta; koncentrat pomidorowy; cukier; sos: rybny (ry\niemniaczana; olej rzepakowy; czosnek; sos sojowy jasny fp\nżowy; imbir miebny: chili, płatki]; ryż. parabośczny. pieczon 1\"\nleprzowa z sosem sojowym - [wieprzowi 1a. pole: LZ\nsoja): imbir. świeży; olej rzepakowy, czosnek\noże zawierać: skorupi a, orze 4 Z Eź\n= e\npe\nlenek siarki\nariość el! 633-33 kcał\n2 638,60 k.\nłuszcz 1 12,21 g\ntym (! one 3.29 g\n86.64 g\n8.63 g PoD\n42,25\ni 370\nPRZECHOWYW\n=\nWyprodukowa!\nul. Grzybowa 1\n26\nbokQbodychie\na ciepło\nNoa\nź"
      }
    ]
  },
  '11': {
    "label": "burger",
    "about": "burger drobiowy, sama tabela z bliska (11.webp)",
    "passes": [
      {
        "text": "rzepakowy; musztarda sarepska (gorczyca); czosnek; |\nburger (pszenica, sezam), ogórek konserwowy; pomidk\ncebulą - |cebul czerwona, krem z octem ba samiozny!\nślarczyny); cukier: olej rzepakowy; koncentrat pomidort\n\nMoże zawierać; skorupiaki, ryby, orzeszki ziemne. soję, orzechy\n\nWartość energetyczna porcji 647 /1 ke!\n\n| 2 715,55 ki\n|Młuszez 19,55 g\nw tym kwasy tłuszczowe nasycone 4629\nWęglowodany 84.27 g\nw tym cukry 15,95 g\nBiałko 34,11 9\n3 m\nPR\nData produkcji: 25 11.2026 W\należy spożyć do: 26.11.2026 A!\n\nRekomendujemy spożyć. na ciepło\n",
        "rows": "rzepakowy; musztarda sarepska (gorczyca); czosnek; |\nburger (pszenica, sezam), ogórek konserwowy; pomidk\ncebulą |cebul czerwona, krem z octem ba samiozny!\n-\nślarczyny); cukier: olej rzepakowy; koncentrat pomidort\nMoże zawierać; skorupiaki, ryby, orzeszki ziemne. soję, orzechy\nWartość energetyczna porcji 647 /1 ke!\n2 715,55 ki\n|\n|Młuszez 19,55 g\nw tym kwasy tłuszczowe nasycone 4629\nWęglowodany 84.27 g\nw tym cukry 15,95 g\n34,11 9\nBiałko\n3 m\nPR\nData produkcji: 25 11.2026 W\należy spożyć do: 26.11.2026 A!\nRekomendujemy spożyć. na ciepło"
      },
      {
        "text": "rzepakowy; musztarda sarepska (gorczyca); czosnek; :\n\nburger (pszenica, sezam), ogórek konserwowy; pomid\n\ncebula - [cebula czerwona, krem z octem ba samiozny!\n\nsiarczyny); cukier: olej rzepakowy. koncentrat pomidor\n\nMoże zawierać: skorupiaki, ryby, orzeszki ziemne. soję, orzechy\n\n647 /1 kra!\n\nWartość energetyczna porcji\n\n2 715,55 kó\n\n(łuszez\n\n19,55 q\n\nw tym kwasy tłuszczowe nasycone\n\n4629\n\nWęglowodany\n\nBA.27 g\n\nw tym cukry\n\n15,95 g\n\n©)\n\nBiałko\n\n34.11 g\n\nSól\n\n* 65 g\n\nPR\n\nDala produkcji: 25 11.2026\n\nu\n\należy spożyć do: 26.11.2026\n\nbo\n\nRekomendujemy spożyć. na ciepło\n\n——\n\np\n\nBoze\n\n„aa Kia EEEE\n\npoz\n\nzawo\n",
        "rows": "rzepakowy; musztarda sarepska (gorczyca); czosnek; :\nburger (pszenica, sezam), ogórek konserwowy; pomid\ncebula [cebula czerwona, krem z octem ba samiozny!\n-\nsiarczyny); cukier: olej rzepakowy. koncentrat pomidor\nMoże zawierać: skorupiaki, ryby, orzeszki ziemne. soję, orzechy\nWartość energetyczna porcji 647 /1 kra!\n2 715,55 kó\n(łuszez 19,55 q\nw tym kwasy tłuszczowe nasycone 4629\nWęglowodany BA.27 g\nw tym cukry 15,95 g\n©) Białko 34.11 g\n* 65 g\nSól\nPR\nDala produkcji: 25 11.2026\nu\należy spożyć do: 26.11.2026 bo\nRekomendujemy spożyć. na ciepło\n—— p\nBoze „aa Kia EEEE\nzawo\npoz"
      }
    ]
  },
  '13': {
    "label": "burger",
    "about": "burger drobiowy, tabela ucięta z lewej i przekrzywiona (13.webp)",
    "passes": [
      {
        "text": "0 Mn eg 11); OGONEK KONsSerWo'\ncebulą . |cebuk czerwona; krem z\n\nŚlarczyny); cukier: olej rze\n\nw; pomi\nOctem ba samiczn\npakowy: koncenirat pomide\n\nMoże zawierać: skorupiaki. ryby, orzeszki ziemne soję, orzecł\n\nWartość energetyczna porcji 647.1 ken\nz 2 715,55 k.i\n\n19,55 g\nW tym kwasy tłuszczowe nasycone 452 g\n84.27 g\n15,95 g\n3411 g\n\n*65 q\nISC... | PR\nW\nspożyć do: 26.11.2026 s\n\n\"ndujemy spożyć. na ciepło\n",
        "rows": "0 Mn eg 11); OGONEK KONsSerWo' w; pomi\ncebulą . |cebuk czerwona; krem z Octem ba samiczn\nŚlarczyny); cukier: olej rze pakowy: koncenirat pomide\nMoże zawierać: skorupiaki. ryby, orzeszki ziemne soję, orzecł\nWartość energetyczna porcji 647.1 ken\nz 2 715,55 k.i\n19,55 g\nW tym kwasy tłuszczowe nasycone 452 g\n84.27 g\n15,95 g\n3411 g\n*65 q\nISC... |\nPR\nW\nspożyć do: 26.11.2026 s\n\"ndujemy spożyć. na ciepło"
      },
      {
        "text": "Umrze? sm AUT, QOQGOTEK KONnNS\n\nseo\n\nCebulą\n\n[cebuk\n\nczerwona; krem\n\nvy; pomi\n\n2? octem\n\n=\n\nba samiczn\n\nSlarc yny); cukier: olej rz\n\nepakowy; koncentrat pomide\n\nMoże\n\nzawierać; skorupiaki. ryby, orzeszki ziemne. soję, orzecł\n\nWartość energetyczna porcji\n\n647 /1 ken!\n\n2 715,55 ki\n\ncz\n\n19,55 g\n\nkwasy tłuszczowe nasycone\n\n4524\n\nwodany\n\n84.27 g\n\ncukry\n\n15,95 g\n\n34,11 9\n\n*65 g\n\nPR\n\nodukcji: 25.11.2026\n\nul\n\npożyć do: 26.11.2026\n\nndujemy spożyć. na ciepło\n\nery\n\npri\n\n=\n",
        "rows": "Umrze? sm AUT, QOQGOTEK KONnNS seo vy; pomi\nCebulą [cebuk czerwona; krem 2? octem ba samiczn\n=\nSlarc yny); cukier: olej rz epakowy; koncentrat pomide\nMoże zawierać; skorupiaki. ryby, orzeszki ziemne. soję, orzecł\nWartość energetyczna porcji 647 /1 ken!\n2 715,55 ki\ncz 19,55 g\nkwasy tłuszczowe nasycone 4524\nwodany 84.27 g\ncukry 15,95 g\n34,11 9\n*65 g\nPR\nodukcji: 25.11.2026\nul\npożyć do: 26.11.2026\nndujemy spożyć. na ciepło\nery\npri\n="
      }
    ]
  },
  '14': {
    "label": "pol",
    "about": "polędwiczka, cień i odblask, nazwy wierszy nieczytelne (14.webp)",
    "passes": [
      {
        "text": "apryka żołta, koncentrat pomidorowy, cukier, 808 ryony\n'emniaczana, olej rzepakowy; czosnek, sos sojowy Jasn'\nyżowy, imbir mielony; chili, platki]; ryż parabolczny, piec:\nMeprzowa z sosem sojowym - |wieprzowina, polędwica; :\nsoja); imbir, świeży; Olej rzepakowy, czosnek; pieprz czar\n\noże zawierać: sko aja orze: zd 207! 5 zl ae\nlenek siarki, mięc\nartość en \" 633 AA 0)\nś  265860kJ\n\nTt i 12,21 g\n3,29 g\n\n86 64 g\n\n8,63 g\n:s: po\n\nobo\n\nPRZECHOW\nWyprodukc\nul. Grzybov\nbokQbody\nepło\n",
        "rows": "apryka żołta, koncentrat pomidorowy, cukier, 808 ryony\n'emniaczana, olej rzepakowy; czosnek, sos sojowy Jasn'\nyżowy, imbir mielony; chili, platki]; ryż parabolczny, piec:\nMeprzowa z sosem sojowym - |wieprzowina, polędwica; :\nsoja); imbir, świeży; Olej rzepakowy, czosnek; pieprz czar\noże zawierać: sko aja orze: zd 207! 5 zl ae\nlenek siarki, mięc\n\" 633 AA 0)\nartość en\nś 265860kJ\nTt i 12,21 g\n3,29 g\n86 64 g\n8,63 g po\n:s:\nobo\nPRZECHOW\nWyprodukc\nul. Grzybov\nbokQbody\nepło"
      },
      {
        "text": "'spryka żolta, koncentrat pomidorowy, cukier, 806 rybny\n\n'emniaczana, olej rzepakowy; czosnek, sos sojowy Jasn\n\nyżowy, imbir miebny; chili, płatki], ryż parabolczny, piec:\n\nMeprzowa z sosem sojowym - |wieprzowina, polędwica, :\n\nsoja): imbir, świeży; ok gpw czosnek; pieprz czar\n\noże zawierać: s\n\nrze: złi zion\n\nse\n\nlenek siarki\n\nartość\n\nH33 AGikn\n\n2 638,60 kJ\n\n12,219\n\n3,29 g\n\n86 64 g\n\n8,63 g\n\n42,25 g\n\nBo\n\n3,70\n\nPRZECHOW\n\nWyprodukc\n\nul. Grzybov\n\nbokQbody\n\npło\n",
        "rows": "'spryka żolta, koncentrat pomidorowy, cukier, 806 rybny\n'emniaczana, olej rzepakowy; czosnek, sos sojowy Jasn\nyżowy, imbir miebny; chili, płatki], ryż parabolczny, piec:\nMeprzowa z sosem sojowym - |wieprzowina, polędwica, :\nsoja): imbir, świeży; ok gpw czosnek; pieprz czar\noże zawierać: s rze: złi zion se\nlenek siarki\nartość H33 AGikn\n2 638,60 kJ\n12,219\n3,29 g\n86 64 g\n8,63 g Bo\n42,25 g\n3,70\nPRZECHOW\nWyprodukc\nul. Grzybov\nbokQbody\npło"
      }
    ]
  },
  '15': {
    "label": "third",
    "about": "trzecie danie, mocno rozmazane zdjęcie (15.webp)",
    "passes": [
      {
        "text": "Może zawierać zboża zawierające gluten, skoruprat\ngorczycę, sezam, dwutlenek siarki, mięczaki\n\n633 26 kcał\n\n653,04 KJ\n7! 23.62 9\ny Awasy tłuszczowe nasycone 4,14 q\n\nWim ość energetyczna porcji\n\nakcji: 29.11.2026\nożyć do: 30.11.2026\n",
        "rows": "Może zawierać zboża zawierające gluten, skoruprat\ngorczycę, sezam, dwutlenek siarki, mięczaki\nWim ość energetyczna porcji 633 26 kcał\n653,04 KJ\n23.62 9\n7!\ny Awasy tłuszczowe nasycone 4,14 q\nakcji: 29.11.2026\nożyć\ndo: 30.11.2026"
      },
      {
        "text": "Może zawierać zboża zawierające gluten, skoruprał\n\ngorczycę, sezam, dwi tlenek siarki, mięczaki\n\n633.26 kcal\n\nWartość energetyczna porcji\n\nŻ6 53,04 kJ\n\nLIS/\n\n23,62 g\n\nkwasy tłuszczowe nasycone\n\n4 14 0\n\nry\n\n43.42 g\n\n197 g\n\n: 29.11.2026\n\ndo: 30.11.2026\n\nAska na ciepło\n",
        "rows": "Może zawierać zboża zawierające gluten, skoruprał\ngorczycę, sezam, dwi tlenek siarki, mięczaki\nWartość energetyczna porcji 633.26 kcal\nŻ6 53,04 kJ\n23,62 g\nLIS/\nkwasy tłuszczowe nasycone 4 14 0\nry\n43.42 g\n197 g\n: 29.11.2026\ndo: 30.11.2026\nAska na ciepło"
      }
    ]
  },
  '17': {
    "label": "third",
    "about": "trzecie danie, tabela z bliska (17.webp)",
    "passes": [
      {
        "text": "Może zawierać: zboża zawierające gluten, skorupiaki\ngorczycę, sezam, dwutlenek siarki, mięczaki\n\nWartość energetyczna porcji 633,26 kcal\n2 653,04 kJ\n\n23,62 g\n\nW tym kwasy tłuszczowe nasycone 4,14 g\n62,77 q\n\n2,65 g\n43,42 g\n197 g\n",
        "rows": "Może zawierać: zboża zawierające gluten, skorupiaki\ngorczycę, sezam, dwutlenek siarki, mięczaki\nWartość energetyczna porcji 633,26 kcal\n2 653,04 kJ\n23,62 g\nW tym kwasy tłuszczowe nasycone 4,14 g\n62,77 q\n2,65 g\n43,42 g\n197 g"
      },
      {
        "text": "Może zawierać: zboża zawierające gluten, skorupiaki\n\ngorczycę, sezam, dwutlenek siarki, mięczaki\n\n633,26 kcal\n\nAlartość energetyczna porcji\n\n2 653,04 k.J\n\nTłuszcz\n\n23,62 g\n\nym kwasy tłuszczowe nasycorio\n\n4,14 9\n\nóli\n\nowodany\n\n62,77 g\n\n4a\n\nkry\n\n9\n\n43,42 g\n\n197 g\n\ncji: 29.11.2026\n\nć do: 30.11.2026\n\nyć na cieplo\n\nhe\n",
        "rows": "Może zawierać: zboża zawierające gluten, skorupiaki\ngorczycę, sezam, dwutlenek siarki, mięczaki\n633,26 kcal\nAlartość energetyczna porcji\n2 653,04 k.J\nTłuszcz 23,62 g\nym kwasy tłuszczowe nasycorio 4,14 9\nóli owodany 62,77 g\n4a\nkry 9\n43,42 g\n197 g\ncji: 29.11.2026\nć do: 30.11.2026\nyć na cieplo\nhe"
      }
    ]
  },
  '19': {
    "label": "third",
    "about": "trzecie danie, odblask; pierwszy przebieg myli 23,62 z 43,62 (19.webp)",
    "passes": [
      {
        "text": "Może zawierać: zboża zawierające gluten, skorupiaki, Jaja, ry\ngorczycę, sezam. dwutlenek siarki, mięczaki\n\n633,26 kcal\n2 623.04 kJ\n43,62 g\n4,14 g\n62,77 ą\n2,65 g\n43,42 g\n\n197 g\n\n",
        "rows": "Może zawierać: zboża zawierające gluten, skorupiaki, Jaja, ry\ngorczycę, sezam. dwutlenek siarki, mięczaki\n633,26 kcal\n2 623.04 kJ\n43,62 g\n4,14 g\n62,77 ą\n2,65 g\n43,42 g\n197 g"
      },
      {
        "text": "Może zawierać: zboża zawierające gluten, skorupiaki, Jaja, ry\n\ngorczycę, sezam. dwutlenek siarki, mięczaki\n\n633 26 kcal\n\nartość energetyczna porcji\n\n2 653,04 kJ\n\n23,62 g\n\nczowe nasycone\n\n4,14 g\n\n62,77 g\n\n2,65 g\n\n4\n\n43,42 g\n\n197g\n\ndy\n\nPRZE\n\n2026\n\n026\n\nul. G\n\nboki\n\nciepło\n",
        "rows": "Może zawierać: zboża zawierające gluten, skorupiaki, Jaja, ry\ngorczycę, sezam. dwutlenek siarki, mięczaki\nartość energetyczna porcji 633 26 kcal\n2 653,04 kJ\n23,62 g\nczowe nasycone 4,14 g\n62,77 g\n2,65 g\n43,42 g\n4\n197g\nPRZE\ndy\n2026\n026 ul. G\nboki\nciepło"
      }
    ]
  },
  '20': {
    "label": "per100",
    "about": "produkt w 100 g, „928 kJ/ 221 kcal” w dwóch wierszach, linie między wierszami tabeli (20.webp)",
    "passes": [
      {
        "text": "o PTA Dla : GUI jAw vs stu r wa VIE, ą\nEO ja mąka pszenna, sól), stabilizator gume\np potasu), SEI cheddar 9 % (mleko, sól, kultury ba A\nmowana 7% (papryka Czerwona, ocet trzcinowy, Cukier, sól,\nmarynowana 5 % (Cebula Czerwona, cukier, ocet spirytusowy,\nę, nasiona sezamu,\n\n...£.\n\nWartość odżywcza w 100g\n\n928 kJ/\n221 kcal\n\nym\n\nEBULA\nERWONA\nYNOWANJ\n",
        "rows": "o PTA Dla GUI jAw vs stu r wa VIE, ą\nEO ja : mąka pszenna, sól), stabilizator gume\np potasu), SEI cheddar 9 % (mleko, sól, kultury ba A\nmowana 7% (papryka Czerwona, ocet trzcinowy, Cukier, sól,\nmarynowana 5 % (Cebula Czerwona, cukier, ocet spirytusowy,\nę, nasiona sezamu,\n...£.\nWartość odżywcza w 100g\nym\n928 kJ/\n221 kcal\nEBULA\nERWONA\nYNOWANJ"
      },
      {
        "text": "c di\n\nna VJuU Wm I VW WIE, P\n\nVW, ce\n\nt winny ak psk\n\nmąka\n\na pszenna, sól), ), stabilizator: qu\n\na\n\ndj, 505 50 owy GsJa;\n\nser ddr 9% (mleko , sól, kultur ba\n\nnia sposi)\n\nnowana 7 Ą\n\n(papr ka czerwona, ocet trzcinowy, cui sól\n\n3 marynowana 9 5% (cebula c\n\nczerwona, cukier, Ocef spirytusowy,\n\nęh pasona sezamu\n\nz,\n\nwart\n\nw 100g\n\nWart\n\n928 KJ/\n\nPc\n\nen\n\n221 kcal\n\n/,5g\n\n5?\n\n3,0g\n\ntk alb\n\n27 g\n\nwtym\n\n6,6\n\nBłonni\n\n159\n\n109\n\nEBULA\n\n149\n\nERWONA\n\nPATA\n\nSPOSÓB\n\n1.\n\ni\n",
        "rows": "c di winny psk na VJuU Wm I VW WIE, P\nVW, ce t 50 owy ak GsJa; mąka a pszenna, sól), ), stabilizator: a qu\ndj, sposi) 505 ddr 9% (mleko sól, kultur ba\nnia ser ,\nnowana 7 Ą (papr ka czerwona, ocet trzcinowy, cui sól\nmarynowana 5% (cebula c czerwona, cukier, Ocef spirytusowy,\n3 9\npasona sezamu\nęh wart z,\nw 100g\nWart 928 KJ/\nPc en 221 kcal\n/,5g\n5?\ntk alb 3,0g\n27 g\nwtym 6,6\nBłonni 159\n109\n149\nEBULA\nERWONA\nPATA\nSPOSÓB\n1. i"
      }
    ]
  },
};
