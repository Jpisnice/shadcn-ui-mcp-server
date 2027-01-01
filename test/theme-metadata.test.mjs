import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const serverPath = fileURLToPath(new URL('../build/index.js', import.meta.url));

test('resource:get_theme_metadata works when the server runs outside the repository', async () => {
  const cwd = mkdtempSync(path.join(tmpdir(), 'shadcn-mcp-server-'));
  const child = spawn(process.execPath, [serverPath], {
    cwd,
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  let stdout = '';
  let stderr = '';

  try {
    const response = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Timed out waiting for resources/read response. stderr: ${stderr}`));
      }, 10000);

      const finish = (fn, value) => {
        clearTimeout(timer);
        fn(value);
      };

      child.stdout.on('data', (chunk) => {
        stdout += chunk.toString();
        const lines = stdout.split('\n');
        stdout = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const message = JSON.parse(line);
            if (message.id === 2) {
              finish(resolve, message);
              return;
            }
          } catch {
            // Ignore non-JSON output from the server.
          }
        }
      });

      child.stderr.on('data', (chunk) => {
        stderr += chunk.toString();
      });

      child.once('error', (error) => finish(reject, error));
      child.once('exit', (code) => {
        finish(reject, new Error(`Server exited with code ${code} before responding. stderr: ${stderr}`));
      });

      const send = (message) => child.stdin.write(`${JSON.stringify(message)}\n`);
      send({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: {
          protocolVersion: '2025-06-18',
          capabilities: {},
          clientInfo: { name: 'theme-metadata-test', version: '1.0.0' },
        },
      });
      send({ jsonrpc: '2.0', method: 'notifications/initialized' });
      send({
        jsonrpc: '2.0',
        id: 2,
        method: 'resources/read',
        params: { uri: 'resource:get_theme_metadata' },
      });
    });

    assert.equal(response.error, undefined, `Unexpected JSON-RPC error: ${JSON.stringify(response.error)}`);
    assert.ok(response.result?.contents?.length, 'Expected resource contents in the response');

    const [content] = response.result.contents;
    assert.equal(content.uri, 'resource:get_theme_metadata');
    assert.equal(content.mimeType, 'application/json');

    const metadata = JSON.parse(content.text);
    assert.ok(metadata.themes && Object.keys(metadata.themes).length > 0, 'Expected theme metadata to contain themes');
  } finally {
    child.kill();
    rmSync(cwd, { recursive: true, force: true });
  }
});
