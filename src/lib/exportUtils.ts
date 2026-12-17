import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { jsPDF } from 'jspdf';

export function computeWordAndCharCounts(text: string): { wordCount: number; charCount: number } {
  const trimmed = text.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  const charCount = text.length;
  return { wordCount, charCount };
}

export function htmlToPlainText(html: string): string {
  const container = document.createElement('div');
  container.innerHTML = html;
  return (container.innerText || container.textContent || '').trim();
}

export function markdownToHtml(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const htmlParts: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      htmlParts.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      htmlParts.push('</ol>');
      inOl = false;
    }
  };

  const formatInline = (text: string) =>
    text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code>$1</code>');

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeLists();
      continue;
    }
    if (line.startsWith('### ')) {
      closeLists();
      htmlParts.push(`<h3>${formatInline(line.slice(4))}</h3>`);
    } else if (line.startsWith('## ')) {
      closeLists();
      htmlParts.push(`<h2>${formatInline(line.slice(3))}</h2>`);
    } else if (line.startsWith('# ')) {
      closeLists();
      htmlParts.push(`<h1>${formatInline(line.slice(2))}</h1>`);
    } else if (line.startsWith('> ')) {
      closeLists();
      htmlParts.push(`<blockquote>${formatInline(line.slice(2))}</blockquote>`);
    } else if (/^[-*]\s+/.test(line)) {
      if (inOl) {
        htmlParts.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        htmlParts.push('<ul>');
        inUl = true;
      }
      htmlParts.push(`<li>${formatInline(line.replace(/^[-*]\s+/, ''))}</li>`);
    } else if (/^\d+\.\s+/.test(line)) {
      if (inUl) {
        htmlParts.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        htmlParts.push('<ol>');
        inOl = true;
      }
      htmlParts.push(`<li>${formatInline(line.replace(/^\d+\.\s+/, ''))}</li>`);
    } else {
      closeLists();
      htmlParts.push(`<p>${formatInline(line)}</p>`);
    }
  }
  closeLists();
  return htmlParts.join('');
}

function sanitizeFilename(title: string): string {
  return (title || 'writecraft-document')
    .toLowerCase()
    .replace(/[^a-z0-9\-_\s]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80) || 'writecraft-document';
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportAsTxt(title: string, plainText: string): void {
  const content = `${title}\n${'='.repeat(Math.min(title.length, 60))}\n\n${plainText}`;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `${sanitizeFilename(title)}.txt`);
}

export async function exportAsDocx(title: string, htmlContent: string): Promise<void> {
  const container = document.createElement('div');
  container.innerHTML = htmlContent;

  const paragraphs: Paragraph[] = [
    new Paragraph({
      text: title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 280 },
    }),
  ];

  const walkBlocks = (root: HTMLElement) => {
    const nodes = Array.from(root.childNodes);
    for (const node of nodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent?.trim();
        if (text) {
          paragraphs.push(new Paragraph({ children: [new TextRun(text)], spacing: { after: 160 } }));
        }
        continue;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) continue;
      const el = node as HTMLElement;
      const tag = el.tagName.toLowerCase();
      const text = (el.innerText || el.textContent || '').trim();
      if (!text) continue;

      if (tag === 'h1') {
        paragraphs.push(new Paragraph({ text, heading: HeadingLevel.HEADING_1, spacing: { before: 240, after: 140 } }));
      } else if (tag === 'h2') {
        paragraphs.push(new Paragraph({ text, heading: HeadingLevel.HEADING_2, spacing: { before: 220, after: 120 } }));
      } else if (tag === 'h3') {
        paragraphs.push(new Paragraph({ text, heading: HeadingLevel.HEADING_3, spacing: { before: 180, after: 100 } }));
      } else if (tag === 'ul' || tag === 'ol') {
        const items = Array.from(el.querySelectorAll('li'));
        items.forEach((li, idx) => {
          const liText = (li.innerText || li.textContent || '').trim();
          if (liText) {
            paragraphs.push(
              new Paragraph({
                text: tag === 'ol' ? `${idx + 1}. ${liText}` : liText,
                bullet: tag === 'ul' ? { level: 0 } : undefined,
                spacing: { after: 100 },
              })
            );
          }
        });
      } else if (tag === 'div') {
        walkBlocks(el);
      } else {
        paragraphs.push(
          new Paragraph({
            children: [new TextRun({ text, italics: tag === 'blockquote' })],
            spacing: { after: 160 },
          })
        );
      }
    }
  };

  walkBlocks(container);

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: paragraphs,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(blob, `${sanitizeFilename(title)}.docx`);
}

export function exportAsPdf(title: string, plainText: string): void {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 52;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(18);
  const titleLines = pdf.splitTextToSize(title || 'Untitled Document', maxWidth) as string[];
  pdf.text(titleLines, margin, y);
  y += titleLines.length * 24 + 12;

  pdf.setDrawColor(203, 213, 225);
  pdf.line(margin, y, pageWidth - margin, y);
  y += 22;

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(11);
  const paragraphs = plainText.split(/\n+/);

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      y += 10;
      continue;
    }
    const lines = pdf.splitTextToSize(trimmed, maxWidth) as string[];
    for (const line of lines) {
      if (y > pageHeight - margin) {
        pdf.addPage();
        y = margin;
      }
      pdf.text(line, margin, y);
      y += 16;
    }
    y += 8;
  }

  pdf.save(`${sanitizeFilename(title)}.pdf`);
}
