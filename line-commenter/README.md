# Fixed Line Commenter

Toggle comments on fixed lines of code — configurable per project.

## Features
- Configure a list of line numbers in project `.vscode/settings.json`
- Toggle comments on all configured lines with one command
- Add / Remove lines interactively
- Clear all lines in one click
- Status bar button for quick access

## Configuration
In your **project** (`.vscode/settings.json`):
```json
{
  "fixedCommenter.lines": [2, 5, 10]
}


---

# 🚀 Building & Using

1. Install dependencies:
   ```bash
   npm install
