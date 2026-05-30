const Anthropic = require('@anthropic-ai/sdk');

const SYSTEM = `You are a senior engineer reading git history. Write a direct, specific narrative about what changed and why. Reference real file names and dates. No filler. Use markdown headers.`;

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();

  const { gitLog, apiKey } = req.body;
  if (!gitLog || !apiKey) return res.status(400).json({ error: 'Missing gitLog or apiKey' });

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');

  const client = new Anthropic({ apiKey });

  try {
    const stream = await client.messages.stream({
      model: 'claude-opus-4-6',
      max_tokens: 1000,
      system: SYSTEM,
      messages: [{
        role: 'user',
        content: `Analyze this git log and write a narrative:\n\n${gitLog.slice(0, 6000)}`
      }]
    });

    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
        res.write(`data: ${JSON.stringify({ text: chunk.delta.text })}\n\n`);
      }
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (err) {
    res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
    res.end();
  }
};
