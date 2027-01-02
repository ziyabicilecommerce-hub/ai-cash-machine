"""Geraeusche nach Liste: jeder Film nennt in plan.klang sein Klangbett und seine Ereignisse. Alles berechnet, keine fremde Musik.
klang = { bett: {art: [[zeit, pegel], ...]}, steig: [[zeit, 0..1], ...], stille: [[von, bis], ...], ereignisse: [[zeit, art, laut, seite, dauer]], herz: [von, bis] }"""
import numpy as np

from ton import R, Z, Mischung, abmischen, cluster, donner, einschlag, filt, glocke, herz, huelle, rausch, schalter


def zeit(s):
    return np.arange(int(s * R)) / R


def langsam(d, schritt, a, b):
    """Zufaellige, weich verbundene Pegelkurve"""
    k = max(4, int(d / schritt) + 2)
    return np.interp(zeit(d), np.linspace(0, d, k), Z.uniform(a, b, k))


def motor(d):
    t = zeit(d)
    ph = 2 * np.pi * np.cumsum(27 + 3 * np.sin(t * .5)) / R
    return filt(np.sin(ph) + .6 * np.sin(2 * ph + .4) + .35 * np.sin(3 * ph) + .8 * rausch(d) * (.6 + .4 * np.sin(ph)), 'low', 190) * .11


def regen(d):
    tropf = np.zeros(int(d * R))
    tropf[Z.integers(0, len(tropf) - 9, int(d * 16))] = Z.uniform(.3, 1, int(d * 16))
    return filt(rausch(d), 'band', [500, 9000]) * .050 + filt(rausch(d), 'low', 500) * .05 + filt(tropf, 'band', [1500, 6000]) * 1.6


def brumm(d):
    return filt(np.sign(np.sin(2 * np.pi * 100 * zeit(d))) + .4 * rausch(d), 'band', [180, 3800]) * .030


def leere(d):
    return filt(rausch(d), 'low', 85, 3) * .30 * langsam(d, 1.7, .5, 1) + filt(rausch(d), 'band', [5200, 9000]) * .004


def funkrauschen(d):
    knack = (Z.random(int(d * R)) < 14 / R) * Z.uniform(-1, 1, int(d * R))
    return filt(rausch(d), 'band', [700, 3200]) * .045 * langsam(d, .13, .3, 1) + filt(knack, 'band', [900, 4000]) * 2.2


def wind(d):
    return sum(filt(rausch(d), 'band', [f, f * 1.7]) * langsam(d, .9, 0, 1) ** 1.6 * p for f, p in ((130, .11), (260, .10), (480, .075), (900, .040)))


def wasser(d):
    return filt(rausch(d), 'low', 260, 2) * .13 * langsam(d, 1.3, .5, 1) + filt(rausch(d), 'band', [300, 900]) * .012 * langsam(d, .6, 0, 1)


def grillen(d):
    t = zeit(d)
    return sum(np.sin(2 * np.pi * f * t) * (np.sin(2 * np.pi * 29 * t + i) > 0) * (np.sin(2 * np.pi * w * t + 2 * i) > .1) for i, (f, w) in enumerate(((4180, 1.15), (4460, .83), (3890, 1.42)))) * .014


def leier(d):
    """Verstimmte Drehorgel: eigene, ausgewuerfelte Tonfolge, die ungleichmaessig laeuft"""
    x, t, i = np.zeros(int((d + 2) * R)), 0.0, 0
    folge = Z.choice([392, 466, 523, 554, 622, 698], 16)
    while t < d:
        f, l = folge[i % 16] * (1 + .010 * np.sin(t * 1.9)), .75
        q = zeit(l)
        k = sum(np.sin(2 * np.pi * f * v * q + .25 * np.sin(2 * np.pi * 6.5 * q)) * p for v, p in ((1, 1), (2.01, .45), (3.02, .22), (.5, .30))) * huelle(l, .015, .22)
        a = int(t * R)
        x[a:a + len(k)] += k
        t += .27 * (1 + .16 * np.sin(t * .8)) * (2 if i % 8 == 7 else 1)
        i += 1
    return filt(x[:int(d * R)], 'band', [300, 3400]) * .040


def feuerwerk(d):
    """Fernes Silvester: viele dumpfe Schlaege und Knistern, ungleichmaessig verteilt"""
    x = np.zeros(int((d + 2) * R))
    for a in np.sort(Z.uniform(0, d, int(d * 5))):
        l = Z.uniform(.35, .9)
        k = (filt(rausch(l), 'low', Z.uniform(140, 420)) * 1.6 + filt(rausch(l), 'band', [1800, 6000]) * .10 * (Z.random(int(l * R)) < .02) * 5) * huelle(l, .006, Z.uniform(.08, .22)) * Z.uniform(.15, 1)
        x[int(a * R):int(a * R) + len(k)] += k
    return x[:int(d * R)] * .30


