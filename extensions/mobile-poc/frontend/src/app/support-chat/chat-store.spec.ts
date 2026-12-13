import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { ChatStore } from './chat-store.service';

describe('ChatStore', () => {
  let store: ChatStore;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [ChatStore] });
    store = TestBed.inject(ChatStore);
  });

  it('seeds three tickets, newest first', () => expect(store.tickets().map(t => t.title)).toEqual(['Checkout API is slow', "Can't sign in to Auth", 'Search error rate spike']));
  it('creates a ticket on first send to new, titled from the text', () => {
    const id = store.send('new', 'Payments page is timing out for some EU customers since noon', [])!;
    expect(store.ticket(id)!.title).toBe('Payments page is timing out for some EU…');
    expect(store.tickets()[0].id).toBe(id);
  });
  it('appends a reply after REPLY_DELAY_MS and clears pending', fakeAsync(() => {
    const id = store.tickets()[0].id;
    store.send(id, 'still slow', []);
    expect(store.pendingIds().has(id)).toBeTrue();
    tick(1000);
    expect(store.pendingIds().has(id)).toBeFalse();
    expect(store.ticket(id)!.messages.at(-1)!.role).toBe('assistant');
  }));
  it('rejects a send while a reply is pending', fakeAsync(() => {
    const id = store.tickets()[0].id;
    store.send(id, 'one', []);
    expect(store.send(id, 'two', [])).toBeNull();
    tick(1000);
    expect(store.ticket(id)!.messages.filter(m => m.role === 'user').at(-1)!.text).toBe('one');
  }));
  it('rejects blank text without attachments', () => expect(store.send(store.tickets()[0].id, '   ', [])).toBeNull());
  it('accepts attachments with blank text', fakeAsync(() => {
    expect(store.send(store.tickets()[0].id, '', [{ name: 'log.txt', sizeBytes: 12 }])).not.toBeNull();
    tick(1000);
  }));
  it('rejects an unknown ticket id', () => expect(store.send('nope', 'hi', [])).toBeNull());
  it('gives each message a distinct id', fakeAsync(() => {
    const id = store.tickets()[0].id;
    store.send(id, 'one', []);
    tick(1000);
    store.send(id, 'two', []);
    tick(1000);
    const ids = store.ticket(id)!.messages.map(m => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  }));
});
