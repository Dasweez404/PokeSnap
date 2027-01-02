#!/usr/bin/env python3
"""Génère js/sheet.js (et complète js/data.js) depuis le classeur « Cartes, Emplacements et Invocations ».
Usage : python3 -I tools/build-sheet.py classeur.xlsx
Les coûts, PC et textes viennent du classeur ; leurs effets sont codés à la main dans js/effects.js et js/places.js."""
import csv, io, json, pathlib, re, sys, urllib.request, zipfile, xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
CSV = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/'
NS = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
# Coût et PC qui remplacent ceux du classeur (deux cartes au même effet doivent différer)
ADJUST = {'Aquali': [3, 4]}
ALIAS = {'Békipan':'Bekipan', 'Teraclope':'Téraclope', 'Tutétik':'Tutétékri', 'Cléopatra':'Cléopsytra',
         'Tauros de Paldea (Races Combative, Flamboyante, Aquatique)':'Tauros de Paldea',
         'Tauros de Paldea (Race Combative / Flamboyante / Aquatique)':'Tauros de Paldea'}
REGIONS = {'alola':("d'Alola", 7), 'galar':('de Galar', 8), 'hisui':('de Hisui', 8), 'paldea':('de Paldea', 9)}

def book(path):
    z = zipfile.ZipFile(path)
    strings = [''.join(t.text or '' for t in si.iter(NS + 't')) for si in ET.fromstring(z.read('xl/sharedStrings.xml'))] if 'xl/sharedStrings.xml' in z.namelist() else []
    rel = {r.get('Id'): r.get('Target') for r in ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))}
    out = {}
    for s in ET.fromstring(z.read('xl/workbook.xml')).iter(NS + 'sheet'):
        target = rel[s.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')].lstrip('/')
        rows = []
        for row in ET.fromstring(z.read(target if target.startswith('xl/') else 'xl/' + target)).iter(NS + 'row'):
            cells = {}
            for c in row.iter(NS + 'c'):
                col = 0
                for ch in re.match(r'[A-Z]+', c.get('r')).group():
                    col = col * 26 + ord(ch) - 64
                v = c.find(NS + 'v')
                if c.get('t') == 's':
                    val = strings[int(v.text)]
                elif c.get('t') == 'inlineStr':
                    val = ''.join(t.text or '' for t in c.iter(NS + 't'))
                else:
                    val = v.text if v is not None else ''
                cells[col - 1] = val.strip()
            rows.append([cells.get(i, '') for i in range(max(cells, default=-1) + 1)])
        out[s.get('name')] = rows
    return out

def table(name):
    with urllib.request.urlopen(CSV + name + '.csv', timeout=60) as r:
        return list(csv.DictReader(io.StringIO(r.read().decode('utf-8'))))

def num(v, default=0):
    try:
        return int(float(v))
    except ValueError:
        return default

sheets = book(sys.argv[1])
find = lambda word: next(v for k, v in sheets.items() if k.lower().startswith(word))
cards = [r for r in find('carte')[1:] if r and r[0]]
# l'onglet « Réserve » liste les formes sans effet dans le classeur : leurs effets sont ceux du jeu
reserve = [ALIAS.get(r[0], r[0]) for r in find('réserve')[1:] if r and r[0]]
# les Pokémon absents du classeur que le jeu ajoute (js/invented.js)
invented = re.findall(r"^X\('((?:[^'\\]|\\.)*)'", (ROOT / 'js' / 'invented.js').read_text(encoding='utf-8'), re.M)
wanted = {ALIAS.get(r[0], r[0]) for r in cards} | set(reserve) | {n.replace("\\'", "'") for n in invented}

species = {r['id']: r for r in table('pokemon_species')}
names = {r['pokemon_species_id']: r['name'] for r in table('pokemon_species_names') if r['local_language_id'] == '5'}
types = {}
for r in table('pokemon_types'):
    types.setdefault(r['pokemon_id'], []).append(int(r['type_id']))

data_js = (ROOT / 'js' / 'data.js').read_text(encoding='utf-8')
dex = json.loads(re.search(r'globalThis\.DEX=(.*);\n', data_js).group(1))
megas = re.search(r'globalThis\.MEGAS=(.*);\n', data_js).group(1)
by_name = {d[1]: d[0] for d in dex}

def add(pid, name, sid, gen):
    if name in by_name:
        return by_name[name]
    s = species[str(sid)]
    legend = 2 if s['is_mythical'] == '1' else 1 if s['is_legendary'] == '1' else 0
    dex.append([pid, name, types[str(pid)], 0, gen, legend])
    by_name[name] = pid
    return pid

# les formes régionales retenues par le classeur (et Kyurem Blanc)
dex = [d for d in dex if d[1] in wanted]     # rien qui ne soit pas dans le classeur
by_name = {d[1]: d[0] for d in dex}
regional = []
for p in table('pokemon'):
    ident, pid, sid = p['identifier'], int(p['id']), p['species_id']
    for key, (suffix, gen) in REGIONS.items():
        if f'-{key}' in ident and not re.search('totem|cap|zen', ident):
            if 'tauros' in ident and 'combat' not in ident:
                continue
            if names[sid] + ' ' + suffix in wanted:
                regional.append(add(pid, names[sid] + ' ' + suffix, sid, gen))
    if ident == 'kyurem-white':
        add(pid, 'Kyurem Blanc', sid, 5)

ids_by_species_name = {v: int(k) for k, v in names.items()}
sheet = {}
for r in cards:
    r = r + [''] * (5 - len(r))
    name = ALIAS.get(r[0], r[0])
    if not r[1]:                          # ligne sans coût : la carte garde ses valeurs du jeu
        continue
    if name not in by_name:
        sid = ids_by_species_name[name]
        add(sid, name, sid, int(species[str(sid)]['generation_id']))
    sheet[by_name[name]] = [num(r[1]), num(r[2]), '' if r[3].startswith('Aucune capacité') else r[3]]
    if name in ADJUST:
        sheet[by_name[name]][:2] = ADJUST[name]

places = []
for r in find('emplacement')[1:]:
    if r and r[0]:
        places.append([r[0], r[1]])
tokens = [[r[0], num(r[1]), num(r[2]), '' if r[3].startswith('Aucune capacité') else r[3]] for r in find('invoc')[1:] if r and r[0]]

missing = [n for n in wanted if n not in by_name and n in ids_by_species_name]
for n in missing:
    add(ids_by_species_name[n], n, ids_by_species_name[n], int(species[str(ids_by_species_name[n])]['generation_id']))
print('introuvables :', sorted(n for n in wanted if n not in by_name))
dex.sort(key=lambda d: d[0])
dump = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
(ROOT / 'js' / 'data.js').write_text('// Généré par tools/build-data.py puis tools/build-sheet.py — ne pas modifier à la main.\n'
    f'globalThis.DEX={dump(dex)};\nglobalThis.MEGAS={megas};\n', encoding='utf-8')
body = ',\n'.join(f'{k}:{dump(v)}' for k, v in sorted(sheet.items()))
(ROOT / 'js' / 'sheet.js').write_text('// Généré par tools/build-sheet.py — ne pas modifier à la main.\n'
    f'// Cartes : numéro : [coût, PC, texte]\nglobalThis.SHEET={{\n{body}\n}};\n'
    '// Lieux : [nom, texte]\nglobalThis.PLACE_SHEET=[\n' + ',\n'.join(map(dump, places)) + '\n];\n'
    '// Invocations : [nom, coût, PC, texte]\nglobalThis.TOKEN_SHEET=[\n' + ',\n'.join(map(dump, tokens)) + '\n];\n', encoding='utf-8')
print(len(sheet), 'cartes,', len(places), 'lieux,', len(tokens), 'invocations,', len(dex), 'numéros,', len(regional), 'formes régionales')
