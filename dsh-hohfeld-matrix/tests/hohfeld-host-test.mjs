import assert from 'node:assert/strict'
import { ORDER, CONCEPTS, PAIRS, reference, checkPair, analyzeCase } from '../index.js'

// 1. Reference table integrity
const ref = reference()
assert.equal(ref.order.length, 8)
assert.equal(ref.concepts.length, 8)
assert.equal(ref.pairs.length, 4)
for (const k of ORDER) {
  const c = CONCEPTS[k]
  assert.ok(c.zh && c.en && c.meaning, `concept ${k} has label and meaning`)
  assert.equal(CONCEPTS[c.correlative].correlative, k, `correlative is involutive: ${k}`)
  assert.equal(CONCEPTS[c.opposite].opposite, k, `opposite is involutive: ${k}`)
  assert.notEqual(c.correlative, c.opposite)
}
assert.equal(reference('claimRight').correlative, 'duty')
assert.equal(reference('privilege').correlative, 'noRight')
assert.equal(reference('power').correlative, 'liability')
assert.equal(reference('immunity').correlative, 'disability')

// 2. Pair-level verdicts
assert.equal(checkPair('claimRight', 'duty').verdict, 'consistent')
assert.equal(checkPair('privilege', 'noRight').verdict, 'consistent')
assert.equal(checkPair('power', 'liability').verdict, 'consistent')
assert.equal(checkPair('immunity', 'disability').verdict, 'consistent')
assert.equal(checkPair('claimRight', 'privilege').verdict, 'conflict')
assert.equal(checkPair('claimRight', 'claimRight').verdict, 'mismatch')

// 3. Default teaching case: four primary entitlements of 甲
const land = {
  title: '甲的土地案',
  facts: [
    { id: 'L1', holder: '甲', kind: 'claimRight', matter: '乙进入甲的土地', note: '排除他人占有' },
    { id: 'L2', holder: '甲', kind: 'privilege', matter: '甲自己进入该土地' },
    { id: 'L3', holder: '甲', kind: 'power', matter: '许可乙进入或转让该土地' },
    { id: 'L4', holder: '甲', kind: 'immunity', matter: '改变甲对该土地的法律地位' },
  ],
}
const a = analyzeCase(land)
assert.equal(a.stats.facts, 4)
assert.equal(a.stats.matters, 4)
assert.equal(a.stats.conflicts, 0)
assert.equal(a.stats.warnings, 0)
assert.equal(a.stats.mattersSingle, 4)
const rowA = a.rows.find((r) => r.party === '甲')
const rowB = a.rows.find((r) => r.party === '乙')
assert.deepEqual(rowA.cells.filter((c) => c.explicit.length).map((c) => c.kind), ['claimRight', 'privilege', 'power', 'immunity'])
assert.deepEqual(rowB.cells.filter((c) => c.derived.length).map((c) => c.kind), ['duty', 'noRight', 'liability', 'disability'])
assert.equal(rowB.cells.find((c) => c.kind === 'duty').derived[0].fromKind, 'claimRight')
assert.ok(a.markdown.includes('# 霍菲尔德法律关系矩阵 · 案例分析备忘'))
assert.ok(a.markdown.includes('| 主体 → 相对人 | 权利 Claim-right | 义务 Duty |'))
assert.ok(a.markdown.includes('单方建模 · 已自动补全对应方'))
assert.ok(a.markdown.includes('L1'))

// 4. Conflict preset: same matter, 甲 right + 乙 privilege => error
const conflict = {
  title: '冲突案',
  facts: [
    { id: 'C1', holder: '甲', kind: 'claimRight', matter: '乙进入甲的土地' },
    { id: 'C2', holder: '乙', kind: 'privilege', matter: '乙进入甲的土地' },
  ],
}
const b = analyzeCase(conflict)
assert.equal(b.stats.conflicts, 1)
assert.equal(b.matters[0].status, 'conflict')
assert.equal(b.issues[0].code, 'conflict')
assert.match(b.issues[0].message, /冲突/)
assert.match(b.issues[0].message, /义务/)
assert.match(b.issues[0].message, /特权/)

// 5. Explicit correlative pair is consistent
const corr = analyzeCase({ facts: [
  { id: 'X1', holder: '甲', kind: 'claimRight', matter: '乙交付货物' },
  { id: 'X2', holder: '乙', kind: 'duty', matter: '乙交付货物' },
] })
assert.equal(corr.stats.conflicts, 0)
assert.equal(corr.stats.warnings, 0)
assert.equal(corr.matters[0].status, 'consistent')
assert.equal(corr.rows.find((r) => r.party === '乙').cells.find((c) => c.kind === 'duty').explicit.length, 1)
assert.equal(corr.rows.find((r) => r.party === '乙').cells.find((c) => c.kind === 'duty').derived.length, 1)

// 6. Self conflict and duplicate warnings
const selfConflict = analyzeCase({ facts: [
  { id: 'S1', holder: '甲', kind: 'claimRight', matter: '同一事项' },
  { id: 'S2', holder: '甲', kind: 'noRight', matter: '同一事项' },
] })
assert.ok(selfConflict.issues.some((i) => i.code === 'self-conflict' && i.level === 'error'))
assert.equal(selfConflict.matters[0].status, 'conflict')

const duplicate = analyzeCase({ facts: [
  { id: 'D1', holder: '甲', kind: 'privilege', matter: '同一事项' },
  { id: 'D2', holder: '甲', kind: 'privilege', matter: '同一事项' },
] })
assert.ok(duplicate.issues.some((i) => i.code === 'duplicate' && i.level === 'warn'))
assert.equal(duplicate.stats.warnings, 1)
assert.equal(duplicate.stats.conflicts, 0)

// 7. Invalid input is rejected with useful messages
assert.throws(() => analyzeCase({ facts: [{ holder: '甲', kind: 'bogus', matter: 'x' }] }), /kind 未知/)
assert.throws(() => analyzeCase({ facts: [{ holder: '丙', kind: 'duty', matter: 'x' }] }), /holder 必须是/)
assert.throws(() => analyzeCase({ facts: [{ holder: '甲', kind: 'duty', matter: '   ' }] }), /matter 不能为空/)

console.log('HOHFELD HOST TESTS: PASS')
console.log('STATS land:', JSON.stringify(a.stats))
console.log('STATS conflict:', JSON.stringify(b.stats))
console.log('--- markdown preview (first 20 lines) ---')
console.log(a.markdown.split('\n').slice(0, 26).join('\n'))
