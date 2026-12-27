// no-restricted-syntax selectors for the design tokens, for opening links and for the __DEV__ flag
// (.claude/rules/mobile-architecture.md). eslint.config.mjs decides which files get which.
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
  '/^(fontSize|lineHeight|letterSpacing|padding\\w*|margin\\w*|gap|rowGap|columnGap|border\\w*(Radius|Width)|(min|max)?(Width|Height)|width|height|top|bottom|left|right|start|end|inset\\w*|elevation|shadowRadius|shadowOpacity|opacity)$/';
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

const linkingBans = [
  ...banAll(LINK_MESSAGE, [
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
  ]),
  // expo-router opens an external URL given as a route, so routes are literal app paths.
  ...banAll(ROUTE_MESSAGE, [
    "ImportSpecifier[imported.name='useRouter']",
    // A namespace or star re-export would reach the router under another name
    "ImportDeclaration[source.value='expo-router'] > ImportNamespaceSpecifier",
    "ExportAllDeclaration[source.value='expo-router']",
    "ImportSpecifier[imported.name='router'][local.name!='router']",
    `${navigation}:not([arguments.0.value=${appPath}])`,
    `JSXAttribute[name.name='href']:not([value.value=${appPath}])`,
  ]),
];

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

// Temporary: build variants (step 8) remove the one __DEV__ read, and this ban with it.
const devFlagBans = banAll('Only src/config/build.ts reads __DEV__.', [
  "Identifier[name='__DEV__']",
  "Literal[value='__DEV__']",
]);

module.exports = { EXTERNAL_LINKS_WRAPPER, colorBans, devFlagBans, linkingBans, networkBans, networkGlobals, tokenBans };
