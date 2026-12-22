#!/usr/bin/env python3
# Kollen före uppladdning: en kontroll per fel Apple faktiskt har skickat oss (D:\GamesProjects\APPLE-FEL.md).
#   python3 inskickskoll.py <App.app-mapp eller .ipa>
# FEL stoppar (slutkod 1). VARNING ska läsas av sessionen men stoppar inte.
# Nytt felmejl från Apple = ny kontroll här samma dag (Carl 2026-12-13).
import os, re, struct, sys, zipfile, tempfile, plistlib, subprocess

FEL, VARN, OK = [], [], []
arg = sys.argv[1] if len(sys.argv) > 1 else sys.exit('ange App.app eller .ipa')
if arg.endswith('.ipa'):
    tmp = tempfile.mkdtemp(); zipfile.ZipFile(arg).extractall(tmp)
    pl = os.path.join(tmp, 'Payload'); arg = os.path.join(pl, [d for d in os.listdir(pl) if d.endswith('.app')][0])
APP = arg.rstrip('/')
info = plistlib.load(open(os.path.join(APP, 'Info.plist'), 'rb'))

# ---------- Mach-O: alla körbara filer i appen
def macho_filer(rot):
    for d, _, fs in os.walk(rot):
        for f in fs:
            p = os.path.join(d, f)
            try:
                with open(p, 'rb') as h: m = h.read(4)
            except OSError: continue
            if m in (b'\xcf\xfa\xed\xfe', b'\xca\xfe\xba\xbe', b'\xbe\xba\xfe\xca'): yield p
def build_version(b, bas=0):
    ncmds = struct.unpack_from('<I', b, bas + 16)[0]; off = bas + 32; ut = []
    for _ in range(ncmds):
        cmd, size = struct.unpack_from('<II', b, off)
        if cmd == 0x32: ut.append(struct.unpack_from('<III', b, off + 8))
        off += size
    return ut
def delar(b):
    if b[:4] == b'\xcf\xfa\xed\xfe': return [0]
    n = struct.unpack_from('>I', b, 4)[0]
    return [struct.unpack_from('>IIIII', b, 8 + 20 * i)[2] for i in range(n)]
vt = lambda v: f"{v >> 16}.{(v >> 8) & 0xff}"
binarer = list(macho_filer(APP))
# ITMS-90725: SDK-versionen (lld skriver minos som sdk)
for p in binarer:
    b = open(p, 'rb').read()
    try:
        for bas in delar(b):
            for plat, minos, sdk in build_version(b, bas):
                # LC_BUILD_VERSION-plattform: 2 = iOS, 4 = watchOS (7/12 = simulatorer, hoppas över)
                if plat in (2, 4) and (sdk >> 16) < 26:
                    FEL.append(f'ITMS-90725: {os.path.relpath(p, APP)} har {"iOS" if plat == 2 else "watchOS"} SDK {vt(sdk)} (krävs ≥ 26). Kör macho-sdk.py <binär> 27.2 före signering.')
    except struct.error: pass
if not any('90725' in f for f in FEL): OK.append(f'SDK-version ok i {len(binarer)} binärer (ITMS-90725)')

# ---------- ITMS-90683: syftessträngar för API:er som binärerna refererar till
KRAV = [
    (rb'CLLocationManager', ['NSLocationWhenInUseUsageDescription']),
    (rb'requestAlwaysAuthorization', ['NSLocationAlwaysAndWhenInUseUsageDescription']),
    (rb'AVCaptureDevice', ['NSCameraUsageDescription']),
    (rb'requestRecordPermission|AVAudioRecorder|AVAudioApplication.*recordPermission', ['NSMicrophoneUsageDescription']),
    (rb'PHPhotoLibrary', ['NSPhotoLibraryUsageDescription']),
    (rb'PHPhotoLibrary.*addOnly|performChangesAndWait', ['NSPhotoLibraryAddUsageDescription']),
    (rb'CNContactStore', ['NSContactsUsageDescription']),
    (rb'HKHealthStore', ['NSHealthShareUsageDescription']),
    (rb'ATTrackingManager', ['NSUserTrackingUsageDescription']),
    (rb'CBCentralManager|CBPeripheralManager', ['NSBluetoothAlwaysUsageDescription']),
    (rb'EKEventStore', ['NSCalendarsUsageDescription']),
    (rb'CMMotionActivityManager|CMPedometer', ['NSMotionUsageDescription']),
    (rb'SFSpeechRecognizer', ['NSSpeechRecognitionUsageDescription']),
    (rb'LAContext', ['NSFaceIDUsageDescription']),
    (rb'MPMediaLibrary', ['NSAppleMusicUsageDescription']),
]
alla_plist = {}
for d, _, fs in os.walk(APP):
    if 'Info.plist' in fs and d.endswith(('.app', '.appex')):
        try: alla_plist[d] = plistlib.load(open(os.path.join(d, 'Info.plist'), 'rb'))
        except Exception: pass
