// Grunddaten für GeoLern
// Module: B.Sc. Geowissenschaften, Ruhr-Universität Bochum, Modulplan PO 2026 (Version August 2026)
const DEFAULT_MODULES=[
 {id:'m01',name:'Mathematik',cp:10,sem:'1–2'},
 {id:'m02',name:'Physik',cp:10,sem:'1–2'},
 {id:'m03',name:'Chemie',cp:10,sem:'1–2'},
 {id:'m04',name:'Grundlagen Geowissenschaften',cp:6,sem:'1',info:'Exogene Geologie, Endogene Geologie'},
 {id:'m05',name:'Grundlagen Mineral- und Gesteinskunde',cp:4,sem:'1–2',info:'Gesteinskunde I + II'},
 {id:'m06',name:'Geländemodul I',cp:8,sem:'1–2',info:'Sicherheitseinweisung, Einführungstage Gelände, Geologische Karten und Profile'},
 {id:'m07',name:'Grundlagen Historische Geologie',cp:5,sem:'2',info:'Paläontologie, Erdgeschichte'},
 {id:'m08',name:'Grundlagen der Kristallographie',cp:5,sem:'2'},
 {id:'m09',name:'Angewandte Geophysik',cp:5,sem:'3'},
 {id:'m10',name:'Quartärgeologie',cp:5,sem:'3',info:'Quartärgeologie, Geogene Risiken'},
 {id:'m11',name:'Erdoberflächenprozesse I',cp:5,sem:'3',info:'Sedimentologie, Gesteinspraktikum'},
 {id:'m12',name:'Strukturgeologie und Tektonik',cp:6,sem:'3'},
 {id:'m13',name:'Grundlagen der Mineralogie',cp:5,sem:'3',info:'Polarisationsmikroskopie, Mineralogie'},
 {id:'m14',name:'Geländemodul II',cp:12,sem:'3–4',info:'GIS, Kartierkurs, Geländetage'},
 {id:'m15',name:'Hydrogeologie',cp:5,sem:'4'},
 {id:'m16',name:'Professional Skills',cp:5,sem:'4'},
 {id:'m17',name:'Geochemie',cp:5,sem:'4'},
 {id:'m18',name:'Regionale Geologie',cp:5,sem:'4',info:'Regionale Geologie und Rohstoffe, Geohazards'},
 {id:'m19',name:'Petrologie',cp:5,sem:'4'},
 {id:'m20',name:'Laborpraktikum Physik oder Chemie',cp:4,sem:'–'},
 {id:'m21',name:'Wahlpflichtbereich',cp:40,sem:'5–6'}
];

// Geologische Zeitskala (Alter in Mio. Jahren, ICS-Chronostratigraphie)
const EONS=[
 {name:'Hadaikum',en:'Hadean',from:4567,to:4031,color:'#ae027e',ev:'Entstehung der Erde und des Mondes, Magmaozean, älteste Zirkone'},
 {name:'Archaikum',en:'Archean',from:4031,to:2500,color:'#f0047f',ev:'Erste Kontinentkruste, erste Lebensspuren (Stromatolithen)'},
 {name:'Proterozoikum',en:'Proterozoic',from:2500,to:538.8,color:'#f73563',ev:'Große Sauerstoffkrise, Bändereisenerze, Schneeball-Erde, Ediacara-Fauna'},
 {name:'Phanerozoikum',en:'Phanerozoic',from:538.8,to:0,color:'#9ad9dd',ev:'Zeitalter des sichtbaren Lebens'}
];
const PERIODS=[
 {era:'Paläozoikum',name:'Kambrium',en:'Cambrian',from:538.8,to:485.4,color:'#7fa056',ev:'Kambrische Explosion, Trilobiten, erste Hartschalen'},
 {era:'Paläozoikum',name:'Ordovizium',en:'Ordovician',from:485.4,to:443.8,color:'#009270',ev:'Große Diversifizierung, erste Landpflanzen; Massenaussterben am Ende'},
 {era:'Paläozoikum',name:'Silur',en:'Silurian',from:443.8,to:419.2,color:'#b3e1b6',ev:'Gefäßpflanzen, Kieferfische, Korallenriffe'},
 {era:'Paläozoikum',name:'Devon',en:'Devonian',from:419.2,to:358.9,color:'#cb8c37',ev:'„Zeitalter der Fische“, erste Wälder und Tetrapoden'},
 {era:'Paläozoikum',name:'Karbon',en:'Carboniferous',from:358.9,to:298.9,color:'#67a599',ev:'Steinkohlewälder (z. B. Ruhrgebiet), Variskische Gebirgsbildung'},
 {era:'Paläozoikum',name:'Perm',en:'Permian',from:298.9,to:251.902,color:'#f04028',ev:'Superkontinent Pangäa, Zechstein-Salze; größtes Massenaussterben am Ende'},
 {era:'Mesozoikum',name:'Trias',en:'Triassic',from:251.902,to:201.4,color:'#812b92',ev:'Buntsandstein, Muschelkalk, Keuper; erste Dinosaurier und Säugetiere'},
 {era:'Mesozoikum',name:'Jura',en:'Jurassic',from:201.4,to:143.1,color:'#34b2c9',ev:'Zerfall Pangäas, Archaeopteryx, Solnhofener Plattenkalk'},
 {era:'Mesozoikum',name:'Kreide',en:'Cretaceous',from:143.1,to:66.0,color:'#7fc64e',ev:'Blütenpflanzen, Schreibkreide; Massenaussterben (Chicxulub-Impakt)'},
 {era:'Känozoikum',name:'Paläogen',en:'Paleogene',from:66.0,to:23.03,color:'#fd9a52',ev:'Aufstieg der Säugetiere, Beginn der Alpenbildung'},
 {era:'Känozoikum',name:'Neogen',en:'Neogene',from:23.03,to:2.58,color:'#ffe619',ev:'Alpen- und Himalaya-Hebung, Vulkanismus Eifel/Vogelsberg, erste Homininen'},
 {era:'Känozoikum',name:'Quartär',en:'Quaternary',from:2.58,to:0,color:'#f9f97f',ev:'Eiszeiten (Pleistozän), Holozän, Homo sapiens'}
];

