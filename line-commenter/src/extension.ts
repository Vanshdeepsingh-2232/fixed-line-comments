import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
	// Helper to get relative path
	function getRelativePath(editor: vscode.TextEditor): string | undefined {
		const workspaceFolder = vscode.workspace.getWorkspaceFolder(editor.document.uri);
		if (workspaceFolder) {
			return vscode.workspace.asRelativePath(editor.document.uri);
		}
		// For files outside a workspace, we can use the full path as a key.
		// This is not ideal for portability, but it's better than nothing.
		return editor.document.uri.fsPath;
	}

	// Status bar button
	const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
	statusBar.text = "$(comment) Toggle Fixed";
	statusBar.command = "extension.toggleFixedComments";
	statusBar.show();

	// Command: Toggle Fixed Comments 
	let toggle = vscode.commands.registerCommand('extension.toggleFixedComments', () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {return;}

		const relativePath = getRelativePath(editor);
		if (!relativePath) {return;}

		const config = vscode.workspace.getConfiguration('fixedCommenter');
		const linesByFile: { [key: string]: number[] } = config.get('lines') || {};
		const uncommentLinesByFile: { [key: string]: number[] } = config.get('uncommentLines') || {};

		const linesToToggle = linesByFile[relativePath] || [];
		const linesToUncomment = uncommentLinesByFile[relativePath] || [];

		if (linesToToggle.length === 0 && linesToUncomment.length === 0) {
			vscode.window.showInformationMessage("No lines configured for this file.");
			return;
		}

		editor.edit(editBuilder => {
			// Use a set to avoid processing the same line twice
			const processedLines = new Set<number>();

			// Process uncomment lines first
			for (const line of linesToUncomment) {
				if (line < editor.document.lineCount && !processedLines.has(line)) {
					const lineText = editor.document.lineAt(line).text;
					if (lineText.trim().startsWith('//')) {
						const uncommented = lineText.replace(/^(\s*)\/\//, '$1');
						editBuilder.replace(editor.document.lineAt(line).range, uncommented);
					}
					processedLines.add(line);
				}
			}

			// Process toggle lines
			for (const line of linesToToggle) {
				if (line < editor.document.lineCount && !processedLines.has(line)) {
					const lineText = editor.document.lineAt(line).text;
					const lineRange = editor.document.lineAt(line).range;

					if (lineText.trim().startsWith('//')) {
						const uncommented = lineText.replace(/^(\s*)\/\//, '$1');
						editBuilder.replace(lineRange, uncommented);
					} else {
						editBuilder.insert(lineRange.start, '//');
					}
					processedLines.add(line);
				}
			}
		});
	});

	// Command: Add Current Line to Comments
	let addLine = vscode.commands.registerCommand('extension.addFixedCommentLine', () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {return;}

		const relativePath = getRelativePath(editor);
		if (!relativePath) {return;}

		const currentLine = editor.selection.active.line;
		const config = vscode.workspace.getConfiguration('fixedCommenter');
		let linesByFile: { [key: string]: number[] } = config.get('lines') || {};
		let lines = linesByFile[relativePath] || [];

		if (!lines.includes(currentLine)) {
			lines.push(currentLine);
			lines.sort((a, b) => a - b); // Keep it sorted
			linesByFile[relativePath] = lines;
			config.update('lines', linesByFile, vscode.ConfigurationTarget.Workspace);
			vscode.window.showInformationMessage(`Added line ${currentLine + 1} to fixed comments for this file.`);
		} else {
			vscode.window.showInformationMessage(`Line ${currentLine + 1} already exists in fixed comments for this file.`);
		}
	});

	// Command: Remove Current Line from Comments
	let removeComment = vscode.commands.registerCommand('extension.removeFixedCommentLine', () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {return;}

		const relativePath = getRelativePath(editor);
		if (!relativePath) {return;}

		const currentLine = editor.selection.active.line;
		const config = vscode.workspace.getConfiguration('fixedCommenter');
		let linesByFile: { [key: string]: number[] } = config.get('lines') || {};
		let lines = linesByFile[relativePath] || [];

		if (lines.includes(currentLine)) {
			linesByFile[relativePath] = lines.filter(l => l !== currentLine);
			if (linesByFile[relativePath].length === 0) {
				delete linesByFile[relativePath];
			}
			config.update('lines', linesByFile, vscode.ConfigurationTarget.Workspace);
			vscode.window.showInformationMessage(`Removed line ${currentLine + 1} from fixed comments for this file.`);
		} else {
			vscode.window.showInformationMessage(`Line ${currentLine + 1} is not in fixed comments for this file.`);
		}
	});

	// Command: Add Current Line to Uncomments
	let addUncomment = vscode.commands.registerCommand('extension.addUncommentFixedLine', () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {return;}

		const relativePath = getRelativePath(editor);
		if (!relativePath) {return;}

		const currentLine = editor.selection.active.line;
		const config = vscode.workspace.getConfiguration('fixedCommenter');
		let linesByFile: { [key: string]: number[] } = config.get('uncommentLines') || {};
		let lines = linesByFile[relativePath] || [];

		if (!lines.includes(currentLine)) {
			lines.push(currentLine);
			lines.sort((a, b) => a - b);
			linesByFile[relativePath] = lines;
			config.update('uncommentLines', linesByFile, vscode.ConfigurationTarget.Workspace);
			vscode.window.showInformationMessage(`Added line ${currentLine + 1} to fixed uncomments for this file.`);
		} else {
			vscode.window.showInformationMessage(`Line ${currentLine + 1} already exists in fixed uncomments for this file.`);
		}
	});

	// Command: Remove Current Line from Uncomments
	let removeUncomment = vscode.commands.registerCommand('extension.removeUncommentFixedLine', () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) {return;}

		const relativePath = getRelativePath(editor);
		if (!relativePath) {return;}

		const currentLine = editor.selection.active.line;
		const config = vscode.workspace.getConfiguration('fixedCommenter');
		let linesByFile: { [key: string]: number[] } = config.get('uncommentLines') || {};
		let lines = linesByFile[relativePath] || [];

		if (lines.includes(currentLine)) {
			linesByFile[relativePath] = lines.filter(l => l !== currentLine);
			if (linesByFile[relativePath].length === 0) {
				delete linesByFile[relativePath];
			}
			config.update('uncommentLines', linesByFile, vscode.ConfigurationTarget.Workspace);
			vscode.window.showInformationMessage(`Removed line ${currentLine + 1} from fixed uncomments for this file.`);
		} else {
			vscode.window.showInformationMessage(`Line ${currentLine + 1} is not in fixed uncomments for this file.`);
		}
	});

	// Command: Clear All Lines
	let clearLines = vscode.commands.registerCommand('extension.clearFixedCommentLines', () => {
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