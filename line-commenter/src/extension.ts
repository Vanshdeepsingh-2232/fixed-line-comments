import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
	// Status bar button
	const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
	statusBar.text = "$(comment) Toggle Fixed";
	statusBar.command = "extension.toggleFixedComments";
	statusBar.show();

	// Command: Toggle Fixed Comments 
	let toggle = vscode.commands.registerCommand('extension.toggleFixedComments', () => { 
		const editor = vscode.window.activeTextEditor; 
		if (!editor) return;

		const config = vscode.workspace.getConfiguration('fixedCommenter');
		const linesToToggle: number[] = config.get('lines') || [];

		if (linesToToggle.length === 0) {
			vscode.window.showInformationMessage("No lines configured. Use 'Add Current Line' to configure.");
			return;
		}

		editor.edit(editBuilder => {
			for (let line of linesToToggle) {
				if (line < editor.document.lineCount) {
					const lineText = editor.document.lineAt(line).text;
					const lineRange = editor.document.lineAt(line).range;

					if (lineText.trim().startsWith('//')) {
						const uncommented = lineText.replace(/^(\s*)\/\//, '$1');
						editBuilder.replace(lineRange, uncommented);
					} else {
						editBuilder.insert(lineRange.start, '//');
					}
				}
			}
		});
	});

	// Command: Add Current Line to Comments
	let addLine = vscode.commands.registerCommand('extension.addFixedCommentLine', () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) return;

		const currentLine = editor.selection.active.line;
		const config = vscode.workspace.getConfiguration('fixedCommenter');
		let lines: number[] = config.get('lines') || [];

		if (!lines.includes(currentLine)) {
			lines.push(currentLine);
			config.update('lines', lines, vscode.ConfigurationTarget.Workspace);
			vscode.window.showInformationMessage(`Added line ${currentLine + 1} to fixed comments.`);
		} else {
			vscode.window.showInformationMessage(`Line ${currentLine + 1} already exists in fixed comments.`);
		}
	});

	// Command: Remove Current Line from Comments
	let removeComment = vscode.commands.registerCommand('extension.removeFixedCommentLine', () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) return;

		const currentLine = editor.selection.active.line;
		const config = vscode.workspace.getConfiguration('fixedCommenter');
		let lines: number[] = config.get('lines') || [];

		if (lines.includes(currentLine)) {
			lines = lines.filter(l => l !== currentLine);
			config.update('lines', lines, vscode.ConfigurationTarget.Workspace);
			vscode.window.showInformationMessage(`Removed line ${currentLine + 1} from fixed comments.`);
		} else {
			vscode.window.showInformationMessage(`Line ${currentLine + 1} is not in fixed comments.`);
		}
	});

	// Command: Add Current Line to Uncomments
	let addUncomment = vscode.commands.registerCommand('extension.addUncommentFixedLine', () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) return;

		const currentLine = editor.selection.active.line;
		const config = vscode.workspace.getConfiguration('fixedCommenter');
		let lines: number[] = config.get('uncommentLines') || [];

		if (!lines.includes(currentLine)) {
			lines.push(currentLine);
			config.update('uncommentLines', lines, vscode.ConfigurationTarget.Workspace);
			vscode.window.showInformationMessage(`Added line ${currentLine + 1} to fixed uncomments.`);
		} else {
			vscode.window.showInformationMessage(`Line ${currentLine + 1} already exists in fixed uncomments.`);
		}
	});

	// Command: Remove Current Line from Uncomments
	let removeUncomment = vscode.commands.registerCommand('extension.removeUncommentFixedLine', () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) return;

		const currentLine = editor.selection.active.line;
		const config = vscode.workspace.getConfiguration('fixedCommenter');
		let lines: number[] = config.get('uncommentLines') || [];

		if (lines.includes(currentLine)) {
			lines = lines.filter(l => l !== currentLine);
			config.update('uncommentLines', lines, vscode.ConfigurationTarget.Workspace);
			vscode.window.showInformationMessage(`Removed line ${currentLine + 1} from fixed uncomments.`);
		} else {
			vscode.window.showInformationMessage(`Line ${currentLine + 1} is not in fixed uncomments.`);
		}
	});

	// Command: Uncomment Fixed Comments
	let uncomment = vscode.commands.registerCommand('extension.uncommentFixedComments', () => {
		const editor = vscode.window.activeTextEditor;
		if (!editor) return;

		const config = vscode.workspace.getConfiguration('fixedCommenter');
		const linesToToggle: number[] = config.get('uncommentLines') || [];

		if (linesToToggle.length === 0) {
			vscode.window.showInformationMessage("No lines configured for uncommenting. Use 'Add to Uncomments' to configure.");
			return;
		}

		editor.edit(editBuilder => {
			for (let line of linesToToggle) {
				if (line < editor.document.lineCount) {
					const lineText = editor.document.lineAt(line).text;
					const lineRange = editor.document.lineAt(line).range;

					if (lineText.trim().startsWith('//')) {
						// Always uncomment
						const uncommented = lineText.replace(/^(\s*)\/\//, '$1');
						editBuilder.replace(lineRange, uncommented);
					}
				}
			}
		});
	});

	// Command: Clear All Lines
	let clearLines = vscode.commands.registerCommand('extension.clearFixedCommentLines', () => {
		const config = vscode.workspace.getConfiguration('fixedCommenter');
		config.update('lines', [], vscode.ConfigurationTarget.Workspace);
		config.update('uncommentLines', [], vscode.ConfigurationTarget.Workspace);
		vscode.window.showInformationMessage("Cleared all fixed comment & uncomment lines.");
	});

	// Code Action Provider (Quick Fix menu when hovering line numbers)
	class FixedCommentCodeActionProvider implements vscode.CodeActionProvider {
		provideCodeActions(
			document: vscode.TextDocument,
			range: vscode.Range | vscode.Selection
		): vscode.ProviderResult<(vscode.CodeAction | vscode.Command)[]> {
			const currentLine = range.start.line;

			const config = vscode.workspace.getConfiguration('fixedCommenter');
			const commentLines: number[] = config.get('lines') || [];
			const uncommentLines: number[] = config.get('uncommentLines') || [];

			const actions: vscode.CodeAction[] = [];

			// --- For Comments
			if (commentLines.includes(currentLine)) {
				const remove = new vscode.CodeAction("➖ Remove from Fixed Comments", vscode.CodeActionKind.QuickFix);
				remove.command = { command: "extension.removeFixedCommentLine", title: "Remove from Fixed Comments" };
				actions.push(remove);
			} else {
				const add = new vscode.CodeAction("➕ Add to Comments", vscode.CodeActionKind.QuickFix);
				add.command = { command: "extension.addFixedCommentLine", title: "Add to Comments" };
				actions.push(add);
			}

			// --- For Uncomments
			if (uncommentLines.includes(currentLine)) {
				const remove = new vscode.CodeAction("➖ Remove from Fixed Uncomments", vscode.CodeActionKind.QuickFix);
				remove.command = { command: "extension.removeUncommentFixedLine", title: "Remove from Fixed Uncomments" };
				actions.push(remove);
			} else {
				const add = new vscode.CodeAction("➕ Add to Uncomments", vscode.CodeActionKind.QuickFix);
				add.command = { command: "extension.addUncommentFixedLine", title: "Add to Uncomments" };
				actions.push(add);
			}

			return actions;
		}
	}

	// Register all disposables
	context.subscriptions.push(
		toggle,
		addLine,
		removeComment,
		addUncomment,
		removeUncomment,
		clearLines,
		uncomment,
		statusBar
	);

	context.subscriptions.push(
		vscode.languages.registerCodeActionsProvider(
			{ scheme: "file" },
			new FixedCommentCodeActionProvider(),
			{ providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }
		)
	);
}

export function deactivate() { }