// Minerale: Name, engl., Formel, Mohs (min,max), Strich, Glanz, Kristallsystem, Hinweis
const MINERALS=[
 ['Talk','Talc','Mg₃Si₄O₁₀(OH)₂',1,1,'weiß','Fett-/Perlmuttglanz','monoklin','Mohs-Härte 1, fühlt sich seifig an'],
 ['Gips','Gypsum','CaSO₄·2H₂O',2,2,'weiß','Glas-/Seidenglanz','monoklin','Mohs-Härte 2, mit Fingernagel ritzbar'],
 ['Calcit','Calcite','CaCO₃',3,3,'weiß','Glasglanz','trigonal','Mohs-Härte 3, braust mit verdünnter HCl, Doppelbrechung'],
 ['Fluorit','Fluorite','CaF₂',4,4,'weiß','Glasglanz','kubisch','Mohs-Härte 4, oktaedrische Spaltbarkeit'],
 ['Apatit','Apatite','Ca₅(PO₄)₃(F,Cl,OH)',5,5,'weiß','Glasglanz','hexagonal','Mohs-Härte 5, Phosphatmineral'],
 ['Orthoklas','Orthoclase','KAlSi₃O₈',6,6,'weiß','Glasglanz','monoklin','Mohs-Härte 6, Kalifeldspat'],
 ['Quarz','Quartz','SiO₂',7,7,'weiß','Glasglanz (Fettglanz auf Bruch)','trigonal','Mohs-Härte 7, keine Spaltbarkeit, muscheliger Bruch'],
 ['Topas','Topaz','Al₂SiO₄(F,OH)₂',8,8,'weiß','Glasglanz','orthorhombisch','Mohs-Härte 8'],
 ['Korund','Corundum','Al₂O₃',9,9,'weiß','Glas-/Diamantglanz','trigonal','Mohs-Härte 9; Rubin und Saphir'],
 ['Diamant','Diamond','C',10,10,'weiß','Diamantglanz','kubisch','Mohs-Härte 10'],
 ['Plagioklas','Plagioclase','NaAlSi₃O₈ – CaAl₂Si₂O₈',6,6.5,'weiß','Glasglanz','triklin','Mischkristallreihe Albit–Anorthit, Zwillingsstreifung'],
 ['Muskovit','Muscovite','KAl₂(AlSi₃O₁₀)(OH)₂',2,2.5,'weiß','Perlmuttglanz','monoklin','Heller Glimmer, in dünne Blättchen spaltbar'],
 ['Biotit','Biotite','K(Mg,Fe)₃(AlSi₃O₁₀)(OH,F)₂',2.5,3,'weiß bis grau','Perlmutt-/Glasglanz','monoklin','Dunkler Glimmer'],
 ['Olivin','Olivine','(Mg,Fe)₂SiO₄',6.5,7,'weiß','Glasglanz','orthorhombisch','Olivgrün, typisch für Basalt und Peridotit'],
 ['Augit','Augite','(Ca,Na)(Mg,Fe,Al)(Si,Al)₂O₆',5.5,6,'grünlich grau','Glasglanz','monoklin','Pyroxen, Spaltwinkel ca. 90°'],
 ['Hornblende','Hornblende','Ca₂(Mg,Fe,Al)₅(Al,Si)₈O₂₂(OH)₂',5,6,'graugrün','Glasglanz','monoklin','Amphibol, Spaltwinkel ca. 120°'],
 ['Granat (Almandin)','Garnet (Almandine)','Fe₃Al₂(SiO₄)₃',6.5,7.5,'weiß','Glasglanz','kubisch','Typisch für Metamorphite'],
 ['Dolomit','Dolomite','CaMg(CO₃)₂',3.5,4,'weiß','Glasglanz','trigonal','Braust mit HCl nur als Pulver'],
 ['Anhydrit','Anhydrite','CaSO₄',3,3.5,'weiß','Glasglanz','orthorhombisch','Evaporit, wasserfreies Calciumsulfat'],
 ['Halit','Halite','NaCl',2,2,'weiß','Glasglanz','kubisch','Steinsalz, salziger Geschmack, würfelige Spaltbarkeit'],
 ['Pyrit','Pyrite','FeS₂',6,6.5,'grünlich schwarz','Metallglanz','kubisch','„Katzengold“, messinggelb'],
 ['Magnetit','Magnetite','Fe₃O₄',5.5,6.5,'schwarz','Metallglanz','kubisch','Stark magnetisch'],
 ['Hämatit','Hematite','Fe₂O₃',5,6,'rotbraun (kirschrot)','Metallglanz bis matt','trigonal','Wichtiges Eisenerz'],
 ['Goethit','Goethite','FeO(OH)',5,5.5,'gelbbraun','Seiden- bis Metallglanz','orthorhombisch','Hauptbestandteil von Limonit („Brauneisen“)'],
 ['Galenit','Galena','PbS',2.5,2.5,'grauschwarz','Metallglanz','kubisch','Bleiglanz, sehr schwer, würfelige Spaltbarkeit'],
 ['Sphalerit','Sphalerite','ZnS',3.5,4,'hellbraun bis gelblich','Diamant-/Harzglanz','kubisch','Zinkblende, wichtigstes Zinkerz'],
 ['Chalkopyrit','Chalcopyrite','CuFeS₂',3.5,4,'grünlich schwarz','Metallglanz','tetragonal','Kupferkies, weicher und gelber als Pyrit'],
 ['Graphit','Graphite','C',1,2,'schwarz','Metallglanz','hexagonal','Färbt ab, fühlt sich fettig an'],
 ['Kaolinit','Kaolinite','Al₂Si₂O₅(OH)₄',2,2.5,'weiß','erdig, matt','triklin','Tonmineral, Verwitterungsprodukt von Feldspat'],
 ['Chlorit','Chlorite','(Mg,Fe)₅Al(AlSi₃O₁₀)(OH)₈',2,2.5,'grünlich weiß','Perlmuttglanz','monoklin','Grünschiefer-Mineral'],
 ['Serpentin','Serpentine','Mg₃Si₂O₅(OH)₄',2.5,3.5,'weiß','Fett-/Seidenglanz','monoklin','Umwandlungsprodukt von Olivin'],
 ['Malachit','Malachite','Cu₂CO₃(OH)₂',3.5,4,'hellgrün','Glas-/Seidenglanz','monoklin','Grünes Kupfermineral, braust mit HCl']
];

