/**
 * Detect is the aircraft is pitched up or down excessively
 */
import { AircraftFeature, PirepState } from '../defs'
import { Meta, Rule, RuleValue } from '../types/rule'
import { Pirep, Telemetry } from '../types/types'

export default class ExcessPitch implements Rule {
  meta: Meta = {
    id: 'EXCESS_PITCH',
    name: 'Pitch exceeded limit',
    enabled: true,
    message: 'Pitch exceeded limit',
    states: [
      PirepState.Takeoff,
      PirepState.Enroute,
      PirepState.Approach,
      PirepState.Final,
    ],
    repeatable: false,
    cooldown: 60,
    max_count: 3,
    points: -1,
    delay_time: 5000,
    // Nose up and nose down limits. An airline's own value replaces both.
    parameter: 20,
    parameter_down: 10,
  }

  violated(pirep: Pirep, data: Telemetry, previousData?: Telemetry): RuleValue {
    if (data.onGround) {
      return
    }

    return Acars.ViolatedAfterDelay(
      this.meta.id,
      this.meta.delay_time,
      (): RuleValue => {
        // The client sets has_parameter when the airline has its own value
        const down = this.meta.has_parameter
          ? this.meta.parameter!
          : this.meta.parameter_down

        return data.pitch < -1 * down || data.pitch > this.meta.parameter!
      },
    )
  }
}
