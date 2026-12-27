import backgroundJs from '../../tabvault/src/background.js?raw';
import contentJs from '../../tabvault/src/content.js?raw';
import iconSvg from '../../tabvault/src/icon.svg?raw';
import sidebarHtml from '../../tabvault/src/sidebar.html?raw';
import sidebarCss from '../../tabvault/src/sidebar.css?raw';
import sidebarJs from '../../tabvault/src/sidebar.js?raw';
import manifestFirefox from '../../tabvault/manifests/manifest.firefox.json?raw';
import manifestChromium from '../../tabvault/manifests/manifest.chromium.json?raw';
import generateIconsJs from '../../tabvault/scripts/generate-icons.js?raw';
import buildJs from '../../tabvault/build.js?raw';
import pkgJson from '../../tabvault/package.json?raw';
import gitignore from '../../tabvault/.gitignore?raw';
import licenseText from '../../tabvault/LICENSE?raw';
import readmeMd from '../../tabvault/README.md?raw';

import icon16Url from '../../tabvault/src/icons/icon-16.png';
import icon48Url from '../../tabvault/src/icons/icon-48.png';
import icon128Url from '../../tabvault/src/icons/icon-128.png';

export interface ProjectFile {
  path: string;
  folder: string;
  name: string;
  language: string;
  summary: string;
  content: string;
}

export const RAW_EXTENSION_ASSETS = {
  iconSvg,
  icons: {
    16: icon16Url,
    48: icon48Url,
    128: icon128Url,
  },
};

export const PROJECT_FILES: ProjectFile[] = [
  {
    path: 'tabvault/src/content.js',
    folder: 'src',
    name: 'content.js',
    language: 'javascript',
    summary: 'Isolated Shadow DOM White Frosted-Glass Floating Widget with pointer dragging and pill minimize.',
    content: contentJs,
  },
  {
    path: 'tabvault/src/background.js',
    folder: 'src',
    name: 'background.js',
    language: 'javascript',
    summary: 'Cross-browser MV3 worker handling STASH_TABS, FREEZE_TABS, OPEN_TAB, and TOGGLE_VAULT fallback.',
    content: backgroundJs,
  },
  {
    path: 'tabvault/src/icon.svg',
    folder: 'src',
    name: 'icon.svg',
    language: 'svg',
    summary: '64x64 monochrome near-black vector icon with three crisp geometric tab bars.',
    content: iconSvg,
  },
  {
    path: 'tabvault/src/sidebar.html',
    folder: 'src',
    name: 'sidebar.html',
    language: 'html',
    summary: 'Standalone frosted-glass fallback page for restricted about: and chrome:// URLs.',
    content: sidebarHtml,
  },
  {
    path: 'tabvault/src/sidebar.css',
    folder: 'src',
    name: 'sidebar.css',
    language: 'css',
    summary: 'White Frosted-Glass & Monochrome stylesheet for the standalone fallback view.',
    content: sidebarCss,
  },
  {
    path: 'tabvault/src/sidebar.js',
    folder: 'src',
    name: 'sidebar.js',
    language: 'javascript',
    summary: 'Vanilla JS standalone vault controller for restricted browser pages.',
    content: sidebarJs,
  },
  {
    path: 'tabvault/manifests/manifest.firefox.json',
    folder: 'manifests',
    name: 'manifest.firefox.json',
    language: 'json',
    summary: 'Firefox MV3 v1.1.0 with gecko 140.0+, gecko_android 142.0+, content_scripts, and 0 AMO warnings.',
    content: manifestFirefox,
  },
  {
    path: 'tabvault/manifests/manifest.chromium.json',
    folder: 'manifests',
    name: 'manifest.chromium.json',
    language: 'json',
    summary: 'Chromium MV3 v1.1.0 with content_scripts, toggle-vault Alt+V shortcut, and PNG icons.',
    content: manifestChromium,
  },
  {
    path: 'tabvault/scripts/generate-icons.js',
    folder: 'scripts',
    name: 'generate-icons.js',
    language: 'javascript',
    summary: 'Zero-dependency Node.js PNG encoder using built-in zlib and fs for 16px, 48px, and 128px icons.',
    content: generateIconsJs,
  },
  {
    path: 'tabvault/build.js',
    folder: 'root',
    name: 'build.js',
    language: 'javascript',
    summary: 'Zero-dependency cross-browser build and PKZIP bundler outputting firefox and chromium zips.',
    content: buildJs,
  },
  {
    path: 'tabvault/package.json',
    folder: 'root',
    name: 'package.json',
    language: 'json',
    summary: 'Zero-dependency v1.1.0 package manifest with icons, build, and clean scripts.',
    content: pkgJson,
  },
  {
    path: 'tabvault/.gitignore',
    folder: 'root',
    name: '.gitignore',
    language: 'text',
    summary: 'Ignores build artifacts in dist/ and node_modules/.',
    content: gitignore,
  },
  {
    path: 'tabvault/LICENSE',
    folder: 'root',
    name: 'LICENSE',
    language: 'text',
    summary: 'Standard MIT Open Source License.',
    content: licenseText,
  },
  {
    path: 'tabvault/README.md',
    folder: 'root',
    name: 'README.md',
    language: 'markdown',
    summary: 'v1.1.0 documentation, floating architecture overview, build commands, and browser install steps.',
    content: readmeMd,
  },
];
