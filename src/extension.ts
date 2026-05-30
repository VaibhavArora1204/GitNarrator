import * as vscode from 'vscode';
import { narrateRepo } from './commands/narrateRepo';
import { narrateFile } from './commands/narrateFile';
import { narratePR } from './commands/narratePR';
import { generateChangelog } from './commands/generateChangelog';
import { setApiKey } from './config/settings';
import { Logger } from './utils/logger';

export function activate(context: vscode.ExtensionContext) {
  Logger.init(context);
  Logger.log('GitNarrator activated');

  context.subscriptions.push(
    vscode.commands.registerCommand('gitnarrator.narrateRepo', () => narrateRepo(context)),
    vscode.commands.registerCommand('gitnarrator.narrateFile', () => narrateFile(context)),
    vscode.commands.registerCommand('gitnarrator.narratePR', () => narratePR(context)),
    vscode.commands.registerCommand('gitnarrator.generateChangelog', () => generateChangelog(context)),
    vscode.commands.registerCommand('gitnarrator.setApiKey', () => setApiKey(context))
  );
}

export function deactivate() {}
