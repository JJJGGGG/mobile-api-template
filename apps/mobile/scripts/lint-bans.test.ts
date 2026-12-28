import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { EXTERNAL_LINKS_WRAPPER } from './lint-bans';

const ui = 'src/components/ui/example.tsx';
const feature = 'src/features/health/components/example.tsx';
const styled = (style: string) => `export const style = { ${style} };`;
const element = (attributes: string) => `export const element = <View ${attributes} />;`;
const linking = "import { Linking } from 'react-native';\nexport const open = Linking;";

const COLOR = /Use a color role/;
const SIZE = /Use a token from/;
const FONT = /Use a type role/;
const LINK = /may open links/;
const ROUTE = /literal app path/;
const DEV_FLAG = /no dev flags/;
const VARIANT_FLAG = /reads BUILD_VARIANT/;
const VARIANT_IMPORT = /never imports a build variant/;
const VARIANT_VALUE = /Variants import from src/;
const VARIANT_TS_ONLY = /holds TypeScript files only/;
const PURE = /pure/;
const API = /Only repository\.ts imports api/;
const HOOKS_DATA = /through the feature hooks/;
const COMPLEXITY = /complexity/;
const LONG = /too many lines/;
const NETWORK = /reaches the network/;
const NO_CLIENT = /never from the API client/;
const SERVICE_DATA = /repositories passed in/;
const REPOSITORY_ONLY = /only talks to the API client/;
const NO_COMPONENTS = /does not import components/;
const PRIMITIVES = /Build UI from our primitives/;
const STACK = /Only _layout\.tsx files use/;
const routerStack = "import { Stack } from 'expo-router';\nexport const used = Stack;";
const appComponent = 'src/components/app/example.tsx';
const layout = 'src/app/_layout.tsx';
const paperTheme = 'src/theme/paper-theme.ts';
const fromPaper = (name: string) => `import { ${name} } from 'react-native-paper';\nexport const used = ${name};`;
const fromNative = (name: string) => `import { ${name} } from 'react-native';\nexport const used = ${name};`;

const route = 'src/app/example.tsx';
const clientHook = "import { useApiClient } from '@/hooks/api-client';\nexport const used = useApiClient;";
const typeImport = "import type { Thing } from './repository';\nexport type Used = Thing;";

const request = "export const load = () => fetch('/x');";
const imports = (from: string) => `import { thing } from '${from}';\nexport const used = thing;`;
// A function with `branches` ifs, so its complexity is one more.
const branching = (branches: number) =>
  `export function pick(n: number) {\n${'  if (n) return 1;\n'.repeat(branches)}  return 0;\n}`;
const long = (lines: number) => `export function sum() {\n${'  sum();\n'.repeat(lines)}}`;
const logic = 'src/features/health/service.ts';
const variant = 'variants/dev/example.tsx';

type Rejected = [name: string, filePath: string, code: string, message: RegExp];
type Allowed = [name: string, filePath: string, code: string];

