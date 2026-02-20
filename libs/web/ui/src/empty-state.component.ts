import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'web-ui-empty-state',
  standalone: true,
  template: `
    <div class="ui-empty-state" data-testid="empty-state">
      <h3>{{ title }}</h3>
      <p>{{ description }}</p>
    </div>
  `,
  styleUrl: './empty-state.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  @Input() title = 'Sem dados';
  @Input() description = 'Nenhum item disponível para exibição.';
}
