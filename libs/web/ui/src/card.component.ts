import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

@Component({
  selector: 'web-ui-card',
  standalone: true,
  template: `
    <section class="ui-card">
      @if (title || subtitle) {
        <header class="ui-card__header">
          @if (title) {
            <h2>{{ title }}</h2>
          }
          @if (subtitle) {
            <p>{{ subtitle }}</p>
          }
        </header>
      }
      <div class="ui-card__content">
        <ng-content />
      </div>
    </section>
  `,
  styleUrl: './card.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardComponent {
  @Input() title = '';
  @Input() subtitle = '';
}