const rejected: Rejected[] = [
  ['a hex color in a .ts file', 'src/features/health/styles.ts', "export const tint = '#ff0000';", COLOR],
  ['a hex color', ui, "export const tint = '#ff0000';", COLOR],
  ['an rgb color', ui, "export const tint = 'rgba(0, 0, 0, 0.5)';", COLOR],
  ['a template color', ui, 'export const tint = (a: number) => `rgba(0, 0, 0, ${a})`;', COLOR],
  ['a named color', ui, styled("backgroundColor: 'red'"), COLOR],
  ['a named color in a ternary', ui, styled("color: on ? 'red' : theme.color"), COLOR],
  ['a color prop', feature, element('color="red"'), COLOR],
  ['a color prop in a ternary', feature, element("color={on ? 'red' : undefined}"), COLOR],
  ['a font size', ui, styled('fontSize: 14'), SIZE],
  ['spacing', feature, styled('paddingHorizontal: 12'), SIZE],
  ['spacing in a ternary', ui, styled('padding: on ? 4 : space[2]'), SIZE],
  ['a fallback margin', ui, styled('margin: gap ?? 12'), SIZE],
  ['a negative margin', ui, styled('marginTop: -4'), SIZE],
  ['a radius in a route', 'src/app/example.tsx', styled('borderRadius: 8'), SIZE],
  ['a size prop', ui, element('size={18}'), SIZE],
  ['a hit slop', ui, element('hitSlop={6}'), SIZE],
  ['a flex basis', ui, styled('flexBasis: 120'), SIZE],
  ['a horizontal shift', ui, styled('transform: [{ translateX: 12 }]'), SIZE],
  ['a negative vertical shift', feature, styled('transform: [{ translateY: -4 }]'), SIZE],
  ['a font weight', ui, styled("fontWeight: '700'"), FONT],
  ['a font family', ui, styled("fontFamily: 'Inter'"), FONT],
  ['a color set import by alias', ui, "import { colorSchemes } from '@/theme/colors';\nexport const all = colorSchemes;", /useTokens/],
  ['Linking', ui, linking, LINK],
  ['Linking in a utils module', 'src/utils/example.ts', linking, LINK],
  ['Linking in the theme', 'src/theme/example.ts', linking, LINK],
  ['a Linking re-export', ui, "export { Linking } from 'react-native';", LINK],
  ['a react-native star re-export', ui, "export * from 'react-native';", LINK],
  ['a react-native namespace import', ui, "import * as RN from 'react-native';\nexport const all = RN;", LINK],
  ['Linking as a member', ui, "export const open = require('react-native').Linking;", LINK],
  ['Linking as a computed member', ui, "export const open = require('react-native')['Linking'];", LINK],
  ['Linking destructured', ui, "export const { Linking: open } = require('react-native');", LINK],
  ['the deep Linking module', ui, "import L from 'react-native/Libraries/Linking/Linking';\nexport const open = L;", LINK],
  ['expo-linking', feature, "import * as links from 'expo-linking';\nexport const all = links;", LINK],
  ['expo-linking through require', ui, "export const links = require('expo-linking');", LINK],
  ['expo-web-browser', ui, "export const load = () => import('expo-web-browser');", LINK],
  ['data detection', ui, element('dataDetectorTypes="link"'), LINK],
  ['data detection in spread props', ui, "export const props = { dataDetectorType: 'all' };", LINK],
  ['a variable href in a route', route, element('href={url}'), ROUTE],
  ['a variable href in a feature', feature, element('href={url}'), ROUTE],
  ['a variable href in an app component', appComponent, element('href={url}'), ROUTE],
  ['a variable href in the link wrapper', EXTERNAL_LINKS_WRAPPER, element('href={url}'), ROUTE],
  ['a variable href in a layout', layout, element('href={url}'), ROUTE],
  ['an external href', ui, element('href="https://example.com"'), ROUTE],
  ['an external href in braces in a primitive', ui, element("href={'https://example.com'}"), ROUTE],
  ['a template href in a primitive', ui, element('href={`https://example.com`}'), ROUTE],
  ['a template pathname in a primitive', ui, element('href={{ pathname: `https://${host}` }}'), ROUTE],
  ['an external href in a feature', feature, element('href="https://example.com"'), ROUTE],
  ['a protocol-relative href', ui, element('href="//example.com"'), ROUTE],
  ['a variable route', ui, "import { router } from 'expo-router';\nexport const go = (url: '/') => router.push(url);", ROUTE],
  ['a variable route in the link wrapper', EXTERNAL_LINKS_WRAPPER, "import { router } from 'expo-router';\nexport const go = (url: '/') => router.push(url);", ROUTE],
  ['useRouter', ui, "import { useRouter } from 'expo-router';\nexport const hook = useRouter;", ROUTE],
  ['a renamed router', ui, "import { router as nav } from 'expo-router';\nexport const all = nav;", ROUTE],
  ['__DEV__ in a component', ui, 'export const dev = __DEV__;', DEV_FLAG],
  ['__DEV__ in logic', logic, 'export const dev = __DEV__;', DEV_FLAG],
  ['__DEV__ through globalThis', logic, "export const dev = (globalThis as Record<string, unknown>)['__DEV__'];", DEV_FLAG],
  ['__DEV__ in the link wrapper', EXTERNAL_LINKS_WRAPPER, 'export const dev = __DEV__;', DEV_FLAG],
  ['the API client in a component', feature, imports('@/api'), API],
  ['the API client in a route', 'src/app/example.tsx', imports('@/api'), API],
  ['the API client in a service', logic, imports('@/api'), API],
  ['React in a model', 'src/features/health/model.ts', imports('react'), PURE],
  ['a repository in a component', feature, imports('../repository'), HOOKS_DATA],
  ['TanStack Query in a component', feature, imports('@tanstack/react-query'), HOOKS_DATA],
  ['too many branches in logic', logic, branching(8), COMPLEXITY],
  ['a long logic function', logic, long(39), LONG],
  ['fetch in a component', ui, request, NETWORK],
  ['fetch in a service', logic, request, NETWORK],
  ['fetch in the API errors', 'src/api/errors.ts', request, NETWORK],
  ['fetch through globalThis', logic, "export const load = () => globalThis.fetch('/x');", NETWORK],
  ['XMLHttpRequest', logic, 'export const xhr = new XMLHttpRequest();', NETWORK],
  ['WebSocket', ui, "export const socket = new WebSocket('wss://example.com');", NETWORK],
  ['expo/fetch', logic, imports('expo/fetch'), NETWORK],
  ['a router namespace import', ui, "import * as Router from 'expo-router';\nexport const all = Router;", ROUTE],
  ['a router star re-export', ui, "export * from 'expo-router';", ROUTE],
  ['a JavaScript file in src', 'src/utils/example.js', 'export const one = 1;', /TypeScript files only/],
  ['useApiClient in a feature component', feature, clientHook, NO_CLIENT],
  ['useApiClient in a shared component', ui, clientHook, NO_CLIENT],
  ['useApiClient in a route', route, clientHook, NO_CLIENT],
  ['useApiClient in a feature index', 'src/features/health/index.ts', clientHook, NO_CLIENT],
  ['TanStack Query in a shared component', ui, imports('@tanstack/react-query'), HOOKS_DATA],
  ['TanStack Query in a route', route, imports('@tanstack/react-query'), HOOKS_DATA],
  ['a fake repository in a component', feature, imports('../repository.fake'), HOOKS_DATA],
  ['a fake repository in a model', 'src/features/health/model.ts', imports('./repository.fake'), PURE],
  ['a repository value in a service', logic, imports('./repository'), /with import type/],
  ['React in a service', logic, imports('react'), SERVICE_DATA],
  ['React in a repository', 'src/features/health/repository.ts', imports('react'), REPOSITORY_ONLY],
  ['a service in a repository', 'src/features/health/repository.ts', imports('./service'), REPOSITORY_ONLY],
  ['a component in hooks.ts', 'src/features/health/hooks.ts', imports('./components/card'), NO_COMPONENTS],
  ['the API client in a feature index', 'src/features/health/index.ts', imports('@/api'), API],
  ['a component in a flow test', '__tests__/example.test.tsx', imports('@/components/ui/button'), /next to the component/],
  ['nesting deeper than three', logic, 'export function deep(n: number) {\n  if (n) { if (n) { if (n) { if (n) return 1; } } }\n  return 0;\n}', /nested too deeply/],
  ['five parameters', logic, 'export const sum = (a: number, b: number, c: number, d: number, e: number) => a + b + c + d + e;', /too many parameters/],
  ['a route reaching inside a feature', route, imports('@/features/health/repository'), /through its index/],
  ['a shared component importing a feature', ui, imports('@/features/health'), /no policy allowing/],
  ['a feature importing an unlisted feature', 'src/features/other/service.ts', imports('@/features/health'), /no policy allowing/],
  ['the API layer importing a component', 'src/api/example.ts', imports('@/components/ui/button'), /no policy allowing/],
  ['a primitive importing an app component', ui, imports('@/components/app/screen'), /no policy allowing/],
  ['an app component importing a feature', 'src/components/app/example.tsx', imports('@/features/health'), /no policy allowing/],
  ['React Native Pressable', feature, fromNative('Pressable'), PRIMITIVES],
  ['React Native Button', feature, fromNative('Button'), PRIMITIVES],
  ['React Native TextInput', feature, fromNative('TextInput'), PRIMITIVES],
  ['React Native Modal', feature, fromNative('Modal'), PRIMITIVES],
  ['React Native Text', feature, fromNative('Text'), PRIMITIVES],
  ['React Native Image', feature, fromNative('Image'), PRIMITIVES],
  ['React Native Switch', feature, fromNative('Switch'), PRIMITIVES],
  ['React Native ActivityIndicator', feature, fromNative('ActivityIndicator'), PRIMITIVES],
  ['React Native TouchableOpacity', feature, fromNative('TouchableOpacity'), PRIMITIVES],
  ['Paper in a feature', feature, fromPaper('Button'), PRIMITIVES],
  ['Paper in a route', route, fromPaper('Card'), PRIMITIVES],
  ['Paper in an app component', appComponent, fromPaper('Portal'), PRIMITIVES],
  ['Paper in a .ts file', logic, fromPaper('MD3Colors'), PRIMITIVES],
  ['a deep Paper import', feature, imports('react-native-paper/lib/commonjs/components/Button'), PRIMITIVES],
  ['a Paper re-export', feature, "export { Button } from 'react-native-paper';", PRIMITIVES],
  ['Paper through require', feature, "export const paper = require('react-native-paper');", PRIMITIVES],
  ['Paper through import()', feature, "export const load = () => import('react-native-paper');", PRIMITIVES],
  ['vector icons', feature, "import Icons from '@expo/vector-icons/MaterialCommunityIcons';\nexport const used = Icons;", PRIMITIVES],
  ['a React Native re-export of Text', feature, "export { Text } from 'react-native';", PRIMITIVES],
  ['Text as a member of require', feature, "export const used = require('react-native').Text;", PRIMITIVES],
  ['Text destructured from require', feature, "export const { Text } = require('react-native');", PRIMITIVES],
  ['another Paper name in the root layout', layout, fromPaper('Button'), PRIMITIVES],
  ['React Native Text in the root layout', layout, fromNative('Text'), PRIMITIVES],
  ['another Paper name in the Paper theme', paperTheme, fromPaper('Button'), PRIMITIVES],
  ['a Paper namespace in the root layout', layout, "import * as Paper from 'react-native-paper';\nexport const all = Paper;", PRIMITIVES],
  ['a Paper default import in the Paper theme', paperTheme, imports('react-native-paper').replace('{ thing }', 'thing'), PRIMITIVES],
  ['Paper through import =', feature, "import paper = require('react-native-paper');\nexport const all = paper;", PRIMITIVES],
  ['React Native through import =', feature, "import native = require('react-native');\nexport const all = native;", PRIMITIVES],
  ['React Native through import()', feature, "export const load = () => import('react-native');", PRIMITIVES],
  ['a React Native star re-export', ui.replace('components/ui', 'components/app'), "export * from 'react-native';", PRIMITIVES],
  ['a React Native star re-export, as a link too', feature, "export * from 'react-native';", LINK],
  ['the router Stack in a route', route, routerStack, STACK],
  ['the router Stack in a feature', feature, routerStack, STACK],
  ['the router Stack in a primitive', ui, routerStack, STACK],
  ['the router Stack from its own module', feature, imports('expo-router/stack'), STACK],
  ['the router Stack through require', feature, "export const used = require('expo-router').Stack;", STACK],
  ['a router Stack re-export', feature, "export { Stack } from 'expo-router';", STACK],
  ['the router Stack destructured from require', feature, "export const { Stack } = require('expo-router');", STACK],
  ['Paper in a nested layout', 'src/app/settings/_layout.tsx', fromPaper('Button'), PRIMITIVES],
  ['a file outside the architecture', 'src/misc/example.ts', 'export const one = 1;', /does not belong to any/],
  ['BUILD_VARIANT in src/', logic, 'export const variant = process.env.BUILD_VARIANT;', VARIANT_FLAG],
  ['src/ importing a variant', 'src/config/example.ts', imports('../../variants/shared/transport-policy'), VARIANT_IMPORT],
  ['a variant importing logic from src/', variant, imports('@/features/health/service'), VARIANT_VALUE],
  ['a variant importing config by a relative path', variant, imports('../../src/config/env'), VARIANT_VALUE],
  ['a variant importing app components', variant, imports('@/components/app/screen'), VARIANT_VALUE],
  ['a literal color in a variant', variant, "export const tint = '#ff0000';", COLOR],
  ['a UI library in a variant', variant, fromPaper('Button'), PRIMITIVES],
  ['fetch in a variant', variant, request, NETWORK],
  ['a JavaScript file in variants/', 'variants/dev/example.js', 'export const one = 1;', VARIANT_TS_ONLY],
  ['two components in a route file', 'src/app/example.tsx', 'const A = () => <View />;\nexport default function B() {\n  return <A />;\n}', /one React component/],
];

