import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'web-ui-loading',
  standalone: true,
  template: `
    <div class="ui-loading" role="status" data-testid="loading-state">
      <span class="ui-loading__dot"></span>
      <span>{{ message }}</span>
    </div>
  `,
  styleUrl: './loading.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadingComponent {
  @Input() message = 'Carregando...';
}
