import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, output, signal, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Attachment } from './chat.models';

export interface ComposerSend { text: string; attachments: Attachment[]; }

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const MAX_SHARE_OF_PANE = 0.3;

@Component({
  selector: 'mp-chat-composer',
  imports: [MatIconModule],
  templateUrl: './chat-composer.component.html',
  styleUrl: './chat-composer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatComposerComponent {
  readonly disabled = input(false);
  readonly send = output<ComposerSend>();

  protected readonly text = signal('');
  protected readonly attachments = signal<Attachment[]>([]);
  protected readonly canSend = computed(() => !this.disabled() && (!!this.text().trim() || this.attachments().length > 0));
  protected readonly formatSize = formatSize;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly textarea = viewChild.required<ElementRef<HTMLTextAreaElement>>('ta');

  focus(): void {
    this.textarea().nativeElement.focus();
  }

  /** Clears text and attachments. */
  reset(): void {
    this.textarea().nativeElement.value = '';
    this.text.set('');
    this.attachments.set([]);
    this.grow();
  }

  protected onInput(ta: HTMLTextAreaElement): void {
    this.text.set(ta.value);
    this.grow();
  }

  protected onKeydown(e: KeyboardEvent): void {
    if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      this.submit();
      return;
    }
    // Phone keyboards have no Shift: Enter is a new line on touch.
    if (e.shiftKey || window.matchMedia('(pointer: coarse)').matches) return;
    e.preventDefault();
    this.submit();
  }

  protected addFiles(input: HTMLInputElement): void {
    const files = Array.from(input.files ?? [], f => ({ name: f.name, sizeBytes: f.size }));
    this.attachments.update(list => [...list, ...files]);
    input.value = '';
  }

  protected remove(index: number): void {
    this.attachments.update(list => list.filter((_, i) => i !== index));
  }

  protected submit(): void {
    if (!this.canSend()) return;
    this.send.emit({ text: this.text(), attachments: this.attachments() });
    this.reset();
    this.textarea().nativeElement.focus();
  }

  // CSS caps the line count; this adds the 30%-of-pane cap.
  private grow(): void {
    const ta = this.textarea().nativeElement;
    const pane = this.host.parentElement?.clientHeight ?? 0;
    ta.style.height = 'auto';
    const cap = pane ? pane * MAX_SHARE_OF_PANE : Infinity;
    ta.style.height = `${Math.min(ta.scrollHeight, cap)}px`;
  }
}
