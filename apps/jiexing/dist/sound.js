"use strict";

// Notes use eighth-note units, chord degrees, octave shifts, lengths and stereo positions.
const relayReplies = {
  visitor0: {wave:"triangle", attack:.024, cutoff:1380, gain:.077, overtone:.12,
    notes:[[0,1,0,.69,-.16], [.45,2,0,.57,.04], [1.15,1,0,.69,-.12], [1.60,0,12,1.10,.14]]},
  visitor1: {wave:"sine", attack:.023, cutoff:2160, gain:.064, overtone:.22,
    notes:[[0,1,12,1.00,-.48], [.48,3,12,1.14,.47], [1.08,2,12,1.00,-.48], [1.56,4,12,1.30,.47]]},
  visitor2: {wave:"triangle", attack:.105, cutoff:1470, gain:.069, overtone:.13,
    notes:[[0,0,12,1.48,-.22], [.68,1,12,1.57,0], [1.42,4,12,1.95,.24]]},
  visitor3: {wave:"sine", attack:.145, cutoff:1020, gain:.091, overtone:.27,
    notes:[[0,2,0,1.90,.20], [.86,1,0,1.92,.02], [1.78,0,0,2.64,-.20]]},
  visitor4: {wave:"triangle", attack:.019, cutoff:1240, gain:.080, overtone:.10,
    notes:[[0,1,0,.40,-.17], [.44,1,0,.36,.10], [.94,2,0,.57,-.08], [1.70,0,12,1.30,.12]]},
  visitor5: {wave:"sine", attack:.021, cutoff:1880, gain:.073, overtone:.21,
    notes:[[0,1,12,.70,-.40], [.52,3,12,.78,-.24], [1.45,4,12,.72,.37], [2.02,2,12,1.40,.19]]},
  visitor6: {wave:"sine", attack:.105, cutoff:1520, gain:.070, overtone:.14, radioEcho:true,
    notes:[[0,2,12,1.42,-.12], [1.16,1,12,1.36,.12], [2.34,0,12,2.04,-.06]]},
  visitor7: {wave:"triangle", attack:.134, cutoff:1120, gain:.077, overtone:.25,
    notes:[[0,0,0,1.74,-.22], [.66,2,0,1.85,-.08], [1.42,4,0,1.76,.18], [2.21,3,0,2.04,.12]]}
};

// The same three scale degrees keep their identity as the accompaniment opens up.
// Each row is one bar. A negative degree is a rest.
const relayTheme = [
  [[-1,-1,1,-1,-1,3,-1,-1], [-1,-1,1,-1,-1,3,-1,2]],
  [[-1,-1,1,-1,-1,3,-1,2], [-1,1,-1,-1,3,-1,2,-1]],
  [[-1,1,-1,3,-1,4,-1,2], [-1,-1,1,-1,3,-1,2,-1]]
];
const relayCues = {
  aim:[[0,2,12,.034,.58]],
  launch:[[0,1,0,.11,.65], [.085,3,0,.085,.80]],
  pass:[[0,1,12,.11,1], [.12,3,12,.10,1.12]],
  perfect:[[0,1,12,.11,.95], [.115,3,12,.105,1.02], [.235,4,12,.09,1.45]],
  linked:[[0,2,12,.094,.84], [.13,4,12,.091,.98], [.32,1,24,.069,1.24]],
  streak:[[0,1,12,.083,.72], [.095,3,12,.079,.80], [.25,4,12,.078,.96], [.44,2,24,.062,1.36]],
  branch:[[0,0,0,.102,.76], [.17,2,12,.083,.91], [.35,4,12,.078,1.08], [.62,1,24,.064,1.46]],
  miss:[[0,2,0,.083,.85], [.19,0,0,.075,1.05]],
  finish:[[0,0,12,.10,1.30], [.18,2,12,.095,1.35], [.38,4,12,.085,1.60]]
};

