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

test('should omit video files whose recording failed to start', async ({ client }, testInfo) => {
  // Recording requires an existing page. Create the first page explicitly so
  // the first recording is a successful control and the second page receives
  // the derived video-1.webm filename.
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

  // The next page derives video-1.webm. A directory at that path makes the
  // screencast start fail while preserving a deterministic local scenario.
  await fs.promises.mkdir(testInfo.outputPath('video-1.webm'));

  const newTab = await client.callTool({
    name: 'browser_tabs',
    arguments: { action: 'new' },
  });
  expect(newTab.isError).toBeFalsy();

  const stop = await client.callTool({
    name: 'browser_stop_video',
    arguments: {},
  });
  const text = stop.content[0].type === 'text' ? stop.content[0].text : '';

  expect(text).toContain('video.webm');
  expect(text).not.toContain('video-1.webm');
});