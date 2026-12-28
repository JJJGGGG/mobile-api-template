// no-restricted-syntax selectors for the design tokens, the UI primitives, opening links, the
// __DEV__ flag and BUILD_VARIANT (.claude/rules/mobile-architecture.md, .claude/rules/ui/ui-components.md). eslint.config.mjs decides which files get which.
// They catch accidents, not deliberate evasion: a value held in a variable passes.

// The one component allowed to open anything outside the app.
const EXTERNAL_LINKS_WRAPPER = 'src/components/app/external-link.tsx';

const COLOR_MESSAGE = 'Use a color role from useTokens(); colors live only in src/theme/.';
const SIZE_MESSAGE = 'Use a token from @/theme; sizes live only in src/theme/.';
const FONT_MESSAGE = 'Use a type role from @/theme; fonts live only in src/theme/.';
const LINK_MESSAGE = `Only ${EXTERNAL_LINKS_WRAPPER} may open links; user text never becomes a link.`;
const ROUTE_MESSAGE = `Navigate with \`router\` or href and a literal app path starting with /. ${LINK_MESSAGE}`;

const colorKeys = '/^(color|\\w+Color)$/';
const styleNumberKeys =
  '/^(fontSize|lineHeight|letterSpacing|padding\\w*|margin\\w*|gap|rowGap|columnGap|border\\w*(Radius|Width)|(min|max)?(Width|Height)|width|height|top|bottom|left|right|start|end|inset\\w*|elevation|shadowRadius|shadowOpacity|opacity|flexBasis|translate[XY])$/';
const sizeAttributes = '/^(size|\\w+Size|hitSlop|width|height|strokeWidth)$/';
// A number other than 0, as written in the source.
const nonZero = "[raw=/^\\.?[0-9]/][raw!='0']";
const branches = ':matches(ConditionalExpression, LogicalExpression)';

/** Where a literal can stand as the value of a style property or a JSX attribute. */
const propertyValues = (keys, literal) => [
  `Property[key.name=${keys}] > Literal.value${literal}`,
  `Property[key.name=${keys}] > ${branches}.value > Literal${literal}`,
];
const attributeValues = (names, literal) => [
  `JSXAttribute[name.name=${names}] > JSXExpressionContainer > Literal${literal}`,
  `JSXAttribute[name.name=${names}] > JSXExpressionContainer > ${branches} > Literal${literal}`,
];
const banAll = (message, selectors) => selectors.map((selector) => ({ selector, message }));

const colorBans = [
  ...banAll(COLOR_MESSAGE, [
    'Literal[value=/^(#[0-9a-fA-F]{3,8}$|(rgb|hsl)a?\\()/]',
    'TemplateElement[value.raw=/^(#[0-9a-fA-F]{3}|(rgb|hsl)a?\\()/]',
    ...propertyValues(colorKeys, ''),
    `JSXAttribute[name.name=${colorKeys}] > Literal`,
    ...attributeValues(colorKeys, ''),
  ]),
];
const tokenBans = [
  ...colorBans,
  ...banAll(SIZE_MESSAGE, [
    ...propertyValues(styleNumberKeys, nonZero),
    `Property[key.name=${styleNumberKeys}] > UnaryExpression.value > Literal${nonZero}`,
    ...attributeValues(sizeAttributes, nonZero),
  ]),
  ...banAll(FONT_MESSAGE, ['Property[key.name=/^(fontFamily|fontWeight)$/] > Literal.value']),
];

// \x2F is a slash, which a selector's regular expression cannot contain.
const linkingSources = '/^(expo-(linking|web-browser)|react-native\\x2FLibraries\\x2FLinking)/';
const appPath = '/^\\x2F(?!\\x2F)/';
const navigation = "CallExpression[callee.object.name='router'][callee.property.name=/^(push|navigate|replace|dismissTo|prefetch)$/]";

