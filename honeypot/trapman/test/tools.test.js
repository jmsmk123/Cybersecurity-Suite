import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toolOf } from '../src/diagnosis.js';

test('clients are called by their own names', () => {
  for (const [ua, name] of Object.entries({
    'httpx - Open-source project (github.com/projectdiscovery/httpx)': 'httpx (scanner)', 'python-httpx/0.28.1': 'python', 'python-requests/2.32.3': 'python',
    'WPScan v3.8.28 (https://wpscan.com/wordpress-security-scanner)': 'wpscan', 'masscan/1.3 (https://github.com/robertdavidgraham/masscan)': 'masscan', 'Mozilla/5.0 zgrab/0.x': 'zgrab',
    'Claude-User (claude-code/2.1.0; +https://support.anthropic.com/)': 'claude', 'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot': 'chatgpt',
    'okhttp/4.12.0': 'java', 'Java/17.0.9': 'java', 'Apache-HttpClient/4.5.14 (Java/17.0.9)': 'java', Ruby: 'ruby', 'GuzzleHttp/7': 'php', 'PostmanRuntime/7.43.0': 'postman',
    // As before.
    'curl/8.7.1': 'curl', 'Mozilla/5.0 (X11; Linux x86_64) Firefox/140.0': 'browser', 'Go-http-client/1.1': 'go', 'something else': 'other', '': 'no user agent',
  })) assert.equal(toolOf(ua), name, ua);
});