class RelaySound {
  constructor(muted) {
    this.muted = muted;
    this.active = false;
    this.unlocked = false;
    this.ctx = null;
    this.voices = new Set();
    this.halfBeat = 60 / 76 / 2;
    this.chords = [
      [50, 57, 61, 64, 66],
      [47, 54, 57, 61, 62],
      [43, 50, 54, 57, 59],
      [45, 52, 54, 59, 61]
    ];
    this.step = 0;
    this.generation = 0;
    this.cueEnd = 0;
    this.tailTimer = null;
    this.modalQueue = [];
    this.pendingCues = new Set();
    this.modalPending = false;
    this.modalOwner = "";
    this.lastTap = -1;
    this.arrangement = 0;
    this.chain = 0;
    this.holding = false;
  }

  create() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    let ctx;
    try {
      try { ctx = new Audio({latencyHint: "interactive"}); }
      catch (_) { ctx = new Audio(); }
      const mix = ctx.createGain();
      const music = ctx.createGain();
      const bus = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const repeats = ctx.createGain();
      const wet = ctx.createGain();
      const compressor = ctx.createDynamicsCompressor();
      filter.type = "lowpass";
      filter.frequency.value = 1510;
      filter.Q.value = .48;
      repeats.gain.value = .27;
      wet.gain.value = .23;
      bus.gain.value = 0;
      music.gain.value = this.holding ? .46 : 1;
      compressor.threshold.value = -18;
      compressor.knee.value = 14;
      compressor.ratio.value = 3;
      music.connect(mix); mix.connect(bus);
      mix.connect(filter);
      wet.connect(bus);
      repeats.connect(filter);
      bus.connect(compressor);
      compressor.connect(ctx.destination);
      this.ctx = ctx;
      this.mix = mix;
      this.music = music;
      this.bus = bus;
      this.echoFilter = filter;
      this.wet = wet;
      this.repeats = repeats;
      return true;
    } catch (_) {
      if (ctx && ctx.close) ctx.close().catch(() => {});
      return false;
    }
  }

  connectEcho() {
    if (this.echo) return;
    let line;
    try {
      line = this.ctx.createDelay(1);
      line.delayTime.value = this.halfBeat * .75;
      this.echoFilter.connect(line);
      line.connect(this.wet);
      line.connect(this.repeats);
      this.echo = line;
    } catch (_) {
      this.echoFilter.disconnect();
      if (line) line.disconnect();
    }
  }

  canPlay() {
    if (this.muted || document.hidden) return false;
    const activation = navigator.userActivation;
    if (activation && !activation.hasBeenActive && !activation.isActive) return false;
    this.unlocked = true;
    return !!this.ctx || this.create();
  }

  whenRunning(generation, ready, failed) {
    const current = () => generation === this.generation && !this.muted && !document.hidden;
    const resume = () => {
      if (!current()) return;
      if (this.ctx.state === "running") ready();
      else this.ctx.resume().then(() => { if (current()) ready(); }, () => { if (current()) failed(); });
    };
    if (this.suspension) this.suspension.then(resume);
    else resume();
  }

  wake() {
    if (!this.canPlay()) return;
    if (this.tailTimer !== null || this.modalOwner) this.clearVoices();
    if (this.active && this.ctx.state === "running" && !this.suspension) return;
    this.active = true;
    const generation = ++this.generation;
    const ready = () => {
      if (generation !== this.generation || !this.active || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      this.connectEcho();
      this.origin = now + .035 - this.step * this.halfBeat;
      this.next = now + .035;
      this.bus.gain.cancelScheduledValues(now);
      this.bus.gain.setValueAtTime(0, now);
      this.bus.gain.linearRampToValueAtTime(.8, now + .14);
      this.tick();
      for (const cue of this.pendingCues) this.cue(cue);
      this.pendingCues.clear();
    };
    this.whenRunning(generation, ready, () => { this.active = false; this.pendingCues.clear(); });
  }

  clearVoices() {
    if (this.tailTimer !== null) clearTimeout(this.tailTimer);
    this.tailTimer = null;
    this.cueEnd = 0;
    this.pendingCues.clear();
    this.modalQueue.length = 0; this.modalPending = false; this.modalOwner = ""; this.lastTap = -1;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.bus.gain.cancelScheduledValues(now);
    this.bus.gain.setValueAtTime(0, now);
    this.voices.forEach(voice => { try { voice.stop(now); } catch (_) {} });
    // A suspended delay retains samples. Disconnect it before the next downbeat.
    if (this.echo) {
      this.echoFilter.disconnect(); this.echo.disconnect(); this.echo = null;
    }
    this.step -= this.step % 8;
    this.next = undefined;
  }

  stir(knock) {
    if (Number.isInteger(knock) && knock >= 1 && knock <= 3) this.modalSound("stir",-1,knock);
  }

  engineTest(trail) {
    this.modalSound("engine",-1,trail);
  }

  beanPops(when,fixedChord) {
    const second=when+.115;
    this.voice((fixedChord || this.chordAt(when))[0]+12,when,.14,.052,"sine",.014,-.16,980);
    this.voice((fixedChord || this.chordAt(second))[1]+12,second,.18,.043,"sine",.02,.17,1210);
    this.cueEnd=Math.max(this.cueEnd,when+.30);
  }

  trailReply(id,when,fixedChord) {
    const disc=StarDuets.discs[id];
    if (!disc || !this.ctx) return;
    if (when===undefined) {
      if (!this.active || this.ctx.state!=="running") return;
      when=this.ctx.currentTime+.025;
    }
    // A short answer in the station's own instrument leaves the gate melody audible.
    const reply=relayReplies["visitor"+disc.pair[0]];
    const notes=reply.notes;
    for (let i=0;i<2;i++) {
      const [,degree,octave,duration,pan]=notes[i];
      const at=when+(.47+i*.56)*this.halfBeat;
      const chord=fixedChord || this.chordAt(at);
      this.replyTone(reply,chord[degree]+octave,at,Math.min(.40,duration*this.halfBeat),pan,.33);
    }
  }

  postcard(index, kind="preview", step) {
    if (!Number.isInteger(index) || !relayReplies["visitor"+index] ||
        (kind !== "preview" && kind !== "note" && kind !== "finish")) return;
    this.modalSound(kind,index,Number.isInteger(step) ? step : -1);
  }

  modalSound(kind,index,step) {
    if (!this.canPlay()) return;
    const owner=kind==="note" ? "duet-notes" : kind+index;
    const finishDuet=kind==="finish" && this.modalOwner==="duet-notes";
    // A page can replace a phrase while resume() is still pending. Individual
    // taps in the same book or pot keep their tiny overlapping releases.
    if (this.active || (!finishDuet && (owner!==this.modalOwner || kind==="preview" || kind==="finish"))) this.clearVoices();
    this.active = false;
    this.modalOwner=owner;
    if (this.modalQueue.length < 8) this.modalQueue.push({kind,index,step});
    if (this.modalPending) return;
    this.modalPending = true;
    if (this.tailTimer !== null) { clearTimeout(this.tailTimer); this.tailTimer = null; }
    const generation = ++this.generation;
    this.whenRunning(generation, () => {
      this.modalPending = false;
      this.connectEcho();
      const now = this.ctx.currentTime;
      this.bus.gain.cancelScheduledValues(now);
      this.bus.gain.setTargetAtTime(.70, now, .015);
      const chord = this.chords[Math.floor(this.step / 8) % this.chords.length];
      for (const event of this.modalQueue.splice(0)) {
        const gap=event.kind==="stir" ? .085 : event.kind==="finish" ? this.halfBeat*.45 : .042;
        const when=Math.max(now+.012,this.lastTap+gap);
        if (event.kind==="note" && when>now+.17) continue;
        this.lastTap=when;
        this.playModal(event,when,chord);
      }
      this.ringOut();
    }, () => { this.modalPending=false; this.modalQueue.length=0; this.modalOwner=""; });
  }

  playModal(event,when,chord) {
    const {kind,index,step}=event;
    if (kind==="engine") {
      this.voice(chord[1],when,.46,.038,"sine",.10,-.12,820);
      const launch=when+.54, gate=when+1.28;
      this.voice(chord[0],launch,.48,.065,"triangle",.065,0,880);
      if (step===4) this.beanPops(launch,chord);
      this.bell(chord[2]+12,gate,.042,.55,.14);
      this.trailReply(step,gate,chord);
      this.cueEnd=Math.max(this.cueEnd,gate+.55);
      return;
    }
    if (kind === "stir") {
      const note=chord[step-1]+12, pan=(step-2)*.19;
      this.bell(note,when,.084,.49,pan);
      if (step === 3) this.bell(chord[4]+12,when+this.halfBeat*.50,.061,.76,.12);
      this.cueEnd=Math.max(this.cueEnd,when+(step===3 ? this.halfBeat*.50+.76 : .49));
      return;
    }
    const reply=relayReplies["visitor"+index];
    if (kind === "preview") {
      this.playReply(reply,when,chord);
    } else if (kind === "note") {
      const note=reply.notes[Math.max(0,step)%reply.notes.length];
      this.replyTone(reply,chord[note[1]]+note[2],when,Math.min(.72,note[3]*this.halfBeat),note[4],1);
    } else {
      const other=relayReplies["visitor"+(step>=0 && step<8 && step!==index ? step : (index+4)%8)];
      this.replyTone(reply,chord[1]+12,when,.59,-.31,.9);
      this.replyTone(other,chord[3]+12,when+this.halfBeat*.68,.68,.30,.87);
      const end=when+this.halfBeat*1.55;
      this.replyTone(reply,chord[0]+12,end,1.05,-.20,.74);
      this.replyTone(other,chord[4]+12,end+.036,1.17,.20,.70);
    }
  }

  sleep() {
    this.active = false;
    this.generation++;
    this.clearVoices();
    if (!this.ctx) return;
    if (!this.suspension && this.ctx.state !== "closed") {
      const pending = this.ctx.suspend().catch(() => {});
      this.suspension = pending;
      pending.then(() => { if (this.suspension === pending) this.suspension = null; });
    }
  }

  ringOut() {
    if (!this.ctx || this.ctx.state !== "running" || this.muted || document.hidden) {
      this.sleep();
      return;
    }
    if (this.tailTimer !== null) return;
    this.active = false;
    this.next = undefined;
    this.pendingCues.clear();
    const generation = ++this.generation;
    const now = this.ctx.currentTime;
    const fadeAt = Math.max(now, this.cueEnd + this.halfBeat * .75);
    this.bus.gain.setTargetAtTime(0, fadeAt, .055);
    this.tailTimer = setTimeout(() => {
      if (this.generation === generation) this.sleep();
    }, Math.ceil((fadeAt + .35 - now) * 1000));
  }

  setMute(muted) {
    this.muted = muted;
    if (muted) this.sleep();
    else this.wake();
  }

  chordAt(time) {
    const step = this.origin===undefined ? this.step : Math.max(0, Math.floor((time - this.origin) / this.halfBeat));
    return this.chords[Math.floor(step / 8) % this.chords.length];
  }

  setFlight(index,chain,holding) {
    const focused=!!holding;
    this.chain=chain;
    this.arrangement=index>=12 ? 2 : index>=4 ? 1 : 0;
    if (this.holding===focused) return;
    this.holding=focused;
    if (this.music) this.music.gain.setTargetAtTime(focused ? .46 : 1,this.ctx.currentTime,focused ? .055 : .19);
  }

  voice(note, when, length, gain, wave, attack, pan, cutoff, output=this.mix) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const position = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    osc.type = wave;
    osc.frequency.value = 440 * Math.pow(2, (note - 69) / 12);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, when);
    filter.frequency.exponentialRampToValueAtTime(cutoff * .58, when + length);
    filter.Q.value = .48;
    amp.gain.setValueAtTime(.0001, when);
    amp.gain.exponentialRampToValueAtTime(gain, when + attack);
    amp.gain.exponentialRampToValueAtTime(.0001, when + length);
    osc.connect(filter);
    filter.connect(amp);
    if (position) {
      position.pan.value = pan;
      amp.connect(position);
      position.connect(output);
    } else amp.connect(output);
    this.voices.add(osc);
    osc.onended = () => {
      this.voices.delete(osc);
      osc.disconnect(); filter.disconnect(); amp.disconnect();
      if (position) position.disconnect();
    };
    osc.start(when);
    osc.stop(when + length + .018);
  }

  bell(note, when, gain, length, pan, output=this.mix) {
    this.voice(note, when, length, gain, "sine", .028, pan, 2150,output);
    this.voice(note + 12, when, length * .56, gain * .16, "triangle", .018, pan * .65, 1830,output);
  }

  tick() {
    if (!this.active || !this.ctx || this.ctx.state !== "running" || this.next === undefined) return;
    const now = this.ctx.currentTime;
    if (this.next < now - this.halfBeat) {
      this.step = Math.ceil((now - this.origin) / this.halfBeat);
      this.next = this.origin + this.step * this.halfBeat;
    }
    while (this.next <= now + .1) {
      const time = Math.max(now + .008, this.next);
      const beat = this.step % 8;
      const bar=Math.floor(this.step/8), chord=this.chords[bar%this.chords.length], section=this.arrangement;
      if (!beat) {
        [0, 1, 2, 4].forEach((n, i) => {
          this.voice(chord[n], time + .024*i, 8*this.halfBeat + .85, i === 0 ? .065 : .034,
            i === 2 ? "triangle" : "sine", .63, (i-1.5)*.26, 1380,this.music);
        });
        this.voice(chord[0]-12, time, section ? 1.57 : 2.8, .073, "sine", .18, 0, 710,this.music);
      }
      if (section && (beat===3 || beat===6)) {
        const note=beat===3 ? chord[1]-12 : chord[4]-24;
        this.voice(note,time,beat===3 ? .84 : .65,beat===3 ? .048 : .036,"triangle",.085,0,690,this.music);
      }
      if (section===2 && (beat===2 || beat===4 || beat===7) && !this.holding) {
        const degree=beat===4 ? 1 : 0;
        this.voice(chord[degree],time,.42,.026,"sine",.093,beat===4 ? .16 : -.14,850,this.music);
      }
      const degree=relayTheme[section][bar%2][beat];
      if (degree>=0 && !(this.holding && beat===7)) {
        const volume=beat===7 ? .024 : .044;
        this.bell(chord[degree]+12,time,volume,section===2 ? 1.05 : 1.38,degree===1 ? -.36 : .40,this.music);
      }
      this.step++;
      this.next = this.origin + this.step * this.halfBeat;
    }
  }

  replyTone(reply,note,when,length,pan,level) {
    const gain=reply.gain*level, attack=Math.min(reply.attack,length*.47);
    this.voice(note,when,length,gain,reply.wave,attack,pan,reply.cutoff);
    this.voice(note+12,when+.008,length*.68,gain*reply.overtone,"sine",attack*.82,pan*.82,reply.cutoff*1.15);
    this.cueEnd=Math.max(this.cueEnd,when+length);
  }

  playReply(reply,first,fixedChord) {
    for (const [offset,degree,octave,duration,pan] of reply.notes) {
      const when=first+offset*this.halfBeat, length=duration*this.halfBeat;
      const chord=fixedChord || this.chordAt(when);
      this.replyTone(reply,chord[degree]+octave,when,length,pan,1);
      if (reply.radioEcho) {
        const back=when+this.halfBeat*1.72, returnChord=fixedChord || this.chordAt(back);
        this.voice(returnChord[degree]+octave,back,length*.95,reply.gain*.24,"sine",.14,-pan+.22,1010);
        this.cueEnd=Math.max(this.cueEnd,back+length*.95);
      }
    }
  }

  cue(kind) {
    if (!this.ctx || !this.active) return;
    if (this.ctx.state !== "running" || this.next === undefined) {
      if (kind==="launch" || kind==="beans") this.pendingCues.add(kind);
      return;
    }
    const now = this.ctx.currentTime + .012;
    if (kind==="beans") {
      this.beanPops(now);
      return;
    }
    const reply = relayReplies[kind];
    if (reply) {
      const subdivision = this.halfBeat / 8;
      const first = this.origin + Math.ceil((now - this.origin) / subdivision) * subdivision;
      this.playReply(reply,first);
      return;
    }
    const color=kind==="perfect" && this.chain>=6 ? "streak" : kind==="perfect" && this.chain>=3 ? "linked" : kind;
    (relayCues[color] || []).forEach(([offset, n, octave, volume, length], i) => {
      const t = now + offset;
      this.cueEnd = Math.max(this.cueEnd, t + length);
      this.bell(this.chordAt(t)[n] + octave, t, volume, length, i % 2 ? .25 : -.18);
    });
  }
}