for p in binarer:
    b = open(p, 'rb').read()
    # vilken bundle hör binären till? den närmaste .app/.appex uppåt (ramverk räknas till huvudappen)
    d = os.path.dirname(p)
    while d.startswith(APP) and not d.endswith('.appex') and d != APP and not (d.endswith('.app') and d in alla_plist): d = os.path.dirname(d)
    agare = d if d in alla_plist else APP
    pl = alla_plist.get(agare, info)
    for monster, nycklar in KRAV:
        if re.search(monster, b):
            for k in nycklar:
                if not str(pl.get(k, '')).strip():
                    FEL.append(f'ITMS-90683: {os.path.relpath(p, APP)} refererar till {monster.decode()} men {os.path.relpath(agare, os.path.dirname(APP))}/Info.plist saknar {k}. Lägg in en ärlig syftessträng, eller ta bort pluginet/ramverket som drar in API:t.')
if 'NSUserTrackingUsageDescription' in info:
    VARN.append('2.1 (Elprisprognos 3 dec): appen har NSUserTrackingUsageDescription/ATT. Vi spårar aldrig – ta bort ATT, annars letar granskaren efter frågan.')
    # Imperium 1.6.1 (17 dec): ATT-frågan fanns i koden men hängde på reklambrytaren och kom efter UMP/Game Center
    js = []
    for d, _, fs in os.walk(os.path.join(APP, 'public')):
        js += [os.path.join(d, f) for f in fs if f.endswith('.js')]
    fragar = [p for p in js if b'requestTrackingAuthorization' in open(p, 'rb').read() and 'node_modules' not in p and '/vendor/' not in p.replace('\\', '/')]
    if js and not fragar:
        FEL.append('2.1 (Imperium 17 dec): NSUserTrackingUsageDescription finns men ingen JS i public/ anropar requestTrackingAuthorization – granskaren hittar ingen ATT-fråga. Fråga vid första start eller ta bort ATT.')
    elif fragar:
        VARN.append('2.1 (Imperium 17 dec): ATT-frågan ska komma vid FÖRSTA start oberoende av reklambrytare, när appen är aktiv (+~1 s), före Game Center/UMP/annonser, och igen om iOS ignorerade den. Kolla: ' + ', '.join(os.path.relpath(p, APP) for p in fragar[:3]))
if not any('90683' in f for f in FEL): OK.append('syftessträngar finns för alla känsliga API:er (ITMS-90683)')

# ---------- ikoner: CFBundleIconName + inga ikoner med alfakanal (ITMS-90713/90396)
def har_alfa(p):
    try:
        b = open(p, 'rb').read()
        if b[:8] != b'\x89PNG\r\n\x1a\n': return False
        if b[12:16] == b'CgBI': return False  # Apple-optimerad PNG, går inte att läsa så här
        ct = b[25]
        return ct in (4, 6) or b'tRNS' in b[:4096]
    except OSError: return False
for d, pl in alla_plist.items():
    namn = os.path.relpath(d, os.path.dirname(APP))
    ikonnamn = pl.get('CFBundleIconName') or pl.get('CFBundleIcons', {}).get('CFBundlePrimaryIcon', {}).get('CFBundleIconName')
    if d.endswith('.app') and os.path.exists(os.path.join(d, 'Assets.car')) and not ikonnamn:
        FEL.append(f'ITMS-90713: {namn}/Info.plist saknar CFBundleIconName')
    klocka = '/Watch/' in d.replace('\\', '/') or pl.get('WKApplication') or pl.get('WKWatchKitApp')
    for f in os.listdir(d):
        if re.match(r'(AppIcon|Icon).*\.png$', f) and har_alfa(os.path.join(d, f)):
            # Klockappen: Apple avvisar (Nap Maximizer b6). iPhone-appen: accord skriver alltid de härledda ikonerna som RGBA
            # även från en RGB-källa, och Apple har godkänt det (Santa Surfer b2, Nap Maximizer b9) – ingen varning där.
            if klocka: FEL.append(f'ITMS-90396: klockikonen {namn}/{f} har alfakanal (Apple avvisar)')
