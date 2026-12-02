import { Component, inject } from '@angular/core';
import { CursorTrailComponent } from './shared/components/cursor-trail.component';
import { AuthService } from './core/services/auth.service';
import { ThemeService } from './core/services/theme.service';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CursorTrailComponent],
  template: `
    <router-outlet />
    @if (!auth.autenticado()) {
      <app-cursor-trail />
    }
  `
})
export class AppComponent {
  // Instancia o serviço para aplicar o tema salvo logo na inicialização
  private readonly tema = inject(ThemeService);
  protected readonly auth = inject(AuthService);
}