const openingBans = banAll(LINK_MESSAGE, [
  "ImportDeclaration[source.value='react-native'] > ImportSpecifier[imported.name='Linking']",
  "ImportDeclaration[source.value='react-native'] > ImportNamespaceSpecifier",
  "ExportNamedDeclaration[source.value='react-native'] > ExportSpecifier[local.name='Linking']",
  "ExportAllDeclaration[source.value='react-native']",
  `:matches(ImportDeclaration, ExportNamedDeclaration, ExportAllDeclaration, ImportExpression)[source.value=${linkingSources}]`,
  `CallExpression[callee.name='require'][arguments.0.value=${linkingSources}]`,
  `TSExternalModuleReference > Literal[value=${linkingSources}]`,
  "MemberExpression[property.name='Linking']",
  "MemberExpression[property.value='Linking']",
  "ObjectPattern > Property[key.name='Linking']",
  "ObjectPattern > Property[key.value='Linking']",
  "JSXAttribute[name.name=/^dataDetectorTypes?$/]:not([value.value='none'])",
  "Property[key.name=/^dataDetectorTypes?$/]:not([value.value='none'])",
]);

// expo-router opens an external URL given as a route, so routes are literal app paths.
const routerBans = banAll(ROUTE_MESSAGE, [
  "ImportSpecifier[imported.name='useRouter']",
  // A namespace or star re-export would reach the router under another name
  "ImportDeclaration[source.value='expo-router'] > ImportNamespaceSpecifier",
  "ExportAllDeclaration[source.value='expo-router']",
  "ImportSpecifier[imported.name='router'][local.name!='router']",
  `${navigation}:not([arguments.0.value=${appPath}])`,
]);
const linkingBans = [...openingBans, ...routerBans];

// An href is literal where the route is chosen. The primitives only forward the href they receive,
// so there a value passes, and a literal still has to be an app path.
const hrefBans = banAll(ROUTE_MESSAGE, [`JSXAttribute[name.name='href']:not([value.value=${appPath}])`]);
// A forwarder never builds a path, so a template string is rejected too.
const forwardedHrefBans = banAll(ROUTE_MESSAGE, [
  `JSXAttribute[name.name='href'] Literal:not([value=${appPath}])`,
  "JSXAttribute[name.name='href'] TemplateLiteral",
]);

// src/api/client.ts is the only code that talks to the network.
const NETWORK_MESSAGE = 'Only src/api/client.ts reaches the network.';
const networkGlobals = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource'].map((name) => ({ name, message: NETWORK_MESSAGE }));
const networkNames = '/^(fetch|XMLHttpRequest|WebSocket|EventSource)$/';
const networkBans = banAll(NETWORK_MESSAGE, [
  `MemberExpression[object.name=/^(globalThis|global|window|self)$/][property.name=${networkNames}]`,
  `MemberExpression[object.name=/^(globalThis|global|window|self)$/][property.value=${networkNames}]`,
  ':matches(ImportDeclaration, ExportNamedDeclaration, ExportAllDeclaration, ImportExpression)[source.value=/^expo\\x2Ffetch$/]',
  "CallExpression[callee.name='require'][arguments.0.value=/^expo\\x2Ffetch$/]",
]);

// Only src/components/ui/ draws with a UI library. React Native's View, ScrollView and FlatList
// stay free. `import type` draws nothing, so it passes.
const UI_MESSAGE = 'Build UI from our primitives in @/components/ui; only they import UI libraries.';
const uiLibraries = '/^(react-native-paper|@expo\\x2Fvector-icons|react-native\\x2FLibraries)(\\x2F|$)/';
const uiNames = '/^(Pressable|Button|TextInput|Modal|Text|Image|Switch|ActivityIndicator|Touchable\\w*)$/';

/**
 * The UI bans. `allowed` names what one file may still import: { 'module': ['ImportedName'] },
 * where 'default' stands for the default import.
 */
