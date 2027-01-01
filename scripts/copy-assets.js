#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const assetsDir = path.join('tools', 'tweakcn', 'assets_function');
const source = path.join(__dirname, '..', 'src', assetsDir, 'all_41_themes_metadata.json');
const destination = path.join(__dirname, '..', 'build', assetsDir, 'all_41_themes_metadata.json');

fs.mkdirSync(path.dirname(destination), { recursive: true });
fs.copyFileSync(source, destination);
