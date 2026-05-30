import Anthropic from '@anthropic-ai/sdk';
import * as vscode from 'vscode';
import * as https from 'https';
import { SYSTEM_PROMPT } from './prompts';
import { NarratorPanel } from '../ui/NarratorPanel';

export async function getApiKey(context: vscode.ExtensionContext): Promise<string> {
  const apiKey = await context.secrets.get('gitnarrator.apiKey');
  if (!apiKey) {
    const action = await vscode.window.showErrorMessage(
      'GitNarrator: No API key set.',
      'Set API Key'
    );
    if (action === 'Set API Key') {
      await vscode.commands.executeCommand('gitnarrator.setApiKey');
    }
    throw new Error('No API key configured');
  }
  return apiKey;
}

export async function streamNarrative(
  context: vscode.ExtensionContext,
  panel: NarratorPanel,
  userPrompt: string,
  title: string
): Promise<void> {
  const apiKey = await getApiKey(context);
  
  panel.startStreaming(title);

  try {
    if (apiKey.startsWith('gsk_')) {
      await streamGroq(apiKey, userPrompt, panel);
    } else {
      await streamAnthropic(apiKey, userPrompt, panel);
    }
    panel.finishStreaming();
  } catch (err: any) {
    throw err;
  }
}

async function streamAnthropic(apiKey: string, userPrompt: string, panel: NarratorPanel) {
  const client = new Anthropic({ apiKey });
  const config = vscode.workspace.getConfiguration('gitnarrator');
  const model = config.get<string>('model', 'claude-opus-4-6');

  const stream = await client.messages.stream({
    model,
    max_tokens: 1500,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: userPrompt }]
  });

  for await (const chunk of stream) {
    if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
      panel.appendChunk(chunk.delta.text);
    }
  }
}

function streamGroq(apiKey: string, userPrompt: string, panel: NarratorPanel): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const data = JSON.stringify({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt }
      ],
      stream: true,
      max_tokens: 1500
    });

    const req = https.request('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    }, (res) => {
      if (res.statusCode !== 200) {
        let errData = '';
        res.on('data', chunk => errData += chunk.toString());
        res.on('end', () => reject(new Error(`Groq API error ${res.statusCode}: ${errData}`)));
        return;
      }

      let buffer = '';
      res.on('data', (chunk) => {
        buffer += chunk.toString('utf-8');
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;
          const payload = trimmed.slice(6).trim();
          if (payload === '[DONE]') continue;
          try {
            const parsed = JSON.parse(payload);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) panel.appendChunk(content);
          } catch (e) {}
        }
      });

      res.on('end', () => resolve());
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}
