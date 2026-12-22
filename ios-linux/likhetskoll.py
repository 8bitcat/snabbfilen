# Likhetskoll mot 4.3(a) Spam (Burger Tycoon 1.1 avvisades 18 dec 2026).
# Mäter hur stor del av ett spels kod som finns ordagrant i våra andra spel.
# Läser js/**, src/** (.js/.mjs, utan node_modules, vendor, dist, build, lib, i18n och .min.js) och skript inuti index.html
# (roten, www/, app/, src/, public/ och app/www/; samma skript i flera kopior räknas en gång).
#   python likhetskoll.py <spelmapp> <annan-spelmapp> [fler ...]
# Rader kortare än 13 tecken och i18n-mappar räknas inte. Över 30 % mot något spel = FEL (exitkod 1), räknat utan
# de gemensamma hjälpfilerna (HJALP nedan); siffran med dem visas bredvid:
# skicka inte in förrän spelet är eget på riktigt. Burger mot Pixel Pizza var 69 % (Pizza mot Cafe 65 %, Cafe mot Pizza 50 %),
# Toy/School/Dino/Heroes/Pixelverkstan mot Burger 2–7 % (bara stats8, flerspel8, appupdate, rate).
import os, re, sys, difflib

GRANS = 0.30

HOPPA = {'i18n', 'node_modules', 'vendor', 'dist', 'build', 'lib'}
HTMLMAPPAR = ('', 'www', 'app', 'src', 'public', 'app/www')
# Gemensamma hjälpfiler (uppdatering, betygsfråga, köp, vänner, statistik, Fler spel, notiser) finns i nästan alla
# våra spel och ger 27–29 % mellan spel som inte liknar varandra (Combhollow/Bramblegate, Beacon Beat/Pebblepond).
# Gränsen gäller därför siffran UTAN dem. Spelets egen grafik- och typsnittskod (font, kit, gfx) räknas.
HJALP = {'appupdate.js', 'rate.js', 'shop.js', 'vanner.js', 'stats8.js', 'flerspel.js', 'flerspel8.js', 'notify.js'}
SKRIPT = re.compile(r'<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)</script>', re.I)

def filer(r):
    """Spelets egen kod: js/**/*.js, src/**/*.js och skript inuti index.html (utan src=) i roten, www/, app/, src/, public/ och app/www/."""
    out = {}
    for under in ('js', 'src'):
        for root, dirs, fs in os.walk(os.path.join(r, under)):
            dirs[:] = [d for d in dirs if d not in HOPPA]
            for f in fs:
                if f.endswith(('.js', '.mjs')) and not f.endswith('.min.js'):
                    p = os.path.join(root, f)
                    out[os.path.relpath(p, r).replace('\\', '/')] = open(p, encoding='utf-8', errors='ignore').read().splitlines()
    sett = set()   # Capacitors app/www är ofta en kopia av roten: samma skript räknas bara en gång
    for under in HTMLMAPPAR:
        html = os.path.join(r, under, 'index.html')
        if not os.path.exists(html):
            continue
        blk = SKRIPT.findall(open(html, encoding='utf-8', errors='ignore').read())
        rader = [l for b in blk for l in b.splitlines()]
        nyckel = '\n'.join(rader).strip()
        if rader and nyckel not in sett:
            sett.add(nyckel)
            out[(under + '/' if under else '') + 'index.html<script>'] = rader
    return out

def main():
    if len(sys.argv) < 3:
        print(__doc__ or 'python likhetskoll.py <spel> <annat> [...]'); return 2
    bas, andra = sys.argv[1], sys.argv[2:]
    B = filer(bas)
    fel = False
    print(f"{bas}: {len(B)} kodfiler, {sum(len(v) for v in B.values())} rader")
    for a in andra:
        A = filer(a)
        hjalp = lambda k: os.path.basename(k) in HJALP
        arader = {l.strip() for v in A.values() for l in v if len(l.strip()) > 12}
        aegna = {l.strip() for k, v in A.items() if not hjalp(k) for l in v if len(l.strip()) > 12}
        delade = stora = delade_e = stora_e = 0; ident = []; nara = []
        for k, v in B.items():
            rel = [l.strip() for l in v if len(l.strip()) > 12]
            stora += len(rel); delade += sum(1 for l in rel if l in arader)
            if not hjalp(k):
                stora_e += len(rel); delade_e += sum(1 for l in rel if l in aegna)
            if k in A:
                if A[k] == v: ident.append(k)
                else:
                    q = difflib.SequenceMatcher(None, v, A[k], autojunk=False).quick_ratio()
                    if q > 0.8: nara.append(f"{k}({q:.0%})")
        andel, egen = delade / max(stora, 1), delade_e / max(stora_e, 1)
        mark = 'FEL' if egen > GRANS else 'ok '
        fel |= egen > GRANS
        print(f"  {mark} vs {a}: {egen:.0%} utan hjälpfilerna (gränsen gäller denna), {andel:.0%} med | {len(ident)} identiska filer | nästan lika: {' '.join(nara[:12])}")
    return 1 if fel else 0

if __name__ == '__main__':
    sys.exit(main())
