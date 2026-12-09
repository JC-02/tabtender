// Layer rules from AGENTS.md ("Layers"). `pnpm arch` fails when any of them is broken.
/** @type {import('dependency-cruiser').IConfiguration} */
const TESTS = '\\.test\\.[cm]?[jt]s$';

module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Circular imports make layers impossible to reason about.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'domain-is-pure',
      severity: 'error',
      comment: 'The domain is pure functions and types: it imports only other domain files.',
      from: { path: '^packages/core/src/domain/', pathNot: TESTS },
      to: { pathNot: '^packages/core/src/domain/' },
    },
    {
      name: 'ports-see-only-domain',
      severity: 'error',
      comment: 'Ports are interfaces over domain types; they import nothing else.',
      from: { path: '^packages/core/src/ports/', pathNot: TESTS },
      to: { pathNot: '^packages/core/src/(domain|ports)/' },
    },
    {
      name: 'core-knows-no-provider-or-app',
      severity: 'error',
      comment: 'The core knows nothing of providers or the extension app.',
      from: { path: '^packages/core/' },
      to: { path: ['^packages/provider-', '^apps/'] },
    },
    {
      name: 'core-has-no-dependencies',
      severity: 'error',
      comment: 'The core uses no npm packages or Node built-ins, so it runs anywhere.',
      from: { path: '^packages/core/', pathNot: TESTS },
      to: { dependencyTypes: ['npm', 'npm-dev', 'npm-optional', 'npm-peer', 'core'] },
    },
    {
      name: 'provider-depends-only-on-core',
      severity: 'error',
      comment: 'A provider adapter never imports another provider or the extension app.',
      from: { path: '^packages/provider-([^/]+)/' },
      to: { path: ['^packages/provider-', '^apps/'], pathNot: '^packages/provider-$1/' },
    },
    {
      name: 'browser-code-uses-no-node',
      severity: 'error',
      comment: 'Packages and the extension run in the browser: no Node built-ins outside tests.',
      from: { path: '^(packages/[^/]+|apps/extension)/src/', pathNot: TESTS },
      to: { dependencyTypes: ['core'] },
    },
    {
      name: 'no-test-fakes-in-production',
      severity: 'error',
      comment: 'The in-memory port fakes are for tests only.',
      from: { pathNot: [TESTS, '^packages/core/src/testing/'] },
      to: { path: '^packages/core/src/testing/' },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      comment: 'Every import must resolve.',
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    // Read imports only; triple-slash type references (e.g. Node types for a test) are not dependencies.
    moduleSystems: ['es6', 'cjs'],
    exclude: { path: ['\\.wxt/', '\\.output/'] },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.base.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      extensions: ['.ts', '.js', '.mjs', '.cjs', '.json'],
    },
  },
};