// Gesteine: Name, engl., Gruppe, Untergruppe, Beschreibung
const ROCKS=[
 ['Granit','Granite','Magmatit','Plutonit (sauer)','Quarz, Kalifeldspat, Plagioklas, Glimmer; grobkörnig'],
 ['Diorit','Diorite','Magmatit','Plutonit (intermediär)','Plagioklas, Hornblende; wenig Quarz'],
 ['Gabbro','Gabbro','Magmatit','Plutonit (basisch)','Plagioklas, Pyroxen, ± Olivin; dunkel, grobkörnig'],
 ['Peridotit','Peridotite','Magmatit','Plutonit (ultrabasisch)','Überwiegend Olivin; Hauptgestein des Erdmantels'],
 ['Rhyolith','Rhyolite','Magmatit','Vulkanit (sauer)','Vulkanisches Äquivalent von Granit; feinkörnig'],
 ['Andesit','Andesite','Magmatit','Vulkanit (intermediär)','Typisch für Subduktionszonen'],
 ['Basalt','Basalt','Magmatit','Vulkanit (basisch)','Vulkanisches Äquivalent von Gabbro; Ozeanboden'],
 ['Obsidian','Obsidian','Magmatit','Vulkanisches Glas','Schnell abgekühlte Schmelze, muscheliger Bruch'],
 ['Konglomerat','Conglomerate','Sedimentit','klastisch','Gerundete Gerölle > 2 mm in Matrix'],
 ['Brekzie','Breccia','Sedimentit','klastisch','Eckige Bruchstücke > 2 mm'],
 ['Sandstein','Sandstone','Sedimentit','klastisch','Korngröße 0,063–2 mm'],
 ['Tonstein','Claystone','Sedimentit','klastisch','Korngröße < 0,002 mm; geschiefert: Schieferton'],
 ['Kalkstein','Limestone','Sedimentit','chemisch/biogen','Überwiegend Calcit; oft mit Fossilien'],
 ['Dolomitstein','Dolostone','Sedimentit','chemisch','Überwiegend Dolomit'],
 ['Steinsalz','Rock salt','Sedimentit','Evaporit','Halit; durch Verdunstung von Meerwasser'],
 ['Steinkohle','Coal','Sedimentit','biogen','Inkohlung von Pflanzenmaterial (z. B. Karbon im Ruhrgebiet)'],
 ['Tonschiefer','Slate','Metamorphit','niedriggradig','Aus Tonstein; ausgeprägte Schieferung'],
 ['Phyllit','Phyllite','Metamorphit','niedrig- bis mittelgradig','Seidenglanz durch feine Glimmer'],
 ['Glimmerschiefer','Mica schist','Metamorphit','mittelgradig','Deutlich sichtbare Glimmer, oft Granat'],
 ['Gneis','Gneiss','Metamorphit','hochgradig','Lagige Textur aus hellen und dunklen Mineralen'],
 ['Marmor','Marble','Metamorphit','Kontakt-/Regionalmetamorphose','Aus Kalkstein; körniger Calcit'],
 ['Quarzit','Quartzite','Metamorphit','Kontakt-/Regionalmetamorphose','Aus Sandstein; sehr hart'],
 ['Amphibolit','Amphibolite','Metamorphit','mittelgradig','Aus Basalt/Gabbro; Hornblende + Plagioklas']
];

