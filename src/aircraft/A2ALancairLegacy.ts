import { AircraftConfigSimType, AircraftFeature, FeatureType } from '../defs'
import {
  AircraftConfig,
  FeatureAddresses,
  FeatureState,
  FlapNames,
  Meta,
} from '../interface/aircraft'

export default class A2ALancairLegacy extends AircraftConfig {
  meta: Meta = {
    id: 'a2a_lancair_legacy',
    name: 'A2A Lancair Legacy',
    sim: AircraftConfigSimType.MsFs,
    enabled: true,
    priority: 2,
  }

  features: FeatureAddresses = {
    [AircraftFeature.Battery]: {
      Battery1Switch: FeatureType.Int,
      Battery2Switch: FeatureType.Int,
    },
    [AircraftFeature.NavigationLights]: {
      NavLightSwitch: FeatureType.Int,
    },
    [AircraftFeature.StrobeLights]: {
      StrobeLightSwitch: FeatureType.Int,
    },
  }

  flapNames: FlapNames = {
    0: 'UP',
    1: 'TO',
    2: 'LDG',
  }

  match(title: string, icao: string, config_path: string): boolean {
    return title.includes('lancair') && title.includes('legacy')
  }

  battery(b1: number, b2: number): FeatureState {
    return b1 === 1 || b2 === 1
  }

  navigationLights(value: number): FeatureState {
    return value === 1
  }

  strobeLights(value: number): FeatureState {
    return value === 1
  }
}
