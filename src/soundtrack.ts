/** A tiny four-channel tracker with synthesized percussion and game cues. */
class SodaSound {
  private audio?: AudioContext
  private master?: GainNode
  private noise?: AudioBuffer
  private chip?: PeriodicWave
  private voices = new Set<AudioScheduledSourceNode>()
  private song?: GainNode
  private clock?: number
  private zone = -1
  private rush = false
  private position = 0
  private next = 0
  private recent = new Map<string, number>()

  get enabled(): boolean {
    return this.audio !== undefined
  }

  toggle(): void {
    if (this.audio) return this.stop()
    try {
      const a = (this.audio = new AudioContext())
      const out = (this.master = a.createGain())
      out.gain.value = 0.5
      out.connect(a.destination)
      // Round the sharpest pulse-wave harmonics for small phone speakers.
      this.chip = a.createPeriodicWave(
        new Float32Array(8),
        new Float32Array([0, 1, 0.12, 0.29, 0, 0.11, 0, 0.05]),
      )
      const samples = (this.noise = a.createBuffer(1, Math.ceil(0.25 * a.sampleRate), a.sampleRate))
      const data = samples.getChannelData(0)
      let last = 0
      for (let i = 0; i < data.length; i++) {
        const sample = Math.random() - 0.5
        data[i] = sample - last
        last = sample
      }
      void a.resume().catch(() => {
        if (this.audio === a) this.stop()
      })
      this.fx('ready')
    } catch {
      this.stop()
    }
  }

  pause(): void {
    if (this.clock !== undefined) window.clearInterval(this.clock)
    this.clock = undefined
    const bus = this.song
    if (bus && this.audio) {
      const now = this.audio.currentTime
      bus.gain.cancelScheduledValues(now)
      bus.gain.setTargetAtTime(0, now, 0.006)
      window.setTimeout(() => bus.disconnect(), 50)
    }
    this.song = undefined
  }

  stop(): void {
    this.pause()
    const a = this.audio
    this.audio = this.master = this.chip = this.noise = undefined
    this.voices.clear()
    this.recent.clear()
    this.zone = -1
    if (a && a.state !== 'closed') void a.close().catch(() => {})
  }

  private hz(key: number) {
    return 440 * 2 ** ((key - 69) / 12)
  }

