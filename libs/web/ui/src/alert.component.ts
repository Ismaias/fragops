import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'web-ui-alert',
  standalone: true,
  template: `
    <div class="ui-alert" [class]="'ui-alert ui-alert--' + variant" role="status">
      {{ message }}
    </div>
  `,
  styleUrl: './alert.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlertComponent {
  @Input() variant: 'success' | 'error' | 'warning' | 'info' = 'info';
  @Input() message = '';
}
