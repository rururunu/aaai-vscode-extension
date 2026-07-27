import * as vscode from "vscode";

const DEBOUNCE_MS = 500;
const REQUEST_TIMEOUT_MS = 2_000;

interface IDEContextPayload {
  provider: "ide";
  ide: "vscode";
  workspace?: string;
  active_file?: string;
  language?: string;
  selection?: {
    text: string;
    start_line: number;
    end_line: number;
  };
  cursor?: {
    line: number;
    column: number;
  };
}

export function activate(context: vscode.ExtensionContext): void {
  let debounceTimer: NodeJS.Timeout | undefined;

  const schedulePush = (): void => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }
    debounceTimer = setTimeout(() => {
      debounceTimer = undefined;
      void pushCurrentContext();
    }, DEBOUNCE_MS);
  };

  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor(schedulePush),
    vscode.window.onDidChangeTextEditorSelection(schedulePush),
    vscode.workspace.onDidChangeTextDocument((event) => {
      if (event.document === vscode.window.activeTextEditor?.document) {
        schedulePush();
      }
    }),
    vscode.workspace.onDidChangeWorkspaceFolders(schedulePush),
    new vscode.Disposable(() => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
    }),
  );

  schedulePush();
}

async function pushCurrentContext(): Promise<void> {
  const editor = vscode.window.activeTextEditor;
  const payload: IDEContextPayload = {
    provider: "ide",
    ide: "vscode",
    workspace: vscode.workspace.workspaceFolders?.[0]?.uri.fsPath,
  };

  if (editor) {
    const document = editor.document;
    const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri)
      ?? vscode.workspace.workspaceFolders?.[0];
    const selection = editor.selection;
    payload.workspace = workspaceFolder?.uri.fsPath;
    payload.active_file = document.uri.scheme === "file" ? document.uri.fsPath : undefined;
    payload.language = document.languageId;
    payload.cursor = {
      line: selection.active.line + 1,
      column: selection.active.character + 1,
    };
    if (!selection.isEmpty) {
      payload.selection = {
        text: document.getText(selection),
        start_line: selection.start.line + 1,
        end_line: selection.end.line + 1,
      };
    }
  }

  const endpoint = vscode.workspace
    .getConfiguration("aaai")
    .get<string>("contextEndpoint", "http://127.0.0.1:18480/api/context/ide");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!response.ok) {
      console.debug(`AAAi IDE context rejected: HTTP ${response.status}`);
    }
  } catch (error) {
    // AAAi may not be running. Context delivery is intentionally best-effort.
    console.debug("AAAi IDE context unavailable", error);
  } finally {
    clearTimeout(timeout);
  }
}

export function deactivate(): void {}
