import * as vscode from 'vscode';

export async function setApiKey(context: vscode.ExtensionContext) {
  const key = await vscode.window.showInputBox({
    prompt: 'Enter your API key (stored securely in VS Code SecretStorage)',
    password: true,
    placeHolder: 'sk-... or gsk-...',
    validateInput: v => (v && v.trim().length > 10) ? null : 'Key must be at least 10 characters'
  });

  if (key) {
    await context.secrets.store('gitnarrator.apiKey', key.trim());
    vscode.window.showInformationMessage('GitNarrator: API key saved securely ✓');
  }
}
