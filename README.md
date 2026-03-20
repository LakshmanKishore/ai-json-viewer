# AI JSON Viewer 🚀

**AI JSON Viewer** is a powerful, modern, and developer-friendly tool designed to beautify and analyze complex AI/LLM API responses (OpenAI, Anthropic, Gemini, etc.). It automatically detects Markdown, deeply nested stringified JSON, and tool calls, rendering them in a clean, human-readable chat interface.

## ✨ Features

- 🌓 **Dark/Light Mode:** Full support for dark and light themes with system preference detection.
- 🧩 **Deep JSON Parsing:** Automatically detects and "unstringifies" nested JSON strings within objects (recursively!).
- 📝 **Markdown Ready:** Renders Markdown content beautifully (headers, lists, bold text, etc.) without external CDNs.
- 🎨 **Syntax Highlighting:** Theme-aware syntax highlighting for JSON and code blocks.
- 🛠️ **LLM Optimized:** Specialized handling for `reasoning_content`, `tool_calls`, and token usage metadata.
- 📋 **One-Click Copy:** Easily copy your raw JSON or formatted outputs.
- 🚀 **Built for Speed:** Powered by Vite, React 18, and Tailwind CSS.

## 🛠️ Tech Stack

- **Framework:** [Vite](https://vitejs.dev/) + [React 18](https://reactjs.org/)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/) + [@tailwindcss/typography](https://github.com/tailwindlabs/tailwindcss-typography)
- **Icons:** [Lucide React](https://lucide.dev/)
- **Markdown:** [react-markdown](https://github.com/remarkjs/react-markdown)
- **Syntax Highlighting:** [react-syntax-highlighter](https://github.com/react-syntax-highlighter/react-syntax-highlighter)

## 📦 Installation & Local Development

1. **Clone the repository:**
   ```bash
   git clone https://github.com/YOUR_USERNAME/ai-json-viewer.git
   cd ai-json-viewer
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Build for production:**
   ```bash
   npm run build
   ```

## 🌐 Deployment (Cloudflare Pages)

1. **Push your code to GitHub.**
2. Log in to the **Cloudflare Dashboard**.
3. Go to **Workers & Pages** > **Create Application** > **Pages** > **Connect to Git**.
4. Select this repository.
5. Use the following build settings:
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Build Output Directory:** `dist`
6. Click **Save and Deploy**.

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).
