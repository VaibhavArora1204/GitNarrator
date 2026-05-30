import * as vscode from 'vscode';

export class NarratorPanel {
  public static currentPanel: NarratorPanel | undefined;
  private readonly _panel: vscode.WebviewPanel;
  private _disposables: vscode.Disposable[] = [];

  private constructor(panel: vscode.WebviewPanel, _extensionUri: vscode.Uri) {
    this._panel = panel;
    this._panel.webview.html = this._getHtml();
    this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
  }

  public static createOrShow(extensionUri: vscode.Uri): NarratorPanel {
    const column = vscode.window.activeTextEditor
      ? vscode.window.activeTextEditor.viewColumn
      : undefined;

    if (NarratorPanel.currentPanel) {
      NarratorPanel.currentPanel._panel.reveal(column);
      return NarratorPanel.currentPanel;
    }

    const panel = vscode.window.createWebviewPanel(
      'gitnarrator',
      'GitNarrator',
      column || vscode.ViewColumn.Beside,
      { enableScripts: true, retainContextWhenHidden: true }
    );

    NarratorPanel.currentPanel = new NarratorPanel(panel, extensionUri);
    return NarratorPanel.currentPanel;
  }

  public startStreaming(title: string) {
    this._panel.webview.postMessage({ type: 'start', title });
  }

  public appendChunk(text: string) {
    this._panel.webview.postMessage({ type: 'chunk', text });
  }

  public finishStreaming() {
    this._panel.webview.postMessage({ type: 'done' });
  }

  public showError(message: string) {
    this._panel.webview.postMessage({ type: 'error', message });
  }

  private _getHtml(): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>GitNarrator</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Fira+Code:wght@300;400;500;700&display=swap');

  :root {
    --gn-accent: #f5a623;
    --gn-bg: var(--vscode-editor-background);
    --gn-fg: var(--vscode-editor-foreground);
    --gn-muted: var(--vscode-descriptionForeground);
    --gn-border: var(--vscode-panel-border);
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    font-family: 'Fira Code', 'Courier New', monospace;
    background: var(--gn-bg);
    color: var(--gn-fg);
    font-size: 12.5px;
    line-height: 1.75;
    display: flex;
    min-height: 100vh;
  }

