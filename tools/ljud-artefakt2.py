# Ljud-artefakten, version 2: RIKTIGA INSPELNINGAR (assets/audio/rec/manifest-*.json från
# körningen riktiga-ljud). Varje ställe i spelet får ett kort med skärmbild, sin BAKGRUNDSBÄDD
# (loopar tills man trycker igen – Carl: "alla ställen ska ha bakgrundsljud som skiftar beroende
# på var man befinner sig") och ljuden som hörs där; bädd och ljud kan spelas samtidigt.
# Kör: python tools/ljud-artefakt2.py  → scratchpad/ljudartefakt2/ (sidan + rec/ + img/)
import json, os, glob, shutil, subprocess, sys
from array import array

R = 'D:/GamesProjects/snabbfilen'
SP = 'C:/Users/palss/AppData/Local/Temp/claude/C--Users-palss/069a8dec-a0db-49a5-ae2a-8c00e8bf2405/scratchpad'
OUT = SP + '/ljudartefakt2'
IMG = R + '/tools/out/ljudartefakt/img'

# ---- manifesten ----
items = {}
for mf in sorted(glob.glob(R + '/assets/audio/rec/manifest-*.json')):
    for it in json.load(open(mf, encoding='utf-8')):
        items[it['id']] = it
if not items:
    sys.exit('inga manifest ännu')

# ställe → (namn, bild, beskrivning, bäddar, ljud). Varianter (id-2, id-3) följer med sitt id.
PLACES = [
    ('centrum', 'Centrum', 'centrum', 'Gatan, trafiken och folket.', ['stad-trafik'], ['honk', 'door', 'knock', 'stad-buss']),
    ('parken', 'Parken', 'solpark', 'Fontänen, lekplatsen och bänkarna.', ['park'], ['fagel', 'duva', 'chirp']),
    ('kanal', 'Kanalen', 'kanal', 'Vattnet längs Söder – här tar vinden i.', ['kanal', 'blast-hav'], ['masar', 'batmotor']),
    ('regn', 'Regn', 'regn', 'När det regnar i stan.', ['regn', 'regn-hart'], []),
    ('vader', 'Blåst och snö', 'fororten', 'Vindbyar i förorten, tyst vinterstämning.', ['blast', 'sno'], []),
    ('natt', 'Natten', 'natt', 'Stilla stad, syrsor i parken.', ['natt'], []),
    ('burgarbar', 'Burgarbaren', 'burgarbar', 'Dinern med Doris i kassan.', ['diner'], ['fritos', 'box', 'buy']),
    ('kok', 'Burgarköket', 'kok', 'Jobbet bakom luckan.', [], ['ok', 'fel', 'box', 'coin', 'fritos']),
    ('kafe', 'Caféet', 'kafe', 'Fika med bakgrundssorl.', ['cafe'], ['espresso', 'katt-spinn', 'hund-liten']),
    ('folk', 'Folket', 'centrum', 'Simspråket – så låter folk som pratar.', [], ['@roster']),
    ('djur', 'Djuraffären', 'djur', 'Alla djuren, i butiken och hemma.', [], ['@djur']),
    ('mat', 'Stormarknaden', 'mat', 'Korgen, hyllorna och kassan.', ['stormarknad'], ['click', 'buy', 'coin']),
    ('butik', 'Närbutiken', 'fororten', 'Förortens lilla butik, öppen jämt.', ['butik'], []),
    ('hemma', 'Hemma', 'hemma', 'Tyst hemma: kylskåpet och klockan.', ['hemma'], ['sleep', 'morning', 'door']),
    ('jobb', 'Jobben', 'jobb', 'Passen i stan.', [], ['miss', 'fanfare', 'slide']),
    ('flyg', 'Flygplatsen', 'flyg', 'Terminalen och bagagebandet.', ['flygplats'], []),
    ('verkstad', 'Bilverkstaden', 'verkstad', 'Tryckluft och verktyg.', ['verkstad'], []),
]

