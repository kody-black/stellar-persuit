"""Original score "After the Rain". Optional offline render using numpy, scipy and ffmpeg."""
import subprocess
from pathlib import Path
from functools import lru_cache

import numpy as np
from scipy import signal

SR = 32000
rng = np.random.default_rng(214)
TAU = 2*np.pi
out = Path(__file__).resolve().parents[1]/'public'


def filter_noise(t, frequency, mode):
    sos = signal.butter(2, frequency, mode, fs=SR, output='sos')
    return signal.sosfilt(sos, rng.normal(size=t.size))


@lru_cache(None)
def sample(kind, note, length):
    t = np.arange(round(SR*length))/SR
    f = 440*2**((note-69)/12)
    p = TAU*f*t
    tone = np.sin(p)
    attack, release = .008, .18
    if kind == 'felt':
        tone = sum(a*np.sin(p*k*(1+.00018*k*k))*np.exp(-t*(.82+.63*k))
                   for k, a in enumerate([0,1,.54,.23,.105,.12,.021,.023]) if k)
        tone += .29*np.sin(p*1.0028)*np.exp(-t*1.15)
        tone += filter_noise(t, 1350,'low')*.12*np.exp(-65*t)
    if kind == 'pad':
        # Slightly detuned bowed voices, each with a different slow vibrato.
        tone = np.zeros_like(p)
        for detune in [-.003,.001,.004]:
            v = p*(1+detune)+.15*np.sin(t*3+f)+rng.random()*TAU
            tone += (np.sin(v)+.26*np.sin(2*v)+.14*np.sin(3*v)+.04*np.sin(5*v))*.42
        attack,release=.7,.95
    if kind == 'glass':
        tone = np.sin(p+.77*np.sin(3.002*p)*np.exp(-9*t))*np.exp(-3.4*t)
        tone += .16*np.sin(2.003*p)*np.exp(-4*t)
    if kind == 'bass':
        tone = np.tanh(1.3*np.sin(p)+.38*np.sin(2*p)+.14*np.sin(3*p))*np.exp(-1.1*t)
        attack,release=.016,.09
    if kind == 'kick':
        tone = np.sin(TAU*(49*t + 2.85*(1-np.exp(-42*t))))*np.exp(-9*t)
        attack=.001
    if kind == 'snare':
        tone = (.4*np.sin(TAU*184*t)+filter_noise(t,[820,5800],'bandpass'))*np.exp(-18*t)
        attack=.002
    if kind == 'hat':
        tone = filter_noise(t,8100,'high')*np.exp(-43*t)
        attack=.001
    env=np.minimum(np.clip(t/attack,0,1),np.clip((length-t)/release,0,1))
    return (tone*env).astype(np.float32)


# Amaj9, E/G#, Bsus, C#m7, F#m9, Emaj9, Badd9, C#m9.
harmony = [(33,52,56,59,61,64),(32,52,56,59,64,71),(35,54,59,61,64,66),
           (37,52,56,59,61,68),(30,52,57,61,64,68),(28,51,54,56,59,64),
           (35,51,54,59,61,66),(37,51,52,56,59,64)]
theme = [
    [(0,76),(1.5,73),(2,71),(3,68)],
    [(.5,71),(1,76),(3,78)],
    [(0,76),(1,71),(1.75,73),(2.5,78)],
    [(0,80),(2.5,76),(3.5,71)],
    [(0,73),(1.5,69),(2.5,68),(3,66)],
    [(.5,68),(1,71),(2,76)],
    [(0,75),(1,73),(1.5,71),(2.5,66),(3.5,68)],
    [(0,73),(2,71),(3,68)]
]


def render(name, calm):
    beat = .75 if calm else .6
    bars = 8 if calm else 32
    size = round(bars*4*beat*SR)
    dry = np.zeros((size,2),np.float32)
    send = np.zeros_like(dry)

    def add(pos, kind, note, length, level, pan=0, wet=.3):
        s = sample(kind,note,length)
        stereo = (s[:,None]*np.sqrt([1-pan,1+pan])*level).astype(np.float32)
        start = round(pos*beat*SR)%size
        n = min(len(s),size-start)
        for bus, gain in [(dry,1),(send,wet)]:
            bus[start:start+n] += stereo[:n]*gain
            if n<len(s):
                bus[:len(s)-n] += stereo[n:]*gain

    for bar in range(bars):
        n = bar%8
        root,*chord = harmony[n]
        start = bar*4
        drums = 4<=bar<31 and bar not in [15,16,17] and not calm
        peak = bar>=20
        for j,key in enumerate(chord):
            add(start-.24+j*.04,'pad',key,beat*4+1.1,.086 if peak else .066,
                [-.6,.34,-.22,.68,.08][j],.46)
        add(start,'felt',root+12,3,.19,-.12)
        add(start,'bass',root,1.14 if drums else 2.4,.37 if drums else .22,wet=.04)
        for j,(offset,key) in enumerate(theme[n]):
            if calm and j%2: continue
            if 16<=bar<20:key-=12
            add(start+offset,'felt',key,2.8,.25 if j==0 else .2,.08,.62)
            if peak or calm:
                add(start+offset+.01,'glass',key+12,1.7,.047,-.38,.85)
        if not calm:
            pattern = [0,2,3,1,4,3,2,1] if n%2==0 else [1,2,4,3,1,3,2,0]
            for j,index in enumerate(pattern):
                if (bar<4 or bar in [16,17,31]) and j%2==0:continue
                add(start+j*.5,'glass',chord[index]+12,1.38,.089 if j%2 else .055,
                    (-1)**j*.48,.65)
        if drums:
            for b in [0,1.5,2.5,3.5]:
                if b:add(start+b,'bass',root+(12 if b==3.5 else 0),.28 if b!=1.5 else .56,.24,wet=.06)
            for b in ([0,1,2,3] if peak else [0,1.5,2.5]):
                add(start+b,'kick',0,.5,.72,wet=.018)
            for b in ([1,3] if bar>=8 else [2]):
                add(start+b+.018,'snare',0,.37,.25,.03,.24)
            for j in range(8):
                add(start+j*.5,'hat',0,.15,.075 if j%2 else .034,(-1)**j*.32,.08)
        if bar in [7,19,23,30] and not calm:
            noise = filter_noise(np.arange(SR*2),[1400,6700],'bandpass')
            dry[round((start+4)*beat*SR)-len(noise):round((start+4)*beat*SR)] += (noise*np.linspace(0,.065,len(noise))**1.2)[:,None]
    # Stereo dotted-eighth echoes and a diffuse, circular hall reverb.
    for c in range(2):
        for j in range(1,4):
            dry[:,c] += .37**j*np.roll(send[:,(c+j)%2],round(beat*.75*j*SR))
        t=np.arange(3*SR)/SR
        impulse=filter_noise(t,3900,'low')*np.exp(-2.4*t)*np.minimum(1,t*22)
        impulse/=np.linalg.norm(impulse)
        tail=signal.fftconvolve(send[:,c],impulse)*.96
        dry[:,c]+=tail[:size]
        dry[:len(tail)-size,c]+=tail[size:]
    dry=np.tanh(dry*1.28)*.86
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-',
                    '-b:a','144k','-metadata','title='+name,str(out/(name+'.mp3'))],input=dry.astype('<f4').tobytes(),check=True)


if __name__ == '__main__':
    render('after-rain',False)
    render('twin-lights',True)
