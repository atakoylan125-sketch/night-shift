import assert from 'node:assert/strict'

// Navigation goes to GitHub. Every asset must still load from the guest copy.
export function guestAssets(html) {
  const assets = [], links = []
  for (const [tag, element, value] of html.matchAll(/<([a-z][\w-]*)\b[^>]*?\s(?:src|href)="([^"]+)"[^>]*>/gi)) {
    if (element.toLowerCase() === 'a') {
      links.push(value)
      assert.match(tag, /\starget="_blank"/)
      assert.match(tag, /\srel="[^"]*\bnoopener\b[^"]*"/)
      assert.match(tag, /\saria-label="[^"]*GitHub[^"]*"/i)
    } else {
      assert.doesNotMatch(value, /^(?:[a-z][\w+.-]*:|\/)/i)
      assets.push(value)
    }
  }
  assert.deepEqual(links, ['https://github.com/atakoylan125-sketch/night-shift'])
  assert.ok(assets.some(path => path.split('?')[0] === 'style.css'))
  return assets
}
