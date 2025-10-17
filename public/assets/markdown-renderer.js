/**
 * Markdown渲染器
 * 支持KaTeX数学公式和代码高亮
 */

// 加载KaTeX CSS
const katexCSS = document.createElement('link');
katexCSS.rel = 'stylesheet';
katexCSS.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.css';
document.head.appendChild(katexCSS);

// 加载highlight.js CSS
const hlCSS = document.createElement('link');
hlCSS.rel = 'stylesheet';
hlCSS.href = 'https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.9.0/build/styles/github.min.css';
document.head.appendChild(hlCSS);

class MarkdownRenderer {
  constructor() {
    this.katexLoaded = false;
    this.hljsLoaded = false;
    this.loadLibraries();
  }

  async loadLibraries() {
    // 加载KaTeX
    if (!window.katex) {
      await this.loadScript('https://cdn.jsdelivr.net/npm/katex@0.16.8/dist/katex.min.js');
      this.katexLoaded = true;
    }

    // 加载highlight.js
    if (!window.hljs) {
      await this.loadScript('https://cdn.jsdelivr.net/gh/highlightjs/cdn-release@11.9.0/build/highlight.min.js');
      this.hljsLoaded = true;
    }
  }

  loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  // 渲染数学公式
  renderMath(html) {
    if (!window.katex) return html;

    // 渲染块级公式 $$...$$
    html = html.replace(/\$\$([^$]+)\$\$/g, (match, formula) => {
      try {
        return katex.renderToString(formula.trim(), { displayMode: true });
      } catch (e) {
        console.error('KaTeX渲染错误:', e);
        return match;
      }
    });

    // 渲染行内公式 $...$
    html = html.replace(/\$([^$]+)\$/g, (match, formula) => {
      try {
        return katex.renderToString(formula.trim(), { displayMode: false });
      } catch (e) {
        console.error('KaTeX渲染错误:', e);
        return match;
      }
    });

    return html;
  }

  // 渲染代码高亮
  renderCodeHighlight(element) {
    if (!window.hljs) return;

    const codeBlocks = element.querySelectorAll('pre code');
    codeBlocks.forEach(block => {
      hljs.highlightElement(block);
    });
  }

  // 简单的Markdown解析器
  parseMarkdown(markdown) {
    let html = markdown;

    // 标题
    html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
    html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
    html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

    // 粗体和斜体
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

    // 代码块
    html = html.replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => {
      const language = lang ? ` class="language-${lang}"` : '';
      return `<pre><code${language}>${code.trim()}</code></pre>`;
    });

    // 行内代码
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    // 链接
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>');

    // 图片
    html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" />');

    // 表格
    html = this.parseTable(html);

    // 列表
    html = this.parseList(html);

    // 段落
    html = html.replace(/\n\n/g, '</p><p>');
    html = '<p>' + html + '</p>';

    // 清理空段落
    html = html.replace(/<p><\/p>/g, '');
    html = html.replace(/<p>(<h[1-6]>)/g, '$1');
    html = html.replace(/(<\/h[1-6]>)<\/p>/g, '$1');
    html = html.replace(/<p>(<pre>)/g, '$1');
    html = html.replace(/(<\/pre>)<\/p>/g, '$1');

    return html;
  }

  parseTable(html) {
    const tableRegex = /(\|.*\|\n)+/g;
    return html.replace(tableRegex, (match) => {
      const rows = match.trim().split('\n');
      if (rows.length < 2) return match;

      let table = '<table class="markdown-table">';
      
      // 表头
      const headerCells = rows[0].split('|').slice(1, -1);
      table += '<thead><tr>';
      headerCells.forEach(cell => {
        table += `<th>${cell.trim()}</th>`;
      });
      table += '</tr></thead>';

      // 跳过分隔行，处理数据行
      table += '<tbody>';
      for (let i = 2; i < rows.length; i++) {
        const cells = rows[i].split('|').slice(1, -1);
        table += '<tr>';
        cells.forEach(cell => {
          table += `<td>${cell.trim()}</td>`;
        });
        table += '</tr>';
      }
      table += '</tbody></table>';

      return table;
    });
  }

  parseList(html) {
    // 无序列表
    html = html.replace(/^\- (.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

    // 有序列表
    html = html.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');
    
    return html;
  }

  // 主渲染方法
  async render(markdown, container) {
    await this.loadLibraries();

    let html = this.parseMarkdown(markdown);
    html = this.renderMath(html);

    container.innerHTML = html;
    this.renderCodeHighlight(container);

    return container;
  }
}

// 导出全局实例
window.markdownRenderer = new MarkdownRenderer();