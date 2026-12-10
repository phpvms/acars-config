import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import StabilizedApproach from '../../src/rules/stabilized_approach.ts'

const pirep = (flapsCount = 5) => ({ features: { flapsCount } })

const telemetry = (overrides = {}) => ({
  onGround: false,
  gearUp: false,
  flaps: 3,
  groundAltitude: { Feet: 300 },
  verticalSpeed: { FeetPerMinute: -700 },
  ...overrides,
})

const evaluate = (data, p = pirep()) =>
  Boolean(new StabilizedApproach().violated(p, telemetry(data)))

describe('STABILIZED_APPROACH', () => {
  it('fires on gear up at 300 ft AGL', () => {
    assert.equal(evaluate({ gearUp: true }), true)
  })

  it('fires on flaps 0 at 300 ft AGL on a flapped aircraft', () => {
    assert.equal(evaluate({ flaps: 0 }), true)
  })

  it('does not fire with gear down and flaps set at 300 ft AGL', () => {
    assert.equal(evaluate({}), false)
  })

  it('does not fire on flaps 0 when the aircraft has no flaps', () => {
    assert.equal(evaluate({ flaps: 0 }, pirep(0)), false)
  })

  it('does not fire below 50 ft AGL', () => {
    assert.equal(
      evaluate({ gearUp: true, groundAltitude: { Feet: 49 } }),
      false,
    )
    assert.equal(evaluate({ gearUp: true, groundAltitude: { Feet: 4 } }), false)
  })

  it('does not fire above 500 ft AGL', () => {
    assert.equal(
      evaluate({ gearUp: true, groundAltitude: { Feet: 501 } }),
      false,
    )
  })

  it('fires at the band edges', () => {
    assert.equal(evaluate({ gearUp: true, groundAltitude: { Feet: 50 } }), true)
    assert.equal(
      evaluate({ gearUp: true, groundAltitude: { Feet: 500 } }),
      true,
    )
  })

  it('does not fire on the ground', () => {
    assert.equal(
      evaluate({ gearUp: true, onGround: true, groundAltitude: { Feet: 0 } }),
      false,
    )
  })

  it('does not fire while climbing out of a go-around', () => {
    assert.equal(
      evaluate({ gearUp: true, verticalSpeed: { FeetPerMinute: 1500 } }),
      false,
    )
  })

  it('reads the gate ceiling from parameter', () => {
    const rule = new StabilizedApproach()
    rule.meta.parameter = 1000
    const data = telemetry({ gearUp: true, groundAltitude: { Feet: 800 } })
    assert.equal(Boolean(rule.violated(pirep(), data)), true)
  })

  it('falls back to 500 ft when parameter is not above the floor', () => {
    const rule = new StabilizedApproach()
    rule.meta.parameter = 1
    const data = telemetry({ gearUp: true })
    assert.equal(Boolean(rule.violated(pirep(), data)), true)
  })
})
