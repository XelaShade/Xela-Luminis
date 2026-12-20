// Minimal DOM harness. Only synthetic data is used.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const elements = {}
class Element {
  style = {}
  append() {}
  add() {}
  click() { this.onclick?.() }
  reportValidity() { return true }
}
let output
const context = {
  TextEncoder, TextDecoder, Blob, Option: Element, setTimeout() {},
  URL: { createObjectURL(blob) { output = blob; return 'blob:test' } },
  document: {
    createElement: () => new Element(),
    getElementById: id => elements[id] ??= new Element()
  }
}
const html = fs.readFileSync('builder/material.html', 'utf8')
vm.runInNewContext(html.split('<script>')[1].split('</script>')[0], context)

async function select(bytes) {
  elements.file.files = [{
    name: 'mt_c9999f9999_iri_a.mtrl', size: bytes.length,
    arrayBuffer: () => Uint8Array.from(bytes).buffer
  }]
  await elements.file.onchange()
}
async function test() {
  assert.equal(elements.build.disabled, true)
  const data = Buffer.alloc(60)
  data.writeUInt16LE(60, 4)
  data.writeUInt16LE(12, 8)
  data.write('iris.shpk', 16)
  data.writeUInt16LE(12, 28)
  data.writeUInt16LE(1, 32)
  data.writeUInt32LE(0x38a64362, 40)
  data.writeUInt16LE(12, 46)
  data.writeFloatLE(0.5, 48)
  await select(data)
  assert.equal(elements.build.disabled, false)
  const path = elements.path.value
  elements.path.value = path.replace('/f9999/', '/f9998/')
  elements.build.click()
  assert.equal(output, undefined)
  elements.path.value = path
  elements.build.click()
  fs.writeFileSync(process.argv[2], Buffer.from(await output.arrayBuffer()))
  data.writeUInt32LE(0x8f6498d1, 40)
  await select(data)
  assert.equal(elements.build.disabled, true)
  await select(data.subarray(0, 5))
  assert.equal(elements.build.disabled, true)
}
test().catch(error => { console.error(error); process.exitCode = 1 })
