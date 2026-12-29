#!/usr/bin/env python3
"""Génère js/data.js depuis les CSV de PokeAPI et vérifie que chaque artwork existe."""
import csv, io, json, pathlib, urllib.request
from concurrent.futures import ThreadPoolExecutor

CSV = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/'
ART = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/{}.png'

def table(name):
    with urllib.request.urlopen(CSV + name + '.csv', timeout=60) as r:
        return list(csv.DictReader(io.StringIO(r.read().decode('utf-8'))))

def exists(pid):
    try:
        urllib.request.urlopen(urllib.request.Request(ART.format(pid), method='HEAD'), timeout=30)
        return True
    except urllib.error.HTTPError as e:
        if e.code == 404:
            return False
        raise

species = table('pokemon_species')
parents = {s['evolves_from_species_id'] for s in species if s['evolves_from_species_id']}
names = {r['pokemon_species_id']: r['name'] for r in table('pokemon_species_names') if r['local_language_id'] == '5'}
types, stats = {}, {}
for r in table('pokemon_types'):
    types.setdefault(r['pokemon_id'], []).append(int(r['type_id']))
for r in table('pokemon_stats'):  # PV, Att, Déf, AttS, DéfS, Vit
    stats.setdefault(r['pokemon_id'], [0] * 6)[int(r['stat_id']) - 1] = int(r['base_stat'])
pokemon = table('pokemon')

cards = []
for s in species:
    i = s['id']
    legend = 2 if s['is_mythical'] == '1' else 1 if s['is_legendary'] == '1' else 0
    if i in parents and not legend:
        continue
    cards.append([int(i), names[i], types[i], sum(stats[i]), int(s['generation_id']), legend, stats[i]])

eligible = {c[0]: c for c in cards}
megas = []
for p in pokemon:
    ident, sid = p['identifier'], int(p['species_id'])
    if '-mega' not in ident or sid not in eligible or ident.startswith(('meowstic-female', 'magearna-original')):
        continue
    if ident.startswith('tatsugiri') and 'curly' not in ident:
        continue
    suffix = ident.split('-mega')[1].strip('-').upper()
    name = 'Méga-' + eligible[sid][1] + (' ' + suffix if suffix else '')
    megas.append([sid, int(p['id']), name])

FORMS = [10006, 10007, 10013, 10014, 10015, 10017, 10018, 10026, 10086, 10116, 10120,
         10127, 10136, 10143, 10182, 10185, 10187, 10256]
ids = [c[0] for c in cards] + [m[1] for m in megas] + FORMS
with ThreadPoolExecutor(16) as pool:
    ok = dict(zip(ids, pool.map(exists, ids)))
missing = [i for i in ids if not ok[i]]
print('artworks manquants :', missing)
megas = [m for m in megas if ok[m[1]]]

out = pathlib.Path(__file__).resolve().parent.parent / 'js' / 'data.js'
dump = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
out.write_text('// Généré par tools/build-data.py — ne pas modifier à la main.\n'
               f'globalThis.DEX={dump(cards)};\nglobalThis.MEGAS={dump(megas)};\n', encoding='utf-8')
print(len(cards), 'cartes,', len(megas), 'méga-formes')