// Glossar-Grundbestand: Begriff, engl., Definition, Modul-ID
const GLOSSARY=[
 ['Mohs-Härte','Mohs hardness','Relative Ritzhärte eines Minerals auf einer Skala von 1 (Talk) bis 10 (Diamant).','m05'],
 ['Strichfarbe','Streak','Farbe des Mineralpulvers auf einer unglasierten Porzellantafel.','m05'],
 ['Spaltbarkeit','Cleavage','Neigung eines Minerals, entlang bestimmter Kristallebenen glatt zu brechen.','m05'],
 ['Plutonit','Plutonic rock','Magmatisches Gestein, das langsam in der Tiefe erstarrt ist; grobkörnig.','m05'],
 ['Vulkanit','Volcanic rock','Magmatisches Gestein, das an oder nahe der Oberfläche schnell erstarrt ist; feinkörnig.','m05'],
 ['Diagenese','Diagenesis','Verfestigung eines Lockersediments zu einem Sedimentgestein (Kompaktion, Zementation).','m11'],
 ['Metamorphose','Metamorphism','Umwandlung eines Gesteins im festen Zustand durch Druck- und Temperaturänderung.','m04'],
 ['Subduktion','Subduction','Abtauchen einer ozeanischen Platte unter eine andere Platte.','m04'],
 ['Lithosphäre','Lithosphere','Starre äußere Schale der Erde aus Kruste und oberstem Mantel.','m04'],
 ['Asthenosphäre','Asthenosphere','Plastisch verformbarer Bereich des oberen Mantels unter der Lithosphäre.','m04'],
 ['Stratigraphie','Stratigraphy','Lehre von der Abfolge und zeitlichen Einordnung von Gesteinsschichten.','m07'],
 ['Leitfossil','Index fossil','Fossil mit kurzer Lebensdauer und weiter Verbreitung, zur relativen Altersdatierung.','m07'],
 ['Fazies','Facies','Gesamtheit der Merkmale eines Gesteins, die seine Bildungsbedingungen widerspiegeln.','m11'],
 ['Grundwasserleiter','Aquifer','Gesteinskörper, der Grundwasser speichern und weiterleiten kann.','m15'],
 ['Doppelbrechung','Birefringence','Aufspaltung eines Lichtstrahls in zwei Strahlen in optisch anisotropen Kristallen.','m13'],
 ['Streichen und Fallen','Strike and dip','Raumlage einer geologischen Fläche: Richtung der Horizontalen und Neigung.','m12'],
 ['Verwerfung','Fault','Bruchfläche, an der Gesteinsblöcke gegeneinander versetzt wurden.','m12'],
 ['Moräne','Moraine','Vom Gletscher transportiertes und abgelagertes Gesteinsmaterial.','m10']
];
