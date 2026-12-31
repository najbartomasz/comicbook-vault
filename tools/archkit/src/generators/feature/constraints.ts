import { readJson, type Tree, writeJson } from '@nx/devkit';

// Nx tags cannot say "the same feature as me", so each feature has its own constraint: it may depend on
// itself and on the shared scopes, core and db. The depConstraints of module-boundaries.mjs spread them in.
const FEATURE_CONSTRAINTS_PATH = 'eslint/feature-constraints.json';

interface FeatureConstraint {
    sourceTag: string;
    onlyDependOnLibsWithTags: string[];
}

function constraintOfFeature(scope: string, feature: string): FeatureConstraint {
    const featureTag = `feature:${scope}-${feature}`;
    return { sourceTag: featureTag, onlyDependOnLibsWithTags: [featureTag, 'scope:core', 'scope:db'] };
}

const bySourceTag = (left: FeatureConstraint, right: FeatureConstraint): number => left.sourceTag.localeCompare(right.sourceTag, 'en');

// The constraints with the new one among them, sorted, and with one entry per feature: an entry that is
// there already stays as it is.
function withConstraint(constraints: readonly FeatureConstraint[], constraint: FeatureConstraint): FeatureConstraint[] {
    const isKnown = constraints.some(({ sourceTag }) => sourceTag === constraint.sourceTag);
    return [...constraints, ...(isKnown ? [] : [constraint])].toSorted(bySourceTag);
}

export function addFeatureConstraint(tree: Tree, scope: string, feature: string): void {
    const constraints = tree.exists(FEATURE_CONSTRAINTS_PATH) ? readJson<FeatureConstraint[]>(tree, FEATURE_CONSTRAINTS_PATH) : [];
    writeJson(tree, FEATURE_CONSTRAINTS_PATH, withConstraint(constraints, constraintOfFeature(scope, feature)));
}
