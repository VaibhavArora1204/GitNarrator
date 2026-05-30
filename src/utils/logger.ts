import * as vscode from 'vscode';

let channel: vscode.OutputChannel;

export const Logger = {
  init(context: vscode.ExtensionContext) {
    channel = vscode.window.createOutputChannel('GitNarrator');
    context.subscriptions.push(channel);
  },
  log(msg: string) { channel?.appendLine(`[${new Date().toISOString()}] ${msg}`); },
  error(msg: string) { channel?.appendLine(`[ERROR] ${msg}`); channel?.show(true); }
};
