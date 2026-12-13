import { Directive } from '@angular/core';
import { AbstractControl, NG_VALIDATORS, ValidationErrors, Validator } from '@angular/forms';

@Directive({
  selector: '[mpAtLeastOne]',
  providers: [{ provide: NG_VALIDATORS, useExisting: AtLeastOneDirective, multi: true }],
})
export class AtLeastOneDirective implements Validator {
  validate(group: AbstractControl): ValidationErrors | null {
    const values = Object.values((group as { value: Record<string, unknown> | null }).value ?? {});
    return values.some(v => v === true) ? null : { atLeastOne: true };
  }
}
