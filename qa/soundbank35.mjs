import { readFileSync } from 'node:fs'
const bank = readFileSync('classic/src/legacy/sfx-extra.js', 'utf8')
const extra = JSON.parse(bank.slice(bank.indexOf('{'), bank.lastIndexOf('}') + 1))
export const assets = {}
for (const key of ['p_missile', 'b_charge', 'laser_fire', 'pickup_real'])
  assets['extra-' + key] = 'data:audio/mpeg;base64,' + extra[key]
for (const key of [
  'extra-e_hit',
  'extra-b_hit',
  'extra-boom',
  'aegis-cannon',
  'extra-p_normal',
  'missile-c',
  'heavy-missile-a',
])
  assets[key] =
    'data:audio/mpeg;base64,' + readFileSync('classic/assets/audio/' + key + '.mp3').toString('base64')
