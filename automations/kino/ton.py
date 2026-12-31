"""Tonspur fuer den Kurzfilm: Regen, Grollen, Schalter, Herzschlag, Glocke - alles berechnet, keine fremde Musik.
ton.py stimme.mp3 plan.json ziel.wav   (plan.json kommt vom Film: dauer, schnitt, marken)"""
import json
import os
import subprocess
import sys

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

R = 48000
Z = np.random.default_rng(3)


def filt(x, art, f, n=2):
    return sosfilt(butter(n, f, art, fs=R, output='sos'), x)


def rausch(s):
    return Z.standard_normal(int(s * R))


def huelle(s, an, ab):
    t = np.arange(int(s * R)) / R
    return np.minimum(1, t / max(an, 1e-4)) * np.exp(-np.maximum(0, t - an) / ab)


class Mischung:
    def __init__(self, dauer):
        self.n = int(dauer * R)
        self.x = np.zeros((self.n, 2))

    def rein(self, t, klang, laut=1.0, seite=0.0):
        i, k = int(t * R), np.asarray(klang)
        if i < 0:
            k, i = k[-i:], 0
        k = k[:max(0, self.n - i)]
        self.x[i:i + len(k), 0] += k * laut * np.sqrt((1 - seite) / 2) * 1.414
        self.x[i:i + len(k), 1] += k * laut * np.sqrt((1 + seite) / 2) * 1.414


def einschlag(tief=42, s=2.6):
    t = np.arange(int(s * R)) / R
    f = tief * (1 + 1.6 * np.exp(-t * 18))
    return np.tanh(2.2 * np.sin(2 * np.pi * np.cumsum(f) / R) * np.exp(-t * 2.0)) * 0.8 + filt(rausch(s), 'low', 240) * np.exp(-t * 5) * 0.9


def donner(s=4.0):
    k = filt(rausch(s), 'low', 170, 3) * 5 * huelle(s, 0.03, 0.9)
    r = np.interp(np.arange(len(k)), np.linspace(0, len(k), 40), Z.uniform(0.3, 1, 40))
    return k * r + filt(rausch(s), 'band', [300, 2500]) * huelle(s, 0.004, 0.10) * 0.7


def schalter():
    s = 0.5
    k = filt(rausch(s), 'band', [900, 5200]) * huelle(s, 0.0005, 0.006) * 2.4
    t = np.arange(int(s * R)) / R
    return k + np.sin(2 * np.pi * 145 * t) * huelle(s, 0.001, 0.035) * 0.8 + np.sign(np.sin(2 * np.pi * 100 * t)) * huelle(s, 0.004, 0.06) * 0.06


def herz():
    t = np.arange(int(0.5 * R)) / R
    s = lambda a, f: np.where(t > a, np.sin(2 * np.pi * f * (t - a)) * np.exp(-(t - a) * 22), 0)
    return s(0, 52) + 0.7 * s(0.17, 44)


def glocke(f=196, s=6):
    t = np.arange(int(s * R)) / R
    return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t / d) for k, a, d in [(0.5, .5, 3.2), (1, 1, 2.2), (1.19, .6, 1.6), (1.5, .35, 1.3), (2, .5, 1.0), (2.74, .3, .6), (3.76, .2, .4)]) * np.minimum(1, t / 0.002) * 0.4


def cluster(s, toene, heller=1.0):
    t = np.arange(int(s * R)) / R
    x = sum(np.sin(2 * np.pi * (f + 0.6 * np.sin(2 * np.pi * (0.23 + i * 0.07) * t + i)) * t + 2.0 * np.sin(2 * np.pi * f * 1.003 * t) * heller * t / s) for i, f in enumerate(toene))
    return x / len(toene)


