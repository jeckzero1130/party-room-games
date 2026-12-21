"""홍보 영상용 오디오 합성 (외부 음원 없음, 저작권 문제 없음).

- 효과음: 웹사이트 src/lib/audio.ts 의 playSfx 레시피(오실레이터 주파수·길이·게인)를 그대로 옮겨 합성
  + 영상 전용 효과음(휙 전환음, 팝, 클릭, 불 끄기/켜기, 반짝)
- 배경음: 120 BPM 오리지널 일렉트로 팝 루프 30초 (C–G–Am–F)

실행: python3 scripts/make-audio.py  →  public/audio/*.wav
"""
import os
import wave

import numpy as np

SR = 48000
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'audio')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)


def save(name, x, stereo=None):
    if stereo is None:
        stereo = np.stack([x, x], axis=1)
    peak = np.max(np.abs(stereo)) or 1
    stereo = stereo / peak * 0.89  # -1 dBFS
    data = (stereo * 32767).astype('<i2')
    with wave.open(os.path.join(OUT, f'{name}.wav'), 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


def osc(kind, freq, n, phase0=0.0):
    f = np.broadcast_to(np.asarray(freq, dtype=float), (n,))
    ph = phase0 + np.cumsum(f) / SR
    ph = ph % 1.0
    if kind == 'sine':
        return np.sin(2 * np.pi * ph)
    if kind == 'square':
        return np.where(ph < 0.5, 1.0, -1.0)
    if kind == 'sawtooth':
        return 2 * ph - 1
    if kind == 'triangle':
        return 1 - 4 * np.abs(ph - 0.5)
    raise ValueError(kind)


def lowpass(x, cutoff):
    """1차 저역통과 (cutoff 는 상수 또는 샘플별 배열)"""
    c = np.broadcast_to(np.asarray(cutoff, dtype=float), x.shape)
    a = 1 - np.exp(-2 * np.pi * c / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc)
        y[i] = acc
    return y


def lp_fast(x, cutoff):
    a = 1 - np.exp(-2 * np.pi * cutoff / SR)
    from itertools import accumulate
    return np.fromiter(accumulate(x, lambda acc, v: acc + a * (v - acc)), float, len(x))


# ───────── 사이트와 같은 tone() ─────────
def tone_into(buf, freq, start, dur, kind='sine', gain=0.25):
    s0 = int(start * SR)
    n = int((dur + 0.05) * SR)
    t = np.arange(n) / SR
    env = np.where(
        t < 0.01,
        0.0001 * (gain / 0.0001) ** (t / 0.01),
        gain * (0.0001 / gain) ** np.clip((t - 0.01) / max(dur - 0.01, 1e-3), 0, 1),
    )
    env[t > dur] = 0
    seg = osc(kind, freq, n) * env
    if kind in ('square', 'sawtooth'):
        seg = lp_fast(seg, 6000)
    buf[s0 : s0 + n] += seg[: len(buf) - s0]


def site_sfx(kind):
    buf = np.zeros(int(2.0 * SR))
    T = lambda *a: tone_into(buf, *a)  # noqa: E731
    if kind == 'correct':
        T(880, 0, 0.12, 'triangle'); T(1320, 0.1, 0.22, 'triangle')
    elif kind == 'wrong':
        T(220, 0, 0.18, 'sawtooth', 0.15); T(160, 0.15, 0.3, 'sawtooth', 0.15)
    elif kind == 'pass':
        T(520, 0, 0.1, 'sine', 0.15); T(390, 0.08, 0.14, 'sine', 0.15)
    elif kind == 'tick':
        T(1000, 0, 0.09, 'square', 0.12)
    elif kind == 'go':
        T(1500, 0, 0.45, 'square', 0.18)
    elif kind == 'end':
        T(660, 0, 0.18, 'square', 0.16); T(520, 0.2, 0.18, 'square', 0.16); T(390, 0.4, 0.5, 'square', 0.16)
    elif kind == 'reveal':
        T(400, 0, 0.6, 'sine', 0.12); T(800, 0.05, 0.6, 'sine', 0.08)
    elif kind == 'drum':
        for i in range(8):
            T(110 + i * 8, i * 0.08, 0.07, 'triangle', 0.25)
    elif kind == 'fanfare':
        for i, f in enumerate([523, 659, 784, 1047]):
            T(f, i * 0.12, 0.3, 'triangle', 0.2)
        T(1047, 0.5, 0.7, 'triangle', 0.2)
    nz = np.nonzero(np.abs(buf) > 1e-4)[0]
    return buf[: nz[-1] + 2400]


# ───────── 영상 전용 효과음 ─────────
def whoosh():
    n = int(0.55 * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    cut = 400 + 5200 * np.sin(np.pi * t / t[-1]) ** 2
    x = lowpass(noise, cut) - lowpass(noise, cut * 0.25)
    env = np.sin(np.pi * t / t[-1]) ** 1.6
    pan = np.linspace(-0.8, 0.8, n)
    x = x * env
    return x, np.stack([x * (1 - pan) / 2 * 1.4, x * (1 + pan) / 2 * 1.4], axis=1)


def pop():
    n = int(0.14 * SR)
    t = np.arange(n) / SR
    f = 300 + 700 * np.exp(-t / 0.025)
    return osc('sine', f, n) * np.exp(-t / 0.04) * np.minimum(1, t / 0.002)


def click():
    n = int(0.05 * SR)
    t = np.arange(n) / SR
    return (0.6 * osc('sine', 2200, n) * np.exp(-t / 0.008) + 0.4 * rng.standard_normal(n) * np.exp(-t / 0.003))


def lights_off():
    n = int(0.6 * SR)
    t = np.arange(n) / SR
    thump = osc('sine', 40 + 90 * np.exp(-t / 0.06), n) * np.exp(-t / 0.18)
    sw = np.zeros(n)
    sw[: int(0.02 * SR)] = click()[: int(0.02 * SR)]
    down = osc('triangle', 600 * np.exp(-t / 0.15) + 120, n) * np.exp(-t / 0.2) * 0.3
    return thump + 0.5 * sw + down


def lights_on():
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    sw = np.zeros(n)
    sw[: int(0.02 * SR)] = click()[: int(0.02 * SR)]
    rise = sum(osc('sine', f * (1 + 0.6 * (1 - np.exp(-t / 0.08))), n) for f in (523, 784, 1047)) * np.exp(-t / 0.35) * 0.25
    return 0.6 * sw + rise


def shimmer():
    n = int(1.4 * SR)
    buf = np.zeros(n)
    for i, f in enumerate([1047, 1319, 1568, 2093, 2637]):
        s0 = int(i * 0.07 * SR)
        m = n - s0
        t = np.arange(m) / SR
        buf[s0:] += osc('triangle', f, m) * np.exp(-t / 0.35) * 0.22
    return buf


def typing():
    n = int(1.0 * SR)
    buf = np.zeros(n)
    for k in range(14):
        s0 = int((k * 0.07 + rng.uniform(0, 0.015)) * SR)
        c = click() * rng.uniform(0.4, 0.8)
        buf[s0 : s0 + len(c)] += c[: n - s0]
    return buf


# ───────── 배경음악 ─────────
def bgm(seconds=30.0, bpm=120):
    n = int(seconds * SR)
    beat = 60 / bpm
    t = np.arange(n) / SR
    L = np.zeros(n)
    R = np.zeros(n)

    def add(x, s0, gain=1.0, pan=0.0):
        s0 = int(s0 * SR)
        if s0 >= n:
            return
        x = x[: n - s0]
        L[s0 : s0 + len(x)] += x * gain * (1 - pan)
        R[s0 : s0 + len(x)] += x * gain * (1 + pan)

    def midi(m):
        return 440 * 2 ** ((m - 69) / 12)

    # C – G – Am – F
    chords = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]
    roots = [36, 31, 33, 29]
    bars = int(seconds / (4 * beat))
    full_from, full_to = 2, bars - 1  # 1~2마디 인트로, 마지막 마디 아웃트로

    # 킥
    kn = int(0.32 * SR)
    kt = np.arange(kn) / SR
    kick = osc('sine', 45 + 110 * np.exp(-kt / 0.035), kn) * np.exp(-kt / 0.13)
    kick[: int(0.003 * SR)] += rng.standard_normal(int(0.003 * SR)) * 0.3
    # 클랩
    cn = int(0.22 * SR)
    ct = np.arange(cn) / SR
    cnoise = rng.standard_normal(cn)
    clap = (cnoise - lp_fast(cnoise, 900)) * (np.exp(-ct / 0.06) + 0.6 * np.exp(-np.maximum(ct - 0.012, 0) / 0.05) * (ct > 0.012))
    # 하이햇
    hn = int(0.05 * SR)
    ht = np.arange(hn) / SR
    hnoise = rng.standard_normal(hn)
    hat = (hnoise - lp_fast(hnoise, 7000)) * np.exp(-ht / 0.012)

    duck = np.ones(n)
    for b in range(bars * 4):
        bt = b * beat
        bar = b // 4
        if full_from <= bar < full_to or (bar == full_to and b % 4 == 0):
            add(kick, bt, 0.9)
            s0 = int(bt * SR)
            m = min(int(0.4 * SR), n - s0)
            duck[s0 : s0 + m] = np.minimum(duck[s0 : s0 + m], 1 - 0.55 * np.exp(-np.arange(m) / SR / 0.11))
        if full_from <= bar < full_to:
            if b % 4 in (1, 3):
                add(clap, bt, 0.35)
            add(hat, bt + beat / 2, 0.16, 0.3)
            if bar >= 4:
                add(hat, bt + beat / 4, 0.06, -0.3)
                add(hat, bt + 3 * beat / 4, 0.06, -0.3)
        # 인트로 마지막 박: 필인
        if bar == full_from - 1 and b % 4 == 3:
            for k in range(4):
                add(clap, bt + k * beat / 4, 0.12 + 0.06 * k)

    # 패드 (디튠 톱니 + 저역통과)
    pad = np.zeros(n)
    for bar in range(bars):
        ch = chords[bar % 4]
        s0 = int(bar * 4 * beat * SR)
        m = min(int(4 * beat * SR) + int(0.3 * SR), n - s0)
        tt = np.arange(m) / SR
        env = np.minimum(1, tt / 0.25) * np.exp(-np.maximum(tt - 4 * beat, 0) / 0.1)
        v = sum(osc('sawtooth', midi(p) * d, m) for p in ch for d in (0.996, 1.004))
        pad[s0 : s0 + m] += v * env
    pad = lp_fast(pad, 1500) * 0.05

    # 베이스 (8분 오프비트 펌핑)
    bass = np.zeros(n)
    for bar in range(full_from, full_to):
        r = roots[bar % 4]
        for k in range(8):
            s0 = int((bar * 4 * beat + k * beat / 2) * SR)
            m = int(beat / 2 * SR)
            tt = np.arange(m) / SR
            note = r + (12 if k % 2 else 0)
            bass[s0 : s0 + m] += (osc('sawtooth', midi(note), m) + 0.6 * osc('sine', midi(note), m)) * np.exp(-tt / 0.16)
    bass = lp_fast(bass, 700) * 0.32

    # 아르페지오 플럭 (16분)
    arp = np.zeros(n)
    for bar in range(bars):
        if bar == bars - 1:
            break
        ch = chords[bar % 4]
        pat = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 24, ch[0] + 24, ch[2] + 12, ch[1] + 12, ch[2] + 12]
        for k in range(16):
            s0 = int((bar * 4 * beat + k * beat / 4) * SR)
            m = int(0.22 * SR)
            tt = np.arange(m) / SR
            p = pat[k % 8]
            arp[s0 : s0 + m] += (osc('square', midi(p), m) * 0.5 + osc('triangle', midi(p), m)) * np.exp(-tt / 0.07)
    arp = lp_fast(arp, 3800) * 0.07
    arp_d = np.zeros(n)
    dly = int(beat * 0.75 * SR)
    arp_d[dly:] = arp[:-dly] * 0.35

    # 리드 (후반 8마디)
    lead = np.zeros(n)
    mel = [72, 74, 76, 79, 76, 74, 72, 74, 71, 72, 74, 71, 69, 71, 72, 76]
    for bar in range(6, full_to):
        for k in range(4):
            idx = ((bar - 6) * 4 + k) % len(mel)
            s0 = int((bar * 4 * beat + k * beat) * SR)
            m = int(beat * 0.9 * SR)
            tt = np.arange(m) / SR
            vib = 1 + 0.004 * np.sin(2 * np.pi * 5.5 * tt)
            lead[s0 : s0 + m] += osc('triangle', midi(mel[idx]) * vib, m) * np.minimum(1, tt / 0.02) * np.exp(-tt / 0.35)
    lead = lead * 0.11

    # 마지막 마디: 화음 히트 + 크래시
    end_t = full_to * 4 * beat
    m = n - int(end_t * SR)
    tt = np.arange(m) / SR
    hit = sum(osc('sawtooth', midi(p) * d, m) for p in [48, 60, 64, 67, 72] for d in (0.995, 1.005)) * np.exp(-tt / 0.9)
    hit = lp_fast(hit, 2400) * 0.06
    crash_n = rng.standard_normal(m)
    crash = (crash_n - lp_fast(crash_n, 5000)) * np.exp(-tt / 0.8) * 0.12

    music_l = (pad + bass) * duck + arp + arp_d * 0.6 + lead
    music_r = (pad + bass) * duck + arp * 0.8 + arp_d + lead
    L += music_l
    R += music_r
    s0 = int(end_t * SR)
    L[s0:] += hit + crash
    R[s0:] += hit + crash * 0.9

    # 페이드
    fade_in = np.minimum(1, t / 0.4)
    fade_out = np.clip((seconds - t) / 1.6, 0, 1)
    L *= fade_in * fade_out
    R *= fade_in * fade_out
    st = np.tanh(np.stack([L, R], axis=1) * 1.4) / np.tanh(1.4)
    return st


if __name__ == '__main__':
    for k in ['correct', 'pass', 'tick', 'go', 'end', 'reveal', 'drum', 'fanfare']:
        save(k, site_sfx(k))
    mono, st = whoosh()
    save('whoosh', mono, st)
    save('pop', pop())
    save('click', click())
    save('lights-off', lights_off())
    save('lights-on', lights_on())
    save('shimmer', shimmer())
    save('typing', typing())
    save('bgm', None, bgm())
    print('ok', sorted(os.listdir(OUT)))
