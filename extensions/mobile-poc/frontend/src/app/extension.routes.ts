import { Routes } from '@angular/router';
import { pageIs } from './page-match';

export const Extension: Routes = [
  {
    path: '',
    canMatch: [pageIs('health-check')],
    loadComponent: () => import('./health-check/health-check-page.component').then(m => m.HealthCheckPageComponent),
  },
  {
    path: '',
    canMatch: [pageIs('support-chat')],
    loadComponent: () => import('./support-chat/support-chat-page.component').then(m => m.SupportChatPageComponent),
    children: [
      { path: '', children: [] },
      { path: 'new', children: [] },
      { path: ':ticketId', children: [] },
    ],
  },
];
