import { CanMatchFn } from '@angular/router';

export const pageIs = (subType: string): CanMatchFn => (_r, _s, snapshot) => snapshot.data['subType'] === subType;