def wunderkerze(d):
    """Zischen und Prasseln direkt vor dem Gesicht"""
    funken = np.zeros(int(d * R))
    funken[Z.integers(0, len(funken) - 9, int(d * 90))] = Z.uniform(.2, 1, int(d * 90))
    return filt(rausch(d), 'high', 4200) * .040 * langsam(d, .12, .5, 1) + filt(funken, 'band', [2200, 9000]) * 1.3


BETT = {'feuerwerk': feuerwerk, 'wunderkerze': wunderkerze, 'leier': leier, 'motor': motor, 'regen': regen, 'brumm': brumm, 'leere': leere, 'funk': funkrauschen, 'wind': wind, 'wasser': wasser, 'grillen': grillen}


def ton_kurz(f, s, ab):
    t = zeit(s)
    return (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * huelle(s, .004, ab)


def gong():
    x = np.zeros(int(1.7 * R))
    for a, f in ((0, 784), (.34, 622)):
        k = ton_kurz(f, 1.3, .30)
        x[int(a * R):int(a * R) + len(k)] += k
    return x


def atem():
    ein, aus = filt(rausch(.85), 'band', [900, 3600]) * np.sin(np.pi * zeit(.85) / .85) ** 1.5, filt(rausch(1.15), 'band', [350, 1700]) * huelle(1.15, .12, .38) * 1.5
    return np.concatenate([ein * .7, np.zeros(int(.10 * R)), aus])


def knarz(s=.95):
    t = zeit(s)
    ph = np.cumsum(38 + 34 * np.sin(np.pi * t / s) + 9 * np.sin(2 * np.pi * 3.1 * t)) / R
    puls = np.diff(np.floor(ph), prepend=0)
    return filt(puls * Z.uniform(.4, 1, len(t)), 'band', [260, 1900]) * np.sin(np.pi * t / s) ** .6


def tritt():
    t = zeit(.7)
    return einschlag(58, .7) + sum(np.sin(2 * np.pi * f * t) * np.exp(-t / a) * p for f, a, p in ((183, .11, .5), (407, .07, .35), (668, .05, .25)))


def blasen(s=1.3, n=26):
    x = np.zeros(int((s + .2) * R))
    for a in np.sort(Z.uniform(0, s, n)):
        l = Z.uniform(.03, .09)
        t = zeit(l)
        k = np.sin(2 * np.pi * (Z.uniform(260, 620) * t + Z.uniform(1500, 5200) * t * t)) * np.sin(np.pi * t / l) * Z.uniform(.3, 1)
        x[int(a * R):int(a * R) + len(k)] += k
    return x


def atemgeraet():
    ein = filt(rausch(1.0), 'band', [1100, 4200]) * np.minimum(1, zeit(1.0) / .06) * np.minimum(1, (1.0 - zeit(1.0)) / .10)
    b = blasen(1.0, 30)
    return np.concatenate([ein * .45, np.zeros(int(.25 * R)), b / np.abs(b).max() * .8])


def klopf():
    """Schlag gegen ein langes Rohr: dumpf, mit wanderndem Nachhall"""
    t = zeit(1.1)
    rohr = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / a) * p for f, a, p in ((112, .20, .8), (231, .16, .5), (389, .11, .35), (742, .05, .22)))
    return einschlag(64, 1.1) * .8 + rohr + filt(rausch(1.1), 'band', [500, 2600]) * np.exp(-t / .012) * .8


def rakete():
    """Pfeifend nach oben, wird leiser und duenner"""
    t = zeit(1.0)
    ph = 2 * np.pi * np.cumsum(900 + 1500 * (t / 1.0) ** .7 + 40 * np.sin(2 * np.pi * 31 * t)) / R
    return (np.sin(ph) * .35 + filt(rausch(1.0), 'high', 2600)) * huelle(1.0, .03, .38)


def knall():
    """Rakete platzt: Druck, dann Knistern, das herunterrieselt"""
    t = zeit(1.8)
    riesel = filt(rausch(1.8) * (Z.random(len(t)) < .012) * 9, 'band', [2000, 9000]) * np.exp(-((t - .55) / .38) ** 2)
    return einschlag(52, 1.8) + filt(rausch(1.8), 'low', 900) * np.exp(-t / .07) * 1.4 + riesel * .5