def expand(ids):
    out = []
    for i in ids:
        if i.startswith('@'):
            cat = i[1:]
            out += [k for k, v in items.items() if v.get('kategori') == cat or v.get('fil', '').replace('\\', '/').split('/')[-2:-1] == [cat]]
            continue
        for k in items:
            if k == i or k.startswith(i + '-') and k[len(i) + 1:].isdigit():
                out.append(k)
    seen = set()
    return [k for k in out if not (k in seen or seen.add(k))]

used = set()
places = []
for pid, name, img, desc, beds, sfx in PLACES:
    b = [k for k in expand(beds)]
    s = [k for k in expand(sfx) if k not in b]
    if not b and not s:
        continue
    used.update(b + s)
    places.append({'id': pid, 'name': name, 'img': img, 'desc': desc, 'beds': b, 'sfx': s})
rest = [k for k in items if k not in used]
if rest:
    places.append({'id': 'ovrigt', 'name': 'Fler ljud', 'img': 'soder', 'desc': 'Resten av inspelningarna.', 'beds': [k for k in rest if items[k].get('loop')], 'sfx': [k for k in rest if not items[k].get('loop')]})

# ---- kopiera ljud och bilder, räkna vågformer ----
shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(OUT + '/rec', exist_ok=True)
os.makedirs(OUT + '/img', exist_ok=True)
meta = {}
for k, it in items.items():
    src = os.path.join(R, 'assets/audio/rec', it['fil'].replace('\\', '/').split('assets/audio/rec/')[-1]) if not os.path.isabs(it['fil']) else it['fil']
    if not os.path.exists(src):
        src = os.path.join(R, it['fil'])
    if not os.path.exists(src):
        print('saknas', k, it['fil']); continue
    dst = f'rec/{k}.mp3'
    shutil.copy(src, os.path.join(OUT, dst))
    pcm = subprocess.run(['ffmpeg', '-v', 'quiet', '-i', src, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], capture_output=True).stdout
    a = array('h'); a.frombytes(pcm[: len(pcm) // 2 * 2])
    n = len(a); bins = 28; step = max(1, n // bins)
    pk = [round(max((abs(v) for v in a[i * step:(i + 1) * step]), default=0) / 32768, 2) for i in range(bins)]
    meta[k] = {'dur': round(n / 8000, 1), 'pk': pk, 'namn': it.get('namn') or k, 'besk': it.get('beskrivning') or '', 'loop': bool(it.get('loop')),
               'kalla': it.get('källa') or it.get('kalla') or '', 'av': it.get('upphovsperson') or '', 'titel': it.get('originaltitel') or '',
               'ls': it.get('loopStart'), 'le': it.get('loopEnd')}
for p in places:
    shutil.copy(f'{IMG}/{p["img"]}.png', f'{OUT}/img/{p["img"]}.png')
    p['beds'] = [k for k in p['beds'] if k in meta]
    p['sfx'] = [k for k in p['sfx'] if k in meta]

tpl = open(R + '/tools/ljud-artefakt2-mall.html', encoding='utf-8').read()
html = tpl.replace('__META__', json.dumps(meta, ensure_ascii=False, separators=(',', ':'))).replace('__PLACES__', json.dumps(places, ensure_ascii=False, separators=(',', ':')))
open(OUT + '/pixelstadens-ljud.html', 'w', encoding='utf-8', newline='\n').write(html)
files = {f'{d}/{f}': f'{d}/{f}' for d in ('rec', 'img') for f in sorted(os.listdir(os.path.join(OUT, d)))}
json.dump(files, open(OUT + '/files.json', 'w'))
size = sum(os.path.getsize(os.path.join(OUT, f)) for f in files)
print(len(meta), 'ljud,', len(places), 'ställen,', round(size / 1e6, 1), 'MB,', len(files), 'filer')
