import { readFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'dsh-tsinghua-student-ppt'
export const inject = ['skills']

const entry = new URL('./skills/tsinghua-student-ppt/SKILL.md', import.meta.url)
const path = fileURLToPath(entry)
const skill = 'tsinghua-student-ppt'

// Both hosts use the same file. Only the two single-line fields shipped here are supported.
function definition() {
  const raw = readFileSync(entry, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  const parts = /^---\nname: ([\w-]+)\ndescription: ([^\n]+)\n---\n+([\s\S]+)$/.exec(raw)
  if (!parts || parts[1] !== skill || !parts[3].trim()) throw new Error('Invalid bundled SKILL.md')
  const summary = {
    name: skill, description: parts[2].trim(), provider: name, source: 'bundled',
    path, resourceBase: { kind: 'directory', path: dirname(path) },
    invocation: { modelInvocable: true, userInvocable: true },
  }
  return {
    candidate: { ...summary, rank: 600, locator: entry.href },
    body: { ...summary, content: parts[3].trim() },
  }
}

export function apply(ctx) {
  const { candidate, body } = definition()
  ctx.skills.registerProvider(() => ({
    name,
    async list() { return [candidate] },
    async get(found) {
      if (found.name === skill && found.locator === entry.href) return body
    },
  }))
}