def tonspur(stimme, plan):
    d, c, m = plan['dauer'] + 0.6, plan['schnitt'], plan['marken']
    b, n = Mischung(d), int(d * R)
    t = np.arange(n) / R
    innen = lambda a, e: np.interp(t, [a - .05, a, e, e + .05], [0, 1, 1, 0])
    flur, zimmer = innen(c['flur'], c['letztes']), innen(c['gesicht'], d)
    # Regen: draussen offen, drinnen dumpf
    for seite in (0, 1):
        offen = filt(rausch(d), 'band', [500, 9000])[:n] * 0.050 + filt(rausch(d), 'low', 500)[:n] * 0.05
        b.x[:, seite] += offen * (1 - 0.93 * flur) * (1 - 0.72 * zimmer) + filt(offen, 'low', 420) * (flur + zimmer) * 1.2
        tropf = np.zeros(n)
        tropf[Z.integers(0, n - 9, int(d * 16))] = Z.uniform(0.3, 1, int(d * 16))
        b.x[:, seite] += filt(tropf, 'band', [1500, 6000]) * 1.6 * (1 - flur)
    # Grundton: wird unmerklich hoeher und dichter
    steig = np.interp(t, [0, c['letztes'], c['hinter'], c['schluss'], d], [0, .15, .75, 1, 1])
    ph = 2 * np.pi * np.cumsum(36.7 * (1 + 0.12 * steig)) / R
    grund = (np.sin(ph) + 0.5 * np.sin(1.5 * ph + np.sin(0.7 * t)) + 0.35 * np.sin(2.02 * ph)) * (0.075 + 0.09 * steig)
    stille = np.interp(t, [c['schluss'] - .06, c['schluss'], m['uhr']['an'], m['uhr']['an'] + .1], [1, .06, .06, 1])   # Luft anhalten vor "drei Uhr"
    b.x += (grund * np.interp(t, [0, .8], [0, 1]) * stille)[:, None]
    # Neonroehren im Flur
    brumm = filt(np.sign(np.sin(2 * np.pi * 100 * t)) + 0.4 * rausch(d)[:n], 'band', [180, 3800]) * 0.035
    zuck = np.repeat(np.where(Z.random(int(d * 24) + 2) < .18, .25, 1), R // 24)[:n]
    b.x += (brumm * flur * zuck)[:, None]
    for i in range(9):
        z = c['flur'] + 0.35 + i * 0.6
        if z < c['letztes'] - .1:
            b.rein(z, filt(rausch(.3), 'low', 300) * huelle(.3, .004, .05) * 2.0 + filt(rausch(.3), 'band', [900, 2600]) * huelle(.3, .01, .03) * .15, .22, .3 * (-1) ** i)
    # Schnitte, Blitze, Schalter
    b.rein(0.12, donner(), .20)
    b.rein(c['nah'], einschlag(46), .34)
    b.rein(m['nie']['an'] - .1, donner(3), .24, -.3)
    b.rein(c['flur'], einschlag(38, 1.6), .22)
    b.rein(c['letztes'], einschlag(41), .30)
    b.rein(m['jemand']['an'], donner(3.5), .26, .3)
    b.rein(m['aus']['an'] + .05, schalter(), .55)
    for i in range(11):
        f = m['zwoelf']['aus'] + .1 + (m['gez']['aus'] - .1 - m['zwoelf']['aus'] - .1) * i / 10
        b.rein(f, schalter(), .22 + .02 * i, -.6 + .12 * i)
    b.rein(m['mehr']['an'] - .1, schalter(), .5)
    # Herzschlag wird schneller
    z = c['schulter']
    while z < c['schluss']:
        q = (z - c['schulter']) / (c['schluss'] - c['schulter'])
        b.rein(z, herz(), .22 + .36 * q)
        z += .92 - .42 * q
    b.rein(c['gesicht'], einschlag(48, 1.8), .30)
    # Anlauf rueckwaerts, dann die Gestalt
    lauf = c['hinter'] - c['gesicht'] + .3
    b.rein(c['hinter'] - lauf, filt(rausch(lauf), 'band', [250, 3500]) * np.linspace(0, 1, int(lauf * R)) ** 3, .22)
    s = c['schluss'] - c['hinter']
    b.rein(c['hinter'], cluster(s, [311, 329.6, 349, 466, 494]) * np.linspace(.15, 1, int(s * R)) ** 1.5, .20)
    b.rein(m['steht']['an'] - .1, einschlag(34, 3), .50)
    b.rein(m['einer']['an'], cluster(1.4, [622, 659, 698, 932]) * huelle(1.4, .02, .5), .16)
    b.rein(m['uhr']['an'] + .05, schalter(), .75)
    b.rein(m['uhr']['an'] + .08, einschlag(33, 3), .62)
    b.rein(m['uhr']['aus'] + .55, glocke(), .34)
    return abmischen(b, stimme, d, c['hinter'])


def mit_pausen(x, pausen):
    """Kunstpausen: an jeder Stelle weich ausblenden, Stille einfuegen, weich einblenden"""
    teile, vorher, k = [], 0, int(.012 * R)
    for z, d in pausen:
        i = int(z * R)
        s = x[vorher:i].copy()
        if len(s) > k:
            s[-k:] *= np.linspace(1, 0, k)
        teile += [s, np.zeros(int(round(d * R)))]
        vorher = i
    rest = x[vorher:].copy()
    if teile and len(rest) > k:
        rest[:k] *= np.linspace(0, 1, k)
    return np.concatenate([*teile, rest])


def abmischen(b, stimme, d, nah):
    """Hall, Pegel, Stimme: ab `nah` steht die Stimme in einem groesseren Raum."""
    n, t = b.n, np.arange(b.n) / R
    # Hall aus Rauschen: ein Raum fuer alles
    h = np.stack([filt(rausch(2.4), 'band', [150, 4500]) * np.exp(-np.arange(int(2.4 * R)) / R * 2.6) for _ in (0, 1)], 1)
    h /= np.sqrt((h ** 2).sum(0))
    b.x += np.stack([fftconvolve(b.x[:, k], h[:, k])[:n] for k in (0, 1)], 1) * .30
    b.x *= .062 / np.sqrt(np.mean(b.x ** 2))      # Bett rund 8 dB unter der Stimme, beim Sprechen noch leiser
    # Stimme: nah und trocken, Bett weicht aus
    v = np.zeros(n)
    v[:min(n, len(stimme))] = stimme[:n]
    v = filt(v, 'high', 75)
    v = v / (np.sqrt(np.mean(v[np.abs(v) > .02] ** 2)) + 1e-9) * .16 if np.abs(v).max() > .02 else v
    pegel = np.sqrt(np.maximum(0, filt(v ** 2, 'low', 6, 1)))
    b.x *= (1 - .52 * np.clip(pegel / .10, 0, 1))[:, None]
    raum = np.stack([fftconvolve(v, h[:, k])[:n] for k in (0, 1)], 1)
    fluester = np.interp(t, [nah - .05, nah + .05], [.05, .22])
    aus = b.x + v[:, None] + raum * fluester[:, None]
    return np.tanh(aus * np.interp(t, [0, .03, d - .8, d], [0, 1, 1, 0])[:, None] * 1.15)


if __name__ == '__main__':
    roh = subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    film = json.load(open(sys.argv[2], encoding='utf8'))
    if film.get('klang'):                         # neue Filme bringen ihre Geraeusch-Liste selbst mit
        import klang
        tonspur = klang.tonspur
    sprache, pausen = np.frombuffer(roh, np.float32).astype(float), os.path.join(os.path.dirname(sys.argv[1]), 'pausen.json')
    if os.path.exists(pausen):
        sprache = mit_pausen(sprache, json.load(open(pausen, encoding='utf8')))
    aus = tonspur(sprache, film)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '2', '-i', '-', '-af', f'loudnorm=I=-14:TP=-1.5:LRA=11,aresample={R},alimiter=limit=0.72:level=disabled', '-ar', str(R), sys.argv[3]], input=aus.astype(np.float32).tobytes(), check=True)
    print(f'Ton: {len(aus) / R:.1f} s')
