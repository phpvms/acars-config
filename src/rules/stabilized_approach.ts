/**
 * Stabilized approach gate: while descending through the approach band
 * (min_agl to parameter, in feet AGL), the gear must be down and, on an
 * aircraft with flaps, the flaps must be set.
 *
 * A gear-up touchdown is a crash and is handled by the client's crash
 * detection, not by this rule.
 */
import { PirepState } from '../defs'
import { Meta, Rule, RuleValue } from '../types/rule'
import { Pirep, Telemetry } from '../types/types'

/** Gate ceiling used when the configured one is not above the floor */
const DEFAULT_MAX_AGL = 500

export default class StabilizedApproach implements Rule {
  meta: Meta = {
    id: 'STABILIZED_APPROACH',
    name: 'Approach is not stabilized',
    enabled: true,
    message: 'Approach is not stabilized',
    states: [PirepState.Approach, PirepState.Final],
    repeatable: true,
    // One violation per approach; a go-around and a new approach can fire again
    cooldown: 300,
    max_count: 3,
    points: -1,
    delay_time: 5000,
    // Top of the gate, feet AGL
    parameter: DEFAULT_MAX_AGL,
    // Bottom of the gate, feet AGL. Below this, the touchdown is close enough
    // that a gear-up aircraft is a crash, not an SOP violation
    min_agl: 50,
  }

  violated(pirep: Pirep, data: Telemetry, previousData?: Telemetry): RuleValue {
    if (data.onGround) {
      return
    }

    // Climbing (e.g. a go-around cleaning up gear and flaps) is not an approach
    if (data.verticalSpeed.FeetPerMinute > 0) {
      return
    }

    const minAgl: number = this.meta.min_agl ?? 50
    // An older remote override can still carry the previous 1 ft window
    const maxAgl =
      this.meta.parameter != null && this.meta.parameter > minAgl
        ? this.meta.parameter
        : DEFAULT_MAX_AGL

    const agl = data.groundAltitude.Feet
    if (agl < minAgl || agl > maxAgl) {
      return
    }

    if (data.gearUp) {
      return true
    }

    // No flaps landing doesn't seem right
    if (pirep.features == null) {
      return
    }

    return pirep.features.flapsCount > 0 && data.flaps === 0
  }
}
