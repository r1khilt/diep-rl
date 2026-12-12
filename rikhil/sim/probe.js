import { readFileSync } from 'node:fs'
import { measure, compare } from './measure.js'

const [name = 'coast', settings = '{}', reference] = process.argv.slice(2)
const trace = measure(name, JSON.parse(settings))
if (reference) {
  const result = compare(trace, JSON.parse(readFileSync(reference, 'utf8')))
  console.log(JSON.stringify({ name, profile: trace.profile, result }, null, 2))
} else {
  console.log(JSON.stringify(trace, null, 2))
}
