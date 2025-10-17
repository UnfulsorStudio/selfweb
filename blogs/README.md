# 博客文章存储

这个目录用于存储Markdown格式的博客文章。

## 文件命名规范

- 文件名格式：`YYYY-MM-DD-title.md`
- 例如：`2024-01-15-my-first-blog.md`

## 文章格式

每篇文章应包含以下元数据（Front Matter）：

```yaml
---
title: "文章标题"
date: "2024-01-15"
summary: "文章摘要"
tags: ["标签1", "标签2"]
---

# 文章内容

这里是Markdown格式的文章内容...
```

## 数学公式支持

支持KaTeX数学公式：

- 行内公式：`$E = mc^2$`
- 块级公式：
```
$$
\int_{-\infty}^{\infty} e^{-x^2} dx = \sqrt{\pi}
$$
```