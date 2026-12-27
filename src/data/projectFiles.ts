import backgroundJs from '../../tabvault/src/background.js?raw';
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
  sidebarHtml,
  sidebarCss,
  sidebarJs,
  iconSvg,
  icons: {
    16: icon16Url,
    48: icon48Url,
    128: icon128Url,
  },
};

export const PROJECT_FILES: ProjectFile[] = [
  {
    path: 'tabvault/src/background.js',
    folder: 'src',
    name: 'background.js',
    language: 'javascript',
    summary: 'Cross-browser service worker bridging Firefox sidebarAction and Chromium sidePanel.',
    content: backgroundJs,
  },
  {
    path: 'tabvault/src/icon.svg',
    folder: 'src',
    name: 'icon.svg',
    language: 'svg',
    summary: '64x64 pure monochrome Black & White geometric vector icon with 3 stacked tab bars.',
    content: iconSvg,
  },
  {
    path: 'tabvault/src/sidebar.html',
    folder: 'src',
    name: 'sidebar.html',
    language: 'html',
    summary: 'Vertical sidebar markup with monochrome SVG icons, sticky search, filter tabs, and footer.',
    content: sidebarHtml,
  },
  {
    path: 'tabvault/src/sidebar.css',
    folder: 'src',
    name: 'sidebar.css',
    language: 'css',
    summary: 'Zero-dependency pure monochrome Black & White stylesheet with Swiss-grid typography.',
    content: sidebarCss,
  },
  {
    path: 'tabvault/src/sidebar.js',
    folder: 'src',
    name: 'sidebar.js',
    language: 'javascript',
    summary: 'Vanilla JS vault controller: Stash All, Current, Freeze RAM, Pop/Keep, inline notes, and MD/JSON I/O.',
    content: sidebarJs,
  },
  {
    path: 'tabvault/manifests/manifest.firefox.json',
    folder: 'manifests',
    name: 'manifest.firefox.json',
    language: 'json',
    summary: 'Firefox Manifest V3 with sidebar_action, Alt+V command, and gecko data collection metadata.',
    content: manifestFirefox,
  },
  {
    path: 'tabvault/manifests/manifest.chromium.json',
    folder: 'manifests',
    name: 'manifest.chromium.json',
    language: 'json',
    summary: 'Chromium Manifest V3 with side_panel, sidePanel permission, service worker, and PNG icons.',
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
    summary: 'Zero-dependency package manifest with icons, build, and clean scripts.',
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
    summary: 'Documentation, architecture overview, build commands, and browser installation steps.',
    content: readmeMd,
  },
];
