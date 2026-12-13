import { Routes } from '@angular/router';
import { provideEchartsCore } from 'ngx-echarts';
import { pageIs } from './page-match';

export const Extension: Routes = [
  {
    path: '',
    canMatch: [pageIs('health-check')],
    providers: [provideEchartsCore({ echarts: () => import('./health-check/echarts-setup').then(m => m.echarts) })],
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
