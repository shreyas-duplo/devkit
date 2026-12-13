export type TicketStatus = 'open' | 'resolved';
export interface Attachment { name: string; sizeBytes: number; }
export interface ChatMessage { id: string; role: 'user' | 'assistant'; text: string; attachments: Attachment[]; at: number; }
export interface Ticket { id: string; title: string; status: TicketStatus; messages: ChatMessage[]; updatedAt: number; }