if not any(x in f for f in FEL + VARN for x in ('90713', '90396')): OK.append('ikoner: CFBundleIconName finns, ingen alfakanal (ITMS-90713/90396)')

# ---------- klockapp: Nap Maximizers klockkoll (ITMS-90391/90394/90719/90562)
watch = [os.path.join(APP, 'Watch', w) for w in (os.listdir(os.path.join(APP, 'Watch')) if os.path.isdir(os.path.join(APP, 'Watch')) else [])]
if watch:
    kk = '/mnt/d/NapMaximizer/ios-linux/klockkoll.py'
    if os.path.exists(kk):
        r = subprocess.run([sys.executable, kk, APP], capture_output=True, text=True)
        (OK if r.returncode == 0 else FEL).append('klockkoll.py: ' + (r.stdout.strip() or r.stderr.strip())[-600:])
    else: VARN.append('appen har en klockdel men klockkoll.py hittades inte (D:\\NapMaximizer\\ios-linux)')

# ---------- 2.3.10: andra plattformars varumärken i appens egna filer (Console Empire 12 dec)
MARKEN = re.compile(r'PlayStation|Xbox|Nintendo|Game ?Boy|GameCube|Sega |Dreamcast|Google Play|Fortnite|Victory Royale|VICTORY ROYALE|Minecraft|Roblox|Pok[eé]mon|Steam Deck|Switch OLED|Grinch|Disney|Marvel|Mario|Zelda|Sonic the')
LIB = re.compile(r'capacitor|native-bridge|cordova|node_modules|\.min\.js$|vendor|polyfill', re.I)
traffar = {}
for d, _, fs in os.walk(APP):
    for f in fs:
        if not f.endswith(('.js', '.html', '.json', '.strings', '.txt', '.css')): continue
        p = os.path.join(d, f)
        if LIB.search(p): continue
        try: t = open(p, encoding='utf-8', errors='ignore').read()
        except OSError: continue
        for m in MARKEN.finditer(t): traffar.setdefault(m.group(0), set()).add(os.path.relpath(p, APP))
if traffar:
    VARN.append('2.3.10: andras varumärken/plattformar i appens text – ta bort eller förklara: ' + '; '.join(f'«{k}» i {", ".join(sorted(v)[:3])}' for k, v in traffar.items()))
else: OK.append('inga andras varumärken i appens egna filer (2.3.10)')

# ---------- ITMS-90502: varje tillägg (.appex) med arm64 ska ha arm64 i UIRequiredDeviceCapabilities
# (ScamBlocker 1.1 bygge 13, 14 dec: CallDirectory och MessageFilter avvisades). Klockappens tillägg räknas inte (arm64_32).
utan_arm64 = [os.path.relpath(d, APP) for d, pl in alla_plist.items()
              if d.endswith('.appex') and '/Watch/' not in d.replace(os.sep, '/')
              and 'arm64' not in (pl.get('UIRequiredDeviceCapabilities') or [])]
if utan_arm64:
    FEL.append('ITMS-90502: UIRequiredDeviceCapabilities saknar «arm64» i ' + ', '.join(utan_arm64)
               + ' – lägg till det i tilläggets Info.plist (förlaga ScamBlocker/ios-linux/plist.py)')
elif any(d.endswith('.appex') for d in alla_plist): OK.append('tilläggen har arm64 i UIRequiredDeviceCapabilities (ITMS-90502)')

# ---------- iPad-stöd kräver iPad 13"-skärmbilder (Strength Stretching 1.14, 409 SCREENSHOT_REQUIRED.IPAD_13_PROFILE)
if 2 in (info.get('UIDeviceFamily') or []):
    VARN.append('UIDeviceFamily innehåller 2 (iPad): kontrollera att iPad 13"-skärmbilder finns i ASC före inskick (asc-app.mjs koll). Är appen bara för iPhone: '
                'UIDeviceFamily = [1] och accord utan --target-device ipad (se StrengthStretching/ios-linux/paketera.sh).')

# ---------- ITMS-90163/90164: behörigheterna i signaturen måste finnas i profilen (School Tycoon b1 13 dec: aps-environment
# i binären men push inte påslaget på app-id:t). Kontrolleras för appen och varje .appex/klockapp med egen profil.
import fnmatch, datetime
def profil_av(d):
    p = os.path.join(d, 'embedded.mobileprovision')
    if not os.path.exists(p): return None
    raw = open(p, 'rb').read()
    try: return plistlib.loads(raw[raw.index(b'<?xml'):raw.index(b'</plist>') + 8])
    except Exception: return None