  private voice(
    bus: GainNode,
    type: 'chip' | 'noise' | 'triangle' | 'sine',
    when: number,
    duration: number,
    volume: number,
    from: number,
    to = from,
  ) {
    const a = this.audio
    if (!a || this.voices.size >= (bus === this.master ? 32 : 19)) return
    let source: AudioScheduledSourceNode
    if (type === 'noise') {
      const burst = a.createBufferSource()
      burst.buffer = this.noise!
      burst.playbackRate.value = from
      source = burst
    } else {
      const osc = a.createOscillator()
      if (type === 'chip') osc.setPeriodicWave(this.chip!)
      else osc.type = type
      osc.frequency.setValueAtTime(from, when)
      if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, when + duration * 0.85)
      source = osc
    }
    const amp = a.createGain()
    amp.gain.setValueAtTime(0, when)
    amp.gain.linearRampToValueAtTime(volume, when + 0.005)
    if (type !== 'noise') amp.gain.linearRampToValueAtTime(volume * 0.65, when + duration * 0.42)
    amp.gain.exponentialRampToValueAtTime(0.0001, when + duration)
    source.connect(amp).connect(bus)
    this.voices.add(source)
    source.onended = () => {
      source.disconnect()
      amp.disconnect()
      this.voices.delete(source)
    }
    source.start(when)
    source.stop(when + duration + 0.003)
  }

  // Chords, bass and a call-and-response lead, indexed in sixteenth notes.
  private readonly chords = [
    [60, 64, 67, 71],
    [57, 60, 64, 67],
    [53, 57, 60, 64],
    [55, 59, 62, 65],
    [50, 53, 57, 60],
    [52, 56, 59, 62],
    [52, 55, 59, 62],
  ]
  private readonly progression = [
    [0, 1, 2, 3, 0, 6, 2, 3],
    [1, 2, 0, 3, 1, 4, 2, 5],
    [1, 1, 2, 5, 4, 2, 5, 5],
  ]
  private readonly phrases = [
    [76, 0, 0, 79, 0, 81, 0, 79, 0, 0, 76, 0, 72, 0, 74, 0],
    [76, 0, 0, 72, 0, 69, 0, 0, 0, 0, 72, 0, 76, 0, 79, 0],
    [77, 0, 76, 0, 72, 0, 0, 69, 0, 0, 72, 0, 76, 0, 77, 0],
    [74, 0, 0, 71, 0, 67, 0, 0, 74, 0, 0, 79, 0, 0, 0, 0],
    [69, 0, 0, 76, 0, 72, 0, 0, 79, 0, 76, 0, 72, 0, 0, 76],
    [76, 0, 0, 71, 0, 68, 0, 0, 0, 71, 0, 76, 0, 80, 0, 0],
    [79, 0, 0, 76, 0, 71, 0, 0, 0, 74, 0, 76, 0, 71, 0, 0],
  ]

  music(zone: number, rush: boolean): void {
    const a = this.audio
    if (!a || !this.master) return
    zone = Math.max(0, Math.min(2, Math.floor(zone)))
    if (this.zone !== zone) {
      this.zone = zone
      this.position = 0
    }
    this.rush = rush
    if (this.song) return
    this.song = a.createGain()
    this.song.gain.value = 0.65
    this.song.connect(this.master)
    this.next = a.currentTime + 0.01
    this.schedule()
    this.clock = window.setInterval(() => this.schedule(), 36)
  }

  private schedule() {
    const a = this.audio,
      bus = this.song
    if (!a || !bus || a.state === 'closed') return
    // Discard missed beats on a stalled frame instead of playing a backlog.
    if (this.next < a.currentTime) this.next = a.currentTime + 0.004
    while (this.next < a.currentTime + 0.115) {
      const t = this.next,
        z = this.zone,
        beat = this.position % 16,
        bar = this.position >> 4
      const length = 15 / ([123, 134, 148][z] + (this.rush ? 16 : 0))
      const id = this.progression[z][bar],
        chord = this.chords[id]
      const note = this.phrases[id][beat]
      if (note) {
        const key = bar === 7 && beat >= 12 ? (z === 0 ? 74 : 80) : note
        this.voice(bus, 'chip', t, length * (beat % 4 === 0 ? 2.2 : 1.4), 0.094, this.hz(key))
        if (this.rush) this.voice(bus, 'sine', t + 0.03, 0.128, 0.06, this.hz(key + 12))
      }
      if ([0, 3, 6, 8, 11, 14].includes(beat)) {
        const bass = chord[0] - 24 + (beat === 6 ? 7 : beat === 3 || beat === 11 ? 12 : 0)
        this.voice(bus, 'triangle', t, 1.88 * length, 0.23, this.hz(bass))
      }
      if (beat % 4 === 2 || ((this.rush || z > 0) && beat % 4 === 1)) {
        const arp = chord[[0, 2, 1, 3][((beat >> 2) + (beat % 4 === 1 ? 1 : 0)) & 3]]
        this.voice(bus, 'triangle', t, 0.115, 0.078, this.hz(arp + 12))
      }
      if (beat % 8 === 0 || beat === 10 || (z === 2 && beat === 6))
        this.voice(bus, 'sine', t, 0.125, 0.25, 154, 49)
      if (beat % 8 === 4 || (bar % 4 === 3 && beat === 15)) {
        this.voice(bus, 'noise', t, 0.115, 0.136, 0.38)
        this.voice(bus, 'triangle', t, 0.083, 0.109, 215, 118)
      }
      if (beat % 2 === 0 || (this.rush && beat % 4 === 3))
        this.voice(bus, 'noise', t, beat === 14 ? 0.094 : 0.044, beat % 4 === 2 ? 0.077 : 0.04, 1.1)
      this.position = (this.position + 1) % 128
      this.next += length
    }
  }

  fx(name: string, tier = 1): void {
    const a = this.audio,
      bus = this.master
    if (!a || !bus) return
    const now = a.currentTime
    if (now - (this.recent.get(name) ?? -1) < (name === 'shot' ? 0.085 : 0.04)) return
    this.recent.set(name, now)
    const tune = (pitches: number[], step = 0.07, volume = 0.124) => {
      pitches.forEach((key, i) =>
        this.voice(bus, 'chip', now + i * step, step * 1.65, volume, this.hz(key)),
      )
    }
    switch (name) {
      case 'ready':
        tune([72, 79], 0.055, 0.09)
        break
      case 'start':
        tune([60, 67, 72, 76], 0.066)
        break
      case 'jump':
        this.voice(bus, 'triangle', now, 0.167, 0.23, 262, 685)
        break
      case 'double':
        this.voice(bus, 'chip', now, 0.126, 0.102, 466, 932)
        tune([76, 83], 0.065, 0.069)
        break
      case 'dash':
        this.voice(bus, 'noise', now, 0.18, 0.23, 0.44)
        this.voice(bus, 'triangle', now, 0.16, 0.24, 610, 88)
        break
      case 'can': {
        const pitch = [64, 67, 69, 72, 74, 76, 79, 81, 84, 86][
          Math.min(9, Math.max(0, Math.round(tier) - 1))
        ]
        this.voice(bus, 'sine', now, 0.16, 0.23, this.hz(pitch))
        this.voice(bus, 'triangle', now + 0.032, 0.12, 0.104, this.hz(pitch + 12))
        break
      }
      case 'star':
        tune([72, 79, 83, 88], 0.056)
        break
      case 'heart':
        tune([67, 72, 76, 79, 76], 0.082)
        break
      case 'hit':
        this.voice(bus, 'chip', now, 0.28, 0.175, 200, 49)
        this.voice(bus, 'noise', now, 0.19, 0.19, 0.18)
        break
      case 'smash':
        this.voice(bus, 'noise', now, 0.14, 0.29, 0.33)
        this.voice(bus, 'sine', now, 0.12, 0.34, 283, 68)
        break
      case 'rush':
        tune([55, 60, 64, 67, 72, 76, 79, 84], 0.052)
        break
      case 'shot':
        this.voice(bus, 'triangle', now, 0.094, 0.15, 884, 233)
        break
      case 'ice':
        this.voice(bus, 'noise', now, 0.2, 0.17, 0.82)
        tune([95, 90, 83], 0.058, 0.075)
        break
      case 'lock':
        tune([64, 64, 71], 0.22, 0.085)
        break
      case 'beam':
        this.voice(bus, 'chip', now, 0.22, 0.14, 540, 68)
        this.voice(bus, 'noise', now, 0.2, 0.16, 0.65)
        break
      case 'phase':
        tune([45, 52, 57, 60, 64, 69], 0.089, 0.106)
        break
      case 'bossHit':
        this.voice(bus, 'noise', now, 0.21, 0.3, 0.19)
        this.voice(bus, 'chip', now, 0.21, 0.18, 244, 53)
        tune([67, 72], 0.05, 0.082)
        break
      case 'stage':
        tune([64, 67, 69, 72, 76, 79], 0.079)
        break
      case 'win':
        tune([60, 64, 67, 72, 76, 79, 76, 79, 84], 0.115)
        break
      case 'over':
        tune([69, 67, 64, 60, 57, 52, 45], 0.14)
        break
    }
  }
}
