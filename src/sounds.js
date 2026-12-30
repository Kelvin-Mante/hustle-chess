// To change a sound, replace its file in src/audio (same name)
import move from './audio/chik.wav'
import capture from './audio/capture.wav'
import check from './audio/start.wav'
import castle from './audio/slam.wav'
import promote from './audio/promote.wav'
import start from './audio/start.wav'
import end from './audio/end.wav'
import low from './audio/low.wav'
import slam from './audio/slam.wav'

const files = { move, capture, check, castle, promote, start, end, low, slam }
const buffers = {}
let audio
let muted = false

// browsers only allow sound after a tap, so this runs on the first one
export function unlockSounds() {
  if (audio) return audio.resume()
  audio = new AudioContext()
  for (const [name, url] of Object.entries(files)) {
    buffers[name] = fetch(url)
      .then((r) => r.arrayBuffer())
      .then((data) => audio.decodeAudioData(data))
  }
}

export function setMuted(value) {
  muted = value
}

export async function playSound(name) {
  if (muted) return
  unlockSounds()
  const source = audio.createBufferSource()
  source.buffer = await buffers[name]
  source.connect(audio.destination)
  source.start()
}
