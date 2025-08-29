import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
	// Helper to get the relative path of the active editor's file
    function getRelativePath(editor: vscode.TextEditor): string {
        const workspaceFolder = vscode.workspace.getWorkspaceFolder(editor.document.uri);
        return workspaceFolder 
            ? vscode.workspace.asRelativePath(editor.document.uri) 
            : editor.document.uri.fsPath;
    }

	// Status bar button
	const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
	statusBar.text = "$(comment) Toggle Fixed";
	statusBar.command = "extension.toggleFixedComments";
	statusBar.show();

	// Command: Toggle Fixed Comments 
    const toggle = vscode.commands.registerCommand('extension.toggleFixedComments', () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) { return; }

        const relativePath = getRelativePath(editor);
        const config = vscode.workspace.getConfiguration('fixedCommenter');
        const linesByFile: { [key: string]: number[] } = config.get('lines') || {};
        const uncommentLinesByFile: { [key: string]: number[] } = config.get('uncommentLines') || {};

        const linesToToggle = linesByFile[relativePath] || [];
        const linesToUncomment = uncommentLinesByFile[relativePath] || [];

        const allLines = [...new Set([...linesToToggle, ...linesToUncomment])];

        if (allLines.length === 0) {
            vscode.window.showInformationMessage("No lines configured for this file.");
            return;
        }

        editor.edit(editBuilder => {
            allLines.forEach(line => {
                if (line < editor.document.lineCount) {
                    const lineText = editor.document.lineAt(line).text;
                    const lineRange = editor.document.lineAt(line).range;
                    const isCommented = lineText.trim().startsWith('//');

                    if (isCommented) {
                        const uncommented = lineText.replace(/^(\s*)\/\//, '$1');
                        editBuilder.replace(lineRange, uncommented);
                    } else {
                        const lineInfo = editor.document.lineAt(line);
                        const insertPosition = lineInfo.range.start.translate(0, lineInfo.firstNonWhitespaceCharacterIndex);
                        editBuilder.insert(insertPosition, '//');
                    }
                }
            });
        });
    });

	// Helper function to update line configuration
    const updateLineConfig = (action: 'add' | 'remove', configKey: 'lines' | 'uncommentLines') => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) { return; }

        const relativePath = getRelativePath(editor);
        const currentLine = editor.selection.active.line;
        const config = vscode.workspace.getConfiguration('fixedCommenter');
        const linesByFile: { [key: string]: number[] } = { ...(config.get(configKey) || {}) };
        let lines = linesByFile[relativePath] || [];
        const lineExists = lines.includes(currentLine);

        if (action === 'add') {
            if (!lineExists) {
                lines.push(currentLine);
                lines.sort((a, b) => a - b);
                linesByFile[relativePath] = lines;
                config.update(configKey, linesByFile, vscode.ConfigurationTarget.Workspace);
                vscode.window.showInformationMessage(`Added line ${currentLine + 1} to fixed ${configKey === 'lines' ? 'comments' : 'uncomments'} for this file.`);
            } else {
                vscode.window.showInformationMessage(`Line ${currentLine + 1} already exists in fixed ${configKey === 'lines' ? 'comments' : 'uncomments'} for this file.`);
            }
        } else if (action === 'remove') {
            if (lineExists) {
                lines = lines.filter(l => l !== currentLine);
                if (lines.length === 0) {
                    delete linesByFile[relativePath];
                } else {
                    linesByFile[relativePath] = lines;
                }
                config.update(configKey, linesByFile, vscode.ConfigurationTarget.Workspace);
                vscode.window.showInformationMessage(`Removed line ${currentLine + 1} from fixed ${configKey === 'lines' ? 'comments' : 'uncomments'} for this file.`);
            } else {
                vscode.window.showInformationMessage(`Line ${currentLine + 1} is not in fixed ${configKey === 'lines' ? 'comments' : 'uncomments'} for this file.`);
            }
        }
    };

    // Command registrations
    const addLine = vscode.commands.registerCommand('extension.addFixedCommentLine', () => updateLineConfig('add', 'lines'));
    const removeComment = vscode.commands.registerCommand('extension.removeFixedCommentLine', () => updateLineConfig('remove', 'lines'));
    const addUncomment = vscode.commands.registerCommand('extension.addUncommentFixedLine', () => updateLineConfig('add', 'uncommentLines'));
    const removeUncomment = vscode.commands.registerCommand('extension.removeUncommentFixedLine', () => updateLineConfig('remove', 'uncommentLines'));

    // Command: Clear All Lines
    const clearLines = vscode.commands.registerCommand('extension.clearFixedCommentLines', () => {
        const config = vscode.workspace.getConfiguration('fixedCommenter');
        config.update('lines', {}, vscode.ConfigurationTarget.Workspace);
        config.update('uncommentLines', {}, vscode.ConfigurationTarget.Workspace);
        vscode.window.showInformationMessage("Cleared all fixed comment & uncomment lines for the entire workspace.");
    });

    // Register all disposables
    context.subscriptions.push(
        toggle,
        addLine,
        removeComment,
        addUncomment,
        removeUncomment,
        clearLines,
        statusBar
    );
}

export function deactivate() { }