def signerade_beh(binar):
    # entitlements-bloben (magic 0xfade7171) i kodsignaturen; den sista är den som gäller
    b = open(binar, 'rb').read(); ut = None; i = 0
    while True:
        i = b.find(b'\xfa\xde\x71\x71', i)
        if i < 0: return ut
        n = struct.unpack_from('>I', b, i + 4)[0]
        if 8 < n < 200000 and b[i + 8:i + 13] == b'<?xml':
            try: ut = plistlib.loads(b[i + 8:i + n])
            except Exception: pass
        i += 4
def tillater(pv, sv):
    if isinstance(pv, str) and isinstance(sv, str): return fnmatch.fnmatchcase(sv, pv)
    if isinstance(pv, list):
        sl = sv if isinstance(sv, list) else [sv]
        return all(any(tillater(x, s) for x in pv) for s in sl)
    if isinstance(pv, str) and pv == '*': return True
    return pv == sv
for d, pl in alla_plist.items():
    namn = os.path.relpath(d, os.path.dirname(APP))
    prof = profil_av(d)
    exe = os.path.join(d, pl.get('CFBundleExecutable', ''))
    if prof is None or not os.path.isfile(exe):
        if d == APP: FEL.append(f'{namn}: embedded.mobileprovision eller binären saknas – appen är inte signerad för App Store')
        continue
    pe, se = prof.get('Entitlements', {}), signerade_beh(exe)
    if prof.get('ProvisionedDevices'): FEL.append(f'{namn}: profilen «{prof.get("Name")}» är en utvecklar-/ad hoc-profil (har enhetslista), inte App Store')
    if prof.get('ExpirationDate') and prof['ExpirationDate'] < datetime.datetime.now(): FEL.append(f'{namn}: profilen «{prof.get("Name")}» gick ut {prof["ExpirationDate"]:%Y-%m-%d}')
    bid = pl.get('CFBundleIdentifier', '')
    if not tillater(pe.get('application-identifier', ''), f'{(prof.get("TeamIdentifier") or [""])[0]}.{bid}'):
        FEL.append(f'{namn}: profilen gäller {pe.get("application-identifier")} men appen är {bid}')
    if se is None:
        FEL.append(f'{namn}: hittar inga behörigheter i signaturen (signerad utan entitlements?)'); continue
    if se.get('get-task-allow'): FEL.append(f'{namn}: get-task-allow = true i signaturen (felsökningsbygge, Apple avvisar)')
    for k, v in se.items():
        if k == 'get-task-allow': continue
        if k not in pe:
            tips = (' Slå på PUSH_NOTIFICATIONS på app-id:t (ASC API bundleIdCapabilities), skapa om profilen och bygg igen – '
                    'eller ta bort aps-environment ur App.entitlements om appen inte har servernotiser.') if k == 'aps-environment' else \
                   ' Slå på motsvarande kapabilitet på app-id:t och skapa om profilen, eller ta bort nyckeln ur App.entitlements.'
            FEL.append(f'ITMS-90163: {namn} är signerad med «{k}» men profilen «{prof.get("Name")}» saknar det.{tips}')
        elif not tillater(pe[k], v):
            FEL.append(f'ITMS-90164: {namn}: «{k}» = {v!r} i signaturen men profilen tillåter {pe[k]!r}')
    if se.get('aps-environment') not in (None, 'production'):
        FEL.append(f'{namn}: aps-environment = {se.get("aps-environment")!r}, ska vara production i App Store-bygget')
if not any(x in f for f in FEL for x in ('9016', 'profilen', 'signaturen')): OK.append('behörigheterna i signaturen finns i App Store-profilen (ITMS-90163/90164)')

# ---------- versionsnummer
v, nr = str(info.get('CFBundleShortVersionString', '')), str(info.get('CFBundleVersion', ''))
if not re.fullmatch(r'\d+(\.\d+){0,2}', v): FEL.append(f'CFBundleShortVersionString «{v}» är inte på formen 1.2.3')
if not re.fullmatch(r'\d+(\.\d+){0,2}', nr): FEL.append(f'CFBundleVersion «{nr}» är inte ett byggnummer')

for o in OK: print('ok      ', o)
for w in VARN: print('VARNING ', w)
for f in FEL: print('FEL     ', f)
print(f'inskickskoll: {len(FEL)} fel, {len(VARN)} varningar (se D:\\GamesProjects\\APPLE-FEL.md)')
sys.exit(1 if FEL else 0)