  #spine {
    width: 3px;
    background: var(--gn-accent);
    flex-shrink: 0;
    transform-origin: top;
    animation: spineGrow 400ms ease-out forwards;
    transform: scaleY(0);
  }
  @keyframes spineGrow { to { transform: scaleY(1); } }

  #main {
    padding: 28px 28px 60px 24px;
    max-width: 700px;
    flex: 1;
  }

  #header {
    display: flex;
    align-items: baseline;
    gap: 12px;
    margin-bottom: 24px;
    border-bottom: 1px solid var(--gn-border);
    padding-bottom: 14px;
  }
  #logo {
    font-size: 13px;
    font-weight: 700;
    color: var(--gn-accent);
    letter-spacing: 2px;
    text-transform: uppercase;
  }
  #tagline {
    font-size: 10px;
    color: var(--gn-muted);
    letter-spacing: 1px;
  }

  #title {
    font-size: 11px;
    font-weight: 500;
    color: var(--gn-accent);
    letter-spacing: 1.5px;
    text-transform: uppercase;
    margin-bottom: 20px;
    min-height: 16px;
  }

  #content { color: var(--gn-fg); }

  #content h2 {
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 2px;
    text-transform: uppercase;
    color: var(--gn-accent);
    margin: 24px 0 10px;
    border-bottom: 1px solid var(--gn-border);
    padding-bottom: 4px;
  }

  #content h3 {
    font-size: 11px;
    font-weight: 600;
    color: var(--gn-fg);
    margin: 16px 0 6px;
  }

  #content p { margin: 8px 0; }

  #content ul {
    padding-left: 16px;
    margin: 8px 0;
    list-style: none;
  }
  #content ul li::before {
    content: '\\2192 ';
    color: var(--gn-accent);
    font-weight: 700;
  }
  #content li { margin: 5px 0; }

  #content strong { color: var(--gn-accent); font-weight: 600; }
  #content code {
    background: rgba(245,166,35,0.08);
    border: 1px solid rgba(245,166,35,0.2);
    padding: 1px 5px;
    font-size: 11px;
  }

  #cursor {
    display: none;
    color: var(--gn-accent);
    animation: blink 700ms step-end infinite;
    font-weight: 700;
    font-size: 14px;
    line-height: 1;
    vertical-align: text-bottom;
  }
  @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }

  #footer {
    position: fixed;
    bottom: 0;
    left: 3px;
    right: 0;
    background: var(--gn-bg);
    border-top: 1px solid var(--gn-border);
    padding: 8px 24px;
    display: flex;
    align-items: center;
    gap: 16px;
  }

  #status {
    font-size: 10px;
    color: var(--gn-muted);
    letter-spacing: 1px;
    text-transform: uppercase;
  }

  #copy-btn {
    font-family: inherit;
    font-size: 10px;
    background: none;
    border: 1px solid var(--gn-border);
    color: var(--gn-muted);
    cursor: pointer;
    padding: 3px 8px;
    letter-spacing: 1px;
    display: none;
    transition: color 0.15s, border-color 0.15s;
  }
  #copy-btn:hover { color: var(--gn-accent); border-color: var(--gn-accent); }

  .error-text { color: #e06c75; font-size: 11px; }
</style>
</head>
<body>
<div id="spine"></div>
<div id="main">
  <div id="header">
    <span id="logo">GitNarrator</span>
    <span id="tagline">git history \\u2192 human narrative</span>
  </div>
  <div id="title"></div>
  <div id="content"></div>
  <span id="cursor">\\u2588</span>
</div>

<div id="footer">
  <span id="status">ready</span>
  <button id="copy-btn" onclick="copyContent()">[copy]</button>
</div>

<script>
  let rawText = '';
  const content = document.getElementById('content');
  const cursor = document.getElementById('cursor');
  const titleEl = document.getElementById('title');
  const status = document.getElementById('status');
  const copyBtn = document.getElementById('copy-btn');

  window.addEventListener('message', ({ data: msg }) => {
    if (msg.type === 'start') {
      rawText = '';
      content.innerHTML = '';
      titleEl.textContent = msg.title;
      cursor.style.display = 'inline';
      status.textContent = 'analyzing...';
      copyBtn.style.display = 'none';
    } else if (msg.type === 'chunk') {
      rawText += msg.text;
      content.innerHTML = render(rawText);
    } else if (msg.type === 'done') {
      cursor.style.display = 'none';
      status.textContent = 'done';
      copyBtn.style.display = 'inline-block';
    } else if (msg.type === 'error') {
      cursor.style.display = 'none';
      content.innerHTML = '<span class="error-text">error: ' + msg.message + '</span>';
      status.textContent = 'error';
    }
  });

  function render(t) {
    return t
      .replace(/^## (.+)$/gm, '<h2>$1</h2>')
      .replace(/^### (.+)$/gm, '<h3>$1</h3>')
      .replace(/\\*\\*(.+?)\\*\\*/g, '<strong>$1</strong>')
      .replace(/\\\`([^\\\`]+)\\\`/g, '<code>$1</code>')
      .replace(/^[-*] (.+)$/gm, '<li>$1</li>')
      .replace(/(<li>[\\s\\S]*?<\\/li>)/g, '<ul>$1</ul>')
      .replace(/\\n\\n+/g, '<br><br>');
  }

  function copyContent() {
    navigator.clipboard.writeText(rawText).then(() => {
      copyBtn.textContent = '[copied]';
      setTimeout(() => { copyBtn.textContent = '[copy]'; }, 2000);
    });
  }
</script>
</body>
</html>`;
  }

  public dispose() {
    NarratorPanel.currentPanel = undefined;
    this._panel.dispose();
    this._disposables.forEach(d => d.dispose());
  }
}