def stich():
    """Der Schreck: schriller Missklang mit hartem Anschlag, dazu ein Druck im Bauch"""
    t = zeit(1.5)
    x = sum(np.sign(np.sin(2 * np.pi * f * (1 + .006 * np.sin(2 * np.pi * 7 * t + i)) * t)) for i, f in enumerate((739, 784, 831, 1109, 1175, 1568)))
    return filt(x, 'band', [600, 5200]) * .16 * np.exp(-t / .42) + einschlag(41, 1.5) * 1.2 + filt(rausch(1.5), 'band', [900, 6000]) * np.exp(-t / .05)


def kirchenglocke():
    """Schwere, leicht verstimmte Glocke: Anschlag, tiefer Unterton, langes Nachschwingen"""
    return glocke(104, 4.5) + .5 * glocke(105.3, 4.5) + .35 * einschlag(52, 4.5) + filt(rausch(4.5), 'band', [900, 4200]) * np.exp(-zeit(4.5) / .018) * .5


def haps():
    """Ein riesiger Biss: erst Knacken und Splittern, dann der Schlag der Kiefer"""
    x = einschlag(38, 2.2) * .9
    for a in np.sort(Z.random(16)) * .34:
        n = int(.05 * R)
        x[int(a * R):int(a * R) + n] += filt(rausch(.05), 'band', [500, 5200])[:n] * np.exp(-np.arange(n) / R / .010) * (.35 + .5 * Z.random())
    return x


KLANG = {
    'haps': haps,
    'kirchenglocke': kirchenglocke,
    'stich': stich,
    'rakete': rakete, 'knall': knall,
    'klopf': klopf,
    'donner': donner, 'zisch': lambda: filt(rausch(.9), 'high', 2300) * huelle(.9, .03, .22), 'schlag': lambda: einschlag(46, 1.6), 'tief': lambda: einschlag(33, 3),
    'piep': lambda: ton_kurz(988, .35, .07), 'cluster': lambda: cluster(1.5, [622, 659, 698, 932]) * huelle(1.5, .02, .5), 'gong': gong, 'schalter': schalter,
    'knirsch': lambda: filt(rausch(.4), 'band', [280, 2100]) * huelle(.4, .03, .08) * np.where(Z.random(int(.4 * R)) < .5, 1, .2), 'funk': lambda: funkrauschen(.6) * huelle(.6, .01, .25),
    'atem': atem, 'knarz': knarz, 'tritt': tritt, 'blasen': blasen, 'atemgeraet': atemgeraet, 'unterglocke': lambda: filt(glocke(147, 5), 'low', 700),
}


def tonspur(stimme, plan):
    k, d = plan['klang'], plan['dauer'] + .6
    b = Mischung(d)
    n, t = b.n, np.arange(b.n) / R
    kurve = lambda p: np.interp(t, [x[0] for x in p], [x[1] for x in p])
    ruhe = np.ones(n)
    for a, e in k.get('stille', []):                       # kurz die Luft anhalten
        ruhe = np.minimum(ruhe, np.interp(t, [a - .05, a, e, e + .08], [1, .06, .06, 1]))
    for art, p in k['bett'].items():
        for seite in (0, 1):
            x = BETT[art](d + .1)[:n]
            b.x[:, seite] += x * kurve(p) * ruhe
    steig = kurve(k['steig'])
    ph = 2 * np.pi * np.cumsum(36.7 * (1 + .12 * steig)) / R
    b.x += ((np.sin(ph) + .5 * np.sin(1.5 * ph + np.sin(.7 * t)) + .35 * np.sin(2.02 * ph)) * (.060 + .10 * steig) * np.interp(t, [0, .8], [0, 1]) * ruhe)[:, None]
    for z, art, laut, *mehr in k['ereignisse']:
        seite, dauer = (mehr + [0, 0])[:2]
        if art == 'anlauf':                                # rueckwaerts anschwellendes Rauschen bis zum Schreck
            s = max(.3, dauer)
            x = filt(rausch(s), 'band', [250, 3500]) * np.linspace(0, 1, int(s * R)) ** 3
        else:
            x = KLANG[art]()
        b.rein(z, x / (np.abs(x).max() + 1e-9), laut, seite)
    for a, e in k.get('totenstill', []):                   # schneidet auch jeden Nachhall ab
        b.x *= np.interp(t, [a - .012, a, e, e + .03], [1, 0, 0, 1])[:, None]
    a, e = k['herz']
    z = a
    while z < e:                                           # Herz wird lauter und schneller
        q = (z - a) / (e - a)
        b.rein(z, herz(), .16 + .36 * q)
        z += .92 - .42 * q
    return abmischen(b, stimme, d, k['steig'][-1][0])
