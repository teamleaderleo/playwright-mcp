/*
 * Copyright (c) Microsoft Corporation.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import fs from 'fs';

import { test, expect } from './fixtures';

test.use({ mcpArgs: ['--caps=devtools'] });

test('should report completed recordings when another recording fails to finalize', async ({ client }, testInfo) => {
  // Recording requires an existing page. Create the first page explicitly so
  // video.webm is a successful control and the second page receives the
  // derived video-1.webm filename.
  const firstTab = await client.callTool({
    name: 'browser_tabs',
    arguments: { action: 'new' },
  });
  expect(firstTab.isError).toBeFalsy();

  const start = await client.callTool({
    name: 'browser_start_video',
    arguments: { filename: 'video.webm' },
  });
  expect(start.isError).toBeFalsy();

  // The second screencast records to an internal temporary file. A directory
  // at its requested output path makes only its final copy fail at stop time.
  await fs.promises.mkdir(testInfo.outputPath('video-1.webm'));

  const secondTab = await client.callTool({
    name: 'browser_tabs',
    arguments: { action: 'new' },
  });
  expect(secondTab.isError).toBeFalsy();

  const stop = await client.callTool({
    name: 'browser_stop_video',
    arguments: {},
  });
  const text = stop.content[0].type === 'text' ? stop.content[0].text : '';

  // Prove that finalization is partial rather than wholly unsuccessful: the
  // first recording reached its requested destination with non-empty bytes.
  const completed = await fs.promises.stat(testInfo.outputPath('video.webm'));
  expect(completed.isFile()).toBe(true);
  expect(completed.size).toBeGreaterThan(0);

  // Even when another output fails, the stop receipt should preserve the
  // completed recording instead of returning only the later copy error.
  expect(text).toContain('video.webm');
});