const allowed: Allowed[] = [
  ['tokens, flex and zero', ui, styled("gap: space[2], flex: 1, margin: 0, width: '100%'")],
  ['a token size prop', ui, element('size={iconSize.md} color={color.text.primary}')],
  ['non-style numbers in logic', 'src/domain/example.ts', styled('start: 1, end: 5')],
  ['turning detection off', ui, element('dataDetectorTypes="none"')],
  ['literal app routes', ui, "import { router } from 'expo-router';\nexport const go = () => router.replace('/settings');"],
  ['a literal app href', ui, element('href="/settings"')],
  ['a literal app href in a route', route, element('href="/settings"')],
  ['a literal app href in a feature', feature, element('href="/settings"')],
  ['a literal app href in an app component', appComponent, element('href="/settings"')],
  ['a literal app href in a layout', layout, element('href="/settings"')],
  ['a forwarded href in a primitive', ui, element('href={href}')],
  ['literal values in the theme', 'src/theme/example.ts', styled("fontSize: 14, color: '#000000'")],
  ['Linking in the wrapper', EXTERNAL_LINKS_WRAPPER, linking],
  ['Linking in a test', 'src/components/ui/example.test.tsx', linking],
  [
    'a variant importing primitives, the theme and pure feature modules',
    variant,
    ['@/components/ui/button', '@/theme', '@/features/health/model', '@/features/health/repository.fake']
      .map((from, i) => `import { thing as t${i} } from '${from}';\nexport const u${i} = t${i};`)
      .join('\n'),
  ],
  ['a variant importing only a type from src/', variant, "import type * as Real from '@/config/env';\nexport type Used = typeof Real;"],
  ['an app component importing a primitive', 'src/components/app/example.tsx', imports('@/components/ui/button')],
  ['Paper in a primitive', ui, fromPaper('Button')],
  ['React Native Text in a primitive', ui, fromNative('Text')],
  ['React Native layout views in a feature', feature, "import { FlatList, ScrollView, View } from 'react-native';\nexport const all = [FlatList, ScrollView, View];"],
  ['a React Native type in a feature', feature, "import type { TextStyle, TextProps } from 'react-native';\nexport type Used = [TextStyle, TextProps];"],
  ['a Paper type in a feature', feature, "import type { MD3Theme } from 'react-native-paper';\nexport type Used = MD3Theme;"],
  ['a Paper type in the root layout', layout, "import type { MD3Theme } from 'react-native-paper';\nexport type Used = MD3Theme;"],
  ['the router Stack in the root layout', layout, routerStack],
  ['the router Stack in a nested layout', 'src/app/settings/_layout.tsx', routerStack],
  ['the router Stack type', feature, "import { type Stack } from 'expo-router';\nexport type Used = typeof Stack;"],
  ['the provider in the root layout', layout, fromPaper('PaperProvider')],
  ['the theme functions in the Paper theme', paperTheme, fromPaper('configureFonts')],
  ['a feature through its index in a route', route, imports('@/features/health')],
  ['a feature model in a route folder', 'src/app/example.ts', imports('@/features/health/model')],
  ['fetch in the API client', 'src/api/client.ts', request],
  ['the client provider in the root layout', 'src/app/_layout.tsx', imports('@/hooks/api-client')],
  ['useApiClient in feature hooks', 'src/features/health/hooks.ts', clientHook],
  ['a repository type in a service', logic, typeImport],
  ['the API client in a repository', 'src/features/health/repository.ts', imports('@/api')],
  ['a component with more branches than logic may have', ui, branching(8)],
];

let messages: string[][] = [];

beforeAll(() => {
  const script = path.join(__dirname, 'lint-snippets.js');
  const input = JSON.stringify([...rejected, ...allowed].map(([, filePath, code]) => ({ filePath, code })));
  messages = JSON.parse(execFileSync(process.execPath, [script], { input, encoding: 'utf8' }));
}, 60_000);

describe('lint rules', () => {
  it.each(rejected.map(([name, , , message], index) => [name, index, message] as const))(
    'rejects %s',
    (_name, index, message) => {
      expect(messages[index]?.join('\n')).toMatch(message);
    },
  );

  it.each(allowed.map(([name], index) => [name, rejected.length + index] as const))('allows %s', (_name, index) => {
    expect(messages[index]).toEqual([]);
  });
});
