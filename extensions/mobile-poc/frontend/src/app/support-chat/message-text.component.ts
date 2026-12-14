import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

type Segment =
  | { kind: 'p'; text: string }
  | { kind: 'ul'; items: string[] }
  | { kind: 'code'; text: string };

const FENCE = /^\s*```/;

function parseSegments(text: string): Segment[] {
  const lines = text.split('\n');
  const out: Segment[] = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (FENCE.test(line)) {
      const code: string[] = [];
      while (++i < lines.length && !FENCE.test(lines[i])) code.push(lines[i]);
      out.push({ kind: 'code', text: code.join('\n') });
    } else if (line.startsWith('- ')) {
      const last = out.at(-1);
      if (last?.kind === 'ul') last.items.push(line.slice(2));
      else out.push({ kind: 'ul', items: [line.slice(2)] });
    } else if (line.trim()) {
      out.push({ kind: 'p', text: line });
    }
  }
  return out;
}

@Component({
  selector: 'mp-message-text',
  template: `
    @for (s of segments(); track $index) {
      @switch (s.kind) {
        @case ('code') { <pre tabindex="0"><code>{{ s.text }}</code></pre> }
        @case ('ul') {
          <ul>
            @for (item of s.items; track $index) { <li>{{ item }}</li> }
          </ul>
        }
        @default { <p>{{ s.text }}</p> }
      }
    }
  `,
  styles: `
    @use '../shared/g-structure' as *;

    :host {
      display: block;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    p,
    ul {
      margin: 0 0 6px;
    }

    ul {
      padding-left: 1.25rem;
    }

    pre {
      margin: 4px 0 6px;
      padding: 8px 10px;
      max-width: 100%;
      overflow-x: auto;
      white-space: pre;
      overflow-wrap: normal;
      border-radius: 8px;
      background: $g-code-surface;
      color: $g-terminal-fg; // --code-surface is dark in both modes
      color-scheme: dark; // dark scrollbar track
      font-family: $g-mono;
      font-size: 13px;
    }

    code {
      font-family: inherit;
      color: inherit;
    }

    :last-child {
      margin-bottom: 0;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MessageTextComponent {
  readonly text = input.required<string>();
  protected readonly segments = computed(() => parseSegments(this.text()));
}
