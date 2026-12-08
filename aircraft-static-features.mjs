/**
 * Checks the static features of one aircraft config document.
 *
 * A static feature is a per-aircraft value, not a sim state. The client reads
 * it once, when it identifies the aircraft, before any sim variable has been
 * read (vmsacars crash-detection design D10.12). So a branch with an `if` can
 * never match there, and the value has to be a constant of the right type.
 * The client ignores a static feature whose value is wrong, with a warning;
 * this check catches the same mistakes at build time, naming the file.
 *
 * Keep STATIC_FEATURES in step with the `[StaticFeature]` members of
 * `AircraftFeature` in the vmsacars client.
 */

/** Static feature name → check for its constant value. Each returns an error or null. */
export const STATIC_FEATURES = {
  // The lowest health the sim keeps for a worn part, strictly between 0 and 1.
  WearHealthFloor: (value) =>
    typeof value === 'number' && Number.isFinite(value) && value > 0 && value < 1
      ? null
      : 'must be a number strictly between 0 and 1',

  // Forces the wear raw source for an add-on whose save misbehaves.
  WearRawSource: (value) =>
    ['msfs-flt', 'msfs-simvar', 'xplane-dataref'].includes(value)
      ? null
      : 'must be one of msfs-flt, msfs-simvar, xplane-dataref',

  // Overrides the wear restore key when two add-ons share a package folder.
  WearRestoreKey: (value) =>
    typeof value === 'string' && /^\S{1,128}$/.test(value)
      ? null
      : 'must be text of 1-128 characters with no spaces',
}

/**
 * The errors in one document's static features, as "<feature>: <reason>"
 * strings. An empty list means the document is fine. Documents without a
 * `features` object (such as `_default_flaps`, a bare array) have nothing to check.
 *
 * @param {unknown} document a parsed aircraft config
 * @returns {string[]}
 */
export function checkStaticFeatures(document) {
  const features = document && !Array.isArray(document) ? document.features : undefined
  if (!features || typeof features !== 'object') {
    return []
  }

  const errors = []
  for (const [name, check] of Object.entries(STATIC_FEATURES)) {
    if (!(name in features)) {
      continue
    }

    const branches = features[name]
    if (!Array.isArray(branches) || branches.length === 0) {
      errors.push(`${name}: must be a non-empty list of branches`)
      continue
    }

    // The client walks the branches with no sim values, so only an
    // unconditional branch can match, and the first one wins.
    const constant = branches.find((branch) => branch && !('if' in branch))
    if (!constant) {
      errors.push(`${name}: needs a branch without "if"; an "if" never matches when the aircraft is identified`)
      continue
    }

    const value = constant.action?.value
    const reason = check(value)
    if (reason) {
      errors.push(`${name}: ${JSON.stringify(value)} ${reason}`)
    }
  }

  return errors
}
