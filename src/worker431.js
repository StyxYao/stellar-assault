import { bake431 } from './bank431.js'
const data = bake431(48000)
self.postMessage(data, data.clips.flatMap(([, , planes]) => planes.map((p) => p.buffer)))