function uiBans(allowed = {}) {
  const exempt = Object.keys(allowed)
    .map((source) => `:not([source.value='${source}'])`)
    .join('');
  const otherNames = Object.entries(allowed).flatMap(([source, names]) => {
    const from = `ImportDeclaration[importKind!='type'][source.value='${source}']`;
    const others = names.includes('default') ? [] : [`${from} > ImportDefaultSpecifier`];
    return [
      ...others,
      `${from} > ImportNamespaceSpecifier`,
      `${from} > ImportSpecifier[imported.name!=/^(${names.join('|')})$/][importKind!='type']`,
    ];
  });
  return banAll(UI_MESSAGE, [
    `ImportDeclaration[importKind!='type'][source.value=${uiLibraries}]${exempt}`,
    ...otherNames,
    `:matches(ExportNamedDeclaration, ExportAllDeclaration)[exportKind!='type'][source.value=${uiLibraries}]`,
    `ImportExpression[source.value=${uiLibraries}]`,
    `CallExpression[callee.name='require'][arguments.0.value=${uiLibraries}]`,
    `TSExternalModuleReference > Literal[value=${uiLibraries}]`,
    `ImportDeclaration[source.value='react-native'][importKind!='type'] > ImportSpecifier[imported.name=${uiNames}][importKind!='type']`,
    "ImportDeclaration[source.value='react-native'][importKind!='type'] > ImportNamespaceSpecifier",
    `ExportNamedDeclaration[source.value='react-native'] > ExportSpecifier[local.name=${uiNames}]`,
    // Not the link ban's selector as written: of two equal selectors, only the last one reports.
    "ExportAllDeclaration[source.value='react-native'][exportKind!='type']",
    `MemberExpression[object.callee.name='require'][object.arguments.0.value='react-native'][property.name=${uiNames}]`,
    `VariableDeclarator[init.callee.name='require'][init.arguments.0.value='react-native'] > ObjectPattern > Property[key.name=${uiNames}]`,
    "ImportExpression[source.value='react-native']",
    "TSExternalModuleReference > Literal[value='react-native']",
  ]);
}

// expo-router's Stack is the navigator, which only layouts declare. Elsewhere, `Stack` is our
// primitive.
const stackSources = '/^expo-router\\x2F.*[Ss]tack/';
const stackBans = banAll("Only _layout.tsx files use expo-router's Stack; lay out with @/components/ui/stack.", [
  "ImportDeclaration[source.value='expo-router'][importKind!='type'] > ImportSpecifier[imported.name='Stack'][importKind!='type']",
  "ExportNamedDeclaration[source.value='expo-router'] > ExportSpecifier[local.name='Stack']",
  `:matches(ImportDeclaration, ExportNamedDeclaration, ExportAllDeclaration, ImportExpression)[source.value=${stackSources}]`,
  `CallExpression[callee.name='require'][arguments.0.value=${stackSources}]`,
  "MemberExpression[object.callee.name='require'][object.arguments.0.value='expo-router'][property.name='Stack']",
  "VariableDeclarator[init.callee.name='require'][init.arguments.0.value='expo-router'] > ObjectPattern > Property[key.name='Stack']",
]);

// Dev and test behavior is a build variant (docs/build-variants.md): src/ has no dev flag and never
// knows that variants exist.
const buildFlagBans = [
  ...banAll('src/ has no dev flags; dev behavior is a build variant.', [
    "Identifier[name='__DEV__']",
    "Literal[value='__DEV__']",
  ]),
  ...banAll('Only metro.config.js reads BUILD_VARIANT.', [
    "Identifier[name='BUILD_VARIANT']",
    "Literal[value='BUILD_VARIANT']",
  ]),
];

// The values a variant may import from src/: the primitives, the theme and pure feature modules.
// Anything else is imported with `import type`.
const VARIANT_VALUE_IMPORTS = [
  'components/ui/[^/]+',
  'theme',
  'features/[^/]+/model',
  'features/[^/]+/repository\\.fake',
];

module.exports = {
  EXTERNAL_LINKS_WRAPPER,
  VARIANT_VALUE_IMPORTS,
  buildFlagBans,
  colorBans,
  forwardedHrefBans,
  hrefBans,
  linkingBans,
  networkBans,
  networkGlobals,
  routerBans,
  stackBans,
  tokenBans,
  uiBans,
